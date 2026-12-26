/** Everything that lies or stands on a floor and is not gear: silver, sacks, barrels, anvils, braziers, chests, stalls. */
import { shape } from '../draw/mesh-from-shapes.js';

const SILVER = { metal: 1, gloss: 0.9 };
const GOLD = { metal: 1, gloss: 0.85, glow: 0.06 };
const IRON = { metal: 0.85, gloss: 0.55, grain: 0.2 };
const WOOD = { grain: 0.75, gloss: 0.14 };

const coins = (s, n, spread, tall) => {
  for (let k = 0; k < n; k++) {
    const a = k * 2.4;
    const r = Math.sqrt(k / n) * spread;
    s.paint(k % 4 === 0 ? '#ffd873' : '#f2c14e', GOLD);
    s.put(Math.cos(a) * r, 0.03 + (1 - r / spread) * tall * ((k % 3) / 3 + 0.4), Math.sin(a) * r, (q) => q.tube(0.115, 0.115, 0.035, 9), (k % 5) * 0.16 - 0.3, k, (k % 3) * 0.2 - 0.2);
  }
};

export const FURNITURE = {
  silver: shape((s) => coins(s, 15, 0.34, 0.18)),
  sack: shape((s) => {
    s.paint('#c9a870', { soft: 1, grain: 0.5 });
    s.turned([[0, 0], [0.32, 0.02], [0.4, 0.18], [0.3, 0.42], [0.12, 0.54], [0.2, 0.68], [0, 0.66]], 12);
    s.paint('#d8402a', { soft: 1 });
    s.put(0, 0.53, 0, (q) => q.ring(0.13, 0.035, 12, 6));
    s.put(0.26, 0.02, 0.26, (q) => coins(q, 7, 0.22, 0.05));
  }),
  barrel: shape((s) => {
    s.paint('#9a6232', WOOD);
    s.turned([[0, 0], [0.33, 0], [0.42, 0.24], [0.44, 0.45], [0.42, 0.66], [0.33, 0.9], [0, 0.9]], 12, true);
    s.paint('#4a4038', IRON);
    for (const [y, r] of [[0.16, 0.4], [0.74, 0.4], [0.45, 0.445]]) s.put(0, y, 0, (q) => q.ring(r, 0.03, 18, 6));
    s.paint('#2a1c10', { gloss: 1 });
    s.put(0, 0.89, 0, (q) => q.tube(0.27, 0.27, 0.03, 12));
  }),
  waterbarrel: shape((s) => {
    s.paint('#7f9a90', WOOD);
    s.turned([[0, 0], [0.33, 0], [0.42, 0.24], [0.44, 0.45], [0.42, 0.66], [0.35, 0.9], [0, 0.9]], 12, true);
    s.paint('#4f6f66', IRON);
    for (const [y, r] of [[0.16, 0.4], [0.74, 0.4]]) s.put(0, y, 0, (q) => q.ring(r, 0.03, 18, 6));
    s.paint('#4fc0d0', { gloss: 1, glow: 0.2 });
    s.put(0, 0.89, 0, (q) => q.tube(0.3, 0.3, 0.03, 12));
  }),
  crate: shape((s) => {
    s.paint('#b07a3f', WOOD);
    s.put(0, 0.4, 0, (q) => q.block(0.74, 0.74, 0.74, 0.03));
    s.paint('#7d5227', WOOD);
    for (const y of [0.08, 0.72]) for (const [w, d, x, z] of [[0.84, 0.1, 0, 0.36], [0.84, 0.1, 0, -0.36], [0.1, 0.84, 0.36, 0], [0.1, 0.84, -0.36, 0]]) s.put(x, y, z, (q) => q.block(w, 0.12, d, 0.02));
    for (const z of [-0.38, 0.38]) s.put(0, 0.4, z, (q) => q.block(0.1, 0.86, 0.04, 0.01), 0, 0, 0.75);
  }),
  anvil: shape((s) => {
    s.paint('#4b5058', { metal: 0.9, gloss: 0.55, grain: 0.3 });
    s.put(0, 0.09, 0, (q) => q.block(0.66, 0.18, 0.46, 0.05));
    s.put(0, 0.27, 0, (q) => q.block(0.34, 0.22, 0.28, 0.05));
    s.put(0, 0.5, 0, (q) => q.block(0.82, 0.28, 0.36, 0.05));
    s.put(0.38, 0.52, 0, (q) => q.turned([[0.13, 0], [0.1, 0.18], [0, 0.42]], 10), 0, 0, -Math.PI / 2);
    s.paint('#c7ccd2', { metal: 1, gloss: 0.85 });
    s.put(-0.03, 0.645, 0, (q) => q.block(0.74, 0.02, 0.32, 0.005));
  }),
  weight: shape((s) => {
    s.paint('#3f3a3a', IRON);
    s.turned([[0, 0], [0.34, 0], [0.38, 0.08], [0.34, 0.42], [0.2, 0.52], [0, 0.52]], 14);
    s.paint('#d3a04a', { metal: 0.95, gloss: 0.7 });
    s.put(0, 0.66, 0, (q) => q.ring(0.14, 0.045, 14, 7), Math.PI / 2);
    s.put(0, 0.2, 0, (q) => q.ring(0.375, 0.03, 18, 6));
  }),
  brazier: shape((s) => {
    s.paint('#4a4038', IRON);
    for (let k = 0; k < 3; k++) s.put(Math.cos(k * 2.09) * 0.3, 0, Math.sin(k * 2.09) * 0.3, (q) => q.tube(0.035, 0.035, 0.86, 6), Math.sin(k * 2.09) * -0.22, 0, Math.cos(k * 2.09) * 0.22);
    s.paint('#c9973f', { metal: 0.95, gloss: 0.7 });
    s.put(0, 0.74, 0, (q) => q.turned([[0, 0], [0.22, 0.03], [0.42, 0.2], [0.44, 0.27], [0.36, 0.25], [0, 0.12]], 14));
    s.paint('#ff7a1c', { glow: 1 });
    for (let k = 0; k < 9; k++) s.put(Math.cos(k * 2.4) * 0.22 * (k ? 1 : 0), 0.94 + (k % 3) * 0.03, Math.sin(k * 2.4) * 0.22 * (k ? 1 : 0), (q) => q.ball(0.11, 0.09, 0.11, 8));
  }),
  statue: shape((s) => {
    s.paint('#d9cbb0', { grain: 1, gloss: 0.1 });
    s.put(0, 0.12, 0, (q) => q.block(0.9, 0.24, 0.9, 0.06));
    s.put(0, 0.24, 0, (q) => q.turned([[0.34, 0], [0.26, 0.5], [0.34, 0.9], [0.16, 1.1], [0, 1.12]], 9, true));
    s.put(0, 1.5, 0, (q) => q.ball(0.19, 0.22, 0.19));
    s.put(0, 1.24, 0.1, (q) => q.block(0.96, 0.13, 0.16, 0.04));
    s.paint('#c9973f', { metal: 0.95, gloss: 0.6 });
    for (const x of [-0.44, 0.44]) s.put(x, 0.98, 0.1, (q) => q.turned([[0, 0], [0.15, 0.02], [0.2, 0.08]], 12));
  }),
  chest: shape((s) => {
    s.paint('#8c4a24', WOOD);
    s.put(0, 0.25, 0, (q) => q.block(0.92, 0.5, 0.6, 0.05));
    s.put(0, 0.5, 0, (q) => q.turned([[0, -0.46], [0.3, -0.46], [0.3, 0.46], [0, 0.46]], 12), 0, 0, Math.PI / 2);
    s.paint('#e0ad4d', { metal: 0.95, gloss: 0.75 });
    for (const x of [-0.32, 0.32]) {
      s.put(x, 0.26, 0, (q) => q.block(0.09, 0.54, 0.64, 0.02));
      s.put(x, 0.5, 0, (q) => q.ring(0.3, 0.035, 16, 6), 0, 0, Math.PI / 2);
    }
    s.put(0, 0.46, 0.32, (q) => q.block(0.18, 0.22, 0.07, 0.03));
  }),
  chestopen: shape((s) => {
    s.paint('#8c4a24', WOOD);
    s.put(0, 0.25, 0, (q) => q.block(0.92, 0.5, 0.6, 0.05));
    s.put(0, 0.68, -0.34, (q) => q.block(0.92, 0.56, 0.14, 0.05), -0.3);
    s.paint('#e0ad4d', { metal: 0.95, gloss: 0.75 });
    for (const x of [-0.32, 0.32]) s.put(x, 0.26, 0, (q) => q.block(0.09, 0.54, 0.64, 0.02));
    s.paint('#33211a');
    s.put(0, 0.51, 0, (q) => q.block(0.78, 0.02, 0.46, 0.005));
  }),
  tonic: shape((s) => {
    s.paint('#e8432c', { gloss: 1, glow: 0.35 });
    s.turned([[0, 0], [0.16, 0.02], [0.2, 0.14], [0.13, 0.28], [0.06, 0.32], [0, 0.32]], 12);
    s.paint('#f4ead0', { gloss: 0.8 });
    s.put(0, 0.32, 0, (q) => q.tube(0.055, 0.07, 0.1, 10));
    s.paint('#8c5a2a', WOOD);
    s.put(0, 0.42, 0, (q) => q.tube(0.045, 0.045, 0.08, 8));
  }),
  stall: shape((s) => {
    s.paint('#c4ac84', { grain: 0.8 });
    s.put(0, 0.3, 0, (q) => q.turned([[0.44, -0.3], [0.44, -0.16], [0.28, 0], [0.26, 0.4], [0.46, 0.56], [0.46, 0.66], [0, 0.66]], 8, true));
    s.paint('#d8402a', { soft: 1, grain: 0.3 });
    s.put(0, 0.975, 0, (q) => q.block(0.78, 0.04, 0.78, 0.01), 0, 0.4);
  }),
  stoneshard: shape((s) => s.paint('#d9c9a4', { grain: 1 }).block(0.3, 0.2, 0.26, 0.06)),
  lead: shape((s) => s.paint('#a9b3bd', { metal: 1, gloss: 0.9 }).ball(0.18, 0.16, 0.18, 10)),
  oildrop: shape((s) => s.paint('#2a1c10', { gloss: 1 }).ball(0.2, 0.2, 0.2, 10)),
  waterdrop: shape((s) => s.paint('#4fc0d0', { gloss: 1, glow: 0.25 }).ball(0.2, 0.2, 0.2, 10)),
  emberdrop: shape((s) => s.paint('#ff7a1c', { glow: 1 }).ball(0.17, 0.17, 0.17, 10)),
};
