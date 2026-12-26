// The last part of a step: what fell lands a floor below, shelves, doors and scales are tried, rooms without chains drop.
@compute @workgroup_size(32)
fn betweenRooms(@builtin(global_invocation_id) g: vec3u) {
  if (!beginPass(g.x)) { return; }
  W.was = h;
  noticeQuiet();
  landWhatFell();
  var to = -1;
  var x = 0.0;
  var z = 0.0;
  var safe = 0.0;
  if (R.weigherFell != 0) { W.tmp = me; }
  sweep();
  if (R.weigherFell != 0) {
    R.weigherFell = 0;
    let back = nearestFloor(W.tmp.x * 0.6, W.tmp.z * 0.6);
    let last = R.floor == LAST;
    let wound = has(HAS_windlass) && W.windlassUsed == 0;
    if (!wound) {
      W.hurtHow = select(2, 3, last);
      W.tmp.hp = max(select(1.0, 0.0, last), W.tmp.hp - near(select(14.0, 24.0, last) * S.fallHarm));
    }
    if (wound || last) {
      if (wound) { W.windlassUsed = 1; }
      P.safe = select(1.2, 1.0, wound);
      W.tmp.x = back.x;
      W.tmp.z = back.y;
      W.tmp.y = 0.0;
      W.tmp.vx = 0.0;
      W.tmp.vy = 0.0;
      W.tmp.vz = 0.0;
      W.tmp.fall = 0;
      W.tmp.gone = 0;
      layWeigher();
    } else {
      let wx = R.ox + W.tmp.x;
      let wz = R.oz + W.tmp.z;
      to = roomUnder(R.floor, wx, wz);
      h = to;
      let spot = nearestFloor(wx - R.ox, wz - R.oz);
      h = W.was;
      x = spot.x;
      z = spot.y;
      safe = 1.2;
    }
  } else if (me.hp > 0.0 && me.fall == 0) {
    searchShelves();
    let d = tryDoors();
    if (d >= 0) {
      to = R.door[d].to;
      let side = R.door[d].toSide;
      h = to;
      for (var k = 0; k < R.ndoor; k++) {
        if (R.door[k].to != W.was || R.door[k].side != side) { continue; }
        x = R.door[k].x - R.door[k].nx * 1.1;
        z = R.door[k].z - R.door[k].nz * 1.1;
        break;
      }
      h = W.was;
    } else if (R.asked != 0 && R.hasLift != 0 && R.floor < LAST && len(me.x - R.liftX, me.z - R.liftZ) < 1.45) {
      if (near(kgOnLift()) >= tab[FLOORS_AT + (R.floor - 1) * 4]) {
        to = W.floors[R.floor].start;
        h = to;
        x = R.startX;
        z = R.startZ;
        h = W.was;
      }
    }
    if (to >= 0) {
      W.tmp = me;
      me.gone = 1;
      sweep();
    }
  }
  if (to >= 0) { enterRoom(to, x, z); }
  if (safe > 0.0) { P.safe = safe; }
  h = W.was;
  R.asked = 0;
}

fn noticeQuiet() {
  if (R.cleared != 0) { return; }
  for (var i = 0; i < R.nb; i++) { if (b[i].kind == K_foe && b[i].gone == 0) { return; } }
  R.cleared = 1;
  if (R.hadFoes != 0) { heal(8.0); }
}

// Takes what is gone out of the room in hand, keeping the order of the rest.
fn sweep() {
  var kept = 0;
  var mine = -1;
  for (var i = 0; i < R.nb; i++) {
    if (b[i].gone != 0) { continue; }
    if (b[i].kind == K_player) { mine = kept; }
    if (kept != i) { b[kept] = b[i]; }
    kept++;
  }
  R.nb = kept;
  pi = mine;
  W.pi = mine;
}

fn layWeigher() {
  var n = R.nb;
  if (n >= CAP_BODIES) {
    W.full = 1;
    n = CAP_BODIES - 1;
  } else { R.nb = n + 1; }
  b[n] = W.tmp;
  pi = n;
  W.pi = n;
}

fn nearestFloor(x: f32, z: f32) -> vec2f {
  var best = vec2f(0.0);
  var bestGap = 1e9;
  for (var k = 0; k < R.w * R.d; k++) {
    if (!isFloor(R.cell[k])) { continue; }
    let cx = f32(k % R.w) + 0.5 - f32(R.w) * 0.5;
    let cz = f32(k / R.w) + 0.5 - f32(R.d) * 0.5;
    let gap = len(cx - x, cz - z);
    if (gap < bestGap) {
      bestGap = gap;
      best = vec2f(cx, cz);
    }
  }
  if (bestGap < 0.75) { return vec2f(x, z); }
  return best;
}

// The room of a floor (counted from nothing) that lies under a point, or the nearest.
fn roomUnder(floorNo: i32, wx: f32, wz: f32) -> i32 {
  let home = h;
  var best = -1;
  var bestGap = 1e9;
  for (var k = 0; k < W.floors[floorNo].n; k++) {
    h = W.floors[floorNo].keys[k];
    let gap = max(0.0, abs(wx - R.ox) - f32(R.w) * 0.5) + max(0.0, abs(wz - R.oz) - f32(R.d) * 0.5);
    if (gap < bestGap) {
      bestGap = gap;
      best = h;
    }
  }
  h = home;
  return best;
}

fn landWhatFell() {
  let home = h;
  for (var i = 0; i < R.nb; i++) {
    if (b[i].fell == 0) { continue; }
    b[i].fell = 0;
    let foe = b[i].kind == K_foe;
    if (foe) {
      W.tippedOff += 1;
      if (has(HAS_toll)) { P.silver += 4.0; }
    }
    if (R.floor == LAST) {
      if (foe) { W.killed += 1; }
      continue;
    }
    let wx = R.ox + b[i].x;
    let wz = R.oz + b[i].z;
    W.tmp = b[i];
    h = roomUnder(R.floor, wx, wz);
    landBelow(wx - R.ox, wz - R.oz, foe);
    settle();
    h = home;
  }
}

fn landBelow(x: f32, z: f32, foe: bool) {
  let spot = nearestFloor(x, z);
  W.tmp.x = spot.x;
  W.tmp.z = spot.y;
  W.tmp.y = 0.0;
  W.tmp.vx = 0.0;
  W.tmp.vy = 0.0;
  W.tmp.vz = 0.0;
  W.tmp.wx = 0.0;
  W.tmp.wz = 0.0;
  W.tmp.fall = 0;
  W.tmp.gone = 0;
  W.tmp.tHas = 0;
  W.tmp.corner = 0;
  W.tmp.hasEdge = 0;
  W.tmp.hasGoal = 0;
  W.tmp.towing = 0;
  W.tmp.held = 0;
  W.tmp.pan = panAt(spot.x);
  let kg = W.tmp.kg;
  if (kg > 0.0) {
    for (var i = 0; i < R.nb; i++) {
      if (b[i].kind != K_foe || len(b[i].x - spot.x, b[i].z - spot.y) > b[i].r + W.tmp.r + 0.4) { continue; }
      hurtMonster(i, min(60.0, 6.0 + kg * 0.35), false, false);
    }
  }
  if (foe) {
    W.tmp.hp = ceil(W.tmp.hp * select(0.6, 0.3, has(HAS_plumb)) - 1e-4);
    W.tmp.angry = 1;
    W.tmp.cool = 0.6;
    R.cleared = 0;
    R.hadFoes = 1;
  }
  let n = R.nb;
  if (n >= CAP_BODIES) { W.full = 1; }
  else {
    b[n] = W.tmp;
    R.nb = n + 1;
  }
  R.waiting += 1;
  emptyTheDead();
}

fn searchShelves() {
  for (var k = 0; k < R.nshelf; k++) {
    if (R.shelf[k].found != 0) { continue; }
    let x = R.shelf[k].x;
    let z = R.shelf[k].z;
    if (len(x - me.x, z - me.z) > 1.7 || abs(heightAt(R.shelf[k].pan, x, z) - R.shelf[k].h) >= 0.34) { continue; }
    R.shelf[k].found = 1;
    W.secretsFound += 1;
    let number = R.shelf[k].number;
    if (number % 3 == 0) { P.silver += f32(8 + 2 * (number / 3)); }
    else if (number % 3 == 1) {
      P.moreVigor += 10.0;
      S.vigor += 10.0;
      heal(10.0);
    } else {
      var id = COUNTERPOISE;
      if (W.nshelfGear > 0) {
        id = W.shelfGear[0];
        W.nshelfGear -= 1;
        for (var q = 0; q < W.nshelfGear; q++) { W.shelfGear[q] = W.shelfGear[q + 1]; }
      }
      let n = push(K_gear, id, me.x - R.shelf[k].nx, me.z - R.shelf[k].nz, gearKg(id), 0.4, gearGrip(id) + 6.0);
      b[n].fresh = 0.4;
    }
    return;
  }
}

// The door the weigher goes through now, or -1. A shut one is vaulted by a dash, for vigor.
fn tryDoors() -> i32 {
  for (var d = 0; d < R.ndoor; d++) {
    let nx = R.door[d].nx;
    let nz = R.door[d].nz;
    let dx = me.x - R.door[d].x;
    let dz = me.z - R.door[d].z;
    if (dx * nx + dz * nz < -0.62 || abs(dx * nz) + abs(dz * nx) > 0.95) { continue; }
    let walking = I.mx * nx + I.mz * nz > 0.3;
    let dashing = P.dashing > 0.0 && P.dashX * nx + P.dashZ * nz > 0.49999;
    if (!walking && !dashing) { continue; }
    if (R.door[d].barred != 0) { return -1; }
    let here = abs(sillGap(d));
    let far = abs(farGap(d));
    if (here <= 0.62 * S.slack && far <= 0.62 * (S.slack + 0.35)) { return d; }
    if (!(P.dashing > 0.0)) { return -1; }
    let over = max(0.0, here - 0.62 * S.slack) + max(0.0, far - 0.62 * S.slack);
    me.hp = max(1.0, me.hp - min(30.0, near(6.0 + 10.0 * over)));
    return d;
  }
  return -1;
}

// The weigher, already lifted out of the room in hand into W.tmp, is set down in another.
fn enterRoom(to: i32, x: f32, z: f32) {
  R.nshot = 0;
  for (var i = 0; i < R.nb; i++) {
    b[i].tHas = 0;
    b[i].wx = 0.0;
    b[i].wz = 0.0;
    if (b[i].held != 0) {
      b[i].held = 0;
      P.lead = max(0.0, P.lead - b[i].heldKg);
    }
  }
  if (tab[FLOORS_AT + (R.floor - 1) * 4 + 1] != 0.0) { leanTogether(); }
  settle();
  h = to;
  statsFrom();
  P.load = S.kg * S.load;
  P.dashing = 0.0;
  P.leaping = 0;
  P.swings = 0;
  W.tmp.x = x;
  W.tmp.z = z;
  W.tmp.y = 0.0;
  W.tmp.vx = 0.0;
  W.tmp.vy = 0.0;
  W.tmp.vz = 0.0;
  W.tmp.wx = 0.0;
  W.tmp.wz = 0.0;
  W.tmp.fall = 0;
  W.tmp.gone = 0;
  W.tmp.pan = panAt(x);
  W.tmp.kg = S.kg;
  layWeigher();
  R.seen = 1;
  R.time = 0.0;
  if (R.floor != W.floor) { W.windlassUsed = 0; }
  W.here = to;
  W.floor = R.floor;
  if (R.boss != 0 && R.cleared == 0) { for (var d = 0; d < R.ndoor; d++) { R.door[d].barred = 1; } }
}

// On the last floor every room hangs from the same chain, so what lies in one leans all the others.
fn leanTogether() {
  let home = h;
  let f = R.floor - 1;
  var kg = 0.0;
  var mx = 0.0;
  var mz = 0.0;
  for (var k = 0; k < W.floors[f].n; k++) {
    h = W.floors[f].keys[k];
    var load = 0.0;
    for (var i = 0; i < R.nb; i++) { if (b[i].kind != K_player) { load += b[i].kg; } }
    kg += load;
    mx += load * f32(R.gx);
    mz += load * f32(R.gz);
  }
  for (var k = 0; k < W.floors[f].n; k++) {
    h = W.floors[f].keys[k];
    R.leanX = select(0.0, clamp((mx / max(kg, 1e-6)) * 9.0, -6.0, 6.0), kg > 0.0);
    R.leanZ = select(0.0, clamp((mz / max(kg, 1e-6)) * 9.0, -6.0, 6.0), kg > 0.0);
  }
  h = home;
}
