/** What every monster's brain has in common: stepping toward a place, facing, and winding up a drawn attack. */
import { cone, warn } from '../feel/attacks-draw-on-the-floor.js';
import { floorAt } from '../sim/floor-cells.js';

export const gapTo = (m, t) => Math.hypot(t.x - m.x, t.z - m.z);

export function faceTo(m, x, z) {
  const dx = x - m.x;
  const dz = z - m.z;
  const gap = Math.hypot(dx, dz) || 1;
  m.ax = dx / gap;
  m.az = dz / gap;
}

export function standStill(m) {
  m.wx *= 0.7;
  m.wz *= 0.7;
}

/** Walks toward a point, going around holes: when the straight way has no floor it tries turning a little either way. */
export function stepToward(room, m, x, z, pace = 1) {
  const dx = x - m.x;
  const dz = z - m.z;
  const gap = Math.hypot(dx, dz);
  if (gap < 0.12) return standStill(m);
  const speed = m.speed * pace;
  const straight = Math.atan2(dz, dx);
  for (const turn of m.flies ? [0] : [0, 0.5, -0.5, 1.05, -1.05, 1.7, -1.7]) {
    const a = straight + turn * (m.leftHanded ? -1 : 1);
    const ux = Math.cos(a);
    const uz = Math.sin(a);
    if (!m.flies && !floorAt(room, m.x + ux * (m.r + 0.35), m.z + uz * (m.r + 0.35))) continue;
    m.wx += (ux * speed - m.wx) * 0.2;
    m.wz += (uz * speed - m.wz) * 0.2;
    if (!m.tele) faceTo(m, m.x + ux, m.z + uz);
    return undefined;
  }
  return standStill(m);
}

/** The plain close attack: a cone toward the weigher, drawn first. */
export function clawAt(m, p, more = {}) {
  faceTo(m, p.x, p.z);
  warn(m, cone(m, m.ax, m.az, m.r + 1.35, 0.7, { time: 0.55, ...more }));
  m.cool = 1.1 + (more.rest ?? 0);
}

/** Walks up and claws when close: the answer most brains fall back on. */
export function closeIn(room, m, p, more = {}) {
  if (gapTo(m, p) > m.r + p.r + (more.near ?? 0.75)) stepToward(room, m, p.x, p.z);
  else {
    standStill(m);
    if (m.cool <= 0) clawAt(m, p, more);
  }
}
