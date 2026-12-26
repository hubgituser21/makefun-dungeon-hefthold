/** Reads the square-metre cells of a room: what is floor, what is wall, what is open air. Coordinates are room-local. */
export const VOID = ' ';

export function cellAt(room, x, z) {
  const i = Math.floor(x + room.w / 2);
  const j = Math.floor(z + room.d / 2);
  if (i < 0 || j < 0 || i >= room.w || j >= room.d) return VOID;
  return room.rows[j][i];
}

export const cellIndex = (room, x, z) => {
  const i = Math.floor(x + room.w / 2);
  const j = Math.floor(z + room.d / 2);
  return i < 0 || j < 0 || i >= room.w || j >= room.d ? -1 : j * room.w + i;
};

export const isWall = (cell) => cell === '#' || cell === '=';
export const isFloor = (cell) => cell !== VOID && !isWall(cell);
export const floorAt = (room, x, z) => isFloor(cellAt(room, x, z));

export const panAt = (room, x) => (room.pans.length > 1 && x > 0 ? 1 : 0);

/** Swaps one cell of a room for another: a bite taken from the floor, a cracked tile gone. */
export function setCell(room, x, z, cell) {
  const i = Math.floor(x + room.w / 2);
  const j = Math.floor(z + room.d / 2);
  if (i < 0 || j < 0 || i >= room.w || j >= room.d) return;
  const row = room.rows[j];
  room.rows[j] = row.slice(0, i) + cell + row.slice(i + 1);
  room.shape += 1;
}

/** Pushes a circle out of the wall cells around it. Returns true when it touched one. */
export function pushOutOfWalls(room, b) {
  let touched = false;
  const r = b.r * 0.85;
  const ci = Math.floor(b.x + room.w / 2);
  const cj = Math.floor(b.z + room.d / 2);
  for (let j = cj - 1; j <= cj + 1; j++) {
    for (let i = ci - 1; i <= ci + 1; i++) {
      if (i < 0 || j < 0 || i >= room.w || j >= room.d || !isWall(room.rows[j][i])) continue;
      const x0 = i - room.w / 2;
      const z0 = j - room.d / 2;
      const nx = Math.max(x0, Math.min(b.x, x0 + 1));
      const nz = Math.max(z0, Math.min(b.z, z0 + 1));
      let dx = b.x - nx;
      let dz = b.z - nz;
      let gap = Math.hypot(dx, dz);
      if (gap >= r) continue;
      if (gap < 1e-6) {
        dx = b.x - (x0 + 0.5);
        dz = b.z - (z0 + 0.5);
        gap = Math.hypot(dx, dz) || 1;
        b.x = x0 + 0.5 + (dx / gap) * (r + 0.71);
        b.z = z0 + 0.5 + (dz / gap) * (r + 0.71);
      } else {
        b.x = nx + (dx / gap) * r;
        b.z = nz + (dz / gap) * r;
      }
      const into = (b.vx * dx + b.vz * dz) / gap;
      if (into < 0) {
        b.vx -= (into * dx) / gap;
        b.vz -= (into * dz) / gap;
        if (into < -5) b.bumped = -into;
      }
      touched = true;
    }
  }
  return touched;
}
