/**
 * A REASON TO OPEN THE NEXT DOOR.
 * Every door names what waits behind it, and 36 shelves hang just outside the rooms at a height of their own.
 * A shelf gives up its secret only while the floor's edge leans level with it. Nothing marks one before it is found.
 */
import { heightAt } from './every-coin-tips-the-room.js';

export const SECRETS_PER_FLOOR = 3;
const SHELF_SLACK = 0.34;
const SHELF_REACH = 1.7;

/** What each shelf holds, by its number in the dungeon. Every line shown is made from these numbers. */
export function secretReward(n) {
  const kinds = [
    { kind: 'silver', kg: 8 + 2 * Math.floor(n / 3) },
    { kind: 'vigor', vigor: 10 },
    { kind: 'gear', kg: 0 },
  ];
  return kinds[n % 3];
}

export function rewardWords(reward, gearName = '') {
  if (reward.kind === 'silver') return `+${reward.kg} KG OF SILVER`;
  if (reward.kind === 'vigor') return `+${reward.vigor} VIGOR FOR GOOD`;
  return gearName;
}

/** The shelf the floor's edge has come level with, close enough to the weigher to reach into. */
export function shelfInReach(room, p) {
  for (const shelf of room.shelves) {
    if (shelf.found) continue;
    if (Math.hypot(shelf.x - p.x, shelf.z - p.z) > SHELF_REACH) continue;
    const pan = room.pans[shelf.pan];
    if (Math.abs(heightAt(pan, shelf.x, shelf.z) - shelf.h) < SHELF_SLACK) return shelf;
  }
  return null;
}

/** What the sign over a door promises, read from the room behind it as it is now. */
export function promiseOf(room, gearNames) {
  if (room.boss && !room.cleared) return `BEHIND IT: ${room.boss}`;
  if (room.trader) return 'BEHIND IT: THE TOLL SCALE';
  const gear = room.bodies.find((b) => b.kind === 'gear');
  if (gear) return `BEHIND IT: ${gearNames[gear.type].name}`;
  if (room.hasLift) return 'BEHIND IT: THE WAY DOWN';
  const silver = room.bodies.reduce((n, b) => n + (b.kind === 'silver' ? b.kg : 0), 0);
  if (silver > 0) return `BEHIND IT: ${silver} KG OF SILVER`;
  return room.cleared ? 'BEHIND IT: A QUIET ROOM' : `BEHIND IT: ${room.bodies.filter((b) => b.kind === 'foe').length} MONSTERS`;
}
