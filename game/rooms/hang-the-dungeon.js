/** Hangs all twelve floors at once, so that whatever falls already has a floor below to land on. */
import { SECRETS_PER_FLOOR } from '../rules/36-secrets-worth-the-next-door.js';
import { FLOORS } from '../rules/12-floors-each-on-fewer-chains.js';
import { diceFrom, seedOf } from '../sim/seeded-dice.js';
import { settleRoom } from '../sim/room-sways-on-its-chains.js';
import { hangShelf, joinRooms } from './bridges-and-shelves.js';
import { dealGear } from './deal-gear-to-the-floors.js';
import { hangRoom } from './hang-a-room.js';
import { FLOOR_MAPS } from './floors/all-twelve-floors.js';

export function hangDungeon(seed = 1) {
  const rooms = {};
  const floors = [];
  const gear = dealGear(seed);
  FLOOR_MAPS.forEach((plan, k) => {
    const floor = hangFloor(plan, k + 1, seed, gear);
    for (const room of floor) rooms[room.key] = room;
    floors.push({ keys: floor.map((r) => r.key), start: floor.find((r) => r.startAt).key });
  });
  return { seed, rooms, floors, floor: 1, here: floors[0].start, secretsFound: 0, shelfGear: gear.forShelves(), tippedOff: 0, killed: 0, time: 0, fallenRooms: 0, windlassUsed: 0, won: false, log: [] };
}

function hangFloor(plan, floor, seed, gear) {
  const dice = diceFrom(seedOf(`${seed}/floor${floor}`));
  const placed = {};
  const width = Math.max(...plan.plan.map((r) => r.length));
  plan.plan.forEach((row, j) => {
    [...row].forEach((letter, i) => {
      if (letter === '.' || letter === ' ') return;
      const def = { ...plan.rooms[letter] };
      const dealt = gear.next(floor, def);
      const room = hangRoom({ ...def, ...dealt }, `f${floor}${letter}`, floor, i - Math.floor(width / 2), j - Math.floor(plan.plan.length / 2), seed);
      placed[letter] = room;
      room.def = letter;
      if (def.hides) for (const b of room.bodies) if (b.kind === 'chest') b.holds = dealt.gear2;
    });
  });
  joinNeighbours(plan, placed);
  const rooms = Object.values(placed);
  hangSecrets(rooms, floor, dice);
  if (FLOORS[floor - 1].chains === 1) leanTogether(rooms);
  for (const room of rooms) settleRoom(room);
  for (const room of rooms) if (room.boss) for (const d of room.doors) d.barred = false;
  return rooms;
}

function joinNeighbours(plan, placed) {
  plan.plan.forEach((row, j) => {
    [...row].forEach((letter, i) => {
      const a = placed[letter];
      if (!a) return;
      const cut = plan.apart ?? [];
      for (const [side, other] of [['E', plan.plan[j][i + 1]], ['S', plan.plan[j + 1]?.[i]]]) {
        const b = placed[other];
        if (!b || cut.includes(letter + other) || cut.includes(other + letter)) continue;
        const sillsA = plan.rooms[letter].sills ?? {};
        const sillsB = plan.rooms[other].sills ?? {};
        joinRooms(a, b, side, sillsA[side] ?? 0, sillsB[side === 'E' ? 'W' : 'N'] ?? 0);
      }
    });
  });
}

function hangSecrets(rooms, floor, dice) {
  const good = rooms.filter((r) => !r.boss && !r.trader);
  let hung = 0;
  for (let tries = 0; hung < SECRETS_PER_FLOOR && tries < 60; tries++) {
    const room = good[(tries + floor) % good.length];
    if (hangShelf(room, dice, (floor - 1) * SECRETS_PER_FLOOR + hung)) hung++;
  }
}

/** On the last floor every room hangs from the same chain, so what lies in one leans all the others. */
export function leanTogether(rooms) {
  let kg = 0;
  let mx = 0;
  let mz = 0;
  for (const r of rooms) {
    const load = r.bodies.reduce((n, b) => n + (b.kind === 'player' ? 0 : b.kg), 0);
    kg += load;
    mx += load * r.gx;
    mz += load * r.gz;
  }
  for (const r of rooms) {
    r.leanX = kg ? Math.max(-6, Math.min(6, (mx / kg) * 9)) : 0;
    r.leanZ = kg ? Math.max(-6, Math.min(6, (mz / kg) * 9)) : 0;
  }
}
