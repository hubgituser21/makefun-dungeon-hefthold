/** The weigher: walks, dashes, braces on a slope and swings the steelyard with its bob at one of five stops. */
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { chainNear, strainChain } from '../rules/cut-chains-stay-cut-for-good.js';
import { statsFrom } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { blowHarm, inWedge, knockSpeed, LANDS_AT, STOPS, swingTime, wedgeOf } from '../feel/hits-land-where-aimed.js';
import { floorAt } from './floor-cells.js';
import { hurtMonster } from './harm-and-death.js';
import { pour } from './oil-fire-and-water-run-downhill.js';
import { throwFromPack, useWhatIsNear, gatherSilver } from './weights-thrown-and-picked-up.js';

const PACE = 5.3;
const DASH_TIME = 0.2;
const DASH_PACE = 13.5;

export function weigherActs(room, p, input, dt) {
  p.stats = statsFrom(p);
  cool(p, dt);
  gearHum(room, p, dt);
  if (p.hp <= 0) {
    p.wx = 0;
    p.wz = 0;
    return;
  }
  p.nails = p.stats.nails;
  p.oilskin = p.stats.oilskin;
  p.windage = p.stats.windage;
  p.stop = Math.max(0, Math.min(4, input.stop ?? p.stop));
  p.slot = Math.max(0, Math.min(5, input.slot ?? p.slot));
  if (p.fall || p.y > 0) return;
  face(p, input);
  brace(room, p, input);
  walkOrDash(room, p, input, dt);
  swing(room, p, input, dt);
  if (input.throwIt) throwFromPack(room, p, input);
  if (input.use) useWhatIsNear(room, p);
  gatherSilver(room, p, dt);
}

function cool(p, dt) {
  for (const k of ['safe', 'dashIn', 'shieldIn', 'cheer']) if (p[k] > 0) p[k] -= dt;
  if (p.run > 0 && (p.runFor -= dt) <= 0) p.run = 0;
}

function gearHum(room, p, dt) {
  room.keel = p.stats.hold;
  p.mirror = p.stats.mirror ?? false;
  if (p.stats.grease) for (const c of room.chains) if (!c.cut) c.hp = Math.min(c.max, c.hp + 2 * dt);
  if (p.stats.salt) {
    pour(room, 'oil', p.x, p.z, -0.2);
    pour(room, 'fire', p.x, p.z, -0.3);
    for (const pool of [room.pools.oil, room.pools.fire]) for (let k = 0; k < pool.length; k++) if (pool[k] < 0) pool[k] = 0;
  }
  if (p.stats.scorch && (p.scorchIn = (p.scorchIn ?? 0) - dt) <= 0) {
    p.scorchIn = 0.8;
    for (const m of room.bodies) if (m.kind === 'foe' && !m.fall && Math.hypot(m.x - p.x, m.z - p.z) < 2.6) hurtMonster(room, m, p.stats.scorch);
  }
}

function face(p, input) {
  const dx = input.ax - p.x;
  const dz = input.az - p.z;
  const gap = Math.hypot(dx, dz);
  if (gap > 0.05 && !(p.swing && p.swing.t > 0)) {
    p.ax = dx / gap;
    p.az = dz / gap;
  }
}

function brace(room, p, input) {
  p.braced = Boolean(input.brace) && !(p.dashing > 0);
  p.grip = p.braced ? p.stats.brace + (p.stats.grip - 17) : p.stats.grip;
  p.kg = p.stats.kg;
  p.load = (p.stats.kg + (p.braced ? p.stats.braceKg : 0)) * p.stats.load;
}

function walkOrDash(room, p, input, dt) {
  const want = Math.hypot(input.mx, input.mz);
  const mx = want > 1 ? input.mx / want : input.mx;
  const mz = want > 1 ? input.mz / want : input.mz;
  if (input.dash && !(p.dashIn > 0) && !p.braced) {
    p.dashing = DASH_TIME * p.stats.dash;
    p.dashIn = 0.75;
    p.dashX = want > 0.1 ? mx / (want > 1 ? 1 : want) : p.ax;
    p.dashZ = want > 0.1 ? mz / (want > 1 ? 1 : want) : p.az;
    p.swing = null;
    room.events.push({ t: 'dash', x: p.x, z: p.z });
    if (p.stats.gust) shove(room, p, 4.5, 8);
  }
  if (p.dashing > 0) {
    p.dashing -= dt;
    p.leaping = true;
    p.wx = p.dashX * DASH_PACE;
    p.wz = p.dashZ * DASH_PACE;
    if (p.dashing <= 0 && p.stats.stomp) {
      shove(room, p, 2.6, 6, 12);
      room.events.push({ t: 'thud', x: p.x, z: p.z, kg: 90, speed: 6, kind: 'player' });
    }
    return;
  }
  p.leaping = false;
  const slow = p.braced ? 0.3 : p.swing ? 0.55 : p.hoist ? 0.7 : 1;
  const ease = Math.min(1, dt * 14);
  p.wx += (mx * PACE * p.stats.speed * slow - p.wx) * ease;
  p.wz += (mz * PACE * p.stats.speed * slow - p.wz) * ease;
}

function shove(room, p, reach, speed, harm = 0) {
  for (const b of room.bodies) {
    if (b === p || b.bolted || b.fall) continue;
    const gap = Math.hypot(b.x - p.x, b.z - p.z);
    if (gap > reach) continue;
    b.vx += ((b.x - p.x) / (gap || 1)) * speed;
    b.vz += ((b.z - p.z) / (gap || 1)) * speed;
    if (harm && b.kind === 'foe') hurtMonster(room, b, harm);
  }
  room.events.push({ t: 'gust', x: p.x, z: p.z, r: reach });
}

function swing(room, p, input, dt) {
  if (!p.swing) {
    if (!input.swing) return;
    if (p.hoist) return throwFromPack(room, p, input);
    p.swing = { t: 0, time: swingTime(p.stop, p.stats), stop: p.stop, landed: false, side: -(p.lastSide ?? 1), ax: p.ax, az: p.az };
    p.lastSide = p.swing.side;
    room.events.push({ t: 'swing', stop: p.stop, x: p.x, z: p.z });
  }
  const s = p.swing;
  s.t += dt;
  if (!s.landed && s.t >= s.time * LANDS_AT) {
    s.landed = true;
    landBlow(room, p, s, 1);
    if (p.stats.twin) s.again = s.t + 0.09;
  }
  if (s.again && s.t >= s.again) {
    s.again = 0;
    landBlow(room, p, s, 0.6);
  }
  if (s.t >= s.time) p.swing = null;
}

function landBlow(room, p, s, share) {
  const pan = room.pans[p.pan];
  const deg = steepness(pan);
  const wedge = wedgeOf(s.stop, p.stats);
  const downhill = deg > 1 ? Math.max(0, (s.ax * pan.tx + s.az * pan.tz) / deg) : 0;
  let hits = 0;
  for (const b of room.bodies) {
    if (b === p || b.fall || b.gone || b.held === p.id || b.y > 1.4) continue;
    const hard = b.kind === 'barrel' || b.kind === 'crate' || b.kind === 'anvil' || b.kind === 'corpse' || b.kind === 'chest';
    if (b.kind !== 'foe' && !hard) continue;
    if (!inWedge(p.x, p.z, s.ax, s.az, wedge, b.x, b.z, b.r)) continue;
    hits++;
    const gap = Math.hypot(b.x - p.x, b.z - p.z) || 1;
    let push = knockSpeed(s.stop, p.stats, b.kg) * share * (b.boss ? 0.4 : 1);
    if (p.stats.hook && s.stop === 0) push = -Math.min(7, push * 2.4);
    const kx = s.ax * 0.6 + ((b.x - p.x) / gap) * 0.4;
    const kz = s.az * 0.6 + ((b.z - p.z) / gap) * 0.4;
    b.vx += kx * push;
    b.vz += kz * push;
    if (b.kind === 'foe') {
      const front = b.ax !== undefined ? -(b.ax * s.ax + b.az * s.az) > 0.3 : false;
      const harm = blowHarm(s.stop, p.stats, deg, downhill, p.run ?? 0) * share;
      hurtMonster(room, b, harm, { heavy: s.stop > 2, fromFront: front && s.stop < 3, bleed: p.stats.saw });
      if (s.stop > 2) b.stun = Math.max(b.stun ?? 0, 0.35);
      if (p.stats.wick && s.stop > 2) pour(room, 'fire', b.x, b.z, 0.6);
    } else if (b.kind === 'barrel' || b.kind === 'crate') b.hp -= STOPS[s.stop].harm;
    else if (b.kind === 'chest') b.opened = b.opened || 0.001;
  }
  if (hits > 0) {
    p.run = (p.run ?? 0) + 1;
    p.runFor = 2.5;
  }
  const tip = { x: p.x + s.ax * wedge.reach * 0.7, z: p.z + s.az * wedge.reach * 0.7 };
  if (s.stop >= 3 || p.stats.saw) {
    const chain = chainNear(room, tip.x, tip.z, 1.35);
    if (chain) {
      strainChain(room, chain, STOPS[s.stop].harm * (p.stats.saw ? 3 : 1));
      room.events.push({ t: 'clank', x: chain.x, z: chain.z });
    }
  }
  if (p.stats.bell && s.stop > 2 && hits) {
    for (const m of room.bodies) if (m.kind === 'foe' && Math.hypot(m.x - tip.x, m.z - tip.z) < 4) m.stun = Math.max(m.stun ?? 0, 1.1);
    room.events.push({ t: 'ring', x: tip.x, z: tip.z, r: 4 });
  }
  room.events.push({ t: 'blow', stop: s.stop, hits, x: tip.x, z: tip.z, onFloor: floorAt(room, tip.x, tip.z) });
}
