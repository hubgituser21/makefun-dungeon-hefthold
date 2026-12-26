/** Things monsters throw: they arc to a marked spot and do there what they are made to do. */
import { floorAt } from './floor-cells.js';
import { hurtPlayer, thingAt } from './harm-and-death.js';
import { pour } from './oil-fire-and-water-run-downhill.js';

/** Lobs a shot of a kind from a monster to a spot; `air` is its seconds in flight. */
export function lob(room, m, kind, x, z, air, more = {}) {
  room.shots.push({ kind, x: m.x, z: m.z, y: 1.2, fromX: m.x, fromZ: m.z, toX: x, toZ: z, t: 0, air, r: 0.8, harm: m.harm, ...more });
}

export function flyShots(room, p, dt) {
  for (const s of room.shots) {
    s.t += dt;
    const k = Math.min(1, s.t / s.air);
    s.x = s.fromX + (s.toX - s.fromX) * k;
    s.z = s.fromZ + (s.toZ - s.fromZ) * k;
    s.y = 1.2 * (1 - k) + Math.sin(k * Math.PI) * (1.2 + s.air * 1.6);
    if (k >= 1) comesDown(room, p, s);
  }
  room.shots = room.shots.filter((s) => s.t < s.air);
}

function comesDown(room, p, s) {
  const near = p && !p.fall && p.y < 1 && Math.hypot(p.x - s.toX, p.z - s.toZ) < s.r + p.r;
  if (!floorAt(room, s.toX, s.toZ)) return;
  room.events.push({ t: 'splat', x: s.toX, z: s.toZ, kind: s.kind });
  if (s.kind === 'oil') pour(room, 'oil', s.toX, s.toZ, 1.2);
  else if (s.kind === 'water') pour(room, 'water', s.toX, s.toZ, 1.4);
  else if (s.kind === 'ember') pour(room, 'fire', s.toX, s.toZ, 0.9);
  else if (s.kind === 'weight') room.bodies.push(thingAt(room, 'anvil', s.toX, s.toZ, { type: 'weight', kg: s.kg ?? 40, r: 0.4, grip: 13 }));
  if (!near) return;
  const landed = hurtPlayer(room, p, s.harm, { x: s.fromX, z: s.fromZ }, 2);
  if (landed && s.kind === 'lead') {
    p.lead = Math.min(60, (p.lead ?? 0) + 10);
    room.events.push({ t: 'leaded', x: p.x, z: p.z, kg: p.lead });
  }
}
