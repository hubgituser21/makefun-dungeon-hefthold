/** Takes vigor from the weigher and hit points from monsters, and turns the dead into weight on the floor. */
import { roll, between } from './seeded-dice.js';

let nextId = 1;
/** Ids are handed out per room so a copied room hands out the same ones. */
export const freshId = (room) => (room ? `${room.key}:${(room.ids = (room.ids ?? 0) + 1)}` : `w:${nextId++}`);

export function hurtMonster(room, m, harm, how = {}) {
  if (m.hp <= 0 || m.gone) return;
  const dealt = Math.max(1, Math.round(harm * (m.guard && how.fromFront ? 0.25 : 1)));
  m.hp -= dealt;
  m.flash = 1;
  m.awake = true;
  if (how.bleed) m.bleed = 3;
  room.events.push({ t: 'hit', x: m.x, z: m.z, y: m.r * 2 + 0.5, n: dealt, heavy: how.heavy ?? false, id: m.id });
  if (m.hp <= 0) dies(room, m, how);
}

function dies(room, m) {
  const p = room.bodies.find((b) => b.kind === 'player');
  m.kind = 'corpse';
  m.hp = 0;
  m.tele = null;
  m.wx = 0;
  m.wz = 0;
  m.grip = 9;
  m.bodyOf = m.type;
  m.y = Math.max(0, m.y);
  if (m.kg === 0) m.gone = true;
  if (m.held && p) {
    p.lead = Math.max(0, (p.lead ?? 0) - (m.heldKg ?? 0));
  }
  room.events.push({ t: 'dies', x: m.x, z: m.z, type: m.type, boss: m.boss ?? false, id: m.id });
  spill(room, m, m.stolen ?? 0, true);
  const silver = Math.round((1 + m.kg * 0.022 + roll(room) * 2) * (m.angry ? 1.5 : 1) * (m.boss ? 5 : 1));
  spill(room, m, silver, false);
  if (roll(room) < (m.boss ? 1 : 0.14)) room.bodies.push(thingAt(room, 'tonic', m.x, m.z, { type: 'tonic', kg: 1, r: 0.25, grip: 8 }));
  if (p?.stats.leech) heal(room, p, p.stats.leech);
}

/** Scatters silver around a point in heaps of a few kilograms. */
export function spill(room, at, kg) {
  let left = kg;
  while (left > 0) {
    const heap = Math.min(left, 3);
    left -= heap;
    room.bodies.push(thingAt(room, 'silver', at.x, at.z, {
      kg: heap, r: 0.22, grip: 9, vx: between(room, -2.6, 2.6), vz: between(room, -2.6, 2.6), fresh: 0.35,
    }));
  }
}

export function thingAt(room, kind, x, z, more = {}) {
  return {
    id: freshId(room), kind, x, z, y: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, r: 0.3, kg: 1, grip: 10,
    pan: room.pans.length > 1 && x > 0 ? 1 : 0, turn: roll(room) * 6.28, spin: 0, ...more,
  };
}

export function heal(room, p, amount) {
  const before = p.hp;
  p.hp = Math.min(p.stats.vigor, p.hp + amount);
  if (p.hp > before) room.events.push({ t: 'heal', x: p.x, z: p.z, n: Math.round(p.hp - before) });
}

/** Harm to the weigher. A dash or a fresh wound lets nothing through; the pan shield eats one blow in six seconds. */
export function hurtPlayer(room, p, harm, from = null, knock = 0) {
  if (p.hp <= 0 || p.safe > 0 || p.dashing > 0) return false;
  if (p.stats.shield && (p.shieldIn ?? 0) <= 0) {
    p.shieldIn = 6;
    p.safe = 0.35;
    room.events.push({ t: 'block', x: p.x, z: p.z });
    return false;
  }
  const dealt = Math.max(1, Math.round(harm * p.stats.armor));
  p.hp = Math.max(0, p.hp - dealt);
  p.flash = 1;
  p.safe = 0.45;
  p.run = 0;
  if (from && knock) {
    const gap = Math.hypot(p.x - from.x, p.z - from.z) || 1;
    const push = (knock * 90) / (p.stats.kg + (p.braced ? 160 : 0));
    p.vx += ((p.x - from.x) / gap) * push;
    p.vz += ((p.z - from.z) / gap) * push;
  }
  room.events.push({ t: 'hurt', x: p.x, z: p.z, n: dealt });
  if (p.hp === 0) room.events.push({ t: 'dead', x: p.x, z: p.z });
  return true;
}
