/** The weigher: a red coat, a brass pan for a hat, and a steelyard as long as they are tall with its bob on the beam. */
import { shape } from '../draw/mesh-from-shapes.js';

const COAT = { soft: 1, gloss: 0.08, grain: 0.2 };
const BRASS = { metal: 0.95, gloss: 0.75 };
const IRON = { metal: 0.85, gloss: 0.5 };

export const WEIGHER = {
  'weigher-coat': shape((s) => {
    s.paint('#d63a26', COAT);
    s.turned([[0.5, 0.02], [0.47, 0.12], [0.36, 0.5], [0.3, 0.86], [0.33, 1.05], [0.22, 1.2], [0, 1.24]], 14);
    s.paint('#8f1f17', COAT);
    s.put(0, 0.03, 0, (q) => q.ring(0.48, 0.045, 18, 6));
    s.put(0, 0.45, 0.33, (q) => q.block(0.05, 0.86, 0.06, 0.015), -0.17);
    s.paint('#f4e6c8', COAT);
    s.put(0, 1.0, 0, (q) => q.turned([[0.4, 0], [0.38, 0.1], [0.2, 0.24], [0, 0.26]], 14));
    s.put(-0.12, 0.72, -0.34, (q) => q.sheet([[-0.13, 0.32], [0.13, 0.32], [0.2, -0.56], [-0.06, -0.62]], 0.04), 0.16);
    s.paint('#c9973f', BRASS);
    s.put(0, 0.7, 0, (q) => q.ring(0.345, 0.045, 18, 6));
    s.put(0.02, 0.7, 0.36, (q) => q.block(0.17, 0.17, 0.06, 0.03));
    for (const [a, h] of [[0.9, 0.13], [1.35, 0.17], [2.2, 0.11]]) {
      s.put(Math.sin(a) * 0.4, 0.5, Math.cos(a) * 0.4, (q) => q.turned([[0, 0], [0.07, 0], [0.055, h], [0.02, h + 0.05], [0, h + 0.06]], 8));
    }
  }),
  'weigher-head': shape((s) => {
    s.paint('#8f1f17', COAT);
    s.put(0, 0.14, -0.02, (q) => q.ball(0.23, 0.25, 0.24));
    s.paint('#e9b48a', { gloss: 0.15, soft: 0.6 });
    s.put(0, 0.13, 0.08, (q) => q.ball(0.165, 0.18, 0.165));
    s.paint('#33211a', { gloss: 0.6 });
    for (const x of [-0.065, 0.065]) s.put(x, 0.16, 0.232, (q) => q.ball(0.028, 0.034, 0.02, 8));
    s.paint('#f4e6c8', COAT);
    s.put(0, 0.04, 0.17, (q) => q.ball(0.13, 0.075, 0.09, 10));
    s.paint('#dca84a', BRASS);
    s.put(0, 0.3, -0.02, (q) => q.turned([[0, 0.02], [0.3, 0], [0.5, 0.1], [0.52, 0.14], [0.47, 0.14], [0.27, 0.08], [0.22, 0.2], [0.1, 0.28], [0, 0.29]], 20), -0.1);
    s.paint('#8c5f24', BRASS);
    for (let k = 0; k < 3; k++) s.put(Math.cos(k * 2.09 + 0.5) * 0.46, 0.1, Math.sin(k * 2.09 + 0.5) * 0.46, (q) => q.tube(0.014, 0.014, 0.3, 5));
    s.put(0, 0.6, -0.05, (q) => q.ring(0.07, 0.02, 10, 6), Math.PI / 2);
  }),
  'weigher-leg': shape((s) => {
    s.paint('#4b3a30', { soft: 0.6 });
    s.put(0, -0.34, 0, (q) => q.tube(0.09, 0.12, 0.36, 8));
    s.paint('#2e2320', { gloss: 0.4 });
    s.put(0, -0.38, 0.05, (q) => q.block(0.2, 0.14, 0.34, 0.05));
  }),
  'weigher-arm': shape((s) => {
    s.paint('#d63a26', COAT);
    s.put(0, -0.4, 0, (q) => q.tube(0.13, 0.09, 0.44, 9));
    s.paint('#8f1f17', COAT);
    s.put(0, -0.4, 0, (q) => q.ring(0.12, 0.03, 12, 6));
    s.paint('#e9b48a', { soft: 0.6 });
    s.put(0, -0.46, 0.01, (q) => q.ball(0.085));
  }),
  steelyard: shape((s) => {
    s.paint('#6b5a48', IRON);
    s.put(0, 0, 1.18, (q) => q.block(0.09, 0.12, 2.9, 0.02));
    s.paint('#e0ad4d', BRASS);
    for (let k = 0; k < 9; k++) s.put(0, 0.07, 0.3 + k * 0.27, (q) => q.block(0.12, 0.04, 0.035, 0.008));
    s.put(0, 0, 2.62, (q) => q.turned([[0, -0.1], [0.1, -0.08], [0.13, 0], [0.1, 0.08], [0, 0.1]], 10));
    s.put(0, -0.16, 2.66, (q) => q.ring(0.15, 0.04, 14, 7), 0, 0, Math.PI / 2);
    s.put(0, 0.12, 0.05, (q) => q.ring(0.12, 0.035, 12, 6), 0, 0, Math.PI / 2);
    s.put(0, 0, -0.26, (q) => q.ball(0.12, 0.12, 0.12, 10));
  }),
  'steelyard-bob': shape((s) => {
    s.paint('#dca84a', BRASS);
    s.put(0, 0.02, 0, (q) => q.ring(0.11, 0.04, 12, 6), Math.PI / 2);
    s.paint('#3f3a3a', IRON);
    s.put(0, -0.5, 0, (q) => q.turned([[0, 0], [0.2, 0.03], [0.27, 0.16], [0.24, 0.3], [0.1, 0.4], [0.06, 0.46], [0, 0.46]], 14));
    s.paint('#e0ad4d', BRASS);
    s.put(0, -0.33, 0, (q) => q.ring(0.265, 0.03, 16, 6));
  }),
};
