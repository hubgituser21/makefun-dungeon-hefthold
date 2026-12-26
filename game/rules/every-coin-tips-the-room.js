/**
 * EVERY COIN TIPS THE ROOM.
 * One function weighs everything that stands on a hanging floor and answers with its tilt.
 * The physics, the monsters' choices, the plan line and the picture all call this same function.
 *
 * A tilt is a pair of degrees: x leans the floor toward +x, z toward +z. Downhill is where it points.
 */
export const MAX_TILT = 30;
/** Kilogram-metres one whole chain can hold for each degree of lean. */
export const CHAIN_HOLD = 24;
const RAD = Math.PI / 180;

/** What a thing weighs as the floor feels it: a braced weigher weighs more, cork soles less. */
export const loadOf = (thing) => thing.load ?? thing.kg;

/** Where the chains still hold a pan: the middle of those that are not cut, and how many there are. */
export function supportOf(pan, chains) {
  let n = 0;
  let x = 0;
  let z = 0;
  for (const c of chains) {
    if (c.cut || c.pan !== pan.i) continue;
    n++;
    x += c.x + (c.reel ?? 0) * Math.sign(c.x - pan.cx);
    z += c.z + (c.reel ?? 0) * Math.sign(c.z - pan.cz);
  }
  return n === 0 ? { n, x: pan.cx, z: pan.cz } : { n, x: x / n, z: z / n };
}

/** The tilt a pan comes to rest at under these things. `hold` is how stiff the floor's chains are. */
export function tiltFromWeights(pan, chains, things, hold = 1) {
  const s = supportOf(pan, chains);
  if (s.n === 0) return { x: 0, z: 0, kg: 0, chains: 0 };
  let mx = pan.slabKg * (pan.cx - s.x);
  let mz = pan.slabKg * (pan.cz - s.z);
  let kg = 0;
  for (const t of things) {
    if (t.pan !== pan.i || t.gone || t.fall || t.y > 0.2) continue;
    const load = loadOf(t);
    if (!load) continue;
    const x = t.mirror ? 2 * pan.cx - t.x : t.x;
    const z = t.mirror ? 2 * pan.cz - t.z : t.z;
    kg += load;
    mx += load * (x - s.x);
    mz += load * (z - s.z);
  }
  const stiff = CHAIN_HOLD * s.n * hold;
  const tilt = softened(mx / stiff, mz / stiff);
  return { x: tilt.x, z: tilt.z, kg, chains: s.n };
}

/** Kilograms of difference that move a beam one metre, and how far its pans can travel. */
const BEAM_KG = 170;
export const BEAM_TRAVEL = 2.4;

/** How high the first of two pans on one beam hangs when they carry these loads. The second hangs as much lower. */
export const beamLift = (kgFirst, kgSecond) => Math.max(-BEAM_TRAVEL, Math.min(BEAM_TRAVEL, (kgSecond - kgFirst) / BEAM_KG));

/** The same weighing with one thing moved to (x, z): how monsters try a step before they take it. */
export function tiltIfMoved(pan, chains, things, thing, x, z, hold = 1) {
  const was = [thing.x, thing.z];
  thing.x = x;
  thing.z = z;
  const tilt = tiltFromWeights(pan, chains, things, hold);
  [thing.x, thing.z] = was;
  return tilt;
}

/** Leans grow freely while small and press against MAX_TILT when large. */
function softened(x, z) {
  const deg = Math.hypot(x, z);
  if (deg < 1e-6) return { x: 0, z: 0 };
  const eased = MAX_TILT * Math.tanh(deg / MAX_TILT);
  return { x: (x / deg) * eased, z: (z / deg) * eased };
}

/** How steep a pan is now, in degrees. */
export const steepness = (pan) => Math.hypot(pan.tx, pan.tz);

/** How high the floor stands at a point, in metres against the level it was built at. */
export function heightAt(pan, x, z) {
  return pan.lift - Math.tan(pan.tx * RAD) * (x - pan.cx) - Math.tan(pan.tz * RAD) * (z - pan.cz);
}
