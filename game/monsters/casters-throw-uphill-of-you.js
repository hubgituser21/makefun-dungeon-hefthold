/** Monsters that keep their distance and let the slope deliver what they throw. */
import { disc, warn } from '../feel/attacks-draw-on-the-floor.js';
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { floorAt } from '../sim/floor-cells.js';
import { lob } from '../sim/shots-fly-over-the-floor.js';
import { pour } from '../sim/oil-fire-and-water-run-downhill.js';
import { closeIn, faceTo, gapTo, standStill, stepToward } from './how-monsters-step-and-wind-up.js';

/** Keeps about `far` metres away. */
function keepAway(room, m, p, far) {
  const gap = gapTo(m, p);
  if (gap < far - 1) return stepToward(room, m, m.x * 2 - p.x, m.z * 2 - p.z);
  if (gap > far + 1.5) return stepToward(room, m, p.x, p.z);
  faceTo(m, p.x, p.z);
  return standStill(m);
}

/** A point uphill of the weigher, so that what is poured there runs down over them. */
export function uphillOf(room, p, metres) {
  const pan = room.pans[p.pan];
  const deg = steepness(pan);
  if (deg < 1.5) return { x: p.x, z: p.z };
  const x = p.x - (pan.tx / deg) * metres;
  const z = p.z - (pan.tz / deg) * metres;
  return floorAt(room, x, z) ? { x, z } : { x: p.x, z: p.z };
}

/** DRIP COOK: ladles oil uphill of you. */
export function spit(room, m, p) {
  keepAway(room, m, p, 5);
  if (m.cool > 0) return;
  const at = uphillOf(room, p, 1.4);
  faceTo(m, at.x, at.z);
  lob(room, m, 'oil', at.x, at.z, 0.9, { r: 0.9 });
  m.cool = 3.2;
  m.struck = 0.3;
}

/** LEAD CASTER: throws ladles of lead that set on you, ten kilograms at a time. */
export function lead(room, m, p) {
  keepAway(room, m, p, 5.5);
  if (m.cool > 0) return;
  faceTo(m, p.x, p.z);
  lob(room, m, 'lead', p.x + p.wx * 0.35, p.z + p.wz * 0.35, 0.8, { r: 0.7 });
  m.cool = 2.4;
  m.struck = 0.3;
}

/** EMBER APE: throws coals from afar when there is oil to light, and swings its pan up close. */
export function ember(room, m, p) {
  if (m.tele) return standStill(m);
  const wet = room.pools.oil.some((v) => v > 0.25);
  if (wet && m.cool <= 0 && gapTo(m, p) > 2.4) {
    const at = uphillOf(room, p, 1);
    faceTo(m, at.x, at.z);
    lob(room, m, 'ember', at.x, at.z, 0.85, { r: 0.8 });
    m.cool = 3.4;
    m.struck = 0.3;
    return undefined;
  }
  if (gapTo(m, p) < 2.2 && m.cool <= 0) {
    faceTo(m, p.x, p.z);
    warn(m, disc(m.x + m.ax, m.z + m.az, 1.7, { time: 0.7, knock: 6, fx: 'coals' }));
    m.cool = 1.8;
    return undefined;
  }
  return closeIn(room, m, p, { time: 0.6 });
}

/** SOOT BELLOWS: stands on the far side of you from the nearest edge and blows. */
export function gust(room, m, p) {
  if (m.tele) return standStill(m);
  if (!m.edge || m.cool > 1.8) m.edge = nearestDrop(room, p.x, p.z);
  const dx = p.x - m.edge.x;
  const dz = p.z - m.edge.z;
  const gap = Math.hypot(dx, dz) || 1;
  const x = p.x + (dx / gap) * 3;
  const z = p.z + (dz / gap) * 3;
  if (m.cool <= 0 && gapTo(m, p) < 5) {
    faceTo(m, p.x, p.z);
    warn(m, { shape: 'cone', x: m.x, z: m.z, ax: m.ax, az: m.az, r: 5.4, half: 0.55, time: 0.8, knock: 11, fx: 'gust' });
    m.cool = 2.8;
    return undefined;
  }
  return stepToward(room, m, floorAt(room, x, z) ? x : p.x, floorAt(room, x, z) ? z : p.z);
}

/** The nearest open drop to a point: where a push would do the most good. */
export function nearestDrop(room, x, z) {
  for (let reach = 0.6; reach < 12; reach += 0.7) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const ex = x + Math.cos(a) * reach;
      const ez = z + Math.sin(a) * reach;
      if (!floorAt(room, ex, ez)) return { x: ex, z: ez };
    }
  }
  return { x: room.w, z: 0 };
}

/** Sets coals down where an ember swing landed. */
export const dropCoals = (room, tele) => pour(room, 'fire', tele.x, tele.z, 0.8);
