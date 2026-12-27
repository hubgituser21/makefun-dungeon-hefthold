/** The dungeon drawn as what it is, a hanging mobile: a bar for each floor, rooms under it, each leaning as it leans now. */
import { heldByBallast, wayBackOpen } from '../rules/doors-open-at-one-tilt.js';
import { chainsLeft } from '../rules/cut-chains-stay-cut-for-good.js';
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { FLOORS, LANDS } from '../rules/12-floors-each-on-fewer-chains.js';

const INK = '#2b1712';
const RED = '#d8402a';
const DARK_RED = '#8f1f17';
const BRASS = '#c9973f';
const RAD = Math.PI / 180;
const FONT = 'Bahnschrift, "DIN Alternate", "Arial Narrow", sans-serif';

const byPlace = (a, b) => a.gx + a.gz * 0.34 - (b.gx + b.gz * 0.34);

/** Where every room hangs in the drawing: one row for each floor, in the order the rooms stand. */
export function layMobile(world, from, to, box) {
  const tier = box.h / (to - from + 1);
  const spots = new Map();
  let most = 1;
  for (let f = from; f <= to; f++) most = Math.max(most, world.floors[f - 1].keys.length);
  const wide = Math.min(box.w / most, tier * 1.75);
  for (let f = from; f <= to; f++) {
    const rooms = world.floors[f - 1].keys.map((k) => world.rooms[k]).sort(byPlace);
    rooms.forEach((room, k) => {
      const x = box.x + box.w / 2 + (k - (rooms.length - 1) / 2) * wide;
      spots.set(room.key, { room, x, y: box.y + (f - from + 0.7) * tier + (k % 2 ? tier * 0.04 : 0), bar: box.y + (f - from + 0.22) * tier, w: wide * 0.76, h: tier * 0.2 });
    });
  }
  return { spots, tier, wide };
}

/** Draws the mobile into any canvas. Rooms not yet entered are pale; their contents are not told. */
export function drawMobile(pen, world, { from, to, box, time = 0, words = true }) {
  const { spots, tier } = layMobile(world, from, to, box);
  const thick = Math.max(1.5, tier * 0.028);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  for (let f = from; f <= to; f++) drawBar(pen, world, f, spots, box, tier, thick, from);
  for (const spot of spots.values()) drawLinks(pen, world, spot, spots, thick);
  for (const spot of spots.values()) drawPlate(pen, world, spot, thick, time, words);
  if (words) for (let f = from; f <= to; f++) drawTag(pen, world, f, spots, box, tier, thick);
  return spots;
}

function drawBar(pen, world, floor, spots, box, tier, thick, from) {
  const row = [...spots.values()].filter((s) => s.room.floor === floor);
  if (!row.length) return;
  const y = row[0].bar;
  const x0 = Math.min(...row.map((s) => s.x)) - row[0].w * 0.42;
  const x1 = Math.max(...row.map((s) => s.x)) + row[0].w * 0.42;
  pen.strokeStyle = '#3b2a22';
  pen.lineWidth = thick * 1.3;
  line(pen, (x0 + x1) / 2, y, (x0 + x1) / 2, floor === from ? box.y - tier : y - tier * 0.5);
  pen.strokeStyle = floor === world.floor ? RED : BRASS;
  pen.lineWidth = thick * 3.4;
  line(pen, x0, y, x1, y);
}

/** Why this floor is harder than the one above it, on a paper tag at the end of its bar. */
function drawTag(pen, world, floor, spots, box, tier, thick) {
  const row = [...spots.values()].find((s) => s.room.floor === floor);
  if (!row) return;
  const size = Math.round(tier * 0.19);
  const here = floor === world.floor;
  const text = `${floor}  ${FLOORS[floor - 1].why}`;
  pen.font = `800 ${size}px ${FONT}`;
  pen.textAlign = 'left';
  pen.textBaseline = 'middle';
  const w = pen.measureText(text).width + size;
  const y = row.bar - size * 0.62;
  pen.fillStyle = here ? RED : '#f6ead0';
  pen.strokeStyle = INK;
  pen.lineWidth = thick * 0.8;
  pen.fillRect(box.x, y - size * 0.66, w, size * 1.32);
  pen.strokeRect(box.x, y - size * 0.66, w, size * 1.32);
  pen.fillStyle = here ? '#fff6df' : INK;
  pen.fillText(text, box.x + size * 0.5, y + size * 0.06);
}

function drawPlate(pen, world, { room, x, y, bar, w, h }, thick, time, words) {
  const here = room.key === world.here;
  const pan = room.pans[0];
  const other = room.pans[1];
  const tilt = other ? (other.lift - pan.lift) * -4.2 : pan.tx;
  const swing = here ? Math.sin(time * 1.6) * 0.6 : 0;
  const lean = (room.fallenFrom ? 17 : tilt * 1.15 + swing) * RAD;
  const land = LANDS[room.land - 1];
  const cx = Math.cos(lean);
  const sx = Math.sin(lean);
  const corner = (u, v) => [x + u * cx - v * sx, y + u * sx + v * cx];
  room.chains.slice(0, 4).forEach((c, k) => {
    const u = [-0.46, -0.2, 0.2, 0.46][k] * w;
    const foot = corner(u, -h * 0.3);
    pen.lineWidth = thick * 1.15;
    if (c.cut) {
      pen.strokeStyle = RED;
      line(pen, x + u, bar, x + u + 3, bar + (y - bar) * 0.3);
      line(pen, foot[0], foot[1], foot[0] - 3, foot[1] - (y - bar) * 0.16);
      if (words && c.snapped) cross(pen, x + u + 2, bar + (y - bar) * 0.45, thick * 3.2);
    } else {
      pen.strokeStyle = '#4a372c';
      line(pen, x + u, bar, foot[0], foot[1]);
    }
  });
  const slab = [corner(-w / 2, -h / 2), corner(w / 2, -h / 2), corner(w / 2, h / 2), corner(-w / 2, h / 2)];
  const top = [corner(-w / 2 + h * 0.5, -h * 1.05), corner(w / 2 + h * 0.5, -h * 1.05)];
  pen.globalAlpha = room.seen ? 1 : 0.55;
  shape(pen, slab, here ? RED : room.fallenFrom ? DARK_RED : land.trim, INK, thick);
  shape(pen, [slab[0], top[0], top[1], slab[1]], here ? '#ff7a4d' : land.stone, INK, thick);
  pen.globalAlpha = 1;
  if (room.fallenFrom) drawFallen(pen, x, y, lean, h);
  if (here) drawYou(pen, x + (world.weigher.x / room.w) * w, y - h * 0.8, h);
  if (!words || !room.seen) return;
  const silver = room.bodies.reduce((n, b) => n + (b.kind === 'silver' || b.kind === 'anvil' || b.kind === 'corpse' ? b.kg : 0), 0);
  if (silver > 0 && !here) drawPile(pen, ...corner(tilt * w * 0.024, -h * 0.8), h, silver);
}

/** A room that came down from the floor above says so on its own slab. */
function drawFallen(pen, x, y, lean, h) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(lean);
  pen.fillStyle = '#fff6df';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = `800 ${Math.round(h * 0.98)}px ${FONT}`;
  pen.fillText('FELL', 0, h * 0.06);
  pen.restore();
}

function drawLinks(pen, world, spot, spots, thick) {
  for (const d of spot.room.doors) {
    const next = spots.get(d.to);
    if (!next || next.room.floor !== spot.room.floor || d.to < spot.room.key) continue;
    if (!spot.room.seen && !next.room.seen) continue;
    const far = next.room.doors.find((e) => e.to === spot.room.key);
    const open = wayBackOpen(spot.room, d) && wayBackOpen(next.room, far);
    const held = heldByBallast(spot.room, d) || heldByBallast(next.room, far);
    pen.strokeStyle = open ? BRASS : RED;
    pen.lineWidth = thick * (held ? 2.4 : 1.5);
    pen.setLineDash(open ? [] : [thick * 2, thick * 3]);
    const low = Math.abs(spot.x - next.x) * 0.2 + spot.h;
    pen.beginPath();
    pen.moveTo(spot.x, spot.y);
    pen.quadraticCurveTo((spot.x + next.x) / 2, Math.max(spot.y, next.y) + low, next.x, next.y);
    pen.stroke();
    pen.setLineDash([]);
    if (held && open) drawPile(pen, (spot.x + next.x) / 2, (Math.max(spot.y, next.y) + low + (spot.y + next.y) / 2) / 2 + spot.h * 0.4, spot.h * 1.5, 200);
  }
}

function drawYou(pen, x, y, h) {
  pen.fillStyle = '#fff6df';
  pen.strokeStyle = INK;
  pen.lineWidth = Math.max(1.2, h * 0.12);
  pen.beginPath();
  pen.moveTo(x - h * 0.42, y);
  pen.lineTo(x, y - h * 1.35);
  pen.lineTo(x + h * 0.42, y);
  pen.closePath();
  pen.fill();
  pen.stroke();
  pen.fillStyle = BRASS;
  pen.beginPath();
  pen.arc(x, y - h * 1.35, h * 0.36, 0, 7);
  pen.fill();
  pen.stroke();
}

function drawPile(pen, x, y, h, kg) {
  const r = h * (0.24 + Math.min(0.34, kg / 420));
  pen.fillStyle = BRASS;
  pen.strokeStyle = INK;
  pen.lineWidth = Math.max(1, h * 0.09);
  pen.beginPath();
  pen.moveTo(x - r, y);
  pen.lineTo(x - r * 0.6, y - r * 1.5);
  pen.lineTo(x + r * 0.6, y - r * 1.5);
  pen.lineTo(x + r, y);
  pen.closePath();
  pen.fill();
  pen.stroke();
}

function shape(pen, points, fill, stroke, width) {
  pen.beginPath();
  points.forEach((p, k) => (k ? pen.lineTo(...p) : pen.moveTo(...p)));
  pen.closePath();
  pen.fillStyle = fill;
  pen.fill();
  pen.strokeStyle = stroke;
  pen.lineWidth = width;
  pen.stroke();
}

function line(pen, x0, y0, x1, y1) {
  pen.beginPath();
  pen.moveTo(x0, y0);
  pen.lineTo(x1, y1);
  pen.stroke();
}

function cross(pen, x, y, r) {
  pen.strokeStyle = RED;
  pen.lineWidth = r * 0.5;
  line(pen, x - r, y - r, x + r, y + r);
  line(pen, x + r, y - r, x - r, y + r);
}

/** What the journey has done to the dungeon, counted from the world itself. */
export function whatHasBeenDone(world) {
  const rooms = Object.values(world.rooms).filter((r) => r.seen || r.fallenFrom);
  const cut = rooms.reduce((n, r) => n + r.chains.filter((c) => c.snapped).length, 0);
  let held = 0;
  for (const room of rooms) for (const d of room.doors) if (d.crossed && heldByBallast(room, d)) held++;
  return { seen: rooms.length, all: Object.keys(world.rooms).length, cut, held, fallen: world.fallenRooms, tipped: world.tippedOff, steepest: Math.round(Math.max(0, ...rooms.map((r) => steepness(r.pans[0])))), chains: rooms.reduce((n, r) => n + chainsLeft(r), 0) };
}
