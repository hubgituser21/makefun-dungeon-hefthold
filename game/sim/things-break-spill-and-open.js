/** Barrels burst, braziers tip their coals, crates and chests give up what they hold. */
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { GEAR } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { spill, thingAt } from './harm-and-death.js';
import { pour } from './oil-fire-and-water-run-downhill.js';
import { roll } from './seeded-dice.js';
import { gearGrip } from './weights-thrown-and-picked-up.js';

const TIPS_AT = 14;

export function breakThings(room) {
  for (const b of [...room.bodies]) {
    if (b.gone || b.fall) continue;
    if (b.kind === 'barrel' && b.hp <= 0) burst(room, b);
    else if (b.kind === 'crate' && b.hp <= 0) splinter(room, b);
    else if (b.kind === 'chest' && b.opened === 0.001) openChest(room, b);
    else if (b.kind === 'brazier' && !b.tipped && steepness(room.pans[b.pan]) > TIPS_AT) tipOver(room, b);
  }
}

function burst(room, b) {
  b.gone = true;
  for (const [dx, dz, much] of [[0, 0, 1.4], [0.9, 0, 0.8], [-0.9, 0, 0.8], [0, 0.9, 0.8], [0, -0.9, 0.8]]) {
    pour(room, b.type === 'water' ? 'water' : 'oil', b.x + dx, b.z + dz, much);
  }
  room.events.push({ t: 'burst', x: b.x, z: b.z, type: b.type });
}

function splinter(room, b) {
  b.gone = true;
  spill(room, b, 2 + Math.floor(roll(room) * 5));
  if (roll(room) < 0.2) room.bodies.push(thingAt(room, 'tonic', b.x, b.z, { type: 'tonic', kg: 1, r: 0.25, grip: 8 }));
  room.events.push({ t: 'splinter', x: b.x, z: b.z });
}

function openChest(room, b) {
  b.opened = 1;
  spill(room, b, b.silver);
  if (b.holds) {
    room.bodies.push(thingAt(room, 'gear', b.x, b.z + 0.9, { type: b.holds, kg: GEAR[b.holds].kg, r: 0.4, grip: gearGrip(b.holds) }));
  }
  room.events.push({ t: 'chest', x: b.x, z: b.z });
}

/** Past 14 degrees a brazier falls over and its coals run with whatever oil is about. */
function tipOver(room, b) {
  b.tipped = true;
  b.grip = 6;
  b.bolted = false;
  const pan = room.pans[b.pan];
  const deg = steepness(pan) || 1;
  for (let k = 0; k < 3; k++) pour(room, 'fire', b.x + (pan.tx / deg) * k, b.z + (pan.tz / deg) * k, 1);
  room.events.push({ t: 'coals', x: b.x, z: b.z });
}
