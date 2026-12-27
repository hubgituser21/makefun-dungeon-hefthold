/** Makes the weigher and sets them down on the first floor of a freshly hung dungeon. */
import { BARE } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { hangDungeon } from '../rooms/hang-the-dungeon.js';
import { enterRoom } from './cross-bridges-and-ride-lifts.js';

export function newWeigher() {
  return {
    id: 'weigher', kind: 'player', x: 0, z: 0, y: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, ax: 0, az: 1, r: 0.42, kg: 70, load: 70,
    grip: 17, pan: 0, hp: BARE.vigor, pack: [], silver: 0, lead: 0, slot: 0, stop: 2, moreVigor: 0, hoist: null, swing: null,
    dashing: 0, dashIn: 0, safe: 0, run: 0, runFor: 0, spin: 0, turn: 0, stats: { ...BARE, kg: 70, carried: 0, flat: 0 },
  };
}

export function beginDescent(seed = 1) {
  const world = hangDungeon(seed);
  world.weigher = newWeigher();
  const start = world.rooms[world.floors[0].start];
  enterRoom(world, start, start.startAt.x, start.startAt.z);
  return world;
}
