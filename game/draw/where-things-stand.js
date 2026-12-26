/** Turns room coordinates into places in the picture, on a floor that leans. */
import { multiply, placed, transform } from './matrices.js';

export const FLOOR_DROP = 15;
const RAD = Math.PI / 180;

export const floorLevel = (floor) => -(floor - 1) * FLOOR_DROP;

/** The matrix of one pan of a room: hung at its floor's level, leaned by its tilt, raised by its beam. */
export function panMatrix(room, pan) {
  const drop = room.dropping > 0 ? -4 * room.dropping * room.dropping : 0;
  return placed(room.ox + pan.cx, floorLevel(room.floor) + pan.lift + drop, room.oz + pan.cz, pan.tz * RAD, 0, -pan.tx * RAD);
}

export const onFloor = (room, pan, matrix, x, y, z) => transform(matrix, x - pan.cx, y, z - pan.cz);

/** Stands a thing on its pan. `upright` from 0 to 1 says how far it holds itself straight against the slope. */
export function standOn(room, matrices, b, upright = 0, yaw = 0, scale = 1) {
  const pan = room.pans[b.pan];
  if (b.fall) return falling(room, matrices, b, yaw, scale);
  const w = onFloor(room, pan, matrices[b.pan], b.x, Math.max(0, b.y), b.z);
  const lean = 1 - upright;
  return multiply(placed(w[0], w[1], w[2], pan.tz * RAD * lean, 0, -pan.tx * RAD * lean), placed(0, 0, 0, 0, yaw, 0, scale));
}

function falling(room, matrices, b, yaw, scale) {
  const pan = room.pans[b.pan];
  const w = onFloor(room, pan, matrices[b.pan], b.x, 0, b.z);
  return multiply(placed(w[0], w[1] + b.y, w[2], b.spin * 0.7, yaw, b.spin * 0.9), placed(0, -0.4 * scale, 0, 0, 0, 0, scale));
}
