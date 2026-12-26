/**
 * MOTHER TALLOW, floor 6. She drinks the oil barrels, and every barrel is 40 more kilograms on her side of the floor.
 * Burst the barrels first, light her spills, or let her drink until the slope carries her off.
 */
import { disc, warn } from '../feel/attacks-draw-on-the-floor.js';
import { lob } from '../sim/shots-fly-over-the-floor.js';
import { pour } from '../sim/oil-fire-and-water-run-downhill.js';
import { uphillOf } from '../monsters/casters-throw-uphill-of-you.js';
import { clawAt, faceTo, gapTo, standStill, stepToward } from '../monsters/how-monsters-step-and-wind-up.js';
import { callHelp, crossed } from './what-bosses-share.js';

export function tallowmother(room, m, p, dt) {
  m.drip = (m.drip ?? 0) - dt;
  if (m.drip <= 0) {
    m.drip = 0.4;
    pour(room, 'oil', m.x, m.z, 0.25);
  }
  if (m.tele) return standStill(m);
  if (crossed(m, [0.7, 0.35])) callHelp(room, m, ['dripcook', 'censerape']);
  const barrel = m.hp < m.maxHp * 0.9 ? room.bodies.find((b) => b.kind === 'barrel' && !b.fall && !b.gone) : null;
  if (barrel && gapTo(m, p) > 2.2) {
    if (gapTo(m, barrel) > m.r + barrel.r + 0.2) return stepToward(room, m, barrel.x, barrel.z, 1.5);
    barrel.gone = true;
    m.kg += 40;
    m.hp = Math.min(m.maxHp, m.hp + 45);
    m.swell = Math.min(1.5, (m.swell ?? 1) + 0.09);
    room.events.push({ t: 'gulp', x: m.x, z: m.z, boss: true });
    return undefined;
  }
  if (m.cool <= 0) {
    const gap = gapTo(m, p);
    m.turnNo = (m.turnNo ?? 0) + 1;
    if (gap < m.r + 1.6) return clawAt(m, p, { r: m.r + 1.9, half: 0.9, time: 0.8, knock: 8 });
    if (m.turnNo % 3 === 0) {
      warn(m, disc(p.x, p.z, 2, { time: 1.05, knock: 7, fx: 'leap', harm: m.harm * 1.2 }));
      m.cool = 2.2;
      return undefined;
    }
    const at = uphillOf(room, p, 1.6);
    faceTo(m, at.x, at.z);
    lob(room, m, m.turnNo % 2 ? 'oil' : 'ember', at.x, at.z, 0.95, { r: 1.1 });
    m.cool = 1.5;
    m.struck = 0.3;
    return undefined;
  }
  return stepToward(room, m, p.x, p.z);
}
