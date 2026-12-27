/** Moves the weigher from room to room: over a bridge that meets its sill, or down on a scale that carries enough weight. */
import { doorOpen, farDoor, vaultCost } from '../rules/doors-open-at-one-tilt.js';
import { FLOORS } from '../rules/12-floors-each-on-fewer-chains.js';
import { statsFrom } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { leanTogether } from '../rooms/hang-the-dungeon.js';
import { panAt } from '../sim/floor-cells.js';
import { settleRoom } from '../sim/room-sways-on-its-chains.js';

const DOOR_WIDTH = 0.95;
export const LIFT_REACH = 1.45;

export function enterRoom(world, room, x, z) {
  const p = world.weigher;
  const old = world.rooms[world.here];
  if (old !== room) {
    old.bodies = old.bodies.filter((b) => b !== p);
    old.shots = [];
    for (const b of old.bodies) {
      b.tele = null;
      b.wx = 0;
      b.wz = 0;
      if (b.held) {
        b.held = null;
        p.lead = Math.max(0, (p.lead ?? 0) - (b.heldKg ?? 0));
      }
    }
    if (FLOORS[old.floor - 1].chains === 1) leanTogether(world.floors[old.floor - 1].keys.map((k) => world.rooms[k]));
    settleRoom(old);
  }
  Object.assign(p, { x, z, y: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, fall: false, gone: false, dashing: 0, leaping: false, swing: null, pan: panAt(room, x) });
  p.stats = statsFrom(p);
  p.kg = p.stats.kg;
  p.load = p.stats.kg * p.stats.load;
  if (!room.bodies.includes(p)) room.bodies.push(p);
  const first = !room.seen;
  room.seen = true;
  room.time = 0;
  world.here = room.key;
  if (room.floor !== world.floor) world.windlassUsed = 0;
  world.floor = room.floor;
  if (room.boss && !room.cleared) for (const d of room.doors) d.barred = true;
  world.log.push({ t: 'enter', key: room.key, floor: room.floor, first });
  room.events.push({ t: 'enter', key: room.key, floor: room.floor, first, waiting: room.waiting });
}

/** The door the weigher is walking or dashing into, open or not. */
export function doorAhead(room, p, input) {
  for (const d of room.doors) {
    const along = (p.x - d.x) * d.nx + (p.z - d.z) * d.nz;
    const across = Math.abs((p.x - d.x) * d.nz) + Math.abs((p.z - d.z) * d.nx);
    if (along < -0.62 || across > DOOR_WIDTH) continue;
    const walking = input.mx * d.nx + input.mz * d.nz > 0.3;
    const dashing = p.dashing > 0 && p.dashX * d.nx + p.dashZ * d.nz > 0.5;
    if (walking || dashing) return d;
  }
  return null;
}

export function tryDoors(world, room, p, input) {
  if (p.fall || p.hp <= 0) return false;
  const d = doorAhead(room, p, input);
  if (!d || d.barred) return false;
  if (!doorOpen(world.rooms, room, d, p.stats.slack)) {
    if (!(p.dashing > 0)) return false;
    vault(world, room, d, p);
  }
  const next = world.rooms[d.to];
  const far = farDoor(world.rooms, d);
  d.crossed = true;
  far.crossed = true;
  room.events.push({ t: 'cross', from: room.key, to: next.key, side: d.side });
  enterRoom(world, next, far.x - far.nx * 1.1, far.z - far.nz * 1.1);
  return true;
}

/** Over the bars of a shut door: it hurts, but nobody is ever locked in. */
function vault(world, room, d, p) {
  const cost = vaultCost(world.rooms, room, d, p.stats.slack);
  p.hp = Math.max(1, p.hp - cost);
  room.events.push({ t: 'vault', n: cost });
}

/** Everything resting on the sinking scale, weigher included, in kilograms. */
export function kgOnLift(room) {
  if (!room.liftAt) return 0;
  return room.bodies.reduce((n, b) => {
    if (b.kind === 'foe' || b.fall || Math.hypot(b.x - room.liftAt.x, b.z - room.liftAt.z) > LIFT_REACH) return n;
    return n + b.kg;
  }, 0);
}

export const nearLift = (room, p) => room.liftAt && Math.hypot(p.x - room.liftAt.x, p.z - room.liftAt.z) < LIFT_REACH;

export function tryLift(world, room, p) {
  if (!nearLift(room, p) || room.floor >= FLOORS.length) return false;
  const need = FLOORS[room.floor - 1].lift;
  const have = Math.round(kgOnLift(room));
  if (have < need) {
    room.events.push({ t: 'lightlift', x: p.x, z: p.z, need, have });
    return false;
  }
  const next = world.rooms[world.floors[room.floor].start];
  room.events.push({ t: 'lift', floor: room.floor + 1 });
  enterRoom(world, next, next.startAt?.x ?? 0, next.startAt?.z ?? 0);
  return true;
}
