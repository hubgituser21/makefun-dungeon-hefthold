/** Puts everything that stands on a floor into the picture: monsters, the weigher, loot, furniture and things in flight. */
import { GEAR } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { drawCreature, poseOf } from './creatures-walk-and-wind-up.js';
import { multiply, placed } from './matrices.js';
import { drawWeigher } from './weigher-swings-the-steelyard.js';
import { onFloor, standOn } from './where-things-stand.js';

const SHOT_MESH = { oil: 'oildrop', water: 'waterdrop', ember: 'emberdrop', lead: 'lead', weight: 'weight' };

const meshOf = (b) => {
  switch (b.kind) {
    case 'silver': return b.sack ? 'sack' : 'silver';
    case 'barrel': return b.type === 'water' ? 'waterbarrel' : 'barrel';
    case 'anvil': return b.type === 'weight' ? 'weight' : 'anvil';
    case 'chest': return b.opened ? 'chestopen' : 'chest';
    case 'gear': return `gear/${b.type}`;
    default: return b.kind;
  }
};

export function drawThings(picture, room, matrices, time, live) {
  const { meshes } = picture;
  for (const b of room.bodies) {
    if (b.gone) continue;
    if (b.kind === 'player') {
      drawWeigher(meshes, b, standOn(room, matrices, b, 0.45, Math.atan2(b.ax, b.az), 1.18), time);
      if (b.hoist) drawHoisted(picture, room, matrices, b, time);
    } else if (b.kind === 'foe' || b.kind === 'corpse') {
      const type = b.bodyOf ?? b.type;
      const yaw = b.ax === undefined ? b.turn : Math.atan2(b.ax, b.az);
      const base = standOn(room, matrices, b, b.kind === 'foe' ? 0.35 : 0, yaw, b.boss ? 1.1 : 1.24);
      drawCreature(meshes, type, picture.creatures[type], base, b, poseOf(b, live ? time : 1));
    } else drawLoose(picture, room, matrices, b, time);
  }
  for (const s of room.shots) {
    const pan = room.pans[room.pans.length > 1 && s.x > 0 ? 1 : 0];
    const w = onFloor(room, pan, matrices[pan.i], s.x, s.y, s.z);
    meshes.put(SHOT_MESH[s.kind], placed(w[0], w[1], w[2], time * 5, time * 4, 0, s.kind === 'weight' ? 1.1 : 1.2));
  }
}

function drawLoose(picture, room, matrices, b, time) {
  const { meshes } = picture;
  const heavy = b.kind === 'silver' && !b.sack ? 0.75 + Math.min(0.7, b.kg * 0.09) : 1;
  let base = standOn(room, matrices, b, 0, b.kind === 'chest' || b.kind === 'stall' ? 0 : b.turn, heavy * (b.kind === 'gear' ? 1.35 : b.kind === 'silver' || b.kind === 'tonic' ? 1.2 : 1));
  if (b.y > 0 && !b.fall) base = multiply(base, placed(0, 0.3, 0, b.spin * 0.8, 0, b.spin * 0.6));
  if (b.tipped) base = multiply(base, placed(0.4, 0.3, 0, 0, 0, -1.5));
  if (b.kind === 'barrel' && b.sliding > 0.2) base = multiply(base, placed(0, 0.42, 0, Math.PI / 2, 0, time * 5));
  const shine = b.kind === 'gear' && !b.fall ? 0.07 + 0.07 * Math.sin(time * 4 + b.turn) : 0;
  meshes.put(meshOf(b), base, 1, 1, 1, Math.max(shine, b.flash ?? 0));
  if (b.kind === 'stall' && !b.sold) {
    const name = b.sells === 'mend' ? 'tonic' : `gear/${b.sells}`;
    meshes.put(name, multiply(base, placed(0, 1.02 + Math.sin(time * 2 + b.x) * 0.04, 0, 0, time * 0.7, 0, b.sells === 'mend' ? 1.7 : 1)));
  }
}

function drawHoisted(picture, room, matrices, p, time) {
  const above = { ...p.hoist, x: p.x, z: p.z, y: 0, pan: p.pan, fall: false, ax: undefined, wx: 0, wz: 0, turn: 0 };
  const base = multiply(standOn(room, matrices, p, 0.45, Math.atan2(p.ax, p.az), 1.18), placed(0, 1.75, 0));
  if (above.kind === 'corpse') drawCreature(picture.meshes, above.bodyOf, picture.creatures[above.bodyOf], base, above, poseOf(above, time));
  else picture.meshes.put(meshOf(above), base);
}

export const gearName = (id) => GEAR[id]?.name ?? '';
