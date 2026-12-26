/** Oil, water and fire live in a grid over the floor. A few times a second each cell pours into the ones below it. */
import { cellIndex, isWall, VOID } from './floor-cells.js';
import { hurtMonster, hurtPlayer } from './harm-and-death.js';

const EVERY = 6;

export function pour(room, pool, x, z, amount) {
  const k = cellIndex(room, x, z);
  if (k >= 0) room.pools[pool][k] = Math.min(1.5, room.pools[pool][k] + amount);
}

export const poolAt = (room, pool, x, z) => {
  const k = cellIndex(room, x, z);
  return k < 0 ? 0 : room.pools[pool][k];
};

export function runDownhill(room, dt) {
  if (room.tick % EVERY !== 0) return;
  flow(room, room.pools.oil, 0.16);
  flow(room, room.pools.water, 0.22);
  burn(room);
  scald(room, dt * EVERY);
}

function flow(room, pool, rate) {
  const { w, d } = room;
  const next = new Float32Array(pool.length);
  for (let k = 0; k < pool.length; k++) {
    const amount = pool[k];
    if (amount < 0.01) continue;
    const i = k % w;
    const j = (k - i) / w;
    const pan = room.pans[room.pans.length > 1 && i >= w / 2 ? 1 : 0];
    const goX = Math.min(0.45, Math.abs(pan.tx) * rate * 0.1);
    const goZ = Math.min(0.45, Math.abs(pan.tz) * rate * 0.1);
    let kept = amount;
    for (const [share, di, dj] of [[goX, Math.sign(pan.tx), 0], [goZ, 0, Math.sign(pan.tz)]]) {
      if (share < 0.005) continue;
      const ni = i + di;
      const nj = j + dj;
      const inside = ni >= 0 && nj >= 0 && ni < w && nj < d;
      const cell = inside ? room.rows[nj][ni] : VOID;
      if (isWall(cell)) continue;
      const moved = amount * share;
      kept -= moved;
      if (cell !== VOID) next[nj * w + ni] += moved;
    }
    next[k] += kept * 0.998;
  }
  pool.set(next);
}

function burn(room) {
  const { fire, oil, water } = room.pools;
  const { w } = room;
  const lit = new Float32Array(fire);
  for (let k = 0; k < fire.length; k++) {
    if (fire[k] <= 0.02) {
      lit[k] = 0;
      continue;
    }
    if (water[k] > 0.15) {
      lit[k] = 0;
      water[k] *= 0.7;
      continue;
    }
    if (oil[k] > 0.05) {
      oil[k] = Math.max(0, oil[k] - 0.05);
      lit[k] = Math.min(1, fire[k] + 0.15);
    } else {
      lit[k] = fire[k] - 0.07;
    }
    for (const n of [k - 1, k + 1, k - w, k + w]) {
      if (n >= 0 && n < fire.length && oil[n] > 0.08 && lit[n] < 0.3) lit[n] = 0.4;
    }
  }
  fire.set(lit);
}

function scald(room, dt) {
  for (const b of room.bodies) {
    if (b.fall || b.y > 0.3) continue;
    if (b.kind !== 'foe' && b.kind !== 'player' && b.kind !== 'barrel') continue;
    if (poolAt(room, 'fire', b.x, b.z) < 0.2) continue;
    if (b.kind === 'barrel') b.hp = 0;
    else if (b.kind === 'foe' && b.type !== 'censerape') {
      b.heat = (b.heat ?? 0) + dt;
      if (b.heat > 0.4) {
        b.heat = 0;
        hurtMonster(room, b, 6);
      }
    } else if (b.kind === 'player' && !b.stats.oilskin) {
      b.heat = (b.heat ?? 0) + dt;
      if (b.heat > 0.4) {
        b.heat = 0;
        hurtPlayer(room, b, 5);
      }
    }
  }
}
