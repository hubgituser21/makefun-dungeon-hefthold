/** Everything the weigher carries can be thrown down as ballast, and anything loose can be picked up again. */
import { GEAR, PACK_SLOTS } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { heal, thingAt } from './harm-and-death.js';

const THROW_REACH = 6.5;
export const HANDFUL = 10;
const HOIST_LIMIT = 130;

/** What slot k of the pack would put on the floor: silver by the handful from slot 0, a piece of gear from the rest. */
export function heldInSlot(p, slot) {
  if (p.hoist) return { kind: p.hoist.kind, type: p.hoist.type, name: hoistName(p.hoist), kg: p.hoist.kg };
  if (slot === 0) return p.silver > 0 ? { kind: 'silver', name: 'SILVER', kg: Math.min(HANDFUL, p.silver) } : null;
  const id = p.pack[slot - 1];
  return id ? { kind: 'gear', type: id, name: GEAR[id].name, kg: GEAR[id].kg } : null;
}

const hoistName = (b) => ({ corpse: 'CORPSE', barrel: 'BARREL', crate: 'CRATE', anvil: 'ANVIL', brazier: 'BRAZIER' })[b.kind] ?? 'WEIGHT';

/** Where a throw toward a point comes down: that point, or as far along the way as the arm allows. */
export function landingSpot(p, ax, az) {
  const reach = THROW_REACH * p.stats.throwing;
  const dx = ax - p.x;
  const dz = az - p.z;
  const gap = Math.hypot(dx, dz) || 1;
  const go = Math.min(1, reach / gap);
  return { x: p.x + dx * go, z: p.z + dz * go };
}

export function throwFromPack(room, p, input) {
  const held = heldInSlot(p, p.slot);
  if (!held) return;
  const spot = landingSpot(p, input.ax, input.az);
  let b;
  if (p.hoist) {
    b = p.hoist;
    p.hoist = null;
    b.id = `${b.id}'`;
    room.bodies.push(b);
    b.twice = p.stats.corpse;
  } else if (held.kind === 'silver') {
    p.silver -= held.kg;
    b = thingAt(room, 'silver', p.x, p.z, { kg: held.kg, r: 0.34, grip: 11, sack: true });
    room.bodies.push(b);
  } else {
    p.pack.splice(p.slot - 1, 1);
    b = thingAt(room, 'gear', p.x, p.z, { type: held.type, kg: held.kg, r: 0.4, grip: gearGrip(held.type) });
    room.bodies.push(b);
  }
  toss(b, p, spot);
  room.events.push({ t: 'throw', x: p.x, z: p.z, kg: held.kg });
}

export const gearGrip = (id) => (GEAR[id].kg >= 25 ? 15 : 11);

/** Sends a thing through the air so that it comes down on a spot. */
export function toss(b, from, spot) {
  const gap = Math.hypot(spot.x - from.x, spot.z - from.z);
  const air = 0.34 + gap * 0.045;
  Object.assign(b, {
    x: from.x, z: from.z, y: 1.1, vy: 24 * air * 0.5 - 1.1 / air,
    vx: (spot.x - from.x) / air, vz: (spot.z - from.z) / air, thrown: true, fall: false, gone: false, fresh: 0.6, sliding: 0,
  });
}

const HOISTABLE = new Set(['corpse', 'barrel', 'crate', 'anvil']);

/** The thing E would act on now: gear first, then stalls, chests and the lift, then anything that can be hoisted. */
export function nearestUse(room, p) {
  let best = null;
  let bestGap = 1.75;
  for (const b of room.bodies) {
    if (b === p || b.fall || b.y > 0.3 || b.gone) continue;
    const usable = b.kind === 'gear' || b.kind === 'tonic' || b.kind === 'chest' || b.kind === 'stall' || (HOISTABLE.has(b.kind) && !p.hoist && b.kg <= HOIST_LIMIT);
    if (!usable || (b.kind === 'chest' && b.opened) || (b.kind === 'stall' && b.sold)) continue;
    const gap = Math.hypot(b.x - p.x, b.z - p.z) - (HOISTABLE.has(b.kind) ? 0 : 0.5);
    if (gap < bestGap) {
      bestGap = gap;
      best = b;
    }
  }
  return best;
}

export function useWhatIsNear(room, p) {
  if (p.hoist) {
    p.hoist.x = p.x + p.ax * 0.9;
    p.hoist.z = p.z + p.az * 0.9;
    p.hoist.id = `${p.hoist.id}'`;
    Object.assign(p.hoist, { y: 0.4, vy: 0, vx: p.ax, vz: p.az });
    room.bodies.push(p.hoist);
    p.hoist = null;
    return;
  }
  const b = nearestUse(room, p);
  if (!b) {
    room.asked = true;
    return;
  }
  if (b.kind === 'gear') takeGear(room, p, b);
  else if (b.kind === 'tonic') drink(room, p, b);
  else if (b.kind === 'chest') b.opened = 0.001;
  else if (b.kind === 'stall') buy(room, p, b);
  else {
    room.bodies.splice(room.bodies.indexOf(b), 1);
    p.hoist = b;
    room.events.push({ t: 'hoist', x: p.x, z: p.z, kg: b.kg });
  }
}

function takeGear(room, p, b) {
  if (p.pack.length >= PACK_SLOTS) {
    const slot = Math.max(1, p.slot);
    const old = p.pack[slot - 1];
    p.pack[slot - 1] = b.type;
    b.gone = true;
    room.bodies.push(thingAt(room, 'gear', p.x + p.ax * 0.9, p.z + p.az * 0.9, { type: old, kg: GEAR[old].kg, r: 0.4, grip: gearGrip(old), fresh: 0.6 }));
  } else {
    p.pack.push(b.type);
    b.gone = true;
  }
  room.events.push({ t: 'gear', x: b.x, z: b.z, type: b.type });
}

function drink(room, p, b) {
  b.gone = true;
  heal(room, p, 30);
  p.lead = 0;
}

function buy(room, p, b) {
  if (p.silver < b.price) {
    room.events.push({ t: 'poor', x: b.x, z: b.z, price: b.price });
    return;
  }
  p.silver -= b.price;
  b.sold = true;
  room.events.push({ t: 'bought', x: b.x, z: b.z, price: b.price, type: b.sells });
  if (b.sells === 'mend') heal(room, p, 60);
  else room.bodies.push(thingAt(room, 'gear', b.x, b.z + 1, { type: b.sells, kg: GEAR[b.sells].kg, r: 0.4, grip: 20 }));
}

/** Silver underfoot goes into the purse; a magnet stone draws it from farther off. */
export function gatherSilver(room, p, dt) {
  for (const b of room.bodies) {
    if (b.kind !== 'silver' || b.fresh > 0 || b.fall || b.sack || b.gone) {
      if (b.sack && !(b.fresh > 0) && !b.fall && b.y === 0 && b.kind === 'silver') sackBack(room, p, b);
      continue;
    }
    const gap = Math.hypot(b.x - p.x, b.z - p.z);
    if (p.stats.pull && gap < p.stats.pull && gap > 0.2) {
      b.vx += ((p.x - b.x) / gap) * 40 * dt;
      b.vz += ((p.z - b.z) / gap) * 40 * dt;
    }
    if (gap < 0.85) take(room, p, b);
  }
}

/** A sack thrown down as ballast stays put until the weigher stands on it for a moment. */
function sackBack(room, p, b) {
  if (Math.hypot(b.x - p.x, b.z - p.z) > 0.6 || Math.hypot(p.wx, p.wz) > 0.6) {
    b.stood = 0;
    return;
  }
  b.stood = (b.stood ?? 0) + 1 / 60;
  if (b.stood > 0.5) take(room, p, b);
}

function take(room, p, b) {
  p.silver += b.kg;
  b.gone = true;
  room.events.push({ t: 'silver', x: b.x, z: b.z, kg: b.kg });
}
