/** How a creature is put together: named parts, each on a joint that says how it moves. */
import { shape } from '../draw/mesh-from-shapes.js';

/**
 * joint: body, head, legA, legB, armA, armB, wingA, wingB, tail, spin, roll, sway or still.
 * at: where the joint sits, for a creature standing on the origin and facing +z.
 */
export const part = (joint, at, build) => ({ joint, at, shape: shape(build) });

export const EYE = { glow: 1 };
export const IRON = { metal: 0.85, gloss: 0.55, grain: 0.2 };
export const BRASS = { metal: 0.95, gloss: 0.7 };
export const HIDE = { gloss: 0.15, soft: 0.5, grain: 0.25 };
export const CLOTH = { soft: 1, gloss: 0.06, grain: 0.25 };
export const WET = { gloss: 0.95, soft: 0.4 };
export const ROCK = { grain: 1, gloss: 0.08 };

/** A pair of eyes that show in the dark. */
export function eyes(s, x, y, z, r = 0.05, colour = '#ffb02e') {
  s.paint(colour, EYE);
  for (const k of [-1, 1]) s.put(k * x, y, z, (q) => q.ball(r, r, r * 0.6, 8));
}

/** Two of the same part, left and right. */
export const pair = (jointA, jointB, [x, y, z], build) => [part(jointA, [-x, y, z], build), part(jointB, [x, y, z], build)];

export const legs = (x, y, colour, look = HIDE, r = 0.09, boot = null) => pair('legA', 'legB', [x, y, 0], (s) => {
  s.paint(colour, look);
  s.put(0, -y + 0.05, 0, (q) => q.tube(r * 0.8, r, y, 8));
  if (boot) s.paint(boot, IRON);
  s.put(0, -y + 0.06, 0.05, (q) => q.block(r * 2.2, 0.13, r * 3.4, 0.04));
});
