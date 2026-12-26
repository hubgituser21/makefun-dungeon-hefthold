/** Land 4: wraiths of sailcloth, eaters of stone, draggers of the dead, lodestones, leeches of lead and bell ringers. */
import { BRASS, CLOTH, EYE, eyes, IRON, legs, pair, part, ROCK, WET } from './creature-parts.js';

export const ROOTLESS_DEEP = {
  sail: [
    part('sway', [0, 0.5, 0], (s) => {
      s.paint('#f0e2cc', { soft: 1, gloss: 0.05, grain: 0.3 });
      s.put(0, 0, 0, (q) => q.turned([[0.12, -0.35], [0.3, -0.1], [0.26, 0.4], [0.2, 0.75], [0, 0.85]], 9, true));
      s.paint('#7a5527', { grain: 0.5 });
      s.put(-0.75, 0.62, 0, (q) => q.tube(0.03, 0.03, 1.5, 6), 0, 0, -Math.PI / 2);
      s.paint('#c42f35', CLOTH);
      s.put(0, 0.6, -0.04, (q) => q.sheet([[-0.72, 0], [-0.5, -0.7], [0, -0.42], [0.5, -0.7], [0.72, 0]], 0.03), 0.18);
    }),
    part('head', [0, 1.36, 0.02], (s) => {
      s.paint('#f0e2cc', CLOTH);
      s.turned([[0.2, -0.1], [0.22, 0.08], [0.12, 0.28], [0, 0.4]], 9);
      s.paint('#1f3f42');
      s.put(0, 0.06, 0.13, (q) => q.ball(0.13, 0.14, 0.09));
      eyes(s, 0.05, 0.08, 0.21, 0.035, '#8ff5e0');
    }),
  ],
  stoneeater: [
    part('body', [0, 0.52, 0], (s) => {
      s.paint('#a88472', ROCK);
      s.put(0, 0.26, -0.08, (q) => q.block(0.98, 0.84, 0.86, 0.2));
      s.paint('#7a5a4e', ROCK);
      for (const [x, y, z, r] of [[-0.3, 0.74, -0.2, 0.3], [0.26, 0.76, -0.1, 0.36], [0, 0.68, -0.44, 0.34]]) s.put(x, y, z, (q) => q.block(r, r, r, r * 0.25), x, y, z);
    }),
    part('head', [0, 0.72, 0.42], (s) => {
      s.paint('#8a6656', ROCK);
      s.put(0, 0.16, 0.06, (q) => q.block(0.78, 0.3, 0.44, 0.09), -0.22);
      s.put(0, -0.26, 0.08, (q) => q.block(0.72, 0.2, 0.46, 0.07), 0.2);
      s.paint('#fff2dc', { gloss: 0.6 });
      for (let k = 0; k < 5; k++) {
        s.put(-0.28 + k * 0.14, 0.02, 0.24, (q) => q.block(0.09, 0.16, 0.08, 0.02));
        s.put(-0.28 + k * 0.14, -0.16, 0.26, (q) => q.block(0.09, 0.14, 0.08, 0.02));
      }
      eyes(s, 0.24, 0.24, 0.27, 0.06, '#ffd24a');
    }),
    ...legs(0.32, 0.36, '#7a5a4e', ROCK, 0.17),
    ...pair('armA', 'armB', [0.6, 0.86, 0.1], (s) => {
      s.paint('#8a6656', ROCK);
      s.put(0, -0.3, 0.04, (q) => q.block(0.24, 0.6, 0.26, 0.07));
      s.put(0, -0.62, 0.1, (q) => q.block(0.34, 0.26, 0.36, 0.08));
    }),
  ],
  dragger: [
    part('body', [0, 0.4, 0], (s) => {
      s.paint('#4a3f52', CLOTH);
      s.put(0, 0, 0, (q) => q.turned([[0.44, -0.3], [0.34, 0.2], [0.4, 0.56], [0.2, 0.78], [0, 0.8]], 11), 0.22);
      s.paint('#6e5f4f', IRON);
      s.put(0, 0.42, 0.06, (q) => q.ring(0.42, 0.06, 14, 7), 0.4, 0, 0.3);
      s.put(0, 0.2, 0.06, (q) => q.ring(0.42, 0.06, 14, 7), 0.1, 0, -0.3);
    }),
    part('head', [0, 1.1, 0.26], (s) => {
      s.paint('#e8dcc0', { gloss: 0.3, grain: 0.3 });
      s.put(0, 0.06, 0, (q) => q.ball(0.2, 0.2, 0.22, 12));
      s.put(0, -0.09, 0.08, (q) => q.block(0.2, 0.13, 0.18, 0.04));
      s.paint('#241a22');
      for (const x of [-0.08, 0.08]) s.put(x, 0.08, 0.18, (q) => q.ball(0.065, 0.07, 0.05, 9));
      eyes(s, 0.08, 0.08, 0.215, 0.028, '#8ff5e0');
    }),
    ...legs(0.17, 0.3, '#33283a', CLOTH, 0.1),
    ...pair('armA', 'armB', [0.44, 0.92, 0.12], (s) => {
      s.paint('#4a3f52', CLOTH);
      s.put(0, -0.5, 0, (q) => q.tube(0.08, 0.12, 0.54, 8));
      s.paint('#6e5f4f', IRON);
      s.put(0, -0.6, 0.06, (q) => q.ring(0.13, 0.035, 12, 6), 0, 0, Math.PI / 2);
      s.put(0, -0.78, 0.1, (q) => q.turned([[0.03, 0.1], [0.045, 0], [0, -0.16]], 6), 0.7);
    }),
  ],
  lodestone: [
    part('body', [0, 0.55, 0], (s) => {
      s.paint('#33383f', { metal: 0.8, gloss: 0.6, grain: 0.6 });
      s.put(0, 0.24, 0, (q) => q.block(0.94, 0.94, 0.8, 0.24), 0.2, 0.5, 0.1);
      s.paint('#c42f35', { gloss: 0.5, metal: 0.3 });
      s.put(-0.3, 0.9, 0, (q) => q.block(0.24, 0.54, 0.26, 0.05), 0, 0, 0.14);
      s.put(0.3, 0.9, 0, (q) => q.block(0.24, 0.54, 0.26, 0.05), 0, 0, -0.14);
      s.paint('#e9edf0', { metal: 0.9, gloss: 0.8 });
      s.put(-0.34, 1.2, 0, (q) => q.block(0.25, 0.16, 0.27, 0.04), 0, 0, 0.14);
      s.put(0.34, 1.2, 0, (q) => q.block(0.25, 0.16, 0.27, 0.04), 0, 0, -0.14);
      eyes(s, 0.17, 0.34, 0.47, 0.08, '#ff5a4a');
    }),
    part('spin', [0, 0.6, 0], (s) => {
      s.paint('#dca84a', BRASS);
      for (let k = 0; k < 7; k++) s.put(Math.cos(k * 0.9) * 0.86, Math.sin(k * 2.1) * 0.3, Math.sin(k * 0.9) * 0.86, (q) => q.tube(0.09, 0.09, 0.04, 9), k, k);
    }),
  ],
  leech: [
    part('body', [0, 0.2, 0], (s) => {
      s.paint('#5c6670', { metal: 0.8, gloss: 0.8 });
      s.put(0, 0, -0.1, (q) => q.turned([[0, -0.18], [0.17, -0.1], [0.25, 0.08], [0.2, 0.28], [0.1, 0.42], [0, 0.44]], 11), Math.PI / 2);
      s.paint('#8a2f3a', WET);
      s.put(0, 0, 0.3, (q) => q.ring(0.12, 0.05, 12, 7), Math.PI / 2);
      eyes(s, 0.12, 0.13, 0.2, 0.04, '#ffd24a');
    }),
    part('tail', [0, 0.18, -0.24], (s) => {
      s.paint('#5c6670', { metal: 0.8, gloss: 0.8 });
      s.turned([[0.14, 0], [0.08, 0.24], [0, 0.42]], 9);
    }),
  ],
  ringer: [
    part('body', [0, 0.34, 0], (s) => {
      s.paint('#d3a04a', { ...BRASS, grain: 0.25 });
      s.put(0, 0, 0, (q) => q.turned([[0.62, 0], [0.6, 0.08], [0.46, 0.24], [0.38, 0.62], [0.3, 0.86], [0.1, 0.96], [0, 0.98]], 18));
      s.paint('#8c5f24', BRASS);
      s.put(0, 0.2, 0, (q) => q.ring(0.5, 0.04, 20, 6));
      s.put(0, 0.6, 0, (q) => q.ring(0.4, 0.03, 20, 6));
    }),
    part('head', [0, 1.36, 0], (s) => {
      s.paint('#c42f35', CLOTH);
      s.turned([[0.2, -0.06], [0.24, 0.1], [0.14, 0.32], [0, 0.44]], 10);
      s.paint('#2b1d18');
      s.put(0, 0.08, 0.13, (q) => q.ball(0.13, 0.12, 0.1));
      eyes(s, 0.055, 0.1, 0.215, 0.036);
    }),
    ...legs(0.24, 0.34, '#6b2a24', CLOTH, 0.1),
    ...pair('armA', 'armB', [0.42, 1.12, 0], (s) => {
      s.paint('#c42f35', CLOTH);
      s.put(0, -0.4, 0.04, (q) => q.tube(0.08, 0.1, 0.44, 8));
      s.paint('#8c5a2a', { grain: 0.6 });
      s.put(0, -0.44, 0.3, (q) => q.tube(0.03, 0.03, 0.4, 6), 1.1);
      s.put(0, -0.3, 0.6, (q) => q.block(0.2, 0.2, 0.36, 0.06), 0.4);
      s.paint('#ffb02e', EYE);
      s.put(0, -0.3, 0.6, (q) => q.block(0.05, 0.21, 0.05, 0.01), 0.4);
    }),
  ],
};
