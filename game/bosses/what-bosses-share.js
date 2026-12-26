/** Tools the four bosses share: calling helpers onto the floor and counting their own phases. */
import { floorAt } from '../sim/floor-cells.js';
import { between, roll } from '../sim/seeded-dice.js';
import { makeFoe } from '../rooms/place-things-in-a-room.js';

/** Drops helpers from the chains above onto a pan. */
export function callHelp(room, boss, types, pan = boss.pan) {
  for (const type of types) {
    const at = room.pans[pan] ?? room.pans[0];
    for (let tries = 0; tries < 20; tries++) {
      const x = at.cx + between(room, -4, 4);
      const z = at.cz + between(room, -3, 3);
      if (!floorAt(room, x, z)) continue;
      const foe = makeFoe(room, type, x, z);
      foe.y = 6;
      foe.vy = -1;
      foe.helper = true;
      room.bodies.push(foe);
      break;
    }
  }
  room.events.push({ t: 'called', x: boss.x, z: boss.z });
}

/** True once each time the boss drops below the next share of its strength. */
export function crossed(m, shares) {
  m.phase = m.phase ?? 0;
  if (m.phase < shares.length && m.hp < m.maxHp * shares[m.phase]) {
    m.phase++;
    return true;
  }
  return false;
}

export const chance = (room, p) => roll(room) < p;
