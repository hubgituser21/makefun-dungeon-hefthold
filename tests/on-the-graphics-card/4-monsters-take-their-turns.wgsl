// The second part of a step. A brain only says what it wants; walking, clawing, throwing and drawing are carried out once, below.
const GO_NOWHERE = 0;
const GO_STAND = 1;
const GO_STEP = 2;
const GO_CLOSE_IN = 3;
const GO_CLAW = 4;
const GO_TO_GOAL = 5;
var<private> go: i32;
var<private> gx: f32;
var<private> gz: f32;
var<private> gPace: f32;
var<private> cTime: f32;
var<private> cRest: f32;
var<private> cKnock: f32;
var<private> cNear: f32;
var<private> cReach: f32;
var<private> cHalf: f32;
var<private> turns: bool;
var<private> turnX: f32;
var<private> turnZ: f32;
var<private> lobs: i32;
var<private> lobKind: i32;
var<private> lobR: f32;
var<private> lobKg: f32;
var<private> lobTo: array<vec3f, 3>;
var<private> wantsSpot: bool;
var<private> calls: vec2i;
var<private> callPan: i32;

@compute @workgroup_size(32)
fn monstersTurn(@builtin(global_invocation_id) g: vec3u) {
  if (!beginPass(g.x)) { return; }
  let n0 = R.nb;
  for (var i = 0; i < n0; i++) {
    if (b[i].kind != K_foe || b[i].fall != 0 || b[i].gone != 0) { continue; }
    mi = i;
    acts();
  }
  emptyTheDead();
}

fn acts() {
  M.cool = max(0.0, M.cool - DT);
  if (M.bleed > 0.0) {
    M.bleed -= DT;
    if (R.tick % 40 == 0) { hurtMonster(mi, 3.0, false, false); }
  }
  if (M.kind != K_foe || M.y > 0.0) { return; }
  if (M.stun > 0.0) {
    M.stun -= DT;
    M.wx = 0.0;
    M.wz = 0.0;
    M.tHas = 0;
    return;
  }
  if (me.hp <= 0.0 || me.fall != 0) {
    M.wx = 0.0;
    M.wz = 0.0;
    return;
  }
  if (M.awake == 0) {
    if (gapMe() > 7.5 && R.time < 2.5) { return; }
    M.awake = 1;
    M.cool = max(M.cool, 0.5);
  }
  M.gripNow = 0.0;
  let slid = M.sliding > 0.6;
  go = GO_NOWHERE;
  turns = false;
  lobs = 0;
  wantsSpot = false;
  calls = vec2i(-1);
  callPan = M.pan;
  think1();
  carryOut();
  if (slid && M.boss == 0) {
    M.wx *= 0.4;
    M.wz *= 0.4;
  }
  if (M.tHas == 0) { return; }
  M.tT += DT;
  if (M.tShape != SH_disc) {
    M.tX = M.x;
    M.tZ = M.z;
  }
  if (M.tT < M.tTime) { return; }
  M.tHas = 0;
  strike();
}

fn gapTo(x: f32, z: f32) -> f32 { return len(x - M.x, z - M.z); }
fn gapMe() -> f32 { return len(me.x - M.x, me.z - M.z); }
fn face(x: f32, z: f32) {
  let dx = x - M.x;
  let dz = z - M.z;
  let gap = orOne(len(dx, dz));
  M.ax = dx / gap;
  M.az = dz / gap;
}
fn faceMe() { face(me.x, me.z); }
fn faceAfter(x: f32, z: f32) {
  turns = true;
  turnX = x;
  turnZ = z;
}
fn stand() { go = GO_STAND; }
fn stepTo(x: f32, z: f32, pace: f32) {
  go = GO_STEP;
  gx = x;
  gz = z;
  gPace = pace;
}
fn stepAway(pace: f32) { stepTo(M.x * 2.0 - me.x, M.z * 2.0 - me.z, pace); }
fn closeInNear(time: f32, rest: f32, knock: f32, near: f32) {
  go = GO_CLOSE_IN;
  cTime = time;
  cRest = rest;
  cKnock = knock;
  cNear = near;
  cReach = M.r + 1.35;
  cHalf = 0.7;
}
fn closeIn(time: f32, rest: f32, knock: f32) { closeInNear(time, rest, knock, 0.75); }
fn claw(reach: f32, half: f32, time: f32, knock: f32) {
  go = GO_CLAW;
  cTime = time;
  cRest = 0.0;
  cKnock = knock;
  cReach = reach;
  cHalf = half;
}
fn draw(shape: i32, x: f32, z: f32, r: f32, half: f32, time: f32, knock: f32, fx: i32, rush: f32, harm: f32) {
  M.tHas = 1;
  M.tShape = shape;
  M.tX = x;
  M.tZ = z;
  M.tAx = M.ax;
  M.tAz = M.az;
  M.tR = r;
  M.tHalf = half;
  M.tT = 0.0;
  M.tTime = time;
  M.tKnock = knock;
  M.tFx = fx;
  M.tRush = rush;
  M.tHarm = harm;
}
fn drawDisc(x: f32, z: f32, r: f32, time: f32, knock: f32, fx: i32, harm: f32) {
  draw(SH_disc, x, z, r, 0.0, time, knock, fx, 0.0, harm);
  M.tAx = 0.0;
  M.tAz = 0.0;
}
fn drawLane(length: f32, half: f32, time: f32, knock: f32, fx: i32, rush: f32) { draw(SH_lane, M.x, M.z, length, half, time, knock, fx, rush, M.harm); }
fn lob(kind: i32, x: f32, z: f32, air: f32, r: f32) {
  lobTo[lobs] = vec3f(x, z, air);
  lobs++;
  lobKind = kind;
  lobR = r;
  lobKg = 0.0;
}

fn carryOut() {
  if (wantsSpot) { findSpot(); }
  var q = go;
  if (q == GO_TO_GOAL) {
    q = GO_STEP;
    gx = M.goalX;
    gz = M.goalZ;
    gPace = 1.0;
  }
  var claws = q == GO_CLAW;
  if (q == GO_CLOSE_IN) {
    if (gapMe() > M.r + me.r + cNear) {
      q = GO_STEP;
      gx = me.x;
      gz = me.z;
      gPace = 1.0;
    } else {
      q = GO_STAND;
      claws = M.cool <= 0.0;
    }
  }
  if (q == GO_STEP && !steps()) { q = GO_STAND; }
  if (q == GO_STAND) {
    M.wx *= 0.7;
    M.wz *= 0.7;
  }
  if (claws) {
    faceMe();
    draw(SH_cone, M.x, M.z, cReach, cHalf, cTime, cKnock, 0, 0.0, M.harm);
    M.cool = 1.1 + cRest;
  }
  if (turns) { face(turnX, turnZ); }
  for (var k = 0; k < lobs; k++) {
    let n = R.nshot;
    if (n >= CAP_SHOTS) {
      W.full = 2;
      break;
    }
    R.nshot = n + 1;
    R.shot[n] = Shot(lobKind, M.x, M.z, lobTo[k].x, lobTo[k].y, 0.0, lobTo[k].z, lobR, M.harm, lobKg);
  }
  for (var k = 0; k < 2; k++) { if (calls[k] >= 0) { callHelp(calls[k]); } }
}

// Walks toward a point, trying a little either way when the straight way has no floor.
fn steps() -> bool {
  let dx = gx - M.x;
  let dz = gz - M.z;
  if (len(dx, dz) < 0.12) { return false; }
  let speed = M.speed * gPace;
  let straight = atan2(dz, dx);
  let flying = M.flies == 1;
  for (var k = 0; k < 7; k++) {
    if (flying && k > 0) { break; }
    var turn = 0.0;
    if (k > 4) { turn = 1.7; } else if (k > 2) { turn = 1.05; } else if (k > 0) { turn = 0.5; }
    if (k % 2 == 0) { turn = -turn; }
    let a = straight + turn * select(1.0, -1.0, M.leftHanded != 0);
    let ux = cos(a);
    let uz = sin(a);
    if (!flying && !floorAt(M.x + ux * (M.r + 0.35), M.z + uz * (M.r + 0.35))) { continue; }
    M.wx += (ux * speed - M.wx) * 0.2;
    M.wz += (uz * speed - M.wz) * 0.2;
    if (M.tHas == 0) {
      M.ax = ux;
      M.az = uz;
    }
    return true;
  }
  return false;
}

fn makeFoe(sort: i32, x: f32, z: f32) -> i32 {
  let at = FOES_AT + sort * 8;
  let boss = tab[at + 7] != 0.0;
  let tough = FLOORS_AT + (R.floor - 1) * 4;
  let cool = 0.6 + roll();
  let left = roll() < 0.5;
  let n = push(K_foe, sort, x, z, tab[at + 1], tab[at + 6], tab[at + 5]);
  b[n].speed = tab[at + 4];
  b[n].harm = tab[at + 3] * select(tab[tough + 3], 1.0, boss);
  b[n].hp = near(tab[at + 2] * select(tab[tough + 2], 1.0, boss));
  b[n].maxHp = b[n].hp;
  b[n].boss = select(0, 1, boss);
  b[n].cool = cool;
  b[n].az = 1.0;
  b[n].leftHanded = select(0, 1, left);
  b[n].flies = select(0, 1, i32(tab[at]) == BR_fly);
  return n;
}

fn callHelp(sort: i32) {
  let q = select(0, callPan, callPan < R.npan && callPan >= 0);
  for (var tries = 0; tries < 20; tries++) {
    let x = R.pan[q].cx + between(-4.0, 4.0);
    let z = R.pan[q].cz + between(-3.0, 3.0);
    if (!floorAt(x, z)) { continue; }
    let n = makeFoe(sort, x, z);
    b[n].y = 6.0;
    b[n].vy = -1.0;
    break;
  }
}

fn nearestDrop(x: f32, z: f32) -> vec2f {
  for (var reach = 0.6; reach < 12.0; reach += 0.7) {
    for (var k = 0; k < 16; k++) {
      let a = (f32(k) / 16.0) * TURN;
      let ex = x + cos(a) * reach;
      let ez = z + sin(a) * reach;
      if (!floorAt(ex, ez)) { return vec2f(ex, ez); }
    }
  }
  return vec2f(f32(R.w), 0.0);
}

// The spot of eight around a monster where its weight leans the floor most toward the weigher's nearest drop.
fn findSpot() {
  let drop = nearestDrop(me.x, me.z);
  let gap = orOne(len(drop.x - me.x, drop.y - me.z));
  let toX = (drop.x - me.x) / gap;
  let toZ = (drop.y - me.z) / gap;
  var best = vec2f(M.x, M.z);
  var bestLean = -1e9;
  for (var k = 0; k < 9; k++) {
    let a = (f32(k) / 8.0) * TURN;
    let x = select(M.x + cos(a) * 2.2, M.x, k == 8);
    let z = select(M.z + sin(a) * 2.2, M.z, k == 8);
    if (!floorAt(x, z)) { continue; }
    let tilt = weigh(M.pan, R.hold, 0.0, x, z, mi, false);
    let lean = tilt.x * toX + tilt.y * toZ;
    if (lean > bestLean) {
      bestLean = lean;
      best = vec2f(x, z);
    }
  }
  M.hasGoal = 1;
  M.goalX = best.x;
  M.goalZ = best.y;
}

// The drawn shape comes true.
fn strike() {
  let fx = M.tFx;
  if (fx == FX_rush) {
    M.vx += M.tAx * M.tRush;
    M.vz += M.tAz * M.tRush;
  } else if (fx == FX_leap) {
    M.x = M.tX;
    M.z = M.tZ;
    M.vx = 0.0;
    M.vz = 0.0;
    M.pan = panAt(M.x);
  } else if (fx == FX_bite) {
    var kept = R.hasLift != 0 && len(R.liftX - M.tX, R.liftZ - M.tZ) < 1.6;
    for (var d = 0; d < R.ndoor; d++) { if (len(R.door[d].x - M.tX, R.door[d].z - M.tZ) < 2.0) { kept = true; } }
    if (!kept) { setCell(M.tX, M.tZ, 0); }
  } else if (fx == FX_coals) { pour(2, M.tX, M.tZ, 0.8); }
  else if (fx == FX_toll) {
    for (var i = 0; i < R.nb; i++) {
      if (b[i].bolted != 0 || b[i].fall != 0 || b[i].flies == 1 || b[i].held != 0) { continue; }
      if (len(b[i].x - M.tX, b[i].z - M.tZ) < M.tR) { b[i].vy = 6.5; }
    }
  }
  if (me.y > 0.6 && fx != FX_toll) { return; }
  if (!insideWarning(mi, me.x, me.z, me.r)) { return; }
  let angry = M.angry != 0;
  _ = hurtPlayer(M.tHarm * select(1.0, 1.25, angry) * select(1.0, 0.5, angry && has(HAS_dread)), M.x, M.z, M.tKnock);
}
