// After a step: a room without chains becomes a room of the floor below, bosses' doors open, and the run is counted.
@compute @workgroup_size(32)
fn runsEnd(@builtin(global_invocation_id) g: vec3u) {
  if (!beginPass(g.x)) { return; }
  h = W.was;
  if (R.dropping > 1.4 && R.floor < LAST) { dropRoom(); }
  if (R.boss != 0 && R.cleared != 0) {
    for (var d = 0; d < R.ndoor; d++) { R.door[d].barred = 0; }
    if (R.floor == LAST) { W.won = 1; }
  }
  W.steps += 1;
  W.since += 1;
  if (W.hurtHow > 9 || W.hurtHow == 0) {} else {
    W.hurtRoom = W.here;
    W.hurtHow += 10;
  }
  if (W.here != W.was) {
    if (W.nstay < CAP_STAYS) {
      W.stay[W.nstay] = W.since;
      W.nstay += 1;
    }
    W.since = 0;
    if (W.leaves != 0) { W.done = 5; }
  }
  h = W.here;
  if (W.since > 60 * 240) { W.done = 4; }
  if (me.hp <= 0.0) { W.done = 2; }
  if (W.won != 0) { W.done = 1; }
  if (W.done == 0 && W.steps >= W.limit) { W.done = 3; }
}

fn dropRoom() {
  let it = h;
  let f = R.floor - 1;
  var kept = 0;
  for (var k = 0; k < W.floors[f].n; k++) {
    h = W.floors[f].keys[k];
    if (h == it) { continue; }
    W.floors[f].keys[kept] = h;
    kept++;
    var left = 0;
    for (var d = 0; d < R.ndoor; d++) {
      if (R.door[d].to == it) { continue; }
      R.door[left] = R.door[d];
      left++;
    }
    R.ndoor = left;
  }
  W.floors[f].n = kept;
  h = it;
  let place = placeFor(f + 1, R.gx, R.gz);
  h = it;
  for (var c = 0; c < R.nchain; c++) {
    R.chain[c].cut = select(0, 1, c % 4 == 1 || c % 4 == 2);
    R.chain[c].hp = select(90.0, 0.0, R.chain[c].cut != 0);
  }
  R.dropping = 0.0;
  R.floor += 1;
  R.gx = place.x;
  R.gz = place.y;
  R.ox = f32(place.x) * PITCH_X;
  R.oz = f32(place.y) * PITCH_Z;
  R.ndoor = 0;
  var found = 0;
  for (var k = 0; k < R.nshelf; k++) {
    if (R.shelf[k].found == 0) { continue; }
    R.shelf[found] = R.shelf[k];
    found++;
  }
  R.nshelf = found;
  settle();
  let n = W.floors[f + 1].n;
  for (var k = 0; k < n; k++) {
    let next = W.floors[f + 1].keys[k];
    h = next;
    let dx = R.gx - place.x;
    let dz = R.gz - place.y;
    if (abs(dx) + abs(dz) != 1) { continue; }
    var side = 0;
    if (dz == 1) { side = 1; } else if (dx == 1) { side = 2; } else if (dx == -1) { side = 3; }
    for (var end = 0; end < 2; end++) {
      h = select(next, it, end == 0);
      let mine = select(side ^ 1, side, end == 0);
      addDoor(mine, select(it, next, end == 0));
    }
  }
  W.floors[f + 1].keys[n] = it;
  W.floors[f + 1].n = n + 1;
  W.fallenRooms += 1;
  if (W.here == it) {
    h = it;
    W.floor = R.floor;
    me.hp = max(1.0, me.hp - 10.0);
    P.safe = 1.0;
  }
  h = it;
}

fn placeFor(f: i32, gx: i32, gz: i32) -> vec2i {
  var best = vec2i(gx, gz);
  var bestGap = 1000;
  for (var x = gx - 3; x <= gx + 3; x++) {
    for (var z = gz - 3; z <= gz + 3; z++) {
      var taken = false;
      var touches = false;
      for (var k = 0; k < W.floors[f].n; k++) {
        h = W.floors[f].keys[k];
        let far = abs(R.gx - x) + abs(R.gz - z);
        taken = taken || far == 0;
        touches = touches || far == 1;
      }
      if (taken) { continue; }
      let gap = abs(x - gx) + abs(z - gz) + select(20, 0, touches);
      if (gap < bestGap) {
        bestGap = gap;
        best = vec2i(x, z);
      }
    }
  }
  return best;
}

fn openCell(i: i32, j: i32) {
  if (i < 0 || j < 0 || i >= R.w || j >= R.d) { return; }
  let k = j * R.w + i;
  if (R.cell[k] == 0 || isWall(R.cell[k])) { R.cell[k] = 1; }
}

// Joins the room in hand to another by the middle of one side.
fn addDoor(side: i32, other: i32) {
  let nx = select(select(0, -1, side == 3), 1, side == 2);
  let nz = select(select(0, -1, side == 0), 1, side == 1);
  let across = select(R.d / 2, R.w / 2, nx == 0);
  let length = select(R.w, R.d, nx == 0);
  for (var k = 0; k < length; k++) {
    let deep = select(k, length - 1 - k, nx + nz > 0);
    let i = select(deep, across, nx == 0);
    let j = select(across, deep, nx == 0);
    if (R.cell[j * R.w + i] == 0) { continue; }
    let x = f32(i) + 0.5 - f32(R.w) * 0.5 + f32(nx) * 0.5;
    let z = f32(j) + 0.5 - f32(R.d) * 0.5 + f32(nz) * 0.5;
    openCell(i, j);
    openCell(i - nx, j - nz);
    let pan = panAt(x);
    let d = R.ndoor;
    R.ndoor = d + 1;
    R.door[d] = Door(x, z, f32(nx), f32(nz), heightWith(105.0, x, z, pan, true), pan, other, side, side ^ 1, 0);
    return;
  }
}

// Writes down how each run stands, for the page to read.
@compute @workgroup_size(32)
fn tell(@builtin(global_invocation_id) g: vec3u) {
  w = g.x;
  if (w >= arrayLength(&worlds)) { return; }
  let at = i32(w) * (12 + CAP_STAYS);
  told[at] = W.done;
  told[at + 1] = W.floor;
  told[at + 2] = W.steps;
  told[at + 3] = W.killed;
  told[at + 4] = W.tippedOff;
  told[at + 5] = W.secretsFound;
  told[at + 6] = W.fallenRooms;
  told[at + 7] = W.hurtHow % 10;
  told[at + 8] = W.hurtRoom;
  told[at + 9] = W.here;
  told[at + 10] = W.full;
  told[at + 11] = W.nstay;
  for (var k = 0; k < CAP_STAYS; k++) { told[at + 12 + k] = W.stay[k]; }
}
