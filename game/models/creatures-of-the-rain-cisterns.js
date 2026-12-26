/** Land 3: herons and rams, a snail with a cistern on its back, bollards that walk, widows that wind and paired eels. */
import { BRASS, CLOTH, eyes, HIDE, IRON, legs, pair, part, ROCK, WET } from './creature-parts.js';

export const RAIN_CISTERNS = {
  heron: [
    part('body', [0, 0.9, 0], (s) => {
      s.paint('#4f7f96', { soft: 0.6, gloss: 0.2 });
      s.ball(0.26, 0.24, 0.42, 12);
      s.paint('#2f5468', CLOTH);
      s.put(0, 0.05, -0.36, (q) => q.sheet([[-0.18, 0.1], [-0.08, -0.4], [0.08, -0.4], [0.18, 0.1]], 0.05), 0.9);
    }),
    part('head', [0, 1.1, 0.3], (s) => {
      s.paint('#6fa3b8', { soft: 0.6 });
      s.put(0, 0, 0, (q) => q.tube(0.09, 0.06, 0.5, 8), 0.25);
      s.put(0, 0.54, 0.16, (q) => q.ball(0.12, 0.11, 0.15, 10));
      s.paint('#c9973f', BRASS);
      s.put(0, 0.52, 0.26, (q) => q.tube(0.045, 0.02, 0.52, 7), Math.PI / 2);
      s.put(0, 0.42, 0.78, (q) => q.ring(0.11, 0.03, 12, 6), 0, 0, Math.PI / 2);
      s.paint('#d8402a', CLOTH);
      s.put(0, 0.62, 0.02, (q) => q.sheet([[0, 0.02], [-0.03, -0.1], [0.03, -0.42], [0.08, -0.05]], 0.04), 1.2);
      eyes(s, 0.09, 0.57, 0.22, 0.035);
    }),
    ...legs(0.1, 0.8, '#c98a3a', HIDE, 0.032),
    ...pair('wingA', 'wingB', [0.22, 1.0, 0], (s) => {
      s.paint('#3f6b80', CLOTH);
      s.put(0, -0.2, -0.06, (q) => q.ball(0.06, 0.26, 0.34, 9));
    }),
  ],
  ram: [
    part('body', [0, 0.62, 0], (s) => {
      s.paint('#7f9a90', { metal: 0.5, gloss: 0.35, grain: 0.7 });
      s.ball(0.42, 0.4, 0.66, 14);
      s.paint('#4f6f66', ROCK);
      for (let k = 0; k < 5; k++) s.put(0, 0.3 - Math.abs(k - 2) * 0.05, -0.4 + k * 0.2, (q) => q.block(0.5, 0.18, 0.16, 0.05));
    }),
    part('head', [0, 0.72, 0.62], (s) => {
      s.paint('#5f7f76', { metal: 0.6, gloss: 0.4, grain: 0.4 });
      s.put(0, 0, 0.08, (q) => q.block(0.4, 0.42, 0.5, 0.1));
      s.paint('#e8d8a0', { gloss: 0.4, grain: 0.5 });
      for (const x of [-1, 1]) {
        s.put(x * 0.3, 0.08, 0.05, (q) => q.ring(0.22, 0.09, 14, 8), 0, 0, Math.PI / 2 + x * 0.2);
        s.put(x * 0.36, -0.1, 0.22, (q) => q.turned([[0.08, 0], [0.04, 0.16], [0, 0.24]], 7), Math.PI / 2);
      }
      eyes(s, 0.12, 0.06, 0.34, 0.045, '#ff5a2e');
    }),
    ...legs(0.26, 0.4, '#4f6f66', HIDE, 0.11),
  ],
  snail: [
    part('body', [0, 0, 0], (s) => {
      s.paint('#7fb8c4', WET);
      s.put(0, 0.16, 0.1, (q) => q.ball(0.36, 0.17, 0.72, 14));
      s.paint('#8c6a3a', { grain: 0.7 });
      s.put(0, 0.28, -0.12, (q) => q.turned([[0.4, 0], [0.5, 0.2], [0.5, 0.44], [0.42, 0.62], [0.2, 0.7], [0, 0.7]], 12));
      s.paint('#4a4038', IRON);
      for (const y of [0.4, 0.72]) s.put(0, y, -0.12, (q) => q.ring(0.49, 0.035, 18, 6));
      s.paint('#3f9fb0', { gloss: 1, glow: 0.15 });
      s.put(0, 0.97, -0.12, (q) => q.tube(0.24, 0.24, 0.03, 14));
    }),
    part('head', [0, 0.26, 0.66], (s) => {
      s.paint('#8fc8d2', WET);
      s.ball(0.2, 0.17, 0.2, 11);
      for (const x of [-0.1, 0.1]) {
        s.put(x, 0.08, 0.04, (q) => q.tube(0.03, 0.025, 0.36, 6), 0.3);
        s.paint('#fff2b0', { glow: 1 });
        s.put(x, 0.46, 0.15, (q) => q.ball(0.06));
        s.paint('#8fc8d2', WET);
      }
    }),
  ],
  bollard: [
    part('body', [0, 0, 0], (s) => {
      s.paint('#4d5c58', { metal: 0.6, gloss: 0.35, grain: 0.7 });
      s.put(0, 0.2, 0, (q) => q.turned([[0.46, 0], [0.5, 0.12], [0.36, 0.3], [0.34, 0.85], [0.52, 1.0], [0.52, 1.14], [0.3, 1.3], [0, 1.34]], 12));
      s.paint('#d8b24a', { gloss: 0.3, grain: 0.4 });
      s.put(0, 0.74, 0, (q) => q.ring(0.36, 0.05, 16, 6));
      s.paint('#c7b48a', { grain: 0.8 });
      s.put(0, 0.52, 0, (q) => q.ring(0.4, 0.07, 16, 7), 0.12);
      s.put(0, 0.64, 0, (q) => q.ring(0.4, 0.07, 16, 7), -0.08);
      eyes(s, 0.14, 0.94, 0.4, 0.06);
    }),
    part('armA', [0, 0.62, 0.48], (s) => {
      s.paint('#6fa08c', { metal: 0.7, gloss: 0.4, grain: 0.5 });
      s.put(0, -0.1, 0.06, (q) => q.block(1.04, 0.86, 0.12, 0.05));
      s.paint('#d8402a', { gloss: 0.3, grain: 0.3 });
      s.put(0, -0.1, 0.13, (q) => q.block(0.18, 0.8, 0.03, 0.01), 0, 0, 0.75);
      s.put(0, -0.1, 0.135, (q) => q.block(0.18, 0.8, 0.03, 0.01), 0, 0, -0.75);
    }),
    ...legs(0.22, 0.24, '#33403c', IRON, 0.14),
  ],
  reeler: [
    part('body', [0, 0.62, 0], (s) => {
      s.paint('#3a2a3c', HIDE);
      s.put(0, 0.1, -0.24, (q) => q.ball(0.34, 0.3, 0.38, 13));
      s.put(0, 0, 0.14, (q) => q.ball(0.2, 0.18, 0.22, 11));
      s.paint('#c9973f', BRASS);
      s.put(0, 0.1, -0.24, (q) => q.ring(0.33, 0.06, 18, 7), 0, 0, Math.PI / 2);
      s.put(0.38, 0.1, -0.24, (q) => q.tube(0.03, 0.03, 0.3, 6), 0.6);
      s.paint('#d8402a', { glow: 0.3 });
      s.put(0, 0.36, -0.28, (q) => q.block(0.12, 0.05, 0.2, 0.02));
      eyes(s, 0.07, 0.07, 0.33, 0.04, '#ff5a2e');
      eyes(s, 0.15, 0.1, 0.28, 0.028, '#ff5a2e');
    }),
    ...[-1, 1].flatMap((k) => [0.26, 0.06, -0.14, -0.34].map((z, n) => part(n % 2 ? 'legA' : 'legB', [k * 0.16, 0.66, z], (s) => {
      s.paint('#2a1e2c', { gloss: 0.5 });
      s.put(0, 0, 0, (q) => q.tube(0.04, 0.03, 0.52, 6), 0, 0, k * -1.1);
      s.put(k * 0.46, 0.23, 0, (q) => q.tube(0.032, 0.014, 0.94, 6), 0, 0, k * -2.85);
    }))),
  ],
  eel: [
    part('body', [0, 0.3, 0], (s) => {
      s.paint('#2f8f7a', WET);
      s.put(0, 0.08, 0.1, (q) => q.ball(0.22, 0.26, 0.34, 12));
      s.paint('#e8c15a', { gloss: 0.7 });
      s.put(0, 0.3, 0.02, (q) => q.sheet([[-0.3, 0], [0, 0.3], [0.34, 0.02]], 0.04), 0, Math.PI / 2);
    }),
    part('head', [0, 0.5, 0.36], (s) => {
      s.paint('#38a58c', WET);
      s.put(0, 0, 0.04, (q) => q.ball(0.2, 0.16, 0.28, 12));
      s.paint('#fff2dc', { gloss: 0.7 });
      for (let k = 0; k < 5; k++) s.put(-0.12 + k * 0.06, -0.05, 0.28 - Math.abs(k - 2) * 0.03, (q) => q.turned([[0.022, 0], [0, -0.1]], 5));
      eyes(s, 0.13, 0.08, 0.17, 0.045);
    }),
    part('tail', [0, 0.28, -0.2], (s) => {
      s.paint('#2f8f7a', WET);
      s.turned([[0.2, 0], [0.17, 0.3], [0.1, 0.7], [0.03, 1], [0, 1.02]], 9);
      s.paint('#e8c15a', { gloss: 0.7 });
      s.put(0, 0.9, 0, (q) => q.sheet([[-0.16, 0.3], [0, 0], [0.16, 0.3]], 0.03), 0, Math.PI / 2);
    }),
  ],
};
