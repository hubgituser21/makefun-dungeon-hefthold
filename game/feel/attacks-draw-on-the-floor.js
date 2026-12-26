/**
 * Every monster's attack is drawn on the floor before it lands, and it lands exactly where it was drawn.
 * A warning is a shape in room coordinates: a disc, a cone from the monster, or a lane ahead of it.
 */
export function warn(m, shape) {
  m.tele = { t: 0, time: 0.6, harm: m.harm, knock: 4, ...shape };
}

export const disc = (x, z, r, more = {}) => ({ shape: 'disc', x, z, r, ...more });
export const cone = (m, ax, az, r, half, more = {}) => ({ shape: 'cone', x: m.x, z: m.z, ax, az, r, half, ...more });
export const lane = (m, ax, az, length, width, more = {}) => ({ shape: 'lane', x: m.x, z: m.z, ax, az, r: length, half: width, ...more });

/** Whether a round thing stands inside a warned shape. */
export function insideWarning(tele, x, z, r) {
  const dx = x - tele.x;
  const dz = z - tele.z;
  const gap = Math.hypot(dx, dz);
  if (tele.shape === 'disc') return gap < tele.r + r * 0.6;
  if (tele.shape === 'cone') {
    if (gap > tele.r + r * 0.6) return false;
    const turn = Math.abs(Math.atan2(tele.ax * dz - tele.az * dx, tele.ax * dx + tele.az * dz));
    return turn < tele.half + 0.12;
  }
  const along = dx * tele.ax + dz * tele.az;
  const across = Math.abs(dx * tele.az - dz * tele.ax);
  return along > -0.3 && along < tele.r + r * 0.6 && across < tele.half + r * 0.6;
}

/** Counts a warning down. Returns it on the step it strikes, else null. Cones and lanes stay on their monster. */
export function tickWarning(m, dt) {
  const tele = m.tele;
  if (!tele) return null;
  tele.t += dt;
  if (tele.shape !== 'disc') {
    tele.x = m.x;
    tele.z = m.z;
  }
  if (tele.t < tele.time) return null;
  m.tele = null;
  m.struck = 0.25;
  return tele;
}
