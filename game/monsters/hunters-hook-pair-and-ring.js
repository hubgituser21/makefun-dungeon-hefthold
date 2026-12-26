/** Monsters that fight as a trick: a hook from afar, a partner on the other side, a bell that lifts the floor's load. */
import { disc, lane, warn } from '../feel/attacks-draw-on-the-floor.js';
import { closeIn, faceTo, gapTo, standStill, stepToward } from './how-monsters-step-and-wind-up.js';

/** PEWTER PAGE: walks up and strikes. */
export function stalk(room, m, p) {
  if (m.tele) return standStill(m);
  return closeIn(room, m, p);
}

/** HOOK HERON: from range, a narrow lane; whoever stands in it is dragged to the heron. */
export function hook(room, m, p) {
  if (m.tele) return standStill(m);
  const gap = gapTo(m, p);
  if (m.cool <= 0 && gap < 6.5) {
    faceTo(m, p.x, p.z);
    warn(m, lane(m, m.ax, m.az, 6.8, 0.32, { time: 0.75, knock: -9, fx: 'hook' }));
    m.cool = 3;
    return undefined;
  }
  if (gap < 3) return stepToward(room, m, m.x * 2 - p.x, m.z * 2 - p.z);
  return gap > 6 ? stepToward(room, m, p.x, p.z) : standStill(m);
}

/** GUTTER EEL: keeps you between itself and its twin, and both strike together. */
export function twin(room, m, p) {
  if (m.tele) return standStill(m);
  const other = room.bodies.find((b) => b.kind === 'foe' && b.type === 'eel' && b.id !== m.id && !b.fall);
  if (!other) return closeIn(room, m, p, { time: 0.4 });
  const gap = gapTo(other, p) || 1;
  const x = p.x - ((other.x - p.x) / gap) * 1.6;
  const z = p.z - ((other.z - p.z) / gap) * 1.6;
  if (gapTo(m, p) < 2 && m.cool <= 0) {
    faceTo(m, p.x, p.z);
    warn(m, lane(m, m.ax, m.az, 2.6, 0.4, { time: 0.5, knock: 5 }));
    m.cool = 1.6;
    if (gapTo(other, p) < 2.6) other.cool = Math.min(other.cool, 0.05);
    return undefined;
  }
  return stepToward(room, m, x, z);
}

/** TOLL RINGER: its bell throws everyone into the air. For that moment nobody weighs anything and the floor swings back. */
export function ring(room, m, p) {
  if (m.tele) return standStill(m);
  if (m.cool <= 0 && gapTo(m, p) < 6) {
    warn(m, disc(m.x, m.z, 5, { time: 1.1, knock: 2, fx: 'toll' }));
    m.cool = 4.4;
    return undefined;
  }
  return closeIn(room, m, p, { time: 0.6 });
}

/** The toll itself: every loose thing in the ring hops. */
export function liftEveryone(room, tele) {
  for (const b of room.bodies) {
    if (b.bolted || b.fall || b.flies || b.held) continue;
    if (Math.hypot(b.x - tele.x, b.z - tele.z) < tele.r) b.vy = 6.5;
  }
  room.events.push({ t: 'ring', x: tele.x, z: tele.z, r: tele.r });
}
