/** Cuts a room out of stone: tiles, runners of cloth, walls and low parapets, and the rock keel hanging under it. */
import { shape } from '../draw/mesh-from-shapes.js';
import { mix, speck } from './colours.js';
import { dressOf } from './stone-and-cloth-of-every-floor.js';

const STONE = { grain: 0.85, gloss: 0.12 };

/** One mesh for one pan, in coordinates around the pan's middle. A room that falls keeps the stone and cloth of the floor it was built on. */
export function roomShapes(room, pan) {
  const land = dressOf(Number.parseInt(room.key.slice(1), 10));
  const mine = (i) => room.pans.length === 1 || (i >= room.w / 2 ? 1 : 0) === pan.i;
  const at = (i, j) => (i < 0 || j < 0 || i >= room.w || j >= room.d || !mine(i) ? ' ' : room.rows[j][i]);
  const edge = edgeDistance(room, at);
  return shape((s) => {
    for (let j = 0; j < room.d; j++) {
      for (let i = 0; i < room.w; i++) {
        const cell = at(i, j);
        if (cell === ' ') continue;
        const x = i + 0.5 - room.w / 2 - pan.cx;
        const z = j + 0.5 - room.d / 2 - pan.cz;
        const luck = speck(i, j, room.gx * 7 + room.floor);
        keel(s, x, z, edge[j * room.w + i], luck, land);
        if (cell === '#' || cell === '=') wall(s, room, at, i, j, x, z, cell, luck, land);
        else tile(s, room, i, j, x, z, cell, luck, land);
        rim(s, at, i, j, x, z, land);
      }
    }
    drapes(s, room, at, pan, land);
  });
}

/** How many cells each cell is from open air, for how deep the rock hangs. */
function edgeDistance(room, at) {
  const out = new Array(room.w * room.d).fill(0);
  for (let ring = 1; ring < 6; ring++) {
    for (let j = 0; j < room.d; j++) {
      for (let i = 0; i < room.w; i++) {
        if (at(i, j) === ' ' || out[j * room.w + i] !== ring - 1) continue;
        const inner = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => at(i + a, j + b) !== ' ' && (out[(j + b) * room.w + i + a] ?? 0) >= ring - 1);
        if (inner) out[j * room.w + i] = ring;
      }
    }
  }
  return out;
}

function tile(s, room, i, j, x, z, cell, luck, land) {
  const lift = (luck - 0.5) * 0.035;
  if (cell === ',') {
    s.paint(mix('#3f9f93', '#72c4ae', luck), { gloss: 0.95, grain: 0.15 });
    s.put(x, -0.2 + lift * 0.4, z, (q) => q.block(0.98, 0.4, 0.98, 0.05));
    return;
  }
  if (cell === ':') {
    s.paint('#4a4640', { metal: 0.7, gloss: 0.5 });
    for (const k of [-0.36, -0.12, 0.12, 0.36]) {
      s.put(x + k, -0.05, z, (q) => q.block(0.09, 0.12, 1, 0.02));
      s.put(x, -0.08, z + k, (q) => q.block(1, 0.08, 0.06, 0.02));
    }
    return;
  }
  const pale = (i + j) % 2 === 0;
  const colour = mix(land.stone, pale ? '#fff6df' : land.trim, 0.12 + luck * 0.2);
  s.paint(colour, STONE);
  if (cell === '%') {
    s.paint(mix(colour, '#8d7a62', 0.45), STONE);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const wry = speck(i * 2 + a, j * 2 + b, 5) - 0.5;
      s.put(x + a * 0.25, -0.2 + wry * 0.06, z + b * 0.25, (q) => q.block(0.45, 0.36, 0.45, 0.04), wry * 0.16, wry * 0.3, wry * 0.12);
    }
    return;
  }
  s.put(x, -0.22 + lift, z, (q) => q.block(0.985, 0.44, 0.985, 0.045));
  if (onRunner(room, i, j)) runner(s, room, i, j, x, z, land);
}

const middleRow = (room) => Math.floor(room.d / 2);
const middleColumn = (room) => Math.floor(room.w / 2);
function onRunner(room, i, j) {
  const along = room.doors.some((d) => d.side === 'E' || d.side === 'W') || room.startAt;
  const down = room.doors.some((d) => d.side === 'N' || d.side === 'S') && room.pans.length === 1;
  return (along && j === middleRow(room)) || (down && i === middleColumn(room));
}

/** The runner that leads from door to door. */
function runner(s, room, i, j, x, z, land) {
  const along = j === middleRow(room);
  s.paint(land.cloth, { soft: 1, gloss: 0.05, grain: 0.25 });
  const w = along ? 1 : 0.74;
  const d = along ? 0.74 : 1;
  s.put(x, 0.012, z, (q) => q.block(w, 0.05, d, 0.012));
  s.paint(land.metal, { metal: 0.5, gloss: 0.5 });
  for (const k of [-0.33, 0.33]) s.put(x + (along ? 0 : k), 0.03, z + (along ? k : 0), (q) => q.block(along ? 1 : 0.045, 0.03, along ? 0.045 : 1, 0.008));
}

function wall(s, room, at, i, j, x, z, cell, luck, land) {
  s.paint(mix(land.stone, land.trim, 0.25 + luck * 0.3), STONE);
  s.put(x, -0.2, z, (q) => q.block(1, 0.4, 1, 0.04));
  if (cell === '=') {
    const wide = at(i - 1, j) === '=' || at(i + 1, j) === '=';
    s.put(x, 0.2, z, (q) => q.block(wide ? 1 : 0.62, 0.42, wide ? 0.62 : 1, 0.05));
    s.paint(mix(land.trim, '#fff2d8', 0.35), STONE);
    s.put(x, 0.47, z, (q) => q.block(wide ? 1.02 : 0.76, 0.14, wide ? 0.76 : 1.02, 0.04));
    return;
  }
  const outer = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(i + a, j + b) === ' ');
  const north = j <= 1;
  if (!outer) return pillar(s, x, z, land);
  const tall = north ? 2.15 : j >= room.d - 2 ? 0.8 : 1.35;
  let y = 0;
  for (let course = 0; y < tall - 0.1; course++) {
    const h = Math.min(0.54, tall - y);
    const wry = speck(i + course * 3, j, 9);
    s.paint(mix(land.stone, land.trim, 0.2 + wry * 0.45), STONE);
    if (course % 2) s.put(x, y + h / 2, z, (q) => q.block(0.98, h, 0.98, 0.05));
    else {
      s.put(x - 0.25, y + h / 2, z, (q) => q.block(0.49, h, 0.98, 0.05));
      s.put(x + 0.25, y + h / 2, z, (q) => q.block(0.49, h, 0.96, 0.05));
    }
    y += h;
  }
  s.paint(land.trim, STONE);
  s.put(x, tall + 0.08, z, (q) => q.block(1.1, 0.18, 1.1, 0.05));
  if (north && (i * 5 + room.floor) % 3 === 0) banner(s, x, tall, z + 0.52, land);
  return undefined;
}

function banner(s, x, top, z, land) {
  s.paint(land.metal, { metal: 0.9, gloss: 0.6 });
  s.put(x - 0.42, top - 0.12, z + 0.05, (q) => q.tube(0.03, 0.03, 0.84, 8), 0, 0, -Math.PI / 2);
  s.paint(land.cloth, { soft: 1, gloss: 0.05, grain: 0.3 });
  s.put(x, top - 0.12, z + 0.05, (q) => q.sheet([[-0.34, 0], [-0.34, -1.35], [0, -1.62], [0.34, -1.35], [0.34, 0]], 0.03));
  s.paint(land.metal, { metal: 0.6, gloss: 0.5 });
  s.put(x, top - 0.68, z + 0.075, (q) => q.ring(0.15, 0.03, 14, 6), Math.PI / 2);
  s.put(x, top - 0.68, z + 0.08, (q) => q.block(0.44, 0.045, 0.03, 0.01));
}

function pillar(s, x, z, land) {
  s.paint(mix(land.stone, land.trim, 0.35), STONE);
  s.put(x, 0, z, (q) => q.turned([[0.5, 0], [0.5, 0.22], [0.36, 0.34], [0.33, 1.45], [0.36, 1.55]], 8, true));
  s.paint(land.trim, STONE);
  s.put(x, 1.55, z, (q) => q.turned([[0.36, 0], [0.52, 0.16], [0.52, 0.32], [0, 0.32]], 8, true));
  s.paint(land.metal, { metal: 0.9, gloss: 0.6 });
  s.put(x, 0.84, z, (q) => q.ring(0.36, 0.04, 16, 6));
}

/** Rock hanging under the floor, deeper toward the middle. */
function keel(s, x, z, distance, luck, land) {
  const deep = 0.55 + distance * 0.72 + luck * (0.6 + distance * 0.35);
  s.paint(mix(mix(land.stone, '#8a6f55', 0.42), land.keel, Math.min(0.55, distance * 0.13 + luck * 0.16)), { grain: 1, gloss: 0.05 });
  s.put(x, -0.38 - deep / 2, z, (q) => q.block(1.06 - luck * 0.16, deep, 1.06 - luck * 0.2, 0.13), 0, (luck - 0.5) * 0.34, 0);
}

/** A worn curb wherever the floor ends in air. */
function rim(s, at, i, j, x, z, land) {
  const cell = at(i, j);
  if (cell === '#' || cell === '=') return;
  s.paint(land.metal, { metal: 0.75, gloss: 0.5, grain: 0.2 });
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (at(i + a, j + b) !== ' ') continue;
    s.put(x + a * 0.46, 0.015, z + b * 0.46, (q) => q.block(a ? 0.13 : 0.96, 0.07, b ? 0.13 : 0.96, 0.02));
  }
}

/** Long cloths hung from the south edge, so that every room carries its colour from below as well. */
function drapes(s, room, at, pan, land) {
  for (let i = 1; i < room.w - 1; i++) {
    if ((i + room.floor) % 4 !== 1) continue;
    let j = room.d - 1;
    while (j > 0 && at(i, j) === ' ') j--;
    if (j < room.d - 3 || at(i, j) === ' ') continue;
    const long = 1.5 + speck(i, 3, room.floor) * 1.3;
    s.paint(land.cloth, { soft: 1, gloss: 0.05, grain: 0.35 });
    s.put(i + 0.5 - room.w / 2 - pan.cx, -0.42, j + 1.02 - room.d / 2, (q) => q.sheet([[-0.36, 0], [-0.36, -long], [0, -long - 0.3], [0.36, -long], [0.36, 0]], 0.035));
    s.paint(land.metal, { metal: 0.7, gloss: 0.5 });
    s.put(i + 0.5 - room.w / 2 - pan.cx, -0.42, j + 1.04 - room.d / 2, (q) => q.block(0.84, 0.08, 0.08, 0.02));
  }
}
