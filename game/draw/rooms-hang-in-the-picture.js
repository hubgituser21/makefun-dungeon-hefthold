/** Puts one hanging room into the picture: its slab, chains up into the light, lamps, doors, shelves and the sinking scale. */
import { hangTorch, swingTorch } from '../rules/torches-swing-with-the-room.js';
import { LANDS } from '../rules/12-floors-each-on-fewer-chains.js';
import { doorOpen } from '../rules/doors-open-at-one-tilt.js';
import { roomShapes } from '../models/room-of-hewn-stone.js';
import { lightOf } from '../models/colours.js';
import { multiply, placed } from './matrices.js';
import { FLOOR_DROP, floorLevel, onFloor, panMatrix } from './where-things-stand.js';

const LINK = 0.62;
const ARM = 1.45;
const ARM_TOP = 3.8;
export const CHAIN_TOP = 15;

/** Builds a pan's mesh when it is first seen, and again when a bite or a broken wall has changed it. */
export function roomMesh(meshes, room, pan, mayBuild) {
  const name = `room/${room.key}/${pan.i}`;
  const known = meshes.byName.get(name);
  if (known && known.shape === room.shape && known.floor === room.floor && known.doors === room.doors.length) return name;
  if (!mayBuild()) return known ? name : null;
  meshes.drop(name);
  meshes.add(name, roomShapes(room, pan));
  Object.assign(meshes.byName.get(name), { shape: room.shape, floor: room.floor, doors: room.doors.length });
  return name;
}

export function drawRoomShell(picture, world, room, here, time) {
  const { meshes } = picture;
  const matrices = room.pans.map((pan) => panMatrix(room, pan));
  room.pans.forEach((pan, k) => {
    const name = roomMesh(meshes, room, pan, () => picture.mayBuild(here));
    if (name) meshes.put(name, matrices[k]);
  });
  drawChains(picture, room, matrices, time, here);
  if (room.beam) drawBeam(meshes, room, room.floor > picture.floor ? 5 : 14);
  drawDoors(picture, world, room, matrices, here);
  drawShelves(meshes, room);
  if (room.liftAt) {
    const m = matrices[room.liftAt.x > 0 && room.pans.length > 1 ? 1 : 0];
    const pan = room.pans[room.liftAt.x > 0 && room.pans.length > 1 ? 1 : 0];
    meshes.put('scale', multiply(m, placed(room.liftAt.x - pan.cx, 0.03, room.liftAt.z - pan.cz)));
  }
  return matrices;
}

/** Chains between the eye and the weigher, or the boss, turn glassy, so that nothing hides the fight. */
const hidesTheFight = (picture, x, y, z) => Math.min(...picture.watched.map((spot) => inTheWay(picture.camera.eye, spot, x, y, z)));

function inTheWay(eye, [px, py, pz], x, y, z) {
  const dx = px - eye[0];
  const dy = py - eye[1];
  const dz = pz - eye[2];
  const t = ((x - eye[0]) * dx + (y - eye[1]) * dy + (z - eye[2]) * dz) / (dx * dx + dy * dy + dz * dz);
  if (t > 1 || t < 0) return 0;
  const off = Math.hypot(x - eye[0] - dx * t, y - eye[1] - dy * t, z - eye[2] - dz * t);
  return -0.8 * Math.max(0, Math.min(1, (3.4 - off) / 1.4));
}

/** Chains of a room that hangs nearer to the eye would cross the whole picture, so they stay glass above the floor. */
const crossesThePicture = (picture, room, y) => (room.oz > picture.hereZ && y > floorLevel(room.floor) + 1.5 ? -0.93 : 0);

function drawChains(picture, room, matrices, time, here) {
  const { meshes } = picture;
  const top = floorLevel(room.floor) + (room.beam ? 7.2 : room.floor > picture.floor ? FLOOR_DROP - 6.5 : CHAIN_TOP);
  for (const c of room.chains) {
    const pan = room.pans[c.pan];
    const m = matrices[c.pan];
    const foot = onFloor(room, pan, m, c.x, 0.62, c.z);
    meshes.put(c.cut ? 'bracket-broken' : 'bracket', multiply(m, placed(c.x - pan.cx, 0, c.z - pan.cz)));
    const worn = c.hp < c.max * 0.5 || c.sound;
    const from = c.cut ? foot[1] + 4.5 + (c.x > 0 ? 1.2 : 0) : foot[1] + 0.34;
    const sway = c.cut ? Math.sin(time * 1.3 + c.x) * 0.35 : 0;
    const jolt = (c.shake ?? 0) * Math.sin(time * 60) * 0.06;
    for (let k = 0, y = from; y < top + 3; k++, y += LINK) {
      const loose = c.cut ? sway * (1 - Math.min(1, (y - from) / 9)) : 0;
      const big = c.sound ? 1.7 : 1.18;
      meshes.put(worn && !c.sound ? 'chain-worn' : 'chain-link', placed(foot[0] + loose + jolt, y, foot[2] + loose * 0.4, 0, k % 2 ? Math.PI / 2 : 0, Math.PI / 2, big), 1, 1, 1, here ? hidesTheFight(picture, foot[0], y, foot[2]) : room.floor === picture.floor ? crossesThePicture(picture, room, y) : 0);
      if (c.sound) y += LINK * 0.45;
    }
  }
}

function drawBeam(meshes, room, links) {
  const y = floorLevel(room.floor) + 8;
  const [a, b] = room.pans;
  const lean = Math.atan2(b.lift - a.lift, 10.4);
  meshes.put('beam', placed(room.ox, y, room.oz, 0, 0, lean));
  for (let k = 0; k < links; k++) meshes.put('chain-link', placed(room.ox, y + 0.8 + k * 0.9, room.oz, 0, k % 2 ? Math.PI / 2 : 0, Math.PI / 2, 1.7));
}

/** A bridge between two rooms hangs level at the height it was built for; its bars sink when both sills meet it. */
function drawDoors(picture, world, room, matrices, here) {
  const { meshes } = picture;
  for (const d of room.doors) {
    const pan = room.pans[d.pan];
    const across = d.nx === 0;
    for (const k of [-0.85, 0.85]) {
      meshes.put('door-post', multiply(matrices[d.pan], placed(d.x - pan.cx - d.nx * 0.24 + (across ? k : 0), 0, d.z - pan.cz - d.nz * 0.24 + (across ? 0 : k))));
    }
    const other = world.rooms[d.to];
    const far = other.doors.find((e) => e.to === room.key && e.side === d.toSide);
    if (!far || (d.side !== 'E' && d.side !== 'S')) {
      if (far && here) drawBars(picture, world, room, d, across);
      continue;
    }
    const a = [room.ox + d.x, floorLevel(room.floor) + d.bridge, room.oz + d.z];
    const b = [other.ox + far.x, floorLevel(other.floor) + far.bridge, other.oz + far.z];
    drawBridge(meshes, a, b);
    if (here) drawBars(picture, world, room, d, across);
  }
}

function drawBridge(meshes, a, b) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  const pitch = Math.asin((b[1] - a[1]) / (long || 1));
  const n = Math.max(2, Math.round(long / 0.36));
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const sag = Math.sin(t * Math.PI) * 0.22;
    meshes.put('bridge-plank', placed(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.06 - sag, a[2] + (b[2] - a[2]) * t, 0, yaw, pitch), 0.9 + (k % 3) * 0.1, 0.9 + (k % 3) * 0.08, 0.9 + (k % 3) * 0.06);
  }
  for (const side of [-0.7, 0.7]) {
    const middle = [(a[0] + b[0]) / 2 + Math.sin(yaw) * side, (a[1] + b[1]) / 2 + 0.42, (a[2] + b[2]) / 2 + Math.cos(yaw) * side];
    meshes.put('bridge-rail', placed(...middle, 0, yaw, pitch, long, 0.7, 0.7));
  }
}

function drawBars(picture, world, room, d, across) {
  const open = doorOpen(world.rooms, room, d, world.weigher.stats.slack);
  const key = `${room.key}${d.side}`;
  const was = picture.bars.get(key) ?? (open ? 0 : 1);
  const now = was + ((open ? 0 : 1) - was) * 0.14;
  picture.bars.set(key, now);
  if (now < 0.04) return;
  const y = floorLevel(room.floor) + d.bridge - 1.3 * (1 - now);
  picture.meshes.put('bridge-bars', placed(room.ox + d.x + d.nx * 0.3, y, room.oz + d.z + d.nz * 0.3, 0, across ? Math.PI / 2 : 0));
}

function drawShelves(meshes, room) {
  for (const s of room.shelves) {
    const x = room.ox + s.x + s.nx * 0.95;
    const z = room.oz + s.z + s.nz * 0.95;
    const y = floorLevel(room.floor) + s.h;
    const yaw = Math.atan2(-s.nx, -s.nz);
    meshes.put('shelf', placed(x, y - 0.1, z, 0, yaw));
    if (s.found) meshes.put('shelf-prize', placed(x, y, z, 0, yaw));
    for (const [a, b] of [[-0.5, -0.4], [0.5, -0.4]]) meshes.put('scale-chain', placed(x + Math.cos(yaw) * a + Math.sin(yaw) * b, y, z - Math.sin(yaw) * a + Math.cos(yaw) * b, 0, 0, 0, 1, CHAIN_TOP, 1));
  }
}

/** Where a room's two lamp arms are bolted: the corners at the back, turned toward the middle. */
function lampFeet(room) {
  if (room.lampFeet && room.lampFeet.shape === room.shape) return room.lampFeet;
  const feet = [];
  for (const side of [-1, 1]) {
    let best = null;
    let bestGap = Infinity;
    for (let j = 0; j < room.d; j++) {
      for (let i = 0; i < room.w; i++) {
        if (room.rows[j][i] === ' ') continue;
        const x = i + 0.5 - room.w / 2;
        const z = j + 0.5 - room.d / 2;
        const gap = Math.hypot(x - side * room.w * 0.36, z + room.d * 0.34);
        if (gap < bestGap) {
          bestGap = gap;
          best = { x, z };
        }
      }
    }
    feet.push({ ...best, pan: room.pans.length > 1 && best.x > 0 ? 1 : 0, yaw: Math.atan2(-(room.d * 0.05 - best.z), -best.x) });
  }
  feet.shape = room.shape;
  room.lampFeet = feet;
  return feet;
}

/** Swings and draws a room's lamps. Returns the lights they give. */
export function drawLamps(picture, room, matrices, dt, time) {
  const { meshes } = picture;
  const land = LANDS[room.land - 1];
  let lamps = picture.lamps.get(room.key);
  const feet = lampFeet(room);
  if (!lamps) picture.lamps.set(room.key, (lamps = []));
  return feet.map((foot, k) => {
    const pan = room.pans[foot.pan];
    const m = matrices[foot.pan];
    meshes.put('lamp-arm', multiply(m, placed(foot.x - pan.cx, 0, foot.z - pan.cz, 0, foot.yaw)));
    const hook = onFloor(room, pan, m, foot.x + Math.cos(foot.yaw) * ARM, ARM_TOP, foot.z - Math.sin(foot.yaw) * ARM);
    const lamp = lamps[k] ?? (lamps[k] = hangTorch(hook));
    if (Math.hypot(lamp.x - hook[0], lamp.y - hook[1], lamp.z - hook[2]) > 4) Object.assign(lamp, hangTorch(hook));
    const steps = Math.min(6, Math.max(1, Math.round(dt * 120)));
    for (let n = 0; n < steps; n++) swingTorch(lamp, hook, dt / steps);
    const lean = [lamp.x - hook[0], lamp.y - hook[1], lamp.z - hook[2]];
    const rx = Math.atan2(-lean[2], -lean[1]);
    const rz = Math.atan2(lean[0], -lean[1]);
    meshes.put('lamp-rod', placed(lamp.x, lamp.y, lamp.z, rx, 0, rz, 1, 1.1, 1));
    meshes.put('lamp', placed(lamp.x, lamp.y, lamp.z, rx, 0, rz, 1.35));
    meshes.put('glow-coals', placed(lamp.x, lamp.y - 0.02, lamp.z, rx, 0, rz, 1.35));
    const lick = 0.85 + Math.sin(time * 13 + k * 4) * 0.12 + Math.sin(time * 23 + k) * 0.08;
    meshes.put('glow-flame', placed(lamp.x, lamp.y + 0.05, lamp.z, rx * 0.4, time * 3, rz * 0.4, 1.3, 1.25 * lick, 1.3));
    return { x: lamp.x, y: lamp.y + 0.22, z: lamp.z, strength: 0.94 + lick * 0.08, warm: lightOf(land.name === 'THE RAIN CISTERNS' ? '#ffb066' : '#ff9a48') };
  });
}
