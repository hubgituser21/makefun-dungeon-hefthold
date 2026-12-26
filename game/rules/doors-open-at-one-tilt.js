/**
 * DOORS OPEN AT ONE TILT.
 * A bridge hangs still while the rooms at its two ends lean. A door opens only while its sill meets the bridge,
 * so silver or a corpse left behind as ballast holds a way home open, and taking it shuts that way again.
 * Whoever will not weigh the room can vault the bars with a dash, and pays in vigor for every bit of the gap.
 */
import { beamLift, heightAt, tiltFromWeights } from './every-coin-tips-the-room.js';

/** How far a door's sill may be from its bridge and still be stepped across, in metres. */
export const SILL_SLACK = 0.62;
/** The weigher a bridge is hung for: 70 kg of body and 35 of pack. */
export const USUAL_KG = 105;

/** How high an edge will hang once somebody of this weight stands at it, with these things on the floor. */
export function heightWith(room, things, kg, x, z, panNo) {
  const pan = room.pans[panNo];
  const all = [...things, { pan: panNo, kg, x: x * 0.93, z: z * 0.93, y: 0 }];
  const tilt = tiltFromWeights(pan, room.chains, all, room.hold);
  let lift = 0;
  if (room.pans.length === 2) {
    const first = beamLift(tiltFromWeights(room.pans[0], room.chains, all).kg, tiltFromWeights(room.pans[1], room.chains, all).kg);
    lift = panNo === 0 ? first : -first;
  }
  return heightAt({ ...pan, lift, tx: tilt.x + room.leanX, tz: tilt.z + room.leanZ }, x, z);
}

/** The bridge against the sill: above zero the room's edge hangs too low, below zero too high. */
export function sillGap(room, door) {
  return door.bridge - heightAt(room.pans[door.pan], door.x, door.z);
}

/** Whether this side of a door can be crossed now. */
export const sillMeets = (room, door, slack = 1) => Math.abs(sillGap(room, door)) <= SILL_SLACK * slack;

/** The door on the other room that shares this bridge. */
export const farDoor = (rooms, door) => rooms[door.to].doors.find((d) => d.to === door.from && d.side === door.toSide);

/**
 * Open both ways: this sill meets the bridge, and the far one will once the weigher steps onto it.
 * A room nobody has entered yet still has its bridge pinned.
 */
export function doorOpen(rooms, room, door, slack = 1) {
  if (door.barred || !sillMeets(room, door, slack)) return false;
  const far = farDoor(rooms, door);
  if (far === undefined) return true;
  const beyond = rooms[door.to];
  if (!beyond.seen) return true;
  const kg = room.bodies.find((b) => b.kind === 'player')?.load ?? USUAL_KG;
  return Math.abs(far.bridge - heightWith(beyond, beyond.bodies, kg, far.x, far.z, far.pan)) <= SILL_SLACK * (slack + 0.35);
}

/** The vigor it costs to vault a shut door: more for a wider gap, on either side of the bridge. */
export function vaultCost(rooms, room, door, slack = 1) {
  const far = farDoor(rooms, door);
  const beyond = rooms[door.to];
  const kg = room.bodies.find((b) => b.kind === 'player')?.load ?? USUAL_KG;
  const over = (gap) => Math.max(0, Math.abs(gap) - SILL_SLACK * slack);
  const there = far && beyond.seen ? over(far.bridge - heightWith(beyond, beyond.bodies, kg, far.x, far.z, far.pan)) : 0;
  return Math.min(30, Math.round(6 + 10 * (over(sillGap(room, door)) + there)));
}

/** Whether the sill would meet its bridge if a weigher stood on it, with these things on the floor. */
const meetsWith = (room, door, things, kg) => Math.abs(door.bridge - heightWith(room, things, kg, door.x, door.z, door.pan)) <= SILL_SLACK;

/** Whether a door behind the weigher can still be used on the way back. */
export const wayBackOpen = (room, door, kg = USUAL_KG) => !door.barred && meetsWith(room, door, room.bodies.filter((b) => b.kind !== 'player'), kg);

/** A door is held by ballast when it opens with what was left lying in the room and would stay shut without it. */
export function heldByBallast(room, door, kg = USUAL_KG) {
  const still = room.bodies.filter((b) => b.kind !== 'player');
  const bare = still.filter((b) => b.kind !== 'silver' && b.kind !== 'corpse' && b.kind !== 'gear');
  return bare.length < still.length && meetsWith(room, door, still, kg) && !meetsWith(room, door, bare, kg);
}

/** What is wrong with a shut door, in words the plan line can show. */
export function doorWords(rooms, room, door, slack = 1) {
  const side = { N: 'NORTH', S: 'SOUTH', E: 'EAST', W: 'WEST' }[door.side];
  if (door.barred) return `${side} DOOR IS BARRED WHILE THE BOSS STANDS`;
  const gap = sillGap(room, door);
  const vault = `DASH: -${vaultCost(rooms, room, door, slack)} VIGOR`;
  if (!sillMeets(room, door, slack)) {
    return `${side} DOOR HANGS ${Math.abs(gap).toFixed(1)} M ${gap > 0 ? 'LOW. WEIGH DOWN THE FAR SIDE' : 'HIGH. WEIGH DOWN THIS SIDE'}, OR ${vault}`;
  }
  if (!doorOpen(rooms, room, door, slack)) return `${side} DOOR: THE ROOM BEYOND LOST ITS BALLAST. ${vault}`;
  return `${side} DOOR MEETS ITS BRIDGE`;
}

/** The side of a room a thing should be thrown to so that a shut door comes level: a point on the floor. */
export function ballastSpotFor(room, door) {
  const pan = room.pans[door.pan];
  const away = sillGap(room, door) > 0 ? -1 : 1;
  return { x: pan.cx + (door.x - pan.cx) * away * 0.86, z: pan.cz + (door.z - pan.cz) * away * 0.86 };
}
