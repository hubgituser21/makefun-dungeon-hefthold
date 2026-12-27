/** Where something came down from the floor above, the stone is broken: a star of cracks and a burst of dust, there to be read on arrival. */
import { floorAt } from '../sim/floor-cells.js';
import { speck } from '../models/colours.js';
import { onFloor } from './where-things-stand.js';

const DARK = [0.05, 0.03, 0.026, 0.88];
const BRUISE = [0.06, 0.036, 0.03, 0.62];
const DUST = [0.82, 0.74, 0.58, 0.36];
const ARMS = 8;
const BENDS = [0, 0.3, 0.62, 1];
const MOST = 24;

export class Cracks {
  constructor() {
    /** Kept beside each room and forgotten with it, so that a new descent begins on whole stone. */
    this.rooms = new WeakMap();
  }

  /** Looks for things that were not here before, breaks the floor under them, and draws every crack of the room. */
  draw(picture, room, matrices) {
    if (!this.rooms.has(room)) this.rooms.set(room, { known: new Set(), cracks: [] });
    const { known, cracks } = this.rooms.get(room);
    const at = (x, z, y = 0.04) => {
      const pan = room.pans[room.pans.length > 1 && x > 0 ? 1 : 0];
      return onFloor(room, pan, matrices[pan.i], x, y, z).slice(0, 3);
    };
    for (const b of room.bodies) {
      if (!b.fromAbove || b.fall || !(b.kg > 3)) continue;
      const name = `${b.id}@${room.floor}`;
      if (known.has(name)) continue;
      known.add(name);
      cracks.push(star(b.x, b.z, 0.75 + b.r * 1.15, known.size - 1 + room.floor * 13));
      if (cracks.length > MOST) cracks.shift();
      picture.sparks.throwOut(at(b.x, b.z, 0.3), 10, DUST, { speed: 5, size: 0.26, life: 0.6, up: 0.8, adds: false, weight: 0, grow: 1.4 });
    }
    for (const crack of cracks) paint(picture.marks, room, crack, at);
  }
}

/** The arms of one star: each runs out in a jagged line that thins to a point, and some split on the way. */
function star(x, z, size, luck) {
  const arms = [];
  const run = (fromX, fromZ, a, long, wide, k) => {
    const line = BENDS.map((t, n) => {
      const off = n === 0 ? 0 : (speck(k, luck, n + 3) - 0.5) * long * 0.34;
      return { x: fromX + Math.cos(a) * long * t - Math.sin(a) * off, z: fromZ + Math.sin(a) * long * t + Math.cos(a) * off, wide: wide * (1 - t) };
    });
    arms.push({ nx: -Math.sin(a), nz: Math.cos(a), line });
    return line;
  };
  for (let k = 0; k < ARMS; k++) {
    const a = ((k + speck(k, luck, 1) * 0.6) / ARMS) * Math.PI * 2;
    const line = run(x, z, a, size * (0.75 + speck(k, luck, 2) * 0.6), size * 0.1, k);
    if (k % 2) run(line[1].x, line[1].z, a + (speck(k, luck, 9) > 0.5 ? 0.75 : -0.75), size * 0.5, size * 0.05, k + 20);
  }
  return { x, z, size, arms };
}

function paint(marks, room, { x, z, size, arms }, at) {
  if (!floorAt(room, x, z)) return;
  const s = size * 0.7;
  marks.spot(at(x - s, z - s), at(x + s, z - s), at(x + s, z + s), at(x - s, z + s), BRUISE);
  for (const { nx, nz, line } of arms) {
    for (let k = 1; k < line.length; k++) {
      const a = line[k - 1];
      const b = line[k];
      if (!floorAt(room, b.x, b.z)) break;
      const [a0, a1] = [at(a.x + nx * a.wide, a.z + nz * a.wide), at(a.x - nx * a.wide, a.z - nz * a.wide)];
      const [b0, b1] = [at(b.x + nx * b.wide, b.z + nz * b.wide), at(b.x - nx * b.wide, b.z - nz * b.wide)];
      marks.tri(a0, a1, b1, DARK);
      marks.tri(a0, b1, b0, DARK);
    }
  }
}
