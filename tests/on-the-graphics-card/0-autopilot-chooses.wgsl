// Before a step: the autopilot looks at the room in hand and fills in the weigher's input.
// Every plan that ends in walking somewhere hands its goal to one search for a way, below.
const JOB_END = 0;
const JOB_FIGHT = 1;
const JOB_GATHER = 2;
const JOB_TRAVEL = 3;
const JOB_RIDE = 4;
const JOB_LOAD = 5;
const JOB_LEAP = 6;
const THEN_END = 0;
const THEN_FIGHT_ENDS = 1;
const THEN_GATHER = 2;
const THEN_DOOR = 3;
const THEN_LEAP_IF_LOST = 4;
var<private> job: i32;
var<private> walks: bool;
var<private> after: i32;
var<private> goX: f32;
var<private> goZ: f32;
var<private> goPace: f32;
var<private> door: i32;
var<private> shut: array<u32, 8>;
var<private> back: array<i32, CAP_CELLS>;
var<private> queue: array<i32, CAP_CELLS>;

@compute @workgroup_size(32)
fn autopilotChooses(@builtin(global_invocation_id) g: vec3u) {
  if (!beginPass(g.x)) { return; }
  if (W.leaves != 0) { me.hp = 100.0; }
  W.inp = Input(0.0, 0.0, me.x + me.ax, me.z + me.az, 0, 0, 0, 0, 0, P.stop, P.slot);
  N.dodgeIn -= DT;
  N.pressIn -= DT;
  if (N.room != h) {
    N.room = h;
    N.inRoom = 0.0;
    N.stuck = 0.0;
    N.throws = 0;
    N.light = 0;
  }
  N.inRoom += DT;
  if (me.fall != 0 || me.hp <= 0.0) { return; }
  job = JOB_GATHER;
  for (var i = 0; i < R.nb; i++) { if (isTarget(i)) { job = JOB_FIGHT; break; } }
  let fights = job == JOB_FIGHT;
  for (var turn = 0; turn < 8 && job != JOB_END; turn++) {
    walks = false;
    after = THEN_END;
    goPace = 1.0;
    switch (job) {
      case JOB_FIGHT: { fight(); }
      case JOB_GATHER: { gather(); }
      case JOB_TRAVEL: { travel(); }
      case JOB_RIDE: { rideLift(); }
      case JOB_LOAD: { loadLift(); }
      default: { leap(); }
    }
    if (!walks) { continue; }
    let ok = walkTo();
    job = JOB_END;
    if (after == THEN_FIGHT_ENDS) { fightEnds(); }
    else if (after == THEN_GATHER) {
      if (!ok) { job = JOB_TRAVEL; }
      else {
        N.stuck += DT;
        if (N.stuck > 14.0) { job = JOB_TRAVEL; }
      }
    } else if (after == THEN_DOOR) { atDoor(); }
    else if (after == THEN_LEAP_IF_LOST && !ok) { job = JOB_LEAP; }
  }
  if (fights) { return; }
  let deg = steepness(me.pan);
  if (deg > S.grip + 4.0 && P.dashIn <= 0.0 && len(I.mx, I.mz) > 0.3) { I.dash = 1; }
  else if (I.dash == 0 && deg > S.grip - 1.0) { I.brace = 1; }
}

fn isTarget(i: i32) -> bool { return b[i].kind == K_foe && b[i].fall == 0 && b[i].y < 1.0; }
fn press() -> bool {
  if (N.pressIn > 0.0) { return false; }
  N.pressIn = 0.3;
  return true;
}
fn walk(x: f32, z: f32, then: i32) {
  walks = true;
  goX = x;
  goZ = z;
  after = then;
}

// Sine of a small number plus a very large whole one, without losing the small one to rounding.
fn sineWithDice(small: f32) -> f32 {
  let whole = bitcast<i32>(N.dice);
  let a = u32(abs(whole));
  let hi = 683565275u;
  let lo = 2475754826u;
  let a0 = a & 0xffffu;
  let a1 = a >> 16u;
  let l0 = lo & 0xffffu;
  let l1 = lo >> 16u;
  let mid = a1 * l0 + ((a0 * l0) >> 16u);
  let mid2 = a0 * l1 + (mid & 0xffffu);
  let top = a1 * l1 + (mid >> 16u) + (mid2 >> 16u);
  let part = f32(a * hi + top) / 4294967296.0;
  return sin(small + select(1.0, -1.0, whole < 0) * part * TURN);
}

fn fightEnds() { job = select(JOB_END, JOB_LEAP, N.inRoom > 100.0 && R.floor < LAST); }

fn fight() {
  let pan = me.pan;
  let tx = R.pan[pan].tx;
  let tz = R.pan[pan].tz;
  let deg = steepness(pan);
  var foe = -1;
  var bestCost = 1e9;
  for (var i = 0; i < R.nb; i++) {
    if (!isTarget(i)) { continue; }
    var cost = len(b[i].x - me.x, b[i].z - me.z);
    let sort = b[i].sort;
    if (N.knows != 0 && (sort == FT_linkrat || sort == FT_reeler || sort == FT_dripcook)) { cost -= 2.0; }
    if (b[i].pan != pan) { cost += 6.0; }
    if (!floorAt(b[i].x, b[i].z)) { cost += 3.0; }
    if (cost < bestCost) {
      bestCost = cost;
      foe = i;
    }
  }
  let fx = b[foe].x;
  let fz = b[foe].z;
  let dx = fx - me.x;
  let dz = fz - me.z;
  let gap = orOne(len(dx, dz));
  let wobble = N.aimError * sineWithDice(R.time * 3.1);
  I.ax = fx - dz * wobble;
  I.az = fz + dx * wobble;
  var at = 2;
  if (N.knows != 0) {
    var downhill = 0.0;
    if (deg > 4.0) { downhill = (dx * tx + dz * tz) / (gap * deg); }
    if (downhill > 0.4 && gap < 2.4) { at = 4; }
    else if (b[foe].maxHp < 22.0) { at = 1; }
    else if (gap < 2.3) { at = 3; }
  }
  I.stop = at;
  let reach = reachOf(at) + b[foe].r * 0.5;
  I.swing = select(0, 1, gap < reach && b[foe].pan == pan);
  if (escapeWarning()) {
    fightEnds();
    return;
  }
  if (N.braces != 0 && deg > S.grip - 2.0) {
    var edge = false;
    for (var far = 1; far < 4; far++) { if (!floorAt(me.x + (tx / deg) * f32(far), me.z + (tz / deg) * f32(far))) { edge = true; } }
    if (edge) {
      N.braced += DT;
      if (N.braced - 5.0 * floor(N.braced / 5.0) < 2.5) {
        I.brace = 1;
        fightEnds();
        return;
      }
    }
  }
  if (gap < reach - 0.4) {
    goPace = 0.7;
    if (N.knows == 0 || deg < 3.0) { walk(me.x, me.z, THEN_FIGHT_ENDS); }
    else { walk(fx - (tx / deg) * 1.9, fz - (tz / deg) * 1.9, THEN_FIGHT_ENDS); }
  } else { walk(fx, fz, THEN_FIGHT_ENDS); }
}

fn escapeWarning() -> bool {
  if (N.dodgeIn > 0.0) { return false; }
  for (var m = 0; m < R.nb; m++) {
    if (!isTarget(m)) { continue; }
    if (b[m].tHas == 0) { continue; }
    if (b[m].tT < N.reaction || !insideWarning(m, me.x, me.z, me.r)) { continue; }
    N.dice = N.dice + 0x6d2b79f5u;
    if (mixed(N.dice) > N.dodges) {
      N.dodgeIn = 0.6;
      return false;
    }
    var best = -1.0;
    var bestScore = -1e9;
    for (var k = 0; k < 12; k++) {
      let a = (f32(k) / 12.0) * TURN;
      let x = me.x + cos(a) * 2.7;
      let z = me.z + sin(a) * 2.7;
      if (!floorAt(x, z) || !floorAt(me.x + cos(a) * 1.4, me.z + sin(a) * 1.4)) { continue; }
      let score = select(0.0, -10.0, insideWarning(m, x, z, me.r)) + len(x - b[m].tX, z - b[m].tZ) - len(x, z) * 0.35;
      if (score > bestScore) {
        bestScore = score;
        best = a;
      }
    }
    if (best < 0.0) { return false; }
    I.mx = cos(best);
    I.mz = sin(best);
    I.dash = select(0, 1, P.dashIn <= 0.0);
    I.swing = 0;
    N.dodgeIn = 0.25;
    return true;
  }
  return false;
}

// Picks up what is worth its weight.
fn gather() {
  job = JOB_TRAVEL;
  if (N.inRoom > 60.0) { return; }
  var best = -1;
  var bestGap = 1e9;
  for (var i = 0; i < R.nb; i++) {
    if (b[i].fall != 0 || b[i].gone != 0 || b[i].fresh > 0.0) { continue; }
    var good = false;
    switch (b[i].kind) {
      case K_tonic: { good = me.hp < S.vigor - 25.0; }
      case K_chest: { good = b[i].opened == 0; }
      case K_silver: { good = b[i].sack == 0 && P.silver < 45.0; }
      case K_gear: { good = P.npack < min(N.wants, 5) && S.carried + b[i].kg < 95.0 && b[i].passed == 0; }
      case K_stall: { good = b[i].holds < 0 && b[i].sold == 0 && P.silver >= b[i].price && me.hp < S.vigor - 35.0; }
      default: {}
    }
    if (!good) { continue; }
    let gap = len(b[i].x - me.x, b[i].z - me.z);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  if (best < 0) { return; }
  if (b[best].kind != K_silver && bestGap < 1.2) {
    if (press()) { I.useIt = 1; }
    N.stuck += DT;
    if (N.stuck > 4.0) { b[best].passed = 1; }
    job = JOB_END;
    return;
  }
  walk(b[best].x, b[best].z, THEN_GATHER);
}

// The first door on the shortest way to where this floor ends, or -1.
fn doorToward() -> i32 {
  let home = h;
  var first: array<i32, 60>;
  for (var k = 0; k < 60; k++) { first[k] = -2; }
  first[home] = -1;
  queue[0] = home;
  var tail = 1;
  var found = -1;
  for (var head = 0; head < tail; head++) {
    let at = queue[head];
    h = at;
    if (at != home && (R.hasLift != 0 || (R.floor == LAST && R.boss != 0))) {
      found = first[at];
      break;
    }
    for (var d = 0; d < R.ndoor; d++) {
      let to = R.door[d].to;
      if (first[to] != -2) { continue; }
      first[to] = select(first[at], d, at == home);
      queue[tail] = to;
      tail++;
    }
  }
  h = home;
  return found;
}

fn travel() {
  if (R.hasLift != 0) {
    job = JOB_RIDE;
    return;
  }
  door = doorToward();
  if (door < 0) {
    job = JOB_LEAP;
    return;
  }
  if (R.door[door].barred == 0) {
    let gap = abs(sillGap(door));
    if ((gap > 0.62 * S.slack || abs(farGap(door)) > 0.62 * (S.slack + 0.35)) && gap >= 0.4) { weighOpen(); }
  }
  if (I.throwIt != 0) {
    job = JOB_END;
    return;
  }
  walk(R.door[door].x - R.door[door].nx * 0.5, R.door[door].z - R.door[door].nz * 0.5, THEN_DOOR);
}

fn atDoor() {
  let nx = R.door[door].nx;
  let nz = R.door[door].nz;
  let dx = R.door[door].x - me.x;
  let dz = R.door[door].z - me.z;
  if (len(dx, dz) < 1.1) {
    I.mx = nx * 0.8 + dx * abs(nz) * 2.0;
    I.mz = nz * 0.8 + dz * abs(nx) * 2.0;
    N.stuck += DT;
    if (N.inRoom > 40.0 && P.dashIn <= 0.0 && R.door[door].barred == 0) { I.dash = 1; }
  }
  if (N.inRoom > 75.0 && R.floor < LAST) { job = JOB_LEAP; }
}

// Throws ballast to the side that brings the sill level with its bridge.
fn weighOpen() {
  if (len(me.x - R.door[door].x, me.z - R.door[door].z) >= 1.4 || N.throws >= 6) { return; }
  if (!press()) { return; }
  if (P.silver < 4.0 && P.npack == 0) { return; }
  let pan = R.door[door].pan;
  let away = select(1.0, -1.0, sillGap(door) > 0.0) * 0.86;
  I.slot = select(P.npack, 0, P.silver >= 4.0);
  I.ax = R.pan[pan].cx + (R.door[door].x - R.pan[pan].cx) * away;
  I.az = R.pan[pan].cz + (R.door[door].z - R.pan[pan].cz) * away;
  I.throwIt = 1;
  N.throws += 1;
  N.pressIn = 1.6;
}

fn liftNeeds() -> f32 { return tab[FLOORS_AT + (R.floor - 1) * 4]; }

fn rideLift() {
  if (N.light != 0) {
    job = select(JOB_LEAP, JOB_LOAD, N.knows != 0 && N.inRoom < 70.0);
    return;
  }
  if (len(me.x - R.liftX, me.z - R.liftZ) > 0.7 && P.hoists == 0) {
    walk(R.liftX, R.liftZ, THEN_LEAP_IF_LOST);
    return;
  }
  job = JOB_END;
  if (kgOnLift() >= liftNeeds() && P.hoists == 0) {
    if (press()) { I.useIt = 1; }
    return;
  }
  N.light = 1;
}

// Hoists the nearest loose weight and sets it on the scale, until the scale is heavy enough to sink.
fn loadLift() {
  let gap = len(me.x - R.liftX, me.z - R.liftZ);
  let on = kgOnLift() + select(me.kg, 0.0, gap < 1.2);
  job = JOB_END;
  if (P.hoists != 0 || on >= liftNeeds()) {
    if (gap > 0.5) { walk(R.liftX, R.liftZ, THEN_END); }
    else if (press()) { I.useIt = 1; }
    return;
  }
  var best = -1;
  var bestGap = 1e9;
  for (var i = 0; i < R.nb; i++) {
    let kind = b[i].kind;
    if (!(kind == K_crate || kind == K_anvil || kind == K_barrel || kind == K_corpse) || b[i].fall != 0 || b[i].kg > 130.0) { continue; }
    if (len(b[i].x - R.liftX, b[i].z - R.liftZ) < 1.4) { continue; }
    let far = len(b[i].x - me.x, b[i].z - me.z);
    if (far < bestGap) {
      bestGap = far;
      best = i;
    }
  }
  if (best < 0) {
    job = JOB_LEAP;
    return;
  }
  if (bestGap > 1.3) {
    walk(b[best].x, b[best].z, THEN_LEAP_IF_LOST);
    return;
  }
  if (press()) {
    if (nearestUse() == best) {
      I.useIt = 1;
      return;
    }
  }
  walk(b[best].x, b[best].z, THEN_END);
}

fn openAir(i: i32, j: i32) -> bool {
  if (i < 0 || j < 0 || i >= R.w || j >= R.d) { return true; }
  return R.cell[j * R.w + i] == 0;
}

// Runs for the nearest open edge and dashes over it.
fn leap() {
  job = JOB_END;
  var best = vec2f(0.0);
  var way = vec2i(0);
  var bestGap = 1e9;
  for (var k = 0; k < R.w * R.d; k++) {
    if (!isFloor(R.cell[k])) { continue; }
    let i = k % R.w;
    let j = k / R.w;
    let x = f32(i) + 0.5 - f32(R.w) * 0.5;
    let z = f32(j) + 0.5 - f32(R.d) * 0.5;
    let gap = len(x - me.x, z - me.z);
    if (gap >= bestGap) { continue; }
    var byDoor = false;
    for (var d = 0; d < R.ndoor; d++) { if (len(R.door[d].x - x, R.door[d].z - z) < 1.8) { byDoor = true; } }
    if (byDoor) { continue; }
    for (var side = 0; side < 4; side++) {
      let nx = select(select(0, -1, side == 1), 1, side == 0);
      let nz = select(select(0, -1, side == 3), 1, side == 2);
      if (!(openAir(i + nx, j + nz) && openAir(i + nx * 2, j + nz * 2) && openAir(i + nx * 3, j + nz * 3) && openAir(i + nx * 4, j + nz * 4))) { continue; }
      bestGap = gap;
      best = vec2f(x, z);
      way = vec2i(nx, nz);
      break;
    }
  }
  if (bestGap > 1e8) { return; }
  if (bestGap > 0.6) {
    walk(best.x, best.y, THEN_END);
    return;
  }
  I.mx = f32(way.x);
  I.mz = f32(way.y);
  I.brace = 0;
  I.dash = select(0, 1, P.dashIn <= 0.0);
}

fn isShut(k: i32) -> bool { return (shut[k >> 5u] & (1u << u32(k & 31))) != 0u; }

// Walks toward the goal by the shortest way over open cells. Without one it shoves straight on, and answers false.
fn walkTo() -> bool {
  let w1 = R.w;
  let d1 = R.d;
  let halfW = f32(w1) * 0.5;
  let halfD = f32(d1) * 0.5;
  let start = clamp(i32(floor(me.z + halfD)), 0, d1 - 1) * w1 + clamp(i32(floor(me.x + halfW)), 0, w1 - 1);
  let goal = clamp(i32(floor(goZ + halfD)), 0, d1 - 1) * w1 + clamp(i32(floor(goX + halfW)), 0, w1 - 1);
  var x = goX;
  var z = goZ;
  if (start != goal) {
    let n = w1 * d1;
    for (var k = 0; k < 8; k++) { shut[k] = 0u; }
    for (var k = 0; k < n; k++) {
      back[k] = -1;
      if (!isFloor(R.cell[k])) { shut[k >> 5u] |= 1u << u32(k & 31); }
    }
    for (var i = 0; i < R.nb; i++) {
      let kind = b[i].kind;
      if (!(kind == K_statue || kind == K_barrel || kind == K_crate || kind == K_brazier || kind == K_chest || kind == K_stall || kind == K_anvil) || b[i].fall != 0) { continue; }
      let k = i32(floor(b[i].z + halfD)) * w1 + i32(floor(b[i].x + halfW));
      if (k >= 0 && k < n) { shut[k >> 5u] |= 1u << u32(k & 31); }
    }
    shut[start >> 5u] &= ~(1u << u32(start & 31));
    shut[goal >> 5u] &= ~(1u << u32(goal & 31));
    var meets = 0u;
    let twin = R.npan > 1;
    if (twin) { for (var j = 0; j < d1; j++) { if (pansMeet(f32(j) + 0.5 - halfD)) { meets |= 1u << u32(j); } } }
    back[goal] = goal;
    queue[0] = goal;
    var tail = 1;
    for (var head = 0; head < tail; head++) {
      let k = queue[head];
      if (k == start) { break; }
      let i = k % w1;
      let j = k / w1;
      for (var a = 0; a < 8; a++) {
        var di = 0;
        var dj = 0;
        if (a < 2) { di = 1 - 2 * a; } else if (a < 4) { dj = 5 - 2 * a; }
        else {
          di = select(-1, 1, a < 6);
          dj = select(-1, 1, (a & 1) == 0);
        }
        let ni = i + di;
        let nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= w1 || nj >= d1) { continue; }
        let to = nj * w1 + ni;
        if (back[to] >= 0 || isShut(to)) { continue; }
        if (di != 0 && dj != 0 && (isShut(j * w1 + ni) || isShut(nj * w1 + i))) { continue; }
        if (twin && (f32(i) < halfW) != (f32(ni) < halfW) && (meets & (1u << u32(j))) == 0u) { continue; }
        back[to] = k;
        queue[tail] = to;
        tail++;
      }
    }
    if (back[start] < 0) {
      let gap = orOne(len(goX - me.x, goZ - me.z));
      I.mx = (goX - me.x) / gap;
      I.mz = (goZ - me.z) / gap;
      I.ax = goX;
      I.az = goZ;
      I.stop = 3;
      I.swing = 1;
      return false;
    }
    var next = back[start];
    if (next != goal) { next = back[next]; }
    x = f32(next % w1) + 0.5 - halfW;
    z = f32(next / w1) + 0.5 - halfD;
  }
  let dx = x - me.x;
  let dz = z - me.z;
  let gap = len(dx, dz);
  if (gap < 0.12) { return true; }
  I.mx = (dx / gap) * goPace;
  I.mz = (dz / gap) * goPace;
  return true;
}
