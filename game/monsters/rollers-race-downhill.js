/** Monsters that use the slope as a run-up, and pay for it when the slope ends in an edge. */
import { lane, warn } from '../feel/attacks-draw-on-the-floor.js';
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { hurtPlayer } from '../sim/harm-and-death.js';
import { faceTo, gapTo, standStill, stepToward } from './how-monsters-step-and-wind-up.js';

/** KEG BOAR: tucks in and rolls. On a slope it needs no legs; running into it at speed hurts. */
export function roll(room, m, p) {
  const speed = Math.hypot(m.vx, m.vz);
  m.spin += speed * 0.03;
  if (speed > 3 && gapTo(m, p) < m.r + p.r + 0.25) hurtPlayer(room, p, m.harm * Math.min(1.6, speed / 5), m, 5);
  if (m.tele) return standStill(m);
  if (m.cool <= 0 && gapTo(m, p) < 6) {
    faceTo(m, p.x, p.z);
    warn(m, lane(m, m.ax, m.az, 5.2, 0.55, { time: 0.7, fx: 'rush', rush: 9 }));
    m.cool = 2.4;
    return undefined;
  }
  return stepToward(room, m, p.x, p.z, 0.8);
}

/** GUTTER RAM: lines up from the high side, then charges. The steeper the floor the less it can stop. */
export function ram(room, m, p) {
  if (m.tele) return standStill(m);
  const pan = room.pans[m.pan];
  const deg = steepness(pan);
  if (m.cool <= 0 && gapTo(m, p) < 7.5 && gapTo(m, p) > 1.4) {
    faceTo(m, p.x, p.z);
    warn(m, lane(m, m.ax, m.az, 6.5, 0.7, { time: 0.8, fx: 'rush', rush: 10 + deg * 0.12 }));
    m.cool = 3;
    return undefined;
  }
  const upX = deg > 2 ? -pan.tx / deg : -m.ax;
  const upZ = deg > 2 ? -pan.tz / deg : -m.az;
  return stepToward(room, m, p.x + upX * 4.5, p.z + upZ * 3, 1);
}
