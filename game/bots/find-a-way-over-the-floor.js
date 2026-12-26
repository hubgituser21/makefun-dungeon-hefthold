/** Shortest way over floor cells, so an autopilot walks around holes, pillars and furniture. */
import { isFloor } from '../sim/floor-cells.js';
import { pansMeet } from '../sim/room-sways-on-its-chains.js';

const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const BULKY = new Set(['statue', 'barrel', 'crate', 'brazier', 'chest', 'stall', 'anvil']);

/** The next point to walk to from (x, z) on the way to (tx, tz), or null when there is no way. */
export function nextStep(room, x, z, tx, tz) {
  const { w, d } = room;
  const cell = (a, n) => Math.max(0, Math.min(n - 1, Math.floor(a + n / 2)));
  const from = cell(z, d) * w + cell(x, w);
  const goal = cell(tz, d) * w + cell(tx, w);
  if (from === goal) return { x: tx, z: tz };
  const closed = blockedCells(room, from, goal);
  const back = new Int32Array(w * d).fill(-1);
  back[goal] = goal;
  const queue = [goal];
  for (let head = 0; head < queue.length; head++) {
    const k = queue[head];
    if (k === from) break;
    const i = k % w;
    const j = (k - i) / w;
    for (const [di, dj] of AROUND) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= w || nj >= d) continue;
      const n = nj * w + ni;
      if (back[n] >= 0 || closed[n]) continue;
      if (di && dj && (closed[j * w + ni] || closed[nj * w + i])) continue;
      if (room.pans.length > 1 && (i < w / 2) !== (ni < w / 2) && !pansMeet(room, j + 0.5 - d / 2)) continue;
      back[n] = k;
      queue.push(n);
    }
  }
  if (back[from] < 0) return null;
  let step = back[from];
  for (let look = 0; look < 1 && step !== goal; look++) step = back[step];
  const i = step % w;
  return { x: i + 0.5 - w / 2, z: (step - i) / w + 0.5 - d / 2 };
}

function blockedCells(room, from, goal) {
  const { w, d } = room;
  const closed = new Uint8Array(w * d);
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (!isFloor(room.rows[j][i])) closed[j * w + i] = 1;
  for (const b of room.bodies) {
    if (!BULKY.has(b.kind) || b.fall) continue;
    const k = Math.floor(b.z + d / 2) * w + Math.floor(b.x + w / 2);
    if (k !== from && k !== goal && k >= 0 && k < closed.length) closed[k] = 1;
  }
  closed[from] = 0;
  closed[goal] = 0;
  return closed;
}
