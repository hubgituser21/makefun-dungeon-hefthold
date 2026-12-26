/** Sets up a real room for a picture: who stands where, what lies where. After that only the game's own steps move things. */
import { nearestFloor } from '../rules/what-falls-waits-below.js';
import { GEAR } from '../rules/gear-changes-the-fight.js';
import { makeFoe } from '../rooms/place-things-in-a-room.js';
import { enterRoom } from '../play/cross-bridges-and-ride-lifts.js';
import { stepWorld } from '../play/step-the-whole-dungeon.js';
import { thingAt } from '../sim/harm-and-death.js';
import { settleRoom } from '../sim/room-sways-on-its-chains.js';
import { IDLE } from '../sim/step-one-room.js';
import { gearGrip } from '../sim/weights-thrown-and-picked-up.js';

const LOOSE = {
  silver: (room, x, z, kg) => thingAt(room, 'silver', x, z, { kg, r: 0.22, grip: 9 }),
  sack: (room, x, z, kg) => thingAt(room, 'silver', x, z, { kg, r: 0.34, grip: 11, sack: true }),
  anvil: (room, x, z) => thingAt(room, 'anvil', x, z, { type: 'anvil', kg: 40, r: 0.42, grip: 14 }),
  barrel: (room, x, z) => thingAt(room, 'barrel', x, z, { type: 'oil', kg: 45, r: 0.42, grip: 8, hp: 14 }),
  crate: (room, x, z) => thingAt(room, 'crate', x, z, { type: 'crate', kg: 30, r: 0.45, grip: 13, hp: 20 }),
  chest: (room, x, z) => thingAt(room, 'chest', x, z, { type: 'chest', kg: 60, r: 0.48, grip: 18, hp: 30, silver: 12, holds: null }),
  tonic: (room, x, z) => thingAt(room, 'tonic', x, z, { type: 'tonic', kg: 1, r: 0.25, grip: 12 }),
};

/** Puts the weigher into a room with this pack, silver, vigor and wear on the bob. */
export function putWeigher(world, key, x, z, { pack = [], silver = 0, hp = 100, slot = 0, stop = 2 } = {}) {
  const room = world.rooms[key];
  const p = world.weigher;
  Object.assign(p, { pack, silver, hp, slot, stop });
  const spot = nearestFloor(room, x, z);
  enterRoom(world, room, spot.x, spot.z);
  p.x = x;
  p.z = z;
  return room;
}

/** Empties a room of loose things and lays out others: [kind, x, z, kg] or [monster type, x, z, speed it slides at]. */
export function layOut(room, p, things) {
  room.bodies = [p];
  for (const [kind, x, z, kg] of things) {
    if (LOOSE[kind]) room.bodies.push(LOOSE[kind](room, x, z, kg ?? 3));
    else if (GEAR[kind]) room.bodies.push(thingAt(room, 'gear', x, z, { type: kind, kg: GEAR[kind].kg, r: 0.4, grip: gearGrip(kind) }));
    else room.bodies.push(Object.assign(makeFoe(room, kind, x, z), { vx: kg ?? 0 }));
  }
  settleRoom(room);
}

/** Runs the world for some steps with one input, or with one made anew for every step. */
export function play(world, steps, input = IDLE) {
  const events = [];
  for (let k = 0; k < steps; k++) events.push(...stepWorld(world, { ...IDLE, stop: world.weigher.stop, slot: world.weigher.slot, ...(typeof input === 'function' ? input(k) : input) }));
  return events;
}
