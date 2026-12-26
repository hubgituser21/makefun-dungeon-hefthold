/**
 * THE LAST COUNTERWEIGHT, floor 12. One chain, one floor, and something on it heavier than everything else.
 * It walks to wherever its weight throws you off, drops weights of its own, and stamps the slope steeper.
 */
import { disc, warn } from '../feel/attacks-draw-on-the-floor.js';
import { lob } from '../sim/shots-fly-over-the-floor.js';
import { spotThatTipsYou } from '../monsters/heavies-choose-your-tilt.js';
import { clawAt, faceTo, gapTo, standStill, stepToward } from '../monsters/how-monsters-step-and-wind-up.js';
import { callHelp, crossed } from './what-bosses-share.js';

export function lastweight(room, m, p) {
  if (m.tele) return standStill(m);
  if (crossed(m, [0.75, 0.5, 0.25])) callHelp(room, m, [['sail', 'leech'], ['dragger', 'leech'], ['ringer']][m.phase - 1]);
  const gap = gapTo(m, p);
  if (m.cool <= 0) {
    m.turnNo = (m.turnNo ?? 0) + 1;
    if (gap < m.r + 1.7) return clawAt(m, p, { r: m.r + 2.2, half: 1, time: 0.85, knock: 10 });
    if (m.turnNo % 4 === 0) {
      warn(m, disc(m.x, m.z, 5.5, { time: 1.2, knock: 3, fx: 'toll' }));
      m.cool = 2.4;
      return undefined;
    }
    if (m.turnNo % 4 === 2) {
      warn(m, disc(p.x, p.z, 2.4, { time: 1.1, knock: 9, fx: 'leap', harm: m.harm * 1.1 }));
      m.cool = 2.2;
      return undefined;
    }
    faceTo(m, p.x, p.z);
    lob(room, m, 'weight', p.x + p.wx * 0.4, p.z + p.wz * 0.4, 0.95, { r: 1, kg: 40 });
    m.cool = 1.7;
    m.struck = 0.3;
    return undefined;
  }
  if (room.tick % 45 === 0 || !m.goal) m.goal = m.turnNo % 2 ? spotThatTipsYou(room, m, p) : { x: p.x, z: p.z };
  return stepToward(room, m, m.goal.x, m.goal.z);
}
