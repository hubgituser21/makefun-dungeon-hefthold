/** A descent played by the autopilot to the middle of the dungeon, cutting chains with real blows and reaching into shelves, for the map. */
import { EXPLORER, makeBot, think } from '../bots/autopilot-finds-the-way-down.js';
import { chainsLeft } from '../rules/cut-chains-stay-cut-for-good.js';
import { nearestFloor } from '../rules/what-falls-waits-below.js';
import { shelfInReach } from '../rules/36-secrets-worth-the-next-door.js';
import { beginDescent } from '../play/begin-a-descent.js';
import { enterRoom } from '../play/cross-bridges-and-ride-lifts.js';
import { stepWorld } from '../play/step-the-whole-dungeon.js';
import { settleRoom } from '../sim/room-sways-on-its-chains.js';
import { IDLE } from '../sim/step-one-room.js';

/** How many chains this traveller cuts in the first room visited, the second and so on. All of them drop the room. */
const CUTS = [0, 1, 0, 4, 1, 0, 2, 4, 0, 1, 1, 0, 2, 0, 1];

export function journeyForTheMap(seed, goal) {
  const world = beginDescent(seed);
  const bot = makeBot(EXPLORER, seed);
  const cutIn = new Map();
  const order = [];
  for (let k = 0; k < 60 * 60 * 14 && world.floor < goal; k++) {
    const room = world.rooms[world.here];
    const p = world.weigher;
    p.hp = Math.max(p.hp, 70);
    const quiet = !room.bodies.some((b) => b.kind === 'foe' && !b.fall);
    if (!order.includes(room.key)) order.push(room.key);
    const wanted = CUTS[order.indexOf(room.key)] ?? 0;
    const done = cutIn.get(room.key) ?? 0;
    if (quiet && !p.fall && done < wanted && !room.beam && room.floor < goal) cutIn.set(room.key, done + cutOne(world, room));
    else stepWorld(world, think(world, bot));
  }
  const last = [world.here, world.weigher.x, world.weigher.z, world.weigher.silver];
  for (const key of order) if (key !== last[0]) searchShelves(world, world.rooms[key]);
  enterRoom(world, world.rooms[last[0]], last[1], last[2]);
  world.weigher.silver = last[3];
  return world;
}

/** Goes back to a quiet room and stands by each shelf with a lighter and a heavier purse, until the floor leans level with it. */
function searchShelves(world, room) {
  if (room.bodies.some((b) => b.kind === 'foe' && !b.fall)) return;
  const p = world.weigher;
  for (const shelf of room.shelves) {
    if (shelf.found) continue;
    const spot = nearestFloor(room, shelf.x, shelf.z);
    for (let kg = 0; kg <= 160 && !shelf.found; kg += 8) {
      p.silver = kg;
      enterRoom(world, room, spot.x, spot.z);
      settleRoom(room);
      if (shelfInReach(room, p) === shelf) stepWorld(world, { ...IDLE, ax: shelf.x, az: shelf.z, stop: p.stop, slot: p.slot, brace: true });
    }
  }
}

/** Walks up to a chain and strikes it at the root stop until it parts. */
function cutOne(world, room) {
  const p = world.weigher;
  const before = chainsLeft(room);
  const chain = room.chains.find((c) => !c.cut);
  if (!chain) return 9;
  for (let k = 0; k < 900 && chainsLeft(room) === before && !p.fall && world.here === room.key; k++) {
    const spot = nearestFloor(room, chain.x * 0.86, chain.z * 0.8);
    Object.assign(p, { x: spot.x, z: spot.z, vx: 0, vz: 0 });
    stepWorld(world, { ...IDLE, ax: chain.x, az: chain.z, swing: true, stop: 4, slot: p.slot, brace: true });
  }
  return 1;
}
