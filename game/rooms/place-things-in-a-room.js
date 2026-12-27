/** Turns the letters of a room's map into things with weight. */
import { foeOf, hardened } from '../rules/24-monsters-answer-the-tilt.js';
import { GEAR } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { thingAt } from '../sim/harm-and-death.js';
import { floorAt } from '../sim/floor-cells.js';
import { between, roll } from '../sim/seeded-dice.js';
import { gearGrip } from '../sim/weights-thrown-and-picked-up.js';

export function makeFoe(room, type, x, z) {
  const kin = foeOf(type);
  const tough = hardened(room.floor);
  const boss = Boolean(kin.brain === type);
  const hp = Math.round(kin.hp * (boss ? 1 : tough.hp));
  const foe = thingAt(room, 'foe', x, z, {
    type, brain: kin.brain, kg: kin.kg, r: kin.r, grip: kin.grip, speed: kin.speed, harm: kin.harm * (boss ? 1 : tough.harm),
    hp, maxHp: hp, boss, cool: 0.6 + roll(room), ax: 0, az: 1, tele: null, flies: kin.brain === 'fly', leftHanded: roll(room) < 0.5,
  });
  return foe;
}

/** What each letter puts down. Letters not here are floor, wall or air. */
const PLACES = {
  o: (room, x, z) => thingAt(room, 'barrel', x, z, { type: 'oil', kg: 45, r: 0.42, grip: 8, hp: 14 }),
  w: (room, x, z) => thingAt(room, 'barrel', x, z, { type: 'water', kg: 50, r: 0.42, grip: 8, hp: 14 }),
  k: (room, x, z) => thingAt(room, 'crate', x, z, { type: 'crate', kg: 30, r: 0.45, grip: 13, hp: 20 }),
  A: (room, x, z) => thingAt(room, 'anvil', x, z, { type: 'anvil', kg: 40, r: 0.42, grip: 14 }),
  b: (room, x, z) => thingAt(room, 'brazier', x, z, { type: 'brazier', kg: 35, r: 0.36, grip: 30 }),
  s: (room, x, z) => thingAt(room, 'statue', x, z, { type: 'statue', kg: 120, r: 0.5, grip: 19 }),
  c: (room, x, z) => thingAt(room, 'silver', x + between(room, -0.2, 0.2), z + between(room, -0.2, 0.2), { kg: 2 + Math.floor(roll(room) * 3), r: 0.22, grip: 9 }),
  '+': (room, x, z) => thingAt(room, 'tonic', x, z, { type: 'tonic', kg: 1, r: 0.25, grip: 12 }),
  C: (room, x, z, def) => thingAt(room, 'chest', x, z, { type: 'chest', kg: 60, r: 0.48, grip: 18, hp: 30, silver: def.chest ?? 6 + room.floor, holds: null }),
  g: (room, x, z, def) => thingAt(room, 'gear', x, z, { type: def.gear, kg: GEAR[def.gear].kg, r: 0.4, grip: gearGrip(def.gear) + 4 }),
};

/** Reads one map: returns the bare floor rows and puts everything named on it into the room. */
export function fillRoom(room, def) {
  let stall = 0;
  room.rows = def.map.map((line, j) => {
    const row = line.padEnd(room.w, ' ');
    let bare = '';
    for (let i = 0; i < room.w; i++) {
      const letter = row[i];
      const x = i + 0.5 - room.w / 2;
      const z = j + 0.5 - room.d / 2;
      if (' #=.,:%'.includes(letter)) {
        bare += letter;
        continue;
      }
      bare += letter === 'L' ? 'L' : '.';
      if (letter === 'L') {
        room.liftAt = { x, z };
        room.hasLift = true;
      } else if (letter === 'S') room.startAt = { x, z };
      else if (letter === 'T') room.bodies.push(stallAt(room, x, z, def, stall++));
      else if (letter >= '1' && letter <= '9') room.bodies.push(makeFoe(room, def.foes[letter.charCodeAt(0) - 49], x, z));
      else room.bodies.push(PLACES[letter](room, x, z, def));
    }
    return bare;
  });
}

/** Deeper floors crowd their rooms: a few more of the monsters already there, away from the way in. */
export function crowdRoom(room, def) {
  if (def.boss || !def.foes.length) return;
  const more = 1 + Math.floor(room.floor / 4);
  const from = room.startAt ?? { x: -room.w / 2, z: 0 };
  for (let tries = 0, added = 0; added < more && tries < 60; tries++) {
    const x = Math.floor(between(room, -room.w / 2 + 1, room.w / 2 - 1)) + (room.w % 2 ? 0 : 0.5);
    const z = Math.floor(between(room, -room.d / 2 + 1, room.d / 2 - 1)) + (room.d % 2 ? 0 : 0.5);
    if (!floorAt(room, x, z) || Math.hypot(x - from.x, z - from.z) < 5) continue;
    if (room.bodies.some((b) => Math.hypot(b.x - x, b.z - z) < 1.1)) continue;
    room.bodies.push(makeFoe(room, def.foes[added % def.foes.length], x, z));
    added++;
  }
}

function stallAt(room, x, z, def, k) {
  const sells = k === 0 ? 'mend' : def.stock[k - 1];
  const price = k === 0 ? 10 + room.floor : 12 + room.floor * 2 + (GEAR[sells].tier - 1) * 5;
  room.trader = true;
  return thingAt(room, 'stall', x, z, { type: 'stall', kg: 0, r: 0.5, grip: 90, bolted: true, sells, price, sold: false });
}
