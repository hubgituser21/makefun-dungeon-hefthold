/** Carries what fell out of a room to the floor under it: loot, monsters, the weigher, or the room itself. */
import { placeForFallenRoom, snagOnTheWayDown } from '../rules/cut-chains-stay-cut-for-good.js';
import { landBelow, nearestFloor, roomUnder } from '../rules/what-falls-waits-below.js';
import { FLOORS } from '../rules/12-floors-each-on-fewer-chains.js';
import { hurtMonster } from '../sim/harm-and-death.js';
import { joinRooms } from '../rooms/bridges-and-shelves.js';
import { ROOM_PITCH } from '../rooms/hang-a-room.js';
import { settleRoom } from '../sim/room-sways-on-its-chains.js';
import { enterRoom } from './cross-bridges-and-ride-lifts.js';

const LAST = FLOORS.length;
const LEAP_HARM = 14;
const LAST_HARM = 12;

const roomsOn = (world, floor) => world.floors[floor - 1].keys.map((k) => world.rooms[k]);

/** What a falling weight does to those it lands on. It happens a floor away, so nobody sees the numbers rise. */
function crush(world, room, crushed) {
  const told = room.events.length;
  for (const { under, harm } of crushed) {
    hurtMonster(room, under, harm, { heavy: true });
    if (under.kind === 'corpse') world.killed++;
  }
  room.events.length = told;
}

export function landWhatFell(world, room) {
  const p = world.weigher;
  for (const b of room.fell) {
    const foe = b.kind === 'foe';
    if (foe) world.tippedOff++;
    if (foe && p.stats.toll) p.silver += 4;
    if (room.floor === LAST) {
      if (foe) world.killed++;
      room.events.push({ t: 'lost', kind: b.kind, type: b.type, boss: b.boss });
      continue;
    }
    const wx = room.ox + b.x;
    const wz = room.oz + b.z;
    const under = roomUnder(roomsOn(world, room.floor + 1), wx, wz);
    const crushed = landBelow(under, b, wx, wz, p.stats.plumb);
    crush(world, under, crushed);
    if (foe) {
      under.cleared = false;
      under.hadFoes = true;
    }
    settleRoom(under);
    world.log.push({ t: 'fell', kind: b.kind, type: b.type, id: b.id, floor: under.floor, key: under.key });
    room.events.push({ t: 'landed', kind: b.kind, type: b.type, kg: b.kg, key: under.key, crushed: crushed.length });
  }
  room.fell = [];
}

/** The weigher went over: down a floor among everything tipped off before, or hauled back on the last one. */
export function landWeigher(world, room) {
  room.weigherFell = false;
  const p = world.weigher;
  const back = nearestFloor(room, p.x * 0.6, p.z * 0.6);
  if (p.stats.windlass && world.windlassUsed === 0) {
    world.windlassUsed = 1;
    Object.assign(p, back, { y: 0, vx: 0, vy: 0, vz: 0, fall: false, gone: false, safe: 1 });
    room.bodies.push(p);
    room.events.push({ t: 'windlass', x: p.x, z: p.z });
    return;
  }
  const harm = Math.round((room.floor === LAST ? LAST_HARM : LEAP_HARM) * p.stats.fallHarm);
  p.hp = Math.max(room.floor === LAST ? 0 : 1, p.hp - harm);
  if (room.floor === LAST) {
    Object.assign(p, back, { y: 0, vx: 0, vy: 0, vz: 0, fall: false, gone: false, safe: 1.2 });
    room.bodies.push(p);
    room.events.push({ t: 'hauled', x: p.x, z: p.z, n: harm });
    if (p.hp === 0) room.events.push({ t: 'dead', x: p.x, z: p.z });
    return;
  }
  const wx = room.ox + p.x;
  const wz = room.oz + p.z;
  const under = roomUnder(roomsOn(world, room.floor + 1), wx, wz);
  const spot = nearestFloor(under, wx - under.ox, wz - under.oz);
  room.events.push({ t: 'leapt', n: harm, floor: under.floor });
  enterRoom(world, under, spot.x, spot.z);
  p.safe = 1.2;
}

/** A room with no chains left drops a floor, snags there on two of its own and is joined to its new neighbours. */
export function dropRoom(world, room) {
  if (room.floor === LAST) return;
  const from = world.floors[room.floor - 1];
  const to = world.floors[room.floor];
  for (const key of from.keys) world.rooms[key].doors = world.rooms[key].doors.filter((d) => d.to !== room.key);
  from.keys = from.keys.filter((k) => k !== room.key);
  const taken = new Set(to.keys.map((k) => `${world.rooms[k].gx},${world.rooms[k].gz}`));
  const place = placeForFallenRoom(taken, room.gx, room.gz);
  snagOnTheWayDown(room);
  Object.assign(room, place, { floor: room.floor + 1, ox: place.gx * ROOM_PITCH.x, oz: place.gz * ROOM_PITCH.z, doors: [], shelves: room.shelves.filter((s) => s.found) });
  settleRoom(room);
  for (const key of to.keys) {
    const next = world.rooms[key];
    const side = { '1,0': 'E', '-1,0': 'W', '0,1': 'S', '0,-1': 'N' }[`${next.gx - room.gx},${next.gz - room.gz}`];
    if (side) joinRooms(room, next, side);
  }
  to.keys.push(room.key);
  world.fallenRooms++;
  if (world.here === room.key) {
    world.floor = room.floor;
    world.weigher.hp = Math.max(1, world.weigher.hp - 10);
    world.weigher.safe = 1;
  }
  room.events.push({ t: 'roomfell', key: room.key, floor: room.floor });
  world.log.push({ t: 'roomfell', key: room.key, floor: room.floor });
}
