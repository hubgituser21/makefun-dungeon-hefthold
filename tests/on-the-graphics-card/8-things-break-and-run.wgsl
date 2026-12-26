// The fourth part of a step: barrels burst, low walls give way, oil and water run downhill, fire spreads, chains rest.
var<private> grid: array<f32, CAP_CELLS>;

@compute @workgroup_size(32)
fn thingsBreak(@builtin(global_invocation_id) g: vec3u) {
  if (!beginPass(g.x)) { return; }
  breakThings();
  if (R.tick % 20 == 0) { strainParapets(); }
  if (R.tick % 6 == 0) {
    flow(0, 0.16);
    flow(1, 0.22);
    burn();
    scald();
    emptyTheDead();
  }
  for (var c = 0; c < R.nchain; c++) { if (R.chain[c].reel > 0.0) { R.chain[c].reel = max(0.0, R.chain[c].reel - DT * 0.25); } }
  if (R.dropping > 0.0) { R.dropping += DT; }
}

fn breakThings() {
  let n0 = R.nb;
  for (var i = 0; i < n0; i++) {
    if (b[i].gone != 0 || b[i].fall != 0) { continue; }
    let kind = b[i].kind;
    let x = b[i].x;
    let z = b[i].z;
    var silver = 0.0;
    var gear = -1;
    var tonic = false;
    if (kind == K_barrel && b[i].hp <= 0.0) {
      b[i].gone = 1;
      let pool = select(0, 1, b[i].sort == 1);
      for (var k = 0; k < 5; k++) {
        let dx = select(select(0.0, -0.9, k == 2), 0.9, k == 1);
        let dz = select(select(0.0, -0.9, k == 4), 0.9, k == 3);
        pour(pool, x + dx, z + dz, select(0.8, 1.4, k == 0));
      }
    } else if (kind == K_crate && b[i].hp <= 0.0) {
      b[i].gone = 1;
      silver = 2.0 + floor(roll() * 5.0);
      tonic = true;
    } else if (kind == K_chest && b[i].opened == 1) {
      b[i].opened = 2;
      silver = b[i].silverIn;
      gear = b[i].holds - 1;
    } else if (kind == K_brazier && b[i].tipped == 0) {
      let pan = b[i].pan;
      let deg = steepness(pan);
      if (deg > 14.0) {
        b[i].tipped = 1;
        b[i].grip = 6.0;
        b[i].bolted = 0;
        for (var k = 0; k < 3; k++) { pour(2, x + (R.pan[pan].tx / deg) * f32(k), z + (R.pan[pan].tz / deg) * f32(k), 1.0); }
      }
    }
    if (silver > 0.0) { spill(x, z, silver); }
    if (tonic) { if (roll() < 0.2) { _ = push(K_tonic, 0, x, z, 1.0, 0.25, 8.0); } }
    if (gear >= 0) { _ = push(K_gear, gear, x, z + 0.9, gearKg(gear), 0.4, gearGrip(gear)); }
  }
}

fn strainParapets() {
  for (var q = 0; q < R.npan; q++) {
    let tx = R.pan[q].tx;
    let tz = R.pan[q].tz;
    let deg = len(tx, tz);
    if (deg < 19.0) { continue; }
    var most = 190.0;
    var worst = -1;
    for (var k = 0; k < R.w * R.d; k++) {
      if (R.cell[k] != 3) { continue; }
      let x = f32(k % R.w) + 0.5 - f32(R.w) * 0.5;
      let z = f32(k / R.w) + 0.5 - f32(R.d) * 0.5;
      var kg = 0.0;
      for (var i = 0; i < R.nb; i++) {
        if (b[i].fall != 0 || b[i].pan != q || b[i].y > 0.2) { continue; }
        let dx = x - b[i].x;
        let dz = z - b[i].z;
        if (dx * dx + dz * dz > 2.4 || dx * tx + dz * tz < 0.3 * deg) { continue; }
        kg += b[i].kg;
      }
      if (kg > most) {
        most = kg;
        worst = k;
      }
    }
    if (worst >= 0) { R.cell[worst] = 1; }
  }
}

fn poolOf(pool: i32, k: i32) -> f32 {
  if (pool == 0) { return R.oil[k]; }
  return R.water[k];
}

fn flow(pool: i32, rate: f32) {
  let w1 = R.w;
  let n = w1 * R.d;
  for (var k = 0; k < n; k++) { grid[k] = 0.0; }
  for (var k = 0; k < n; k++) {
    let amount = poolOf(pool, k);
    if (amount < 0.01) { continue; }
    let i = k % w1;
    let j = k / w1;
    let pan = select(0, 1, R.npan > 1 && f32(i) >= f32(w1) * 0.5);
    let tx = R.pan[pan].tx;
    let tz = R.pan[pan].tz;
    var kept = amount;
    for (var way = 0; way < 2; way++) {
      let lean = select(tz, tx, way == 0);
      let share = min(0.45, abs(lean) * rate * 0.1);
      if (share < 0.005) { continue; }
      let step1 = i32(sign(lean));
      let ni = i + select(0, step1, way == 0);
      let nj = j + select(step1, 0, way == 0);
      var cell = 0;
      if (ni >= 0 && nj >= 0 && ni < w1 && nj < R.d) { cell = R.cell[nj * w1 + ni]; }
      if (isWall(cell)) { continue; }
      kept -= amount * share;
      if (cell != 0) { grid[nj * w1 + ni] += amount * share; }
    }
    grid[k] += kept * 0.998;
  }
  for (var k = 0; k < n; k++) { if (pool == 0) { R.oil[k] = grid[k]; } else { R.water[k] = grid[k]; } }
}

fn burn() {
  let n = R.w * R.d;
  var any = false;
  for (var k = 0; k < n; k++) {
    grid[k] = R.fire[k];
    any = any || grid[k] != 0.0;
  }
  if (!any) { return; }
  for (var k = 0; k < n; k++) {
    let fire = R.fire[k];
    if (fire <= 0.02) {
      grid[k] = 0.0;
      continue;
    }
    if (R.water[k] > 0.15) {
      grid[k] = 0.0;
      R.water[k] *= 0.7;
      continue;
    }
    if (R.oil[k] > 0.05) {
      R.oil[k] = max(0.0, R.oil[k] - 0.05);
      grid[k] = min(1.0, fire + 0.15);
    } else { grid[k] = fire - 0.07; }
    for (var way = 0; way < 4; way++) {
      let o = k + select(select(-R.w, R.w, way == 3), select(-1, 1, way == 1), way < 2);
      if (o < 0 || o >= n) { continue; }
      if (R.oil[o] > 0.08 && grid[o] < 0.3) { grid[o] = 0.4; }
    }
  }
  for (var k = 0; k < n; k++) { R.fire[k] = grid[k]; }
}

fn scald() {
  for (var i = 0; i < R.nb; i++) {
    let kind = b[i].kind;
    if (b[i].fall != 0 || b[i].y > 0.3 || (kind != K_foe && kind != K_player && kind != K_barrel)) { continue; }
    let k = cellNo(b[i].x, b[i].z);
    if (k < 0) { continue; }
    if (R.fire[k] < 0.2) { continue; }
    if (kind == K_barrel) {
      b[i].hp = 0.0;
      continue;
    }
    if ((kind == K_foe && b[i].sort == FT_censerape) || (kind == K_player && has(HAS_oilskin))) { continue; }
    b[i].heat += DT * 6.0;
    if (b[i].heat <= 0.4) { continue; }
    b[i].heat = 0.0;
    if (kind == K_foe) { hurtMonster(i, 6.0, false, false); } else { _ = hurtPlayer(5.0, 0.0, 0.0, 0.0); }
  }
}
