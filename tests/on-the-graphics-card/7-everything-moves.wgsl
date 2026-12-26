// The third part of a step: shots land, bodies push each other, everything walks, slides, flies and falls.
var<private> crowd: array<i32, CAP_BODIES>;

@compute @workgroup_size(32)
fn everythingMoves(@builtin(global_invocation_id) g: vec3u) {
  if (!beginPass(g.x)) { return; }
  flyShots();
  pushApart();
  var i = 0;
  var fresh = true;
  loop {
    if (fresh || i >= R.nb) {
      emptyTheDead();
      if (!fresh && i >= R.nb) { break; }
      fresh = false;
    }
    if (b[i].fall != 0) { falls(i); }
    else if (b[i].y > 0.0 || b[i].vy > 0.0) { flies(i); }
    else { stands(i); }
    if (b[i].fresh > 0.0) { b[i].fresh -= DT; }
    i++;
  }
}

fn flyShots() {
  var kept = 0;
  let n0 = R.nshot;
  for (var k = 0; k < n0; k++) {
    var s = R.shot[k];
    s.t += DT;
    if (s.t < s.air) {
      R.shot[kept] = s;
      kept++;
      continue;
    }
    if (!floorAt(s.toX, s.toZ)) { continue; }
    let close = me.fall == 0 && me.y < 1.0 && len(me.x - s.toX, me.z - s.toZ) < s.r + me.r;
    if (s.kind == SHOT_oil) { pour(0, s.toX, s.toZ, 1.2); }
    else if (s.kind == SHOT_water) { pour(1, s.toX, s.toZ, 1.4); }
    else if (s.kind == SHOT_ember) { pour(2, s.toX, s.toZ, 0.9); }
    else if (s.kind == SHOT_weight) { _ = push(K_anvil, 0, s.toX, s.toZ, s.kg, 0.4, 13.0); }
    if (!close) { continue; }
    let landed = hurtPlayer(s.harm, s.fromX, s.fromZ, 2.0);
    if (landed && s.kind == SHOT_lead) { P.lead = min(60.0, P.lead + 10.0); }
  }
  R.nshot = kept;
}

fn heft(i: i32) -> f32 {
  if (b[i].bolted != 0) { return 1e6; }
  var kg = b[i].kg;
  if (kg == 0.0) { kg = 5.0; }
  if (i == pi && P.braced != 0) { kg += 220.0; }
  if (b[i].gripNow > 0.0) { kg += 150.0; }
  return kg;
}

fn pushApart() {
  var n = 0;
  for (var i = 0; i < R.nb; i++) {
    let kind = b[i].kind;
    if (b[i].fall != 0 || b[i].y >= 0.5 || b[i].gone != 0 || kind == K_silver || kind == K_tonic || kind == K_gear || b[i].held != 0) { continue; }
    crowd[n] = i;
    n++;
  }
  for (var p = 0; p < n; p++) {
    let i = crowd[p];
    for (var q = p + 1; q < n; q++) {
      let j = crowd[q];
      let dx = b[j].x - b[i].x;
      let dz = b[j].z - b[i].z;
      let reach = (b[i].r + b[j].r) * select(0.92, 1.3, b[i].kind == K_foe && b[j].kind == K_foe);
      if (abs(dx) > reach || abs(dz) > reach) { continue; }
      var gap = len(dx, dz);
      if (gap == 0.0) { gap = 0.01; }
      if (gap >= reach || (b[i].flies == 1) != (b[j].flies == 1)) { continue; }
      if ((i == pi || j == pi) && P.dashing > 0.0) { continue; }
      let nx = dx / gap;
      let nz = dz / gap;
      let ma = heft(i);
      let mb = heft(j);
      let shove = reach - gap;
      b[i].x -= nx * shove * (mb / (ma + mb));
      b[i].z -= nz * shove * (mb / (ma + mb));
      b[j].x += nx * shove * (ma / (ma + mb));
      b[j].z += nz * shove * (ma / (ma + mb));
      let closing = (b[i].vx - b[j].vx) * nx + (b[i].vz - b[j].vz) * nz;
      if (closing <= 0.0) { continue; }
      let share = (closing * 1.15) / (ma + mb);
      b[i].vx -= nx * share * mb;
      b[i].vz -= nz * share * mb;
      b[j].vx += nx * share * ma;
      b[j].vz += nz * share * ma;
      if (closing < 4.0) { continue; }
      for (var side = 0; side < 2; side++) { ram(select(j, i, side == 0), select(i, j, side == 0), closing); }
    }
  }
}

fn ram(hitter: i32, struck: i32, closing: f32) {
  if (b[hitter].kg < 20.0) { return; }
  let harm = min(38.0, (closing - 3.0) * sqrt(b[hitter].kg) * 0.42);
  let kind = b[struck].kind;
  if (kind == K_foe && b[struck].rammed < R.time) {
    b[struck].rammed = R.time + 0.5;
    hurtMonster(struck, harm, false, false);
  } else if (kind == K_player && b[hitter].kind != K_corpse) { _ = hurtPlayer(harm * 0.7, b[hitter].x, b[hitter].z, 2.0); }
  else if (kind == K_barrel) { b[struck].hp -= harm; }
}

// A boss that went over comes back up its own chain, a quarter of its vigor poorer.
fn haulsItselfBack(i: i32) -> bool {
  if (b[i].boss == 0 || b[i].kind != K_foe) { return false; }
  let cost = near(b[i].maxHp * 0.25);
  if (b[i].hp <= cost) { return false; }
  let spot = nearestFloor(b[i].x * 0.4, b[i].z * 0.4);
  b[i].x = spot.x;
  b[i].z = spot.y;
  b[i].hp -= cost;
  b[i].y = 7.0;
  b[i].vx = 0.0;
  b[i].vy = -1.0;
  b[i].vz = 0.0;
  b[i].wx = 0.0;
  b[i].wz = 0.0;
  b[i].fall = 0;
  b[i].sliding = 0.0;
  b[i].stun = 0.0;
  b[i].cool = 1.1;
  b[i].hasGoal = 0;
  b[i].awake = 1;
  b[i].pan = select(0, 1, R.npan > 1 && spot.x > 0.0);
  return true;
}

fn falls(i: i32) {
  b[i].vy -= 24.0 * DT;
  b[i].y += b[i].vy * DT;
  b[i].x += b[i].vx * DT;
  b[i].z += b[i].vz * DT;
  if (b[i].y < -9.0 && b[i].gone == 0 && !haulsItselfBack(i)) {
    b[i].gone = 1;
    if (i == pi) { R.weigherFell = 1; } else { b[i].fell = 1; }
  }
}

fn startFall(i: i32) {
  if (b[i].fall != 0) { return; }
  b[i].fall = 1;
  b[i].vy = min(b[i].vy, 0.0);
  b[i].vx += b[i].wx * 0.6;
  b[i].vz += b[i].wz * 0.6;
  b[i].tHas = 0;
}

fn flies(i: i32) {
  b[i].vy -= 24.0 * DT;
  b[i].y += b[i].vy * DT;
  b[i].x += (b[i].vx + b[i].wx) * DT;
  b[i].z += (b[i].vz + b[i].wz) * DT;
  if (b[i].y < 1.2) { _ = pushOutOfWalls(i); }
  b[i].pan = panAt(b[i].x);
  if (b[i].y > 0.0) { return; }
  if (!floorAt(b[i].x, b[i].z)) {
    startFall(i);
    return;
  }
  b[i].y = 0.0;
  b[i].vy = 0.0;
  b[i].vx *= 0.35;
  b[i].vz *= 0.35;
  let kind = b[i].kind;
  if (kind == K_foe || kind == K_player) { return; }
  if (b[i].thrown == 0) { return; }
  b[i].thrown = 0;
  let kg = b[i].kg;
  if (kg < 5.0) { return; }
  let harm = min(70.0, (4.0 + kg * 0.45) * select(1.0, 2.0, kind == K_corpse && b[i].twice != 0));
  for (var m = 0; m < R.nb; m++) {
    if (b[m].kind != K_foe || b[m].fall != 0) { continue; }
    let dx = b[m].x - b[i].x;
    let dz = b[m].z - b[i].z;
    let gap = len(dx, dz);
    if (gap > b[m].r + b[i].r + 0.5) { continue; }
    hurtMonster(m, harm, false, false);
    let speed = min(8.0, (kg * 7.0) / (b[m].kg + 20.0));
    b[m].vx += (dx / orOne(gap)) * speed;
    b[m].vz += (dz / orOne(gap)) * speed;
  }
}

fn slide(i: i32, tx: f32, tz: f32, grip: f32) {
  let deg = len(tx, tz);
  let rolls = select(1.0, 0.35, b[i].grip < 5.0);
  var drag = 0.0;
  if (deg > grip) {
    let pull = 13.0 * (sin(deg * RAD) - sin(grip * RAD) * 0.72);
    b[i].vx += (tx / deg) * pull * DT;
    b[i].vz += (tz / deg) * pull * DT;
    b[i].sliding = min(1.0, b[i].sliding + DT * 5.0);
    drag = 9.0 * 0.08 * rolls;
  } else {
    b[i].sliding = max(0.0, b[i].sliding - DT * 5.0);
    drag = (9.0 + (grip - deg) * 0.3) * rolls;
  }
  var speed = len(b[i].vx, b[i].vz);
  if (speed < 1e-4) {
    b[i].vx = 0.0;
    b[i].vz = 0.0;
    return;
  }
  var left = max(0.0, speed - drag * DT) / speed;
  speed *= left;
  if (speed > 13.0) { left *= 13.0 / speed; }
  b[i].vx *= left;
  b[i].vz *= left;
}

fn stands(i: i32) {
  let pan = b[i].pan;
  let tx = R.pan[pan].tx;
  let tz = R.pan[pan].tz;
  let k = cellNo(b[i].x, b[i].z);
  var cell = 0;
  var oil = 0.0;
  var water = 0.0;
  if (k >= 0) {
    cell = R.cell[k];
    oil = R.oil[k];
    water = R.water[k];
  }
  if (b[i].flies == 1) {
    b[i].vx *= 1.0 - 3.0 * DT;
    b[i].vz *= 1.0 - 3.0 * DT;
    b[i].x += (b[i].vx + b[i].wx) * DT;
    b[i].z += (b[i].vz + b[i].wz) * DT;
    _ = pushOutOfWalls(i);
    return;
  }
  if (b[i].bolted == 0) {
    var grip = b[i].grip;
    let nails = i == pi && has(HAS_nails);
    if (cell == 4 && !nails) { grip *= 0.5; }
    if (cell == 5 || (cell == 4 && nails)) { grip = grip * 1.5 + 4.0; }
    if (oil > 0.12 && !(i == pi && has(HAS_oilskin))) { grip *= 0.3; } else if (water > 0.12) { grip *= 0.65; }
    if (b[i].gripNow > 0.0) { grip = max(grip, b[i].gripNow); }
    slide(i, tx, tz, grip);
    let wind = R.gust * b[i].windage;
    if (wind > 0.0 && b[i].kg > 0.0) {
      let blow = (wind * select(26.0, 90.0, b[i].windage > 1.0)) / (b[i].kg + 12.0);
      b[i].vx += R.windX * blow * DT;
      b[i].vz += R.windZ * blow * DT;
    }
  }
  let speed = len(b[i].wx, b[i].wz);
  var pace = 1.0;
  if (speed < 1e-4) {
    b[i].wx = 0.0;
    b[i].wz = 0.0;
  } else { pace = 1.0 + ((b[i].wx * tx + b[i].wz * tz) / speed) * 0.012; }
  let leaping = i == pi && P.leaping != 0;
  let dx = b[i].wx * pace * DT;
  let dz = b[i].wz * pace * DT;
  if (leaping || floorAt(b[i].x + dx + sign(dx) * 0.22, b[i].z)) { b[i].x += dx; }
  if (leaping || floorAt(b[i].x, b[i].z + dz + sign(dz) * 0.22)) { b[i].z += dz; }
  b[i].x += b[i].vx * DT;
  b[i].z += b[i].vz * DT;
  if (pushOutOfWalls(i) && b[i].bumped > 0.0) {
    let hit = b[i].bumped;
    b[i].bumped = 0.0;
    if (b[i].kind == K_foe) { hurtMonster(i, (hit - 4.0) * 2.4, false, false); }
    else if (b[i].kind == K_barrel) { b[i].hp -= hit * 3.0; }
  }
  if (R.npan > 1) {
    let now = panAt(b[i].x);
    if (now != b[i].pan) {
      if (leaping || pansMeet(b[i].z) || R.pan[b[i].pan].lift > R.pan[now].lift) { b[i].pan = now; }
      else {
        b[i].x = select(0.02, -0.02, now == 1);
        b[i].vx = 0.0;
      }
    }
  }
  if (cell == 7 && b[i].kg > 60.0 && b[i].kind != K_corpse) {
    b[i].cracking += DT;
    if (b[i].cracking >= 0.7) {
      b[i].cracking = 0.0;
      setCell(b[i].x, b[i].z, 0);
    }
  }
  if (!(i == pi && P.dashing > 0.0) && !floorAt(b[i].x, b[i].z)) { startFall(i); }
}

fn pushOutOfWalls(i: i32) -> bool {
  var touched = false;
  let r = b[i].r * 0.85;
  let halfW = f32(R.w) * 0.5;
  let halfD = f32(R.d) * 0.5;
  let ci = i32(floor(b[i].x + halfW));
  let cj = i32(floor(b[i].z + halfD));
  for (var j = cj - 1; j <= cj + 1; j++) {
    for (var c = ci - 1; c <= ci + 1; c++) {
      if (c < 0 || j < 0 || c >= R.w || j >= R.d) { continue; }
      if (!isWall(R.cell[j * R.w + c])) { continue; }
      let x0 = f32(c) - halfW;
      let z0 = f32(j) - halfD;
      let nx = clamp(b[i].x, x0, x0 + 1.0);
      let nz = clamp(b[i].z, z0, z0 + 1.0);
      var dx = b[i].x - nx;
      var dz = b[i].z - nz;
      var gap = len(dx, dz);
      if (gap >= r) { continue; }
      if (gap < 1e-6) {
        dx = b[i].x - (x0 + 0.5);
        dz = b[i].z - (z0 + 0.5);
        gap = orOne(len(dx, dz));
        b[i].x = x0 + 0.5 + (dx / gap) * (r + 0.71);
        b[i].z = z0 + 0.5 + (dz / gap) * (r + 0.71);
      } else {
        b[i].x = nx + (dx / gap) * r;
        b[i].z = nz + (dz / gap) * r;
      }
      let into = (b[i].vx * dx + b[i].vz * dz) / gap;
      if (into < 0.0) {
        b[i].vx -= (into * dx) / gap;
        b[i].vz -= (into * dz) / gap;
        if (into < -5.0) { b[i].bumped = -into; }
      }
      touched = true;
    }
  }
  return touched;
}
