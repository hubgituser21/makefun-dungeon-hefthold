/**
 * HITS LAND WHERE AIMED.
 * The steelyard's blow is one wedge on the floor from the weigher toward the cursor. The wedge drawn is the wedge hit.
 * Turning the wheel slides the bob along the beam: out at the tip it is long and quick, in at the root short,
 * slow and heavy enough to send a monster down the slope.
 */
export const STOPS = [
  { name: 'TIP', reach: 3.7, half: 0.36, harm: 8, time: 0.28, knock: 230 },
  { name: 'LONG', reach: 3.2, half: 0.5, harm: 11, time: 0.36, knock: 420 },
  { name: 'EVEN', reach: 2.8, half: 0.72, harm: 16, time: 0.46, knock: 760 },
  { name: 'SHORT', reach: 2.45, half: 0.95, harm: 23, time: 0.62, knock: 1300 },
  { name: 'ROOT', reach: 2.2, half: 1.25, harm: 34, time: 0.84, knock: 2200 },
];
/** The part of a swing before the blow lands. */
export const LANDS_AT = 0.5;

/** The wedge a swing covers with this gear. */
export function wedgeOf(stop, stats) {
  const s = STOPS[stop];
  return { reach: Math.max(1.5, s.reach + stats.reach), half: s.half };
}

/** Whether a round thing at (x, z) is inside the wedge from (px, pz) along (ax, az). */
export function inWedge(px, pz, ax, az, wedge, x, z, r) {
  const dx = x - px;
  const dz = z - pz;
  const gap = Math.hypot(dx, dz);
  if (gap - r > wedge.reach) return false;
  if (gap < r + 0.35) return true;
  const turn = Math.abs(Math.atan2(ax * dz - az * dx, ax * dx + az * dz));
  return turn <= wedge.half + Math.asin(Math.min(1, r / gap));
}

/** Seconds a swing takes with this gear at this stop. */
export function swingTime(stop, stats) {
  const quick = stats.feather && stop < 2 ? 0.6 : 1;
  return STOPS[stop].time * stats.swing * quick;
}

/** The harm of one blow before armour: gear, the slope underfoot, silver carried and the run of hits all count. */
export function blowHarm(stop, stats, tiltDeg, downhill, run) {
  let harm = STOPS[stop].harm + stats.flat;
  harm *= stats.harm;
  harm *= 1 + (stats.steep ?? 0) * tiltDeg;
  if (downhill > 0) harm *= 1 + Math.min(0.3, tiltDeg * 0.015) * downhill;
  if (stats.ratchet) harm *= 1 + Math.min(10, run) * 0.1;
  if (stats.anvil && stop === 4) harm *= 1.6;
  return harm;
}

/** The speed a blow sends something off at: heavy things barely move, light ones fly. */
export const knockSpeed = (stop, stats, kg) => Math.min(12, (STOPS[stop].knock * stats.knock * (stats.anvil && stop > 2 ? 1.35 : 1)) / (kg + 25));
