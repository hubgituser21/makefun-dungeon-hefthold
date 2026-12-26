// Shared by every pass: which world this is, its dice, its floor cells, and the one rule that weighs a floor.
// Short names are widened before compiling: W. the world, R. the room in hand, P. the weigher, S. its numbers,
// N. the autopilot, I. its input, b[i] a thing in the room in hand, me. the weigher as a thing, M. the monster in hand.
@group(0) @binding(0) var<storage, read_write> worlds: array<World>;
@group(0) @binding(1) var<storage, read> tab: array<f32>;
@group(0) @binding(2) var<storage, read_write> told: array<i32>;

const DT: f32 = 1.0 / 60.0;
const RAD: f32 = 0.017453292519943295;
const TURN: f32 = 6.283185307179586;
var<private> w: u32;
var<private> h: i32;
var<private> pi: i32;
var<private> mi: i32;

fn beginPass(at: u32) -> bool {
  w = at;
  if (w >= arrayLength(&worlds)) { return false; }
  if (W.on == 0 || W.done != 0) { return false; }
  h = W.here;
  pi = W.pi;
  return true;
}

fn len(x: f32, z: f32) -> f32 { return sqrt(x * x + z * z); }
fn orOne(v: f32) -> f32 { return select(v, 1.0, v == 0.0); }
fn near(v: f32) -> f32 { return floor(v + 0.5); }
fn has(flag: i32) -> bool { return (P.flags & flag) != 0; }

fn mixed(dice: u32) -> f32 {
  var t = (dice ^ (dice >> 15u)) * (1u | dice);
  t = (t + (t ^ (t >> 7u)) * (61u | t)) ^ t;
  return min(f32(t ^ (t >> 14u)) / 4294967296.0, 0.99999994);
}
fn roll() -> f32 {
  R.dice = R.dice + 0x6d2b79f5u;
  return mixed(R.dice);
}
fn between(lo: f32, hi: f32) -> f32 { return lo + (hi - lo) * roll(); }

fn cellNo(x: f32, z: f32) -> i32 {
  let i = i32(floor(x + f32(R.w) * 0.5));
  let j = i32(floor(z + f32(R.d) * 0.5));
  if (i < 0 || j < 0 || i >= R.w || j >= R.d) { return -1; }
  return j * R.w + i;
}
fn cellAt(x: f32, z: f32) -> i32 {
  let k = cellNo(x, z);
  if (k < 0) { return 0; }
  return R.cell[k];
}
fn isWall(cell: i32) -> bool { return cell == 2 || cell == 3; }
fn isFloor(cell: i32) -> bool { return cell == 1 || cell > 3; }
fn floorAt(x: f32, z: f32) -> bool { return isFloor(cellAt(x, z)); }
fn setCell(x: f32, z: f32, cell: i32) {
  let k = cellNo(x, z);
  if (k >= 0) { R.cell[k] = cell; }
}
fn panAt(x: f32) -> i32 { return select(0, 1, R.npan > 1 && x > 0.0); }
fn steepness(pan: i32) -> f32 { return len(R.pan[pan].tx, R.pan[pan].tz); }

fn heightOf(pan: i32, tx: f32, tz: f32, lift: f32, x: f32, z: f32) -> f32 {
  return lift - tan(tx * RAD) * (x - R.pan[pan].cx) - tan(tz * RAD) * (z - R.pan[pan].cz);
}
fn heightAt(pan: i32, x: f32, z: f32) -> f32 { return heightOf(pan, R.pan[pan].tx, R.pan[pan].tz, R.pan[pan].lift, x, z); }
fn pansMeet(z: f32) -> bool { return abs(heightAt(0, -0.5, z) - heightAt(1, 0.5, z)) < 1.1; }

// The tilt a pan comes to rest at: x, z, kilograms. One thing may be moved to (ex, ez), or a weigher of exKg added there.
fn weigh(pan: i32, hold: f32, exKg: f32, ex: f32, ez: f32, moved: i32, noFoes: bool) -> vec3f {
  let cx = R.pan[pan].cx;
  let cz = R.pan[pan].cz;
  var n = 0.0;
  var sx = 0.0;
  var sz = 0.0;
  for (var c = 0; c < R.nchain; c++) {
    if (R.chain[c].cut != 0 || R.chain[c].pan != pan) { continue; }
    n += 1.0;
    let reel = R.chain[c].reel;
    sx += R.chain[c].x + reel * sign(R.chain[c].x - cx);
    sz += R.chain[c].z + reel * sign(R.chain[c].z - cz);
  }
  if (n == 0.0) { return vec3f(0.0); }
  sx /= n;
  sz /= n;
  var mx = R.pan[pan].slabKg * (cx - sx);
  var mz = R.pan[pan].slabKg * (cz - sz);
  var kg = 0.0;
  for (var i = 0; i < R.nb; i++) {
    if (b[i].pan != pan || b[i].gone != 0 || b[i].fall != 0 || b[i].y > 0.2) { continue; }
    if (noFoes && b[i].kind == K_foe) { continue; }
    var load = b[i].kg;
    var x = b[i].x;
    var z = b[i].z;
    if (i == moved) {
      x = ex;
      z = ez;
    }
    if (b[i].kind == K_player) {
      load = P.load;
      if (P.mirror != 0) {
        x = 2.0 * cx - x;
        z = 2.0 * cz - z;
      }
    }
    kg += load;
    mx += load * (x - sx);
    mz += load * (z - sz);
  }
  if (moved < 0 && exKg > 0.0) {
    kg += exKg;
    mx += exKg * (ex - sx);
    mz += exKg * (ez - sz);
  }
  let stiff = 24.0 * n * hold;
  let x = mx / stiff;
  let z = mz / stiff;
  let deg = len(x, z);
  if (deg < 1e-6) { return vec3f(0.0, 0.0, kg); }
  let eased = 30.0 * tanh(min(deg / 30.0, 20.0)) / deg;
  return vec3f(x * eased, z * eased, kg);
}

fn beamLift(first: f32, second: f32) -> f32 { return clamp((second - first) / 170.0, -2.4, 2.4); }

// Puts the room in hand at rest at once.
fn settle() {
  for (var q = 0; q < R.npan; q++) {
    let rest = weigh(q, R.hold, 0.0, 0.0, 0.0, -1, false);
    R.pan[q].kg = rest.z;
    R.pan[q].tx = rest.x + R.leanX;
    R.pan[q].tz = rest.y + R.leanZ;
    R.pan[q].vx = 0.0;
    R.pan[q].vz = 0.0;
    R.pan[q].vl = 0.0;
  }
  if (R.npan == 2) {
    let want = beamLift(R.pan[0].kg, R.pan[1].kg);
    R.pan[0].lift = want;
    R.pan[1].lift = -want;
  }
}

// How high an edge of the room in hand will hang once somebody of this weight stands at it.
fn heightWith(kg: f32, x: f32, z: f32, pan: i32, noFoes: bool) -> f32 {
  var tilt = vec3f(0.0);
  var kgs = vec2f(0.0);
  for (var q = 0; q < R.npan; q++) {
    let t = weigh(q, R.hold, select(0.0, kg, q == pan), x * 0.93, z * 0.93, -1, noFoes);
    kgs[q] = t.z;
    if (q == pan) { tilt = t; }
  }
  var lift = 0.0;
  if (R.npan == 2) { lift = select(-1.0, 1.0, pan == 0) * beamLift(kgs.x, kgs.y); }
  return heightOf(pan, tilt.x + R.leanX, tilt.y + R.leanZ, lift, x, z);
}

fn sillGap(d: i32) -> f32 { return R.door[d].bridge - heightAt(R.door[d].pan, R.door[d].x, R.door[d].z); }

// How far the other end of a bridge will be from its sill when the weigher arrives; nothing if nobody has been there.
fn farGap(d: i32) -> f32 {
  let home = h;
  let side = R.door[d].toSide;
  let to = R.door[d].to;
  h = to;
  var gap = 0.0;
  if (R.seen != 0) {
    for (var k = 0; k < R.ndoor; k++) {
      if (R.door[k].to != home || R.door[k].side != side) { continue; }
      gap = R.door[k].bridge - heightWith(P.load, R.door[k].x, R.door[k].z, R.door[k].pan, false);
      break;
    }
  }
  h = home;
  return gap;
}

fn pourInto(pool: i32, k: i32, amount: f32) {
  if (k < 0) { return; }
  if (pool == 0) { R.oil[k] = min(1.5, R.oil[k] + amount); }
  else if (pool == 1) { R.water[k] = min(1.5, R.water[k] + amount); }
  else { R.fire[k] = min(1.5, R.fire[k] + amount); }
}
fn pour(pool: i32, x: f32, z: f32, amount: f32) { pourInto(pool, cellNo(x, z), amount); }

fn kgOnLift() -> f32 {
  var kg = 0.0;
  if (R.hasLift == 0) { return kg; }
  for (var i = 0; i < R.nb; i++) {
    if (b[i].kind == K_foe || b[i].fall != 0 || len(b[i].x - R.liftX, b[i].z - R.liftZ) > 1.45) { continue; }
    kg += b[i].kg;
  }
  return kg;
}

// Whether a round thing stands inside the warning a monster has drawn.
fn insideWarning(m: i32, x: f32, z: f32, r: f32) -> bool {
  let dx = x - b[m].tX;
  let dz = z - b[m].tZ;
  let gap = len(dx, dz);
  let shape = b[m].tShape;
  if (shape == SH_disc) { return gap < b[m].tR + r * 0.6; }
  let along = dx * b[m].tAx + dz * b[m].tAz;
  let cross = b[m].tAx * dz - b[m].tAz * dx;
  if (shape == SH_cone) {
    if (gap > b[m].tR + r * 0.6) { return false; }
    return abs(atan2(cross, along)) < b[m].tHalf + 0.12;
  }
  return along > -0.3 && along < b[m].tR + r * 0.6 && abs(cross) < b[m].tHalf + r * 0.6;
}

const REACHES = array<f32, 5>(3.7, 3.2, 2.8, 2.45, 2.2);
fn reachOf(at: i32) -> f32 { return max(1.5, REACHES[at] + S.reach); }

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
