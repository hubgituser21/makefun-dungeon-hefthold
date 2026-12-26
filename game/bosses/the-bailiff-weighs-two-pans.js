/**
 * THE TWO-PAN BAILIFF, floor 3. Two pans hang from one beam; whoever is lighter stands higher.
 * It leaps to the higher pan, throws its own weights down at you, and the pan it lands on sinks under it.
 */
import { disc, warn } from '../feel/attacks-draw-on-the-floor.js';
import { lob } from '../sim/shots-fly-over-the-floor.js';
import { clawAt, faceTo, gapTo, standStill, stepToward } from '../monsters/how-monsters-step-and-wind-up.js';
import { callHelp } from './what-bosses-share.js';

export function bailiff(room, m, p) {
  if (m.tele) return standStill(m);
  const mine = room.pans[m.pan];
  const other = room.pans[1 - m.pan];
  const rage = m.hp < m.maxHp * 0.5;
  if (rage && !m.called) {
    m.called = true;
    callHelp(room, m, ['page', 'crabclerk'], 1 - m.pan);
  }
  if (m.leapIn > 0) m.leapIn -= 1 / 60;
  if (other && !(m.leapIn > 0) && m.cool <= 0 && (other.lift > mine.lift + 0.7 || p.pan !== m.pan)) {
    const x = p.pan !== m.pan ? p.x : other.cx;
    const z = p.pan !== m.pan ? p.z : other.cz;
    warn(m, disc(x, z, 2.3, { time: rage ? 0.8 : 1, knock: 9, fx: 'leap', harm: m.harm * 1.3 }));
    m.cool = 1.6;
    m.leapIn = rage ? 3.5 : 5;
    return undefined;
  }
  if (p.pan !== m.pan || gapTo(m, p) > 4) {
    if (m.cool <= 0) {
      faceTo(m, p.x, p.z);
      lob(room, m, 'weight', p.x + p.wx * 0.4, p.z + p.wz * 0.4, 1, { r: 1, kg: 30 });
      m.cool = rage ? 1.6 : 2.2;
      m.struck = 0.3;
      return undefined;
    }
    return p.pan === m.pan ? stepToward(room, m, p.x, p.z) : standStill(m);
  }
  if (gapTo(m, p) < m.r + 1.5 && m.cool <= 0) return clawAt(m, p, { r: m.r + 2, half: 0.85, time: 0.75, knock: 9 });
  return stepToward(room, m, p.x, p.z);
}
