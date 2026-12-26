/** Joins neighbouring rooms with bridges, and hangs the secret shelves just outside their edges. */
import { heightWith, USUAL_KG } from '../rules/doors-open-at-one-tilt.js';
import { panAt } from '../sim/floor-cells.js';

const TURN = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const FACING = { N: 'S', S: 'N', E: 'W', W: 'E' };

/** The point where a side of a room ends, `at` metres off its middle. Lays floor there if the map left none. */
export function edgePoint(room, side, at = 0) {
  const [nx, nz] = TURN[side];
  const across = nx === 0 ? Math.floor(room.w / 2 + at) : Math.floor(room.d / 2 + at);
  const length = nx === 0 ? room.d : room.w;
  for (let k = 0; k < length; k++) {
    const deep = nx + nz > 0 ? length - 1 - k : k;
    const i = nx === 0 ? across : deep;
    const j = nx === 0 ? deep : across;
    if (room.rows[j]?.[i] === undefined || room.rows[j][i] === ' ') continue;
    return { i, j, x: i + 0.5 - room.w / 2 + nx * 0.5, z: j + 0.5 - room.d / 2 + nz * 0.5, nx, nz };
  }
  return null;
}

function openCell(room, i, j) {
  const cell = room.rows[j]?.[i];
  if (cell !== '#' && cell !== '=' && cell !== ' ') return;
  room.rows[j] = `${room.rows[j].slice(0, i)}.${room.rows[j].slice(i + 1)}`;
}

/** How high an edge hangs with only the furniture on the floor and the usual weigher standing at it. */
export function usualHeight(room, x, z) {
  return heightWith(room, room.bodies.filter((b) => b.kind !== 'foe'), USUAL_KG, x, z, panAt(room, x));
}

export function addDoor(room, side, other, off = 0) {
  const e = edgePoint(room, side);
  openCell(room, e.i, e.j);
  openCell(room, e.i - e.nx, e.j - e.nz);
  room.doors.push({
    side, toSide: FACING[side], from: room.key, to: other.key, x: e.x, z: e.z, nx: e.nx, nz: e.nz, pan: panAt(room, e.x),
    bridge: usualHeight(room, e.x, e.z) + off, barred: false, crossed: false,
  });
}

export function joinRooms(a, b, side, offA = 0, offB = 0) {
  addDoor(a, side, b, offA);
  addDoor(b, FACING[side], a, offB);
}

/** Hangs one shelf by a free stretch of edge. Some hang low, some high enough that a far chain has to go. */
export function hangShelf(room, dice, number) {
  const sides = ['N', 'E', 'W', 'S'];
  for (let tries = 0; tries < 40; tries++) {
    const side = sides[Math.floor(dice() * 4)];
    const span = (side === 'N' || side === 'S' ? room.w : room.d) / 2 - 1.5;
    const at = (dice() * 2 - 1) * span;
    const e = edgePoint(room, side, at);
    if (!e || room.rows[e.j][e.i] !== '.') continue;
    if (room.doors.some((d) => Math.hypot(d.x - e.x, d.z - e.z) < 2.4) || room.shelves.some((s) => Math.hypot(s.x - e.x, s.z - e.z) < 2)) continue;
    const off = [-0.75, -1.05, 0.5, -0.55, 0.7][number % 5];
    room.shelves.push({ x: e.x, z: e.z, nx: e.nx, nz: e.nz, pan: panAt(room, e.x), h: usualHeight(room, e.x, e.z) + off, number, found: false });
    return true;
  }
  return false;
}
