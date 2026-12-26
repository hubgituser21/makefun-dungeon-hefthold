/** Monsters that never slide, and make sure you do. */
import { pour } from '../sim/oil-fire-and-water-run-downhill.js';
import { hurtPlayer } from '../sim/harm-and-death.js';
import { closeIn, gapTo, standStill, stepToward } from './how-monsters-step-and-wind-up.js';

/** CRAB CLERK: plants itself on your side of the floor and adds its weight to yours. */
export function cling(room, m, p) {
  if (m.tele) return standStill(m);
  m.guard = true;
  return closeIn(room, m, p, { time: 0.75, rest: 0.6, knock: 6 });
}

/** RAIN SNAIL: crawls after you and wets every cell it crosses. */
export function slick(room, m, p, dt) {
  m.wet = (m.wet ?? 0) - dt;
  if (m.wet <= 0) {
    m.wet = 0.5;
    pour(room, 'water', m.x, m.z, 0.5);
  }
  if (m.tele) return standStill(m);
  return closeIn(room, m, p, { time: 0.9, rest: 0.8, knock: 3 });
}

/** PLUMB LEECH: jumps on, hangs there and grows heavier until a dash shakes it off. */
export function leech(room, m, p, dt) {
  if (!m.held) {
    if (gapTo(m, p) < 0.8 && m.cool <= 0 && !(p.dashing > 0)) {
      m.held = p.id;
      m.heldKg = 0;
      room.events.push({ t: 'latch', x: p.x, z: p.z });
    } else stepToward(room, m, p.x, p.z);
    return;
  }
  m.x = p.x - p.ax * 0.45;
  m.z = p.z - p.az * 0.45;
  m.pan = p.pan;
  m.wx = 0;
  m.wz = 0;
  const gain = Math.min(6 * dt, 45 - m.heldKg);
  m.heldKg += gain;
  p.lead = (p.lead ?? 0) + gain;
  m.bite = (m.bite ?? 1.2) - dt;
  if (m.bite <= 0) {
    m.bite = 1.6;
    hurtPlayer(room, p, m.harm);
  }
  if (p.dashing > 0 || p.fall) {
    p.lead = Math.max(0, p.lead - m.heldKg);
    m.held = null;
    m.cool = 1.8;
    m.vx = -p.ax * 6;
    m.vz = -p.az * 6;
  }
}
