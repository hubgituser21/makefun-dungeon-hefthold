/** Monsters that go for what the room hangs by. */
import { chainNear, strainChain } from '../rules/cut-chains-stay-cut-for-good.js';
import { closeIn, faceTo, gapTo, standStill, stepToward } from './how-monsters-step-and-wind-up.js';

/** LINK RAT: runs to the nearest chain and gnaws until it parts or somebody comes close. */
export function gnaw(room, m, p, dt) {
  if (m.tele) return standStill(m);
  if (gapTo(m, p) < 1.7) return closeIn(room, m, p, { time: 0.4 });
  const chain = chainNear(room, m.x, m.z, 40);
  if (!chain || chain.sound) return closeIn(room, m, p, { time: 0.4 });
  if (gapTo(m, chain) > m.r + 0.75) return stepToward(room, m, chain.x, chain.z);
  standStill(m);
  faceTo(m, chain.x, chain.z);
  m.gnawing = (m.gnawing ?? 0) + dt;
  if (m.gnawing > 0.5) {
    m.gnawing = 0;
    strainChain(room, chain, 5);
    room.events.push({ t: 'gnaw', x: chain.x, z: chain.z, left: chain.hp });
  }
  return undefined;
}

/** REEL WIDOW: winds in a chain and hoists its corner, so the whole floor leans away from her. */
export function reel(room, m, p, dt) {
  if (m.tele) return standStill(m);
  const pan = room.pans[m.pan];
  if (!m.corner || !room.chains[m.corner - 1] || room.chains[m.corner - 1].cut) {
    let best = 0;
    let far = -Infinity;
    room.chains.forEach((c, k) => {
      const gap = c.cut ? -1 : Math.hypot(c.x - p.x, c.z - p.z);
      if (gap > far) {
        far = gap;
        best = k + 1;
      }
    });
    m.corner = best;
  }
  const chain = room.chains[m.corner - 1];
  if (!chain || gapTo(m, p) < 1.9) return closeIn(room, m, p, { time: 0.5 });
  if (gapTo(m, chain) > m.r + 0.8) return stepToward(room, m, chain.x, chain.z);
  standStill(m);
  faceTo(m, pan.cx, pan.cz);
  m.gripNow = 60;
  chain.reel = Math.min(3.5, (chain.reel ?? 0) + 0.9 * dt);
  if (room.tick % 30 === 0) room.events.push({ t: 'reel', x: chain.x, z: chain.z });
  return undefined;
}
