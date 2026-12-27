/** The one line under the weigher's nose: the door ahead, the scale underfoot, the thing within reach, or the plan. */
import { promiseOf } from '../rules/36-secrets-worth-the-next-door.js';
import { doorOpen, doorWords } from '../rules/doors-open-at-one-tilt.js';
import { FLOORS } from '../rules/12-floors-each-on-fewer-chains.js';
import { GEAR, PACK_SLOTS } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { nearestUse } from '../sim/weights-thrown-and-picked-up.js';
import { kgOnLift, nearLift } from './cross-bridges-and-ride-lifts.js';

const DOOR_NEAR = 2.3;

/** Returns { words, mood } where mood is 'plan', 'use', 'shut' or 'open'. */
export function wordsBeforeYou(world, room, p, plan, throwing) {
  if (throwing) return { words: plan, mood: 'plan' };
  const thing = nearestUse(room, p);
  if (thing) return { words: useWords(p, thing), mood: 'use' };
  const door = room.doors.find((d) => Math.hypot(d.x - p.x, d.z - p.z) < DOOR_NEAR);
  if (door) {
    if (!doorOpen(world.rooms, room, door, p.stats.slack)) return { words: doorWords(world.rooms, room, door, p.stats.slack), mood: 'shut' };
    return { words: promiseOf(world.rooms[door.to], GEAR), mood: 'open' };
  }
  if (nearLift(room, p)) return liftWords(room);
  return { words: plan, mood: 'plan' };
}

function liftWords(room) {
  const need = FLOORS[room.floor - 1].lift;
  const have = Math.round(kgOnLift(room));
  if (have < need) return { words: `THE SCALE SINKS AT ${need} KG. IT CARRIES ${have}: THROW ${need - have} KG MORE ON IT`, mood: 'shut' };
  return { words: `E: SINK TO FLOOR ${room.floor + 1}, ${FLOORS[room.floor].name}`, mood: 'open' };
}

function useWords(p, b) {
  switch (b.kind) {
    case 'gear': {
      const g = GEAR[b.type];
      const swap = p.pack.length >= PACK_SLOTS ? 'SWAP FOR' : 'TAKE';
      return `E: ${swap} ${g.name}, ${g.kg} KG. ${g.says}`;
    }
    case 'tonic': return 'E: DRINK, +30 VIGOR';
    case 'chest': return 'E: OPEN THE CHEST';
    case 'stall': return b.sells === 'mend' ? `E: MEND 60 VIGOR FOR ${b.price} KG OF SILVER` : `E: ${GEAR[b.sells].name} FOR ${b.price} KG OF SILVER. ${GEAR[b.sells].says}`;
    default: return `E: LIFT THE ${{ corpse: 'CORPSE', barrel: 'BARREL', crate: 'CRATE', anvil: 'ANVIL' }[b.kind] ?? 'WEIGHT'}, ${Math.round(b.kg)} KG`;
  }
}
