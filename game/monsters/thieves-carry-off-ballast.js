/** Monsters that change the balance by moving things: they steal ballast, swallow it, or drag the dead across the floor. */
import { closeIn, gapTo, standStill, stepToward } from './how-monsters-step-and-wind-up.js';

const nearestOf = (room, m, test) => {
  let best = null;
  let bestGap = Infinity;
  for (const b of room.bodies) {
    if (b.gone || b.fall || b.y > 0.3 || !test(b)) continue;
    const gap = gapTo(m, b);
    if (gap < bestGap) {
      bestGap = gap;
      best = b;
    }
  }
  return best;
};

/** SNITCH: grabs silver off the floor and runs it to the far end of the room, then comes back for more. */
export function thief(room, m, p) {
  if (m.tele) return standStill(m);
  if ((m.stolen ?? 0) < 14) {
    const heap = nearestOf(room, m, (b) => b.kind === 'silver' && !(b.fresh > 0));
    if (heap) {
      if (gapTo(m, heap) > 0.55) return stepToward(room, m, heap.x, heap.z, 1.1);
      m.stolen = (m.stolen ?? 0) + heap.kg;
      m.kg += heap.kg;
      heap.gone = true;
      room.events.push({ t: 'stolen', x: m.x, z: m.z, kg: heap.kg });
      return undefined;
    }
  }
  if ((m.stolen ?? 0) > 0) return stepToward(room, m, m.x * 2 - p.x, m.z * 2 - p.z, 1);
  return closeIn(room, m, p, { time: 0.4 });
}

/** COFFER TOAD: eats whatever lies loose. Every kilo makes it slower, harder and heavier. */
export function hoard(room, m, p) {
  if (m.tele) return standStill(m);
  const food = nearestOf(room, m, (b) => (b.kind === 'silver' || b.kind === 'corpse') && !(b.fresh > 0) && b.kg < 100);
  if (food && gapTo(m, food) < 6 && (m.stolen ?? 0) < 60) {
    if (gapTo(m, food) > m.r + 0.4) return stepToward(room, m, food.x, food.z);
    const kg = Math.min(30, food.kg);
    m.stolen = (m.stolen ?? 0) + (food.kind === 'silver' ? kg : 0);
    m.kg += kg;
    m.hp += kg * 0.5;
    m.swell = Math.min(1.5, (m.swell ?? 1) + kg * 0.008);
    m.speed = Math.max(1.1, m.speed - kg * 0.012);
    food.gone = true;
    room.events.push({ t: 'gulp', x: m.x, z: m.z });
    return undefined;
  }
  return closeIn(room, m, p, { time: 0.7, knock: 6 });
}

/** DEAD DRAGGER: hauls corpses to the side you stand on, to lean the room under you. */
export function drag(room, m, p) {
  if (m.tele) return standStill(m);
  const body = m.towing ? room.bodies.find((b) => b.id === m.towing && !b.gone && !b.fall) : null;
  if (body) {
    const pan = room.pans[m.pan];
    const wayX = Math.sign(p.x - pan.cx) * Math.max(1.5, Math.abs(p.x - pan.cx));
    const wayZ = p.z;
    if (gapTo(m, p) < 2.4) {
      m.towing = null;
      return clawAfterTow(room, m, p);
    }
    body.x = m.x - m.ax * (m.r + body.r);
    body.z = m.z - m.az * (m.r + body.r);
    body.vx = 0;
    body.vz = 0;
    return stepToward(room, m, pan.cx + wayX, wayZ, 0.7);
  }
  m.towing = null;
  const dead = nearestOf(room, m, (b) => b.kind === 'corpse' && gapTo(b, p) > 3);
  if (dead && gapTo(m, p) > 2.6) {
    if (gapTo(m, dead) > m.r + dead.r + 0.15) return stepToward(room, m, dead.x, dead.z);
    m.towing = dead.id;
    return undefined;
  }
  return closeIn(room, m, p, { time: 0.6, knock: 6 });
}

const clawAfterTow = (room, m, p) => closeIn(room, m, p, { time: 0.6, knock: 6 });
