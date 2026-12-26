/** Heavy monsters that weigh their next step with the room's own rule, and stand wherever it does you the most harm. */
import { disc, warn } from '../feel/attacks-draw-on-the-floor.js';
import { steepness, tiltIfMoved } from '../rules/every-coin-tips-the-room.js';
import { floorAt, setCell } from '../sim/floor-cells.js';
import { freshId } from '../sim/harm-and-death.js';
import { nearestDrop } from './casters-throw-uphill-of-you.js';
import { closeIn, faceTo, gapTo, standStill, stepToward } from './how-monsters-step-and-wind-up.js';

/** The spot of eight around it where a monster's weight leans the floor most toward the weigher's nearest drop. */
export function spotThatTipsYou(room, m, p) {
  const drop = nearestDrop(room, p.x, p.z);
  const gap = Math.hypot(drop.x - p.x, drop.z - p.z) || 1;
  const toX = (drop.x - p.x) / gap;
  const toZ = (drop.z - p.z) / gap;
  let best = { x: m.x, z: m.z };
  let bestLean = -Infinity;
  for (let k = 0; k < 9; k++) {
    const a = (k / 8) * Math.PI * 2;
    const x = k === 8 ? m.x : m.x + Math.cos(a) * 2.2;
    const z = k === 8 ? m.z : m.z + Math.sin(a) * 2.2;
    if (!floorAt(room, x, z)) continue;
    const tilt = tiltIfMoved(room.pans[m.pan], room.chains, room.bodies, m, x, z, room.hold);
    const lean = tilt.x * toX + tilt.z * toZ;
    if (lean > bestLean) {
      bestLean = lean;
      best = { x, z };
    }
  }
  return best;
}

/** BOLLARD: shield to the front. Walks to where its weight tips you off, and slams the floor when you stay near. */
export function wedge(room, m, p) {
  m.guard = true;
  if (m.tele) return standStill(m);
  if (gapTo(m, p) < 2.1) return closeIn(room, m, p, { time: 0.8, knock: 9, rest: 0.4 });
  if (!m.goal || room.tick % 30 === 0) m.goal = spotThatTipsYou(room, m, p);
  stepToward(room, m, m.goal.x, m.goal.z);
  faceTo(m, p.x, p.z);
  return undefined;
}

/** INGOT OOZE: half its weight again and again, on whichever side the halves fall. */
export function split(room, m, p) {
  if (!m.halved && m.hp < m.maxHp * 0.55 && m.kg > 35) {
    const half = {
      ...m, id: freshId(room), kg: Math.floor(m.kg / 2), hp: Math.ceil(m.hp / 2), maxHp: Math.ceil(m.hp / 2),
      r: m.r * 0.8, vx: -m.az * 5, vz: m.ax * 5, stolen: 0, tele: null,
    };
    m.kg = Math.ceil(m.kg / 2);
    m.hp = half.hp;
    m.maxHp = half.hp;
    m.r = half.r;
    m.vx = m.az * 5;
    m.vz = -m.ax * 5;
    room.bodies.push(half);
    room.events.push({ t: 'splits', x: m.x, z: m.z, kg: m.kg });
  }
  if (m.tele) return standStill(m);
  return closeIn(room, m, p, { time: 0.6 });
}

/** STONE EATER: bites the cell under your feet out of the floor. The hole is there for good. */
export function dig(room, m, p) {
  if (m.tele) return standStill(m);
  if (gapTo(m, p) < 3 && m.cool <= 0) {
    faceTo(m, p.x, p.z);
    const x = Math.floor(p.x) + 0.5;
    const z = Math.floor(p.z) + 0.5;
    warn(m, disc(x, z, 0.95, { time: 0.95, fx: 'bite', knock: 3 }));
    m.cool = 3.2;
    return undefined;
  }
  return closeIn(room, m, p, { time: 0.7, near: 1.2 });
}

/** Takes the bitten cell away unless a door needs it. */
export function biteFloor(room, tele) {
  const byDoor = room.doors.some((d) => Math.hypot(d.x - tele.x, d.z - tele.z) < 2);
  const kept = byDoor || (room.liftAt && Math.hypot(room.liftAt.x - tele.x, room.liftAt.z - tele.z) < 1.6);
  if (kept) return;
  setCell(room, tele.x, tele.z, ' ');
  room.events.push({ t: 'crumble', x: tele.x, z: tele.z });
}

/** LODESTONE: stands on the low side and pulls silver, gear and you down to it. */
export function magnet(room, m, p, dt) {
  const pan = room.pans[m.pan];
  const deg = steepness(pan);
  for (const b of room.bodies) {
    if (b === m || b.fall || b.kind === 'foe' || b.kind === 'corpse' || b.bolted) continue;
    const gap = gapTo(m, b);
    if (gap > 6.5 || gap < 1) continue;
    const pull = (b.kind === 'player' ? (p.braced ? 0 : 7) : 14) * dt;
    b.vx += ((m.x - b.x) / gap) * pull;
    b.vz += ((m.z - b.z) / gap) * pull;
  }
  if (m.tele) return standStill(m);
  if (gapTo(m, p) < 2) return closeIn(room, m, p, { time: 0.7, knock: 5 });
  if (deg < 2) return standStill(m);
  const x = m.x + (pan.tx / deg) * 1.4;
  const z = m.z + (pan.tz / deg) * 1.4;
  return floorAt(room, x, z) && floorAt(room, x + pan.tx / deg, z + pan.tz / deg) ? stepToward(room, m, x, z) : standStill(m);
}
