/** Monsters the tilt cannot touch, and the wind can. */
import { lane, warn } from '../feel/attacks-draw-on-the-floor.js';
import { floorAt } from '../sim/floor-cells.js';
import { closeIn, faceTo, gapTo, standStill, stepToward } from './how-monsters-step-and-wind-up.js';

/** KITELET: circles out over the abyss where nothing reaches it, then swoops across you. */
export function fly(room, m, p, dt) {
  m.flies = true;
  if (m.tele) return standStill(m);
  m.orbit = (m.orbit ?? m.turn) + dt * 0.9;
  if (m.cool <= 0 && gapTo(m, p) < 5) {
    faceTo(m, p.x, p.z);
    warn(m, lane(m, m.ax, m.az, 5.5, 0.4, { time: 0.6, fx: 'rush', rush: 9 }));
    m.cool = 2.6;
    return undefined;
  }
  const reach = m.cool > 1.2 ? 4.6 : 3.4;
  return stepToward(room, m, p.x + Math.cos(m.orbit) * reach, p.z + Math.sin(m.orbit) * reach, 1);
}

/** SAIL WRAITH: spreads out when the wind blows and rides it straight through you, over an edge if it must. */
export function sail(room, m, p) {
  if (m.tele) return standStill(m);
  m.windage = room.gust > 0 ? 2.2 : 1;
  if (room.gust > 0 && gapTo(m, p) > 1.6) {
    const x = p.x - room.windX * 3;
    const z = p.z - room.windZ * 3;
    return stepToward(room, m, floorAt(room, x, z) ? x : p.x, floorAt(room, x, z) ? z : p.z, 1.3);
  }
  return closeIn(room, m, p, { time: 0.45, knock: 5 });
}
