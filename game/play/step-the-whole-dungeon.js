/** One step of the whole game: the room the weigher is in moves, then falls, doors, lifts and shelves are settled. */
import { rewardWords, secretReward, shelfInReach } from '../rules/36-secrets-worth-the-next-door.js';
import { FLOORS } from '../rules/12-floors-each-on-fewer-chains.js';
import { GEAR } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { heal, thingAt } from '../sim/harm-and-death.js';
import { STEP, stepRoom } from '../sim/step-one-room.js';
import { gearGrip } from '../sim/weights-thrown-and-picked-up.js';
import { tryDoors, tryLift } from './cross-bridges-and-ride-lifts.js';
import { dropRoom, landWeigher, landWhatFell } from './things-and-rooms-fall-through.js';

const DROP_AFTER = 1.4;

/** Advances the world one step and returns what happened in it. */
export function stepWorld(world, input) {
  const room = world.rooms[world.here];
  const p = world.weigher;
  world.time += STEP;
  stepRoom(room, input);
  world.killed += room.events.filter((e) => e.t === 'dies').length;
  if (room.fell.length) landWhatFell(world, room);
  if (room.weigherFell) landWeigher(world, room);
  else if (p.hp > 0 && !p.fall) {
    searchShelves(world, room, p);
    if (!tryDoors(world, room, p, input) && room.asked) tryLift(world, room, p);
  }
  room.asked = false;
  if (room.dropping > DROP_AFTER) dropRoom(world, room);
  if (room.boss && room.cleared) unbar(world, room);
  return gather(world, room);
}

function gather(world, room) {
  const out = room.events;
  room.events = [];
  const now = world.rooms[world.here];
  if (now !== room) {
    out.push(...now.events);
    now.events = [];
  }
  return out;
}

function unbar(world, room) {
  for (const d of room.doors) d.barred = false;
  if (room.floor === FLOORS.length && !world.won) {
    world.won = true;
    room.events.push({ t: 'won' });
  }
}

/** A shelf level with the floor's edge gives up what it holds. */
function searchShelves(world, room, p) {
  const shelf = shelfInReach(room, p);
  if (!shelf) return;
  shelf.found = true;
  world.secretsFound++;
  const reward = secretReward(shelf.number);
  let gear = '';
  if (reward.kind === 'silver') p.silver += reward.kg;
  else if (reward.kind === 'vigor') {
    p.moreVigor += reward.vigor;
    p.stats.vigor += reward.vigor;
    heal(room, p, reward.vigor);
  } else {
    const id = world.shelfGear.shift() ?? 'counterpoise';
    gear = GEAR[id].name;
    room.bodies.push(thingAt(room, 'gear', p.x - shelf.nx, p.z - shelf.nz, { type: id, kg: GEAR[id].kg, r: 0.4, grip: gearGrip(id) + 6, fresh: 0.4 }));
  }
  room.events.push({ t: 'secret', x: shelf.x, z: shelf.z, n: world.secretsFound, words: rewardWords(reward, gear) });
}
