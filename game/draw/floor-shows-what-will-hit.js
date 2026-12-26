/** Paints the floor: attacks before they land, the wedge a swing covers, where a throw comes down, oil, water and fire. */
import { wedgeOf } from '../feel/hits-land-where-aimed.js';
import { landingSpot } from '../sim/weights-thrown-and-picked-up.js';
import { onFloor } from './where-things-stand.js';

const WARN = [2.2, 0.32, 0.1];
const REACH = [0, 0.3, 0.29];
const RIM = [0.75, 2.1, 1.9, 0.95];

export function paintFloor(picture, room, matrices, p, aim, time) {
  paintPools(picture, room, matrices, time);
  for (const b of room.bodies) if (b.tele && !b.fall) paintWarning(picture, room, matrices, b.tele);
  if (!p || p.fall || p.hp <= 0) return;
  if (!p.hoist) paintWedge(picture, room, matrices, p);
  if (aim?.throwing) paintLanding(picture, room, matrices, landingSpot(p, aim.x, aim.z), time);
}

const lifter = (room, matrices) => (x, z, y = 0.05) => {
  const pan = room.pans[room.pans.length > 1 && x > 0 ? 1 : 0];
  return onFloor(room, pan, matrices[pan.i], x, y, z).slice(0, 3);
};

function fan(picture, at, cx, cz, r, from, to, inner, colour, edge) {
  const n = Math.max(5, Math.ceil((Math.abs(to - from) * r) / 0.35));
  for (let k = 0; k < n; k++) {
    const a = from + ((to - from) * k) / n;
    const b = from + ((to - from) * (k + 1)) / n;
    const spot = (ang, dist) => at(cx + Math.cos(ang) * dist, cz + Math.sin(ang) * dist);
    const p0 = inner > 0 ? spot(a, inner) : at(cx, cz);
    const p1 = inner > 0 ? spot(b, inner) : p0;
    picture.marks.tri(p0, spot(a, r), spot(b, r), colour);
    if (inner > 0) picture.marks.tri(p0, spot(b, r), p1, colour);
    if (!edge) continue;
    picture.marks.tri(spot(a, r - 0.09), spot(a, r), spot(b, r), edge);
    picture.marks.tri(spot(a, r - 0.09), spot(b, r), spot(b, r - 0.09), edge);
  }
}

function strip(picture, at, x0, z0, x1, z1, half, colour) {
  const long = Math.hypot(x1 - x0, z1 - z0) || 1;
  const nx = (-(z1 - z0) / long) * half;
  const nz = ((x1 - x0) / long) * half;
  const a = at(x0 + nx, z0 + nz);
  const b = at(x0 - nx, z0 - nz);
  const c = at(x1 - nx, z1 - nz);
  const d = at(x1 + nx, z1 + nz);
  picture.marks.tri(a, b, c, colour);
  picture.marks.tri(a, c, d, colour);
}

function paintWarning(picture, room, matrices, tele) {
  const at = lifter(room, matrices);
  const k = Math.min(1, tele.t / tele.time);
  const fill = [...WARN, 0.16 + k * 0.12];
  const hot = [...WARN, 0.42 + k * 0.3];
  const line = [2.6, 0.7, 0.3, 0.95];
  if (tele.shape === 'disc') {
    fan(picture, at, tele.x, tele.z, tele.r, 0, Math.PI * 2, 0, fill, line);
    fan(picture, at, tele.x, tele.z, tele.r * k, 0, Math.PI * 2, 0, hot, null);
    return;
  }
  const a = Math.atan2(tele.az, tele.ax);
  if (tele.shape === 'cone') {
    fan(picture, at, tele.x, tele.z, tele.r, a - tele.half, a + tele.half, 0, fill, line);
    fan(picture, at, tele.x, tele.z, tele.r * k, a - tele.half, a + tele.half, 0, hot, null);
    for (const side of [-tele.half, tele.half]) strip(picture, at, tele.x, tele.z, tele.x + Math.cos(a + side) * tele.r, tele.z + Math.sin(a + side) * tele.r, 0.04, line);
    return;
  }
  strip(picture, at, tele.x, tele.z, tele.x + tele.ax * tele.r, tele.z + tele.az * tele.r, tele.half, fill);
  strip(picture, at, tele.x, tele.z, tele.x + tele.ax * tele.r * k, tele.z + tele.az * tele.r * k, tele.half, hot);
  for (const s of [-1, 1]) {
    const ox = -tele.az * tele.half * s;
    const oz = tele.ax * tele.half * s;
    strip(picture, at, tele.x + ox, tele.z + oz, tele.x + ox + tele.ax * tele.r, tele.z + oz + tele.az * tele.r, 0.045, line);
  }
}

/** The weigher's own reach: faint while aiming, bright on the step the blow lands. */
function paintWedge(picture, room, matrices, p) {
  const at = lifter(room, matrices);
  const s = p.swing;
  const wedge = wedgeOf(s ? s.stop : p.stop, p.stats);
  const a = Math.atan2(s ? s.az : p.az, s ? s.ax : p.ax);
  if (!s) {
    fan(picture, at, p.x, p.z, wedge.reach, a - wedge.half, a + wedge.half, wedge.reach - 0.2, [...REACH, 0.6], null);
    return;
  }
  const t = s.t / s.time;
  if (!s.landed) {
    const from = a - s.side * wedge.half;
    fan(picture, at, p.x, p.z, wedge.reach, from, from + s.side * wedge.half * 2 * Math.min(1, t * 2), 0.5, [...REACH, 0.34], [...REACH, 0.8]);
  } else {
    const left = Math.max(0, Math.min(1, 1.25 - (t - 0.5) * 2.5));
    fan(picture, at, p.x, p.z, wedge.reach, a - wedge.half, a + wedge.half, 0.5, [0, 0.3, 0.29, 0.86 * left], [RIM[0], RIM[1], RIM[2], RIM[3] * left]);
    for (const side of [-wedge.half, wedge.half]) strip(picture, at, p.x + Math.cos(a + side) * 0.5, p.z + Math.sin(a + side) * 0.5, p.x + Math.cos(a + side) * wedge.reach, p.z + Math.sin(a + side) * wedge.reach, 0.05, [RIM[0], RIM[1], RIM[2], RIM[3] * left]);
  }
}

function paintLanding(picture, room, matrices, spot, time) {
  const at = lifter(room, matrices);
  const r = 0.55 + Math.sin(time * 6) * 0.05;
  fan(picture, at, spot.x, spot.z, r, 0, Math.PI * 2, r - 0.13, [0.5, 2, 1.7, 0.8], null);
  fan(picture, at, spot.x, spot.z, 0.14, 0, Math.PI * 2, 0, [0.5, 2, 1.7, 0.8], null);
}

function paintPools(picture, room, matrices, time) {
  const at = lifter(room, matrices);
  const { oil, water, fire } = room.pools;
  for (let k = 0; k < oil.length; k++) {
    if (oil[k] < 0.05 && water[k] < 0.05 && fire[k] < 0.05) continue;
    const i = k % room.w;
    const x = i + 0.5 - room.w / 2;
    const z = (k - i) / room.w + 0.5 - room.d / 2;
    const spot = (r, colour, y) => picture.marks.spot(at(x - r, z - r, y), at(x + r, z - r, y), at(x + r, z + r, y), at(x - r, z + r, y), colour);
    if (oil[k] > 0.05) spot(0.95, [0.07, 0.035, 0.015, Math.min(0.86, 0.3 + oil[k])], 0.045);
    if (water[k] > 0.05) spot(0.95, [0.05, 0.4, 0.46, Math.min(0.66, 0.2 + water[k] * 0.6)], 0.05);
    if (fire[k] > 0.05) {
      spot(1.05, [2.6, 0.75, 0.12, -Math.min(0.8, fire[k])], 0.06);
      picture.sparks.flame(at(x, z, 0.1), fire[k], time + k);
    }
  }
}
