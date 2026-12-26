/** Moves everything on the floor one step: walking, sliding, flying through the air, and going over the edge. */
import { haulsItselfBack } from '../bosses/bosses-haul-themselves-back.js';
import { gripOn, slide } from '../rules/loot-slides-on-the-floor.js';
import { cellAt, floorAt, isFloor, panAt, pushOutOfWalls, setCell } from './floor-cells.js';
import { pansMeet } from './room-sways-on-its-chains.js';
import { poolAt } from './oil-fire-and-water-run-downhill.js';
import { hurtMonster, hurtPlayer } from './harm-and-death.js';

const FALL_PULL = 24;
const GONE_BELOW = -9;

export function moveBodies(room, dt) {
  for (const b of room.bodies) {
    if (b.fall) falls(room, b, dt);
    else if (b.y > 0 || b.vy > 0) flies(room, b, dt);
    else stands(room, b, dt);
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 6);
    if (b.fresh > 0) b.fresh -= dt;
  }
}

function falls(room, b, dt) {
  b.vy -= FALL_PULL * dt;
  b.y += b.vy * dt;
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  b.spin += dt * 4;
  if (b.y < GONE_BELOW && !b.gone && !haulsItselfBack(room, b)) {
    b.gone = true;
    if (b.kind !== 'player') room.fell.push(b);
    else room.weigherFell = true;
  }
}

function flies(room, b, dt) {
  b.vy -= FALL_PULL * dt;
  b.y += b.vy * dt;
  b.x += (b.vx + b.wx) * dt;
  b.z += (b.vz + b.wz) * dt;
  b.spin += dt * 6;
  if (b.y < 1.2) pushOutOfWalls(room, b);
  b.pan = panAt(room, b.x);
  if (b.y > 0) return;
  if (!floorAt(room, b.x, b.z)) return startFall(room, b);
  const speed = -b.vy;
  b.y = 0;
  b.vy = 0;
  b.vx *= 0.35;
  b.vz *= 0.35;
  if (b.kind === 'foe' || b.kind === 'player') return;
  room.events.push({ t: 'thud', x: b.x, z: b.z, kg: b.kg, speed, kind: b.kind });
  if (b.thrown) crush(room, b);
  b.thrown = false;
}

/** A thrown weight hurts what it lands on, by its kilograms. */
function crush(room, b) {
  const harm = Math.min(70, (4 + b.kg * 0.45) * (b.kind === 'corpse' && b.twice ? 2 : 1));
  if (b.kg < 5) return;
  for (const m of room.bodies) {
    if (m.kind !== 'foe' || m.fall) continue;
    const gap = Math.hypot(m.x - b.x, m.z - b.z);
    if (gap > m.r + b.r + 0.5) continue;
    hurtMonster(room, m, harm, { heavy: true });
    m.vx += ((m.x - b.x) / (gap || 1)) * Math.min(8, (b.kg * 7) / (m.kg + 20));
    m.vz += ((m.z - b.z) / (gap || 1)) * Math.min(8, (b.kg * 7) / (m.kg + 20));
  }
}

function startFall(room, b) {
  if (b.fall) return;
  b.fall = true;
  b.vy = Math.min(b.vy, 0);
  b.vx += b.wx * 0.6;
  b.vz += b.wz * 0.6;
  b.tele = null;
  room.events.push({ t: 'over', x: b.x, z: b.z, kind: b.kind, type: b.type, kg: b.kg, id: b.id });
}

function stands(room, b, dt) {
  const pan = room.pans[b.pan];
  const cell = cellAt(room, b.x, b.z);
  if (b.flies) {
    b.vx *= 1 - 3 * dt;
    b.vz *= 1 - 3 * dt;
    b.x += (b.vx + b.wx) * dt;
    b.z += (b.vz + b.wz) * dt;
    pushOutOfWalls(room, b);
    return;
  }
  if (!b.bolted) {
    const oil = poolAt(room, 'oil', b.x, b.z);
    const grip = gripOn(cell, b, oil, poolAt(room, 'water', b.x, b.z));
    slide(b, pan.tx, pan.tz, b.gripNow ? Math.max(grip, b.gripNow) : grip, dt);
    const wind = room.gust * (b.windage ?? 1);
    if (wind > 0 && b.kg > 0) {
      const push = (wind * (b.windage > 1 ? 90 : 26)) / (b.kg + 12);
      b.vx += room.windX * push * dt;
      b.vz += room.windZ * push * dt;
    }
  }
  const pace = paceOnSlope(b, pan);
  walk(room, b, b.wx * pace * dt, b.wz * pace * dt);
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  if (pushOutOfWalls(room, b) && b.bumped) bump(room, b);
  crossBeam(room, b);
  if (cell === '%' && b.kg > 60 && b.kind !== 'corpse') crack(room, b, dt);
  if (!(b.dashing > 0) && !isFloor(cellAt(room, b.x, b.z))) startFall(room, b);
}

/** Uphill is slower, downhill quicker. A step too small to see is no step: it would divide by nothing. */
function paceOnSlope(b, pan) {
  const speed = Math.hypot(b.wx, b.wz);
  if (speed < 1e-4) {
    b.wx = 0;
    b.wz = 0;
    return 1;
  }
  return 1 + ((b.wx * pan.tx + b.wz * pan.tz) / speed) * 0.012;
}

/** Feet stop at an edge by themselves; only a slide, a blow or a leap takes anyone over it. */
function walk(room, b, dx, dz) {
  if (b.leaping || floorAt(room, b.x + dx + Math.sign(dx) * 0.22, b.z)) b.x += dx;
  if (b.leaping || floorAt(room, b.x, b.z + dz + Math.sign(dz) * 0.22)) b.z += dz;
}

function bump(room, b) {
  const speed = b.bumped;
  b.bumped = 0;
  room.events.push({ t: 'bump', x: b.x, z: b.z, speed });
  if (b.kind === 'foe') hurtMonster(room, b, (speed - 4) * 2.4);
  else if (b.kind === 'barrel') b.hp -= speed * 3;
}

/** Between twin pans a thing steps across while they are close, drops when it is above, and is stopped when below. */
function crossBeam(room, b) {
  if (room.pans.length < 2) return;
  const now = panAt(room, b.x);
  if (now === b.pan) return;
  if (b.leaping || pansMeet(room, b.z) || room.pans[b.pan].lift > room.pans[now].lift) {
    b.pan = now;
    return;
  }
  b.x = now === 1 ? -0.02 : 0.02;
  b.vx = 0;
}

function crack(room, b, dt) {
  b.cracking = (b.cracking ?? 0) + dt;
  if (b.cracking < 0.7) return;
  b.cracking = 0;
  room.events.push({ t: 'crumble', x: b.x, z: b.z });
  setCell(room, b.x, b.z, ' ');
}

/** Monsters keep a little room around them, so that a crowd reads as so many heads. */
const ELBOWS = 1.3;

/** Bodies push each other apart by weight, pile up on the low side, and hurt whoever they run into at speed. */
export function pushApart(room) {
  const list = room.bodies.filter((b) => !b.fall && b.y < 0.5 && !b.gone && b.kind !== 'silver' && b.kind !== 'tonic' && b.kind !== 'gear' && !b.held);
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const reach = (a.r + b.r) * (a.kind === 'foe' && b.kind === 'foe' ? ELBOWS : 0.92);
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
      const gap = Math.hypot(dx, dz) || 0.01;
      if (gap >= reach || Boolean(a.flies) !== Boolean(b.flies)) continue;
      if ((a.kind === 'player' && a.dashing > 0) || (b.kind === 'player' && b.dashing > 0)) continue;
      const nx = dx / gap;
      const nz = dz / gap;
      const ma = a.bolted ? 1e6 : heft(a);
      const mb = b.bolted ? 1e6 : heft(b);
      const push = reach - gap;
      a.x -= nx * push * (mb / (ma + mb));
      a.z -= nz * push * (mb / (ma + mb));
      b.x += nx * push * (ma / (ma + mb));
      b.z += nz * push * (ma / (ma + mb));
      const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (closing > 0) collide(room, a, b, nx, nz, closing, ma, mb);
    }
  }
}

const heft = (b) => (b.kg || 5) + (b.braced ? 220 : 0) + (b.gripNow ? 150 : 0);

function collide(room, a, b, nx, nz, closing, ma, mb) {
  const share = (closing * 1.15) / (ma + mb);
  a.vx -= nx * share * mb;
  a.vz -= nz * share * mb;
  b.vx += nx * share * ma;
  b.vz += nz * share * ma;
  if (closing < 4) return;
  ram(room, a, b, closing);
  ram(room, b, a, closing);
}

function ram(room, hitter, struck, closing) {
  if (hitter.kg < 20) return;
  const harm = Math.min(38, (closing - 3) * Math.sqrt(hitter.kg) * 0.42);
  if (struck.kind === 'foe' && (struck.rammed ?? 0) < room.time) {
    struck.rammed = room.time + 0.5;
    hurtMonster(room, struck, harm, { heavy: closing > 7 });
  } else if (struck.kind === 'player' && hitter.kind !== 'corpse') {
    hurtPlayer(room, struck, harm * 0.7, hitter, 2);
  } else if (struck.kind === 'barrel') struck.hp -= harm;
}
