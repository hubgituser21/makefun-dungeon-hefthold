/**
 * THE RAINWRIGHT, floor 9. It keeps to the high side, pours water that takes everyone's footing,
 * and strikes a chain each time it is badly hurt, so the drum hangs steeper as the fight goes on.
 */
import { lane, warn } from '../feel/attacks-draw-on-the-floor.js';
import { chainNear, chainsLeft, strainChain } from '../rules/cut-chains-stay-cut-for-good.js';
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { floorAt } from '../sim/floor-cells.js';
import { lob } from '../sim/shots-fly-over-the-floor.js';
import { uphillOf } from '../monsters/casters-throw-uphill-of-you.js';
import { clawAt, faceTo, gapTo, standStill, stepToward } from '../monsters/how-monsters-step-and-wind-up.js';
import { callHelp, crossed } from './what-bosses-share.js';

export function rainwright(room, m, p) {
  if (m.tele) return standStill(m);
  if (crossed(m, [0.75, 0.5, 0.25])) {
    if (m.phase < 3 && chainsLeft(room) > 2) {
      const chain = chainNear(room, p.x, p.z, 40);
      if (chain) strainChain(room, chain, 999);
    }
    callHelp(room, m, m.phase === 2 ? ['reeler', 'heron'] : ['eel', 'eel']);
  }
  const gap = gapTo(m, p);
  if (m.cool <= 0) {
    m.turnNo = (m.turnNo ?? 0) + 1;
    if (gap < m.r + 1.5) return clawAt(m, p, { r: m.r + 2, half: 0.8, time: 0.65, knock: 8 });
    if (m.turnNo % 3 === 0) {
      faceTo(m, p.x, p.z);
      warn(m, lane(m, m.ax, m.az, 9, 0.6, { time: 0.8, knock: -10, fx: 'hook' }));
      m.cool = 2;
      return undefined;
    }
    for (const reach of [0.5, 2, 3.4]) {
      const at = uphillOf(room, p, reach);
      lob(room, m, 'water', at.x, at.z, 0.7 + reach * 0.12, { r: 0.9 });
    }
    m.cool = 1.9;
    m.struck = 0.3;
    return undefined;
  }
  const pan = room.pans[m.pan];
  const deg = steepness(pan);
  if (deg > 3) {
    const x = m.x - (pan.tx / deg) * 1.6;
    const z = m.z - (pan.tz / deg) * 1.6;
    if (floorAt(room, x, z)) return stepToward(room, m, x, z);
  }
  return gap > 3 ? stepToward(room, m, p.x, p.z) : standStill(m);
}
