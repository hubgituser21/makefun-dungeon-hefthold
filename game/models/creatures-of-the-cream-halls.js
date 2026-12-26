/** Land 1: pewter servants, keg-bodied boars, thieves, crab clerks, link rats and paper kites. */
import { BRASS, CLOTH, eyes, HIDE, IRON, legs, pair, part } from './creature-parts.js';

export const CREAM_HALLS = {
  page: [
    part('body', [0, 0, 0], (s) => {
      s.paint('#6f7f92', IRON);
      s.put(0, 0.42, 0, (q) => q.turned([[0.2, 0], [0.34, 0.12], [0.36, 0.42], [0.24, 0.62], [0.13, 0.68], [0, 0.7]], 12));
      s.paint('#3d4a5c', CLOTH);
      s.put(0, 0.28, 0, (q) => q.turned([[0.4, 0], [0.24, 0.3], [0, 0.32]], 10));
      s.paint('#d9c08a', BRASS);
      s.put(0, 0.72, 0, (q) => q.ring(0.365, 0.03, 16, 6));
    }),
    part('head', [0, 1.14, 0], (s) => {
      s.paint('#8fa0b2', IRON);
      s.turned([[0.16, 0], [0.24, 0.1], [0.24, 0.26], [0.27, 0.28], [0.27, 0.32], [0.1, 0.4], [0.05, 0.5], [0, 0.52]], 12);
      s.put(0.24, 0.16, 0, (q) => q.ring(0.1, 0.028, 10, 6), Math.PI / 2);
      eyes(s, 0.09, 0.17, 0.225, 0.045);
    }),
    ...legs(0.15, 0.36, '#3d4a5c', IRON),
    ...pair('armA', 'armB', [0.38, 0.92, 0], (s) => {
      s.paint('#6f7f92', IRON);
      s.put(0, -0.42, 0, (q) => q.tube(0.07, 0.09, 0.44, 8));
      s.paint('#c7ccd2', IRON);
      s.put(0, -0.44, 0.24, (q) => q.block(0.05, 0.08, 0.6, 0.015));
      s.put(0, -0.44, 0.56, (q) => q.ball(0.13, 0.06, 0.16, 10));
    }),
  ],
  kegboar: [
    part('roll', [0, 0.56, 0], (s) => {
      s.paint('#a5642f', { grain: 0.7, gloss: 0.25 });
      s.put(-0.55, 0, 0, (q) => q.turned([[0, 0], [0.4, 0], [0.54, 0.3], [0.56, 0.55], [0.54, 0.8], [0.4, 1.1], [0, 1.1]], 14), 0, 0, -Math.PI / 2);
      s.paint('#4a4038', IRON);
      for (const x of [-0.36, 0, 0.36]) s.put(x, 0, 0, (q) => q.ring(x ? 0.5 : 0.565, 0.035, 18, 6), 0, 0, Math.PI / 2);
    }),
    part('head', [0, 0.52, 0.5], (s) => {
      s.paint('#7a3f22', HIDE);
      s.put(0, 0, 0.08, (q) => q.ball(0.26, 0.24, 0.26));
      s.paint('#e08f6a', HIDE);
      s.put(0, -0.04, 0.27, (q) => q.tube(0.12, 0.11, 0.12, 10), Math.PI / 2);
      s.paint('#f4ead0', { gloss: 0.5 });
      for (const x of [-0.17, 0.17]) s.put(x, -0.06, 0.26, (q) => q.turned([[0.05, 0], [0.03, 0.16], [0, 0.26]], 7), 0.5, 0, x * -1.6);
      eyes(s, 0.13, 0.1, 0.27, 0.042);
    }),
    ...legs(0.34, 0.24, '#5c2f1b', HIDE, 0.1),
  ],
  snitch: [
    part('body', [0, 0, 0], (s) => {
      s.paint('#2f6f66', CLOTH);
      s.put(0, 0.2, 0, (q) => q.turned([[0.26, 0], [0.24, 0.25], [0.15, 0.55], [0, 0.62]], 10), 0.25);
      s.paint('#caa05a', { grain: 0.5, soft: 0.6 });
      s.put(0, 0.56, -0.3, (q) => q.ball(0.3, 0.34, 0.28, 12));
      s.paint('#7a5527', CLOTH);
      s.put(0, 0.86, -0.27, (q) => q.ring(0.1, 0.04, 10, 6), 0.3);
    }),
    part('head', [0, 0.8, 0.16], (s) => {
      s.paint('#2f6f66', CLOTH);
      s.turned([[0.18, -0.06], [0.2, 0.08], [0.12, 0.24], [0.03, 0.44], [0, 0.46]], 10);
      s.paint('#e8d8a0', { gloss: 0.4 });
      s.put(0, 0.04, 0.16, (q) => q.turned([[0.075, 0], [0.04, 0.2], [0, 0.34]], 8), Math.PI / 2 + 0.2);
      eyes(s, 0.1, 0.1, 0.16, 0.05, '#fff2b0');
    }),
    ...legs(0.1, 0.24, '#d08a2e', HIDE, 0.045),
    ...pair('armA', 'armB', [0.22, 0.6, 0.06], (s) => {
      s.paint('#2f6f66', CLOTH);
      s.put(0, -0.3, 0.08, (q) => q.tube(0.04, 0.06, 0.34, 7), 0.3);
    }),
  ],
  crabclerk: [
    part('body', [0, 0.38, 0], (s) => {
      s.paint('#b8432c', { gloss: 0.55, grain: 0.3 });
      s.ball(0.66, 0.3, 0.52, 16);
      s.paint('#e9dcc0', { grain: 0.4 });
      s.put(0, 0.32, -0.02, (q) => q.block(0.62, 0.2, 0.5, 0.04), 0, 0.1);
      s.put(0, 0.5, -0.02, (q) => q.block(0.52, 0.16, 0.44, 0.04), 0, -0.14);
      s.paint('#d8402a', CLOTH);
      s.put(0.05, 0.32, 0.25, (q) => q.block(0.09, 0.3, 0.05, 0.01));
      for (const x of [-0.16, 0.16]) {
        s.paint('#b8432c', { gloss: 0.5 });
        s.put(x, 0.16, 0.4, (q) => q.tube(0.035, 0.035, 0.24, 6), 0.35);
        s.paint('#fff2b0', { glow: 1 });
        s.put(x, 0.4, 0.5, (q) => q.ball(0.07));
      }
    }),
    ...pair('armA', 'armB', [0.6, 0.4, 0.3], (s) => {
      s.paint('#d95a38', { gloss: 0.55, grain: 0.2 });
      s.put(0, -0.05, 0, (q) => q.tube(0.09, 0.07, 0.36, 8), Math.PI / 2);
      s.put(0, 0, 0.5, (q) => q.ball(0.22, 0.15, 0.24, 12));
      s.put(-0.1, 0, 0.7, (q) => q.turned([[0.09, 0], [0.05, 0.2], [0, 0.34]], 7), Math.PI / 2, -0.25);
      s.put(0.1, 0, 0.7, (q) => q.turned([[0.07, 0], [0.04, 0.18], [0, 0.3]], 7), Math.PI / 2, 0.35);
    }),
    ...[-1, 1].flatMap((k) => [0.24, -0.02, -0.28].map((z, n) => part(n % 2 ? 'legA' : 'legB', [k * 0.5, 0.36, z], (s) => {
      s.paint('#8f2f1f', { gloss: 0.5 });
      s.put(0, 0, 0, (q) => q.tube(0.055, 0.045, 0.42, 6), 0, 0, k * -1.9);
      s.put(k * 0.4, -0.13, 0, (q) => q.tube(0.045, 0.02, 0.3, 6), 0, 0, k * -2.9);
    }))),
  ],
  linkrat: [
    part('body', [0, 0.24, 0], (s) => {
      s.paint('#5a5148', HIDE);
      s.ball(0.2, 0.19, 0.36, 12);
      s.paint('#a5502c', { metal: 0.6, gloss: 0.4 });
      s.put(0, 0.03, -0.08, (q) => q.ring(0.2, 0.045, 12, 6), Math.PI / 2);
    }),
    part('head', [0, 0.3, 0.34], (s) => {
      s.paint('#6b6056', HIDE);
      s.put(0, 0, 0, (q) => q.turned([[0.15, 0], [0.11, 0.16], [0.04, 0.32], [0, 0.34]], 9), Math.PI / 2);
      s.paint('#e08f8a', HIDE);
      for (const x of [-0.12, 0.12]) s.put(x, 0.14, 0, (q) => q.ball(0.085, 0.1, 0.03, 9));
      s.paint('#f4ead0', { gloss: 0.6 });
      s.put(0, -0.06, 0.3, (q) => q.block(0.08, 0.13, 0.04, 0.01));
      eyes(s, 0.075, 0.09, 0.16, 0.034, '#ff5a2e');
    }),
    part('tail', [0, 0.24, -0.34], (s) => {
      s.paint('#e08f8a', HIDE);
      s.tube(0.04, 0.012, 0.6, 6);
    }),
    ...legs(0.13, 0.14, '#4a4038', HIDE, 0.045),
  ],
  kitelet: [
    part('sway', [0, 1.35, 0], (s) => {
      s.paint('#f4ead0', { soft: 1, gloss: 0.05, grain: 0.15 });
      s.put(0, 0, 0, (q) => q.sheet([[0, 0.6], [-0.44, 0.05], [0, -0.62], [0.44, 0.05]], 0.03), -0.9);
      s.paint('#d8402a', CLOTH);
      s.put(0, 0.02, 0.02, (q) => q.sheet([[0, 0.34], [-0.24, 0.03], [0, -0.34], [0.24, 0.03]], 0.04), -0.9);
      s.paint('#7a5527', { grain: 0.4 });
      s.put(0, -0.02, 0, (q) => q.block(0.9, 0.03, 0.03, 0.005), -0.9);
      eyes(s, 0.1, 0.12, 0.13, 0.055, '#2a1a14');
    }),
    part('tail', [0, 1.0, -0.5], (s) => {
      for (let k = 0; k < 4; k++) {
        s.paint(k % 2 ? '#f4ead0' : '#d8402a', CLOTH);
        s.put(0, 0.12 + k * 0.17, 0, (q) => q.sheet([[-0.1, 0.05], [-0.1, -0.05], [0.1, 0.05], [0.1, -0.05]], 0.02));
      }
    }),
  ],
};
