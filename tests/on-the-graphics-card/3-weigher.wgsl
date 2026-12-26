// The first part of a step: wind, sway, and the weigher's own turn.
const HARMS = array<f32, 5>(8.0, 11.0, 16.0, 23.0, 34.0);
const HALVES = array<f32, 5>(0.36, 0.5, 0.72, 0.95, 1.25);
const TIMES = array<f32, 5>(0.28, 0.36, 0.46, 0.62, 0.84);
const KNOCKS = array<f32, 5>(230.0, 420.0, 760.0, 1300.0, 2200.0);

@compute @workgroup_size(32)
fn weigherTurn(@builtin(global_invocation_id) g: vec3u) {
  if (!beginPass(g.x)) { return; }
  R.tick += 1;
  R.time += DT;
  R.gust = 0.0;
  let beat = R.time - 6.0 * floor(R.time / 6.0);
  if (R.wind > 0.0 && beat > 3.4 && beat < 5.7) { R.gust = R.wind * sin(((beat - 3.4) / 2.3) * TURN * 0.5); }
  sway();
  weigherActs();
  emptyTheDead();
}

fn sway() {
  let hold = R.hold * R.keel;
  for (var q = 0; q < R.npan; q++) {
    let rest = weigh(q, hold, 0.0, 0.0, 0.0, -1, false);
    R.pan[q].kg = rest.z;
    let restX = rest.x + R.leanX + R.windX * R.gust * 1.3;
    let restZ = rest.y + R.leanZ + R.windZ * R.gust * 1.3;
    R.pan[q].vx += (3.1 * 3.1 * (restX - R.pan[q].tx) - 2.0 * 0.62 * 3.1 * R.pan[q].vx) * DT;
    R.pan[q].vz += (3.1 * 3.1 * (restZ - R.pan[q].tz) - 2.0 * 0.62 * 3.1 * R.pan[q].vz) * DT;
    R.pan[q].tx += R.pan[q].vx * DT;
    R.pan[q].tz += R.pan[q].vz * DT;
  }
  if (R.npan == 2) {
    let want = beamLift(R.pan[0].kg, R.pan[1].kg);
    R.pan[0].vl += (4.0 * (want - R.pan[0].lift) - 3.0 * R.pan[0].vl) * DT;
    R.pan[0].lift += R.pan[0].vl * DT;
    R.pan[1].lift = -R.pan[0].lift;
  }
}

fn cooled(v: f32) -> f32 { return select(v, v - DT, v > 0.0); }

fn weigherActs() {
  statsFrom();
  P.safe = cooled(P.safe);
  P.dashIn = cooled(P.dashIn);
  P.shieldIn = cooled(P.shieldIn);
  if (P.run > 0.0) {
    P.runFor -= DT;
    if (P.runFor <= 0.0) { P.run = 0.0; }
  }
  gearHum();
  if (me.hp <= 0.0) {
    me.wx = 0.0;
    me.wz = 0.0;
    return;
  }
  me.windage = S.windage;
  P.stop = clamp(I.stop, 0, 4);
  P.slot = clamp(I.slot, 0, 5);
  if (me.fall != 0 || me.y > 0.0) { return; }
  let dx = I.ax - me.x;
  let dz = I.az - me.z;
  let gap = len(dx, dz);
  if (gap > 0.05 && !(P.swings != 0 && P.swT > 0.0)) {
    me.ax = dx / gap;
    me.az = dz / gap;
  }
  P.braced = select(0, 1, I.brace != 0 && !(P.dashing > 0.0));
  me.grip = select(S.grip, S.brace + (S.grip - 17.0), P.braced != 0);
  me.kg = S.kg;
  P.load = (S.kg + select(0.0, S.braceKg, P.braced != 0)) * S.load;
  walkOrDash();
  var throws = swing();
  if (I.throwIt != 0) { throws++; }
  for (var k = 0; k < throws; k++) { throwFromPack(); }
  if (I.useIt != 0) { useWhatIsNear(); }
  gatherSilver();
}

fn gearHum() {
  R.keel = S.hold;
  P.mirror = select(0, 1, has(HAS_mirror));
  if (has(HAS_grease)) {
    for (var c = 0; c < R.nchain; c++) { if (R.chain[c].cut == 0) { R.chain[c].hp = min(R.chain[c].max, R.chain[c].hp + 2.0 * DT); } }
  }
  if (has(HAS_salt)) {
    let k = cellNo(me.x, me.z);
    if (k >= 0) {
      R.oil[k] = max(0.0, R.oil[k] - 0.2);
      R.fire[k] = max(0.0, R.fire[k] - 0.3);
    }
  }
  if (S.scorch > 0.0) {
    P.scorchIn -= DT;
    if (P.scorchIn <= 0.0) {
      P.scorchIn = 0.8;
      for (var i = 0; i < R.nb; i++) {
        if (b[i].kind == K_foe && b[i].fall == 0 && len(b[i].x - me.x, b[i].z - me.z) < 2.6) { hurtMonster(i, S.scorch, false, false); }
      }
    }
  }
}

fn walkOrDash() {
  let want = len(I.mx, I.mz);
  let over = max(want, 1.0);
  let mx = I.mx / over;
  let mz = I.mz / over;
  var reach = 0.0;
  var speed = 0.0;
  var harm = 0.0;
  if (I.dash != 0 && !(P.dashIn > 0.0) && P.braced == 0) {
    P.dashing = 0.2 * S.dash;
    P.dashIn = 0.75;
    P.dashX = select(me.ax, I.mx / orOne(want), want > 0.1);
    P.dashZ = select(me.az, I.mz / orOne(want), want > 0.1);
    P.swings = 0;
    if (has(HAS_gust)) {
      reach = 4.5;
      speed = 8.0;
    }
  }
  if (P.dashing > 0.0) {
    P.dashing -= DT;
    P.leaping = 1;
    me.wx = P.dashX * 13.5;
    me.wz = P.dashZ * 13.5;
    if (P.dashing <= 0.0 && has(HAS_stomp)) {
      reach = 2.6;
      speed = 6.0;
      harm = 12.0;
    }
  } else {
    P.leaping = 0;
    var slow = 1.0;
    if (P.braced != 0) { slow = 0.3; } else if (P.swings != 0) { slow = 0.55; } else if (P.hoists != 0) { slow = 0.7; }
    let ease = min(1.0, DT * 14.0);
    me.wx += (mx * 5.3 * S.speed * slow - me.wx) * ease;
    me.wz += (mz * 5.3 * S.speed * slow - me.wz) * ease;
  }
  if (reach == 0.0) { return; }
  for (var i = 0; i < R.nb; i++) {
    if (i == pi || b[i].bolted != 0 || b[i].fall != 0) { continue; }
    let gap = len(b[i].x - me.x, b[i].z - me.z);
    if (gap > reach) { continue; }
    b[i].vx += ((b[i].x - me.x) / orOne(gap)) * speed;
    b[i].vz += ((b[i].z - me.z) / orOne(gap)) * speed;
    if (harm > 0.0 && b[i].kind == K_foe) { hurtMonster(i, harm, false, false); }
  }
}

// Swings the steelyard. Answers 1 when what is hoisted should be thrown instead.
fn swing() -> i32 {
  if (P.swings == 0) {
    if (I.swing == 0) { return 0; }
    if (P.hoists != 0) { return 1; }
    P.swings = 1;
    P.swT = 0.0;
    P.swTime = TIMES[P.stop] * S.swing * select(1.0, 0.6, has(HAS_feather) && P.stop < 2);
    P.swStop = P.stop;
    P.swLanded = 0;
    P.swAgain = 0.0;
    P.swAx = me.ax;
    P.swAz = me.az;
  }
  P.swT += DT;
  var share = 0.0;
  if (P.swLanded == 0 && P.swT >= P.swTime * 0.5) {
    P.swLanded = 1;
    share = 1.0;
    if (has(HAS_twin)) { P.swAgain = P.swT + 0.09; }
  } else if (P.swAgain > 0.0 && P.swT >= P.swAgain) {
    P.swAgain = 0.0;
    share = 0.6;
  }
  if (share > 0.0) { landBlow(share); }
  if (P.swT >= P.swTime) { P.swings = 0; }
  return 0;
}

fn landBlow(share: f32) {
  let at = P.swStop;
  let sx = P.swAx;
  let sz = P.swAz;
  let pan = me.pan;
  let deg = steepness(pan);
  let reach = reachOf(at);
  let downhill = select(0.0, max(0.0, (sx * R.pan[pan].tx + sz * R.pan[pan].tz) / max(deg, 1e-6)), deg > 1.0);
  let heavy = has(HAS_anvil) && at > 2;
  var harm = (HARMS[at] + S.flat) * S.harm * (1.0 + S.steep * deg);
  if (downhill > 0.0) { harm *= 1.0 + min(0.3, deg * 0.015) * downhill; }
  if (has(HAS_ratchet)) { harm *= 1.0 + min(10.0, P.run) * 0.1; }
  if (has(HAS_anvil) && at == 4) { harm *= 1.6; }
  var hits = 0;
  for (var i = 0; i < R.nb; i++) {
    let kind = b[i].kind;
    if (i == pi || b[i].fall != 0 || b[i].gone != 0 || b[i].held != 0 || b[i].y > 1.4) { continue; }
    if (!(kind == K_foe || kind == K_barrel || kind == K_crate || kind == K_anvil || kind == K_corpse || kind == K_chest)) { continue; }
    let dx = b[i].x - me.x;
    let dz = b[i].z - me.z;
    let gap = len(dx, dz);
    let r = b[i].r;
    if (gap - r > reach) { continue; }
    if (!(gap < r + 0.35) && abs(atan2(sx * dz - sz * dx, sx * dx + sz * dz)) > HALVES[at] + asin(min(1.0, r / gap))) { continue; }
    hits++;
    var away = min(12.0, (KNOCKS[at] * S.knock * select(1.0, 1.35, heavy)) / (b[i].kg + 25.0)) * share * select(1.0, 0.4, b[i].boss != 0);
    if (has(HAS_hook) && at == 0) { away = -min(7.0, away * 2.4); }
    b[i].vx += (sx * 0.6 + (dx / orOne(gap)) * 0.4) * away;
    b[i].vz += (sz * 0.6 + (dz / orOne(gap)) * 0.4) * away;
    if (kind == K_foe) {
      let front = -(b[i].ax * sx + b[i].az * sz) > 0.3;
      hurtMonster(i, harm * share, front && at < 3, has(HAS_saw));
      if (at > 2) { b[i].stun = max(b[i].stun, 0.35); }
      if (has(HAS_wick) && at > 2) { pour(2, b[i].x, b[i].z, 0.6); }
    } else if (kind == K_barrel || kind == K_crate) { b[i].hp -= HARMS[at]; }
    else if (kind == K_chest && b[i].opened == 0) { b[i].opened = 1; }
  }
  if (hits > 0) {
    P.run += 1.0;
    P.runFor = 2.5;
  }
  let tipX = me.x + sx * reach * 0.7;
  let tipZ = me.z + sz * reach * 0.7;
  if (at >= 3 || has(HAS_saw)) {
    let c = chainNear(tipX, tipZ, 1.35);
    if (c >= 0) { strainChain(c, HARMS[at] * select(1.0, 3.0, has(HAS_saw))); }
  }
  if (has(HAS_bell) && at > 2 && hits > 0) {
    for (var i = 0; i < R.nb; i++) { if (b[i].kind == K_foe && len(b[i].x - tipX, b[i].z - tipZ) < 4.0) { b[i].stun = max(b[i].stun, 1.1); } }
  }
}

fn lay(home: bool) -> i32 {
  var n = R.nb;
  if (n >= CAP_BODIES) {
    W.full = 1;
    n = CAP_BODIES - 1;
  } else { R.nb = n + 1; }
  if (home) { b[n] = W.hoist; }
  b[n].id += 1 << 21u;
  P.hoists = 0;
  return n;
}

fn throwFromPack() {
  let dx = I.ax - me.x;
  let dz = I.az - me.z;
  let gap = orOne(len(dx, dz));
  let go = min(1.0, (6.5 * S.throwing) / gap);
  var n = -1;
  if (P.hoists != 0) {
    n = lay(true);
    b[n].twice = select(0, 1, has(HAS_corpse));
  } else if (P.slot == 0) {
    if (P.silver <= 0.0) { return; }
    let kg = min(10.0, P.silver);
    P.silver -= kg;
    n = push(K_silver, 0, me.x, me.z, kg, 0.34, 11.0);
    b[n].sack = 1;
  } else {
    let q = P.slot - 1;
    if (q >= P.npack) { return; }
    let id = P.pack[q];
    for (var k = q; k < P.npack - 1; k++) { P.pack[k] = P.pack[k + 1]; }
    P.npack -= 1;
    n = push(K_gear, id, me.x, me.z, gearKg(id), 0.4, gearGrip(id));
  }
  let far = len(dx * go, dz * go);
  let air = 0.34 + far * 0.045;
  b[n].x = me.x;
  b[n].z = me.z;
  b[n].y = 1.1;
  b[n].vy = 24.0 * air * 0.5 - 1.1 / air;
  b[n].vx = dx * go / air;
  b[n].vz = dz * go / air;
  b[n].thrown = 1;
  b[n].fall = 0;
  b[n].gone = 0;
  b[n].fresh = 0.6;
  b[n].sliding = 0.0;
}

fn useWhatIsNear() {
  if (P.hoists != 0) {
    let n = lay(true);
    b[n].x = me.x + me.ax * 0.9;
    b[n].z = me.z + me.az * 0.9;
    b[n].y = 0.4;
    b[n].vy = 0.0;
    b[n].vx = me.ax;
    b[n].vz = me.az;
    return;
  }
  let i = nearestUse();
  if (i < 0) {
    R.asked = 1;
    return;
  }
  var id = -1;
  var x = 0.0;
  var z = 0.0;
  var grip = 0.0;
  var fresh = 0.0;
  let kind = b[i].kind;
  if (kind == K_gear) {
    b[i].gone = 1;
    if (P.npack >= 5) {
      let q = max(1, P.slot) - 1;
      id = P.pack[q];
      P.pack[q] = b[i].sort;
      x = me.x + me.ax * 0.9;
      z = me.z + me.az * 0.9;
      grip = gearGrip(id);
      fresh = 0.6;
    } else {
      P.pack[P.npack] = b[i].sort;
      P.npack += 1;
    }
  } else if (kind == K_tonic) {
    b[i].gone = 1;
    heal(30.0);
    P.lead = 0.0;
  } else if (kind == K_chest) { b[i].opened = 1; }
  else if (kind == K_stall) {
    if (P.silver < b[i].price) { return; }
    P.silver -= b[i].price;
    b[i].sold = 1;
    if (b[i].holds < 0) { heal(60.0); }
    else {
      id = b[i].holds - 1;
      x = b[i].x;
      z = b[i].z + 1.0;
      grip = 20.0;
    }
  } else {
    W.hoist = b[i];
    P.hoists = 1;
    for (var k = i; k < R.nb - 1; k++) { b[k] = b[k + 1]; }
    R.nb -= 1;
    if (pi > i) {
      pi -= 1;
      W.pi = pi;
    }
  }
  if (id >= 0) {
    let n = push(K_gear, id, x, z, gearKg(id), 0.4, grip);
    b[n].fresh = fresh;
  }
}

fn gatherSilver() {
  for (var i = 0; i < R.nb; i++) {
    if (b[i].kind != K_silver || b[i].fresh > 0.0 || b[i].fall != 0) { continue; }
    let gap = len(b[i].x - me.x, b[i].z - me.z);
    var taken = false;
    if (b[i].sack != 0) {
      if (b[i].y != 0.0) { continue; }
      if (gap > 0.6 || len(me.wx, me.wz) > 0.6) { b[i].stood = 0.0; }
      else {
        b[i].stood += DT;
        taken = b[i].stood > 0.5;
      }
    } else if (b[i].gone == 0) {
      if (S.pull > 0.0 && gap < S.pull && gap > 0.2) {
        b[i].vx += ((me.x - b[i].x) / gap) * 40.0 * DT;
        b[i].vz += ((me.z - b[i].z) / gap) * 40.0 * DT;
      }
      taken = gap < 0.85;
    }
    if (taken) {
      P.silver += b[i].kg;
      b[i].gone = 1;
    }
  }
}
