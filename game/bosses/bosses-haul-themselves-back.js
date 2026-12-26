/**
 * Every boss hangs on a chain of its own. Tip it over and it hauls itself back up, but the drop costs it a quarter of its
 * vigor. So the edge is still the best weapon there is, and only a boss with less than that left stays down.
 */
import { nearestFloor } from '../rules/what-falls-waits-below.js';
import { panAt } from '../sim/floor-cells.js';

const DROP_COSTS = 0.25;
const BACK_FROM = 7;

export function haulsItselfBack(room, b) {
  if (!b.boss || b.kind !== 'foe') return false;
  const cost = Math.round(b.maxHp * DROP_COSTS);
  if (b.hp <= cost) return false;
  const spot = nearestFloor(room, b.x * 0.4, b.z * 0.4);
  Object.assign(b, spot, { hp: b.hp - cost, y: BACK_FROM, vx: 0, vy: -1, vz: 0, wx: 0, wz: 0, fall: false, spin: 0, sliding: 0, stun: 0, cool: 1.1, goal: null, awake: true, pan: panAt(room, spot.x) });
  room.events.push({ t: 'climbs', x: b.x, z: b.z, n: cost, name: room.boss });
  return true;
}
