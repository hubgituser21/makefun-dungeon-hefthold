/** Low walls hold only so much. When enough weight piles up against one on a steep floor it breaks, and the pile pours out. */
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { setCell } from './floor-cells.js';

const STEEP = 19;
const HOLDS_KG = 190;
const LOOKS_EVERY = 20;

export function strainParapets(room) {
  if (room.tick % LOOKS_EVERY !== 0) return;
  for (const pan of room.pans) {
    const deg = steepness(pan);
    if (deg < STEEP) continue;
    const wall = heaviestLeanedWall(room, pan, deg);
    if (!wall) continue;
    setCell(room, wall.x, wall.z, '.');
    room.events.push({ t: 'parapet', x: wall.x, z: wall.z, kg: Math.round(wall.kg) });
  }
}

/** The low wall with the most kilograms pressed against it from uphill, if that is more than it holds. */
function heaviestLeanedWall(room, pan, deg) {
  let worst = null;
  for (let j = 0; j < room.d; j++) {
    for (let i = 0; i < room.w; i++) {
      if (room.rows[j][i] !== '=') continue;
      const x = i + 0.5 - room.w / 2;
      const z = j + 0.5 - room.d / 2;
      let kg = 0;
      for (const b of room.bodies) {
        if (b.fall || b.pan !== pan.i || b.y > 0.2) continue;
        const dx = x - b.x;
        const dz = z - b.z;
        if (dx * dx + dz * dz > 2.4 || dx * pan.tx + dz * pan.tz < 0.3 * deg) continue;
        kg += b.kg;
      }
      if (kg > HOLDS_KG && (!worst || kg > worst.kg)) worst = { x, z, kg };
    }
  }
  return worst;
}
