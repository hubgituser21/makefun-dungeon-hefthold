/** One small model for each piece of gear. The same model lies on the floor and is pictured in the pack. */
import { shape } from '../draw/mesh-from-shapes.js';

const IRON = { metal: 0.85, gloss: 0.6, grain: 0.15 };
const BRASS = { metal: 0.95, gloss: 0.75 };
const CLOTH = { soft: 1, gloss: 0.06, grain: 0.25 };
const LEATHER = { gloss: 0.3, grain: 0.4, soft: 0.4 };
const WOOD = { grain: 0.7, gloss: 0.15 };
const GLASS = { gloss: 1, glow: 0.3 };

const iron = (s, c = '#565b63') => s.paint(c, IRON);
const brass = (s) => s.paint('#dca84a', BRASS);
const bobOf = (s, colour, look) => {
  s.paint(colour, look);
  s.turned([[0, 0], [0.24, 0.04], [0.32, 0.2], [0.28, 0.36], [0.12, 0.48], [0.07, 0.54], [0, 0.54]], 14);
  brass(s);
  s.put(0, 0.62, 0, (q) => q.ring(0.1, 0.035, 12, 6), Math.PI / 2);
};
const boot = (s, x, colour) => {
  s.paint(colour, LEATHER);
  s.put(x, 0.09, 0.06, (q) => q.block(0.24, 0.18, 0.5, 0.06));
  s.put(x, 0.12, -0.08, (q) => q.tube(0.13, 0.15, 0.4, 9));
};
const beamOf = (s, long, colour) => {
  s.paint(colour, IRON);
  s.put(0, 0.12, 0, (q) => q.block(long, 0.1, 0.12, 0.02), 0, 0.5);
  brass(s);
  for (const k of [-0.5, 0.5]) s.put(Math.cos(0.5) * long * k, 0.12, -Math.sin(0.5) * long * k, (q) => q.ball(0.11));
};

export const GEAR_MODELS = {
  anvilhead: shape((s) => {
    iron(s, '#444a53');
    s.put(0, 0.08, 0, (q) => q.block(0.62, 0.16, 0.42, 0.05));
    s.put(0, 0.42, 0, (q) => q.block(0.8, 0.3, 0.38, 0.05));
    s.put(0, 0.24, 0, (q) => q.block(0.34, 0.2, 0.26, 0.04));
    s.put(0.38, 0.44, 0, (q) => q.turned([[0.14, 0], [0, 0.4]], 10), 0, 0, -Math.PI / 2);
    brass(s);
    s.put(0, 0.68, 0, (q) => q.ring(0.13, 0.04, 12, 6), Math.PI / 2);
  }),
  spikedboots: shape((s) => {
    for (const x of [-0.17, 0.17]) {
      boot(s, x, '#5c3a26');
      s.paint('#d5d9de', { metal: 1, gloss: 0.9 });
      for (const z of [-0.1, 0.08, 0.26]) s.put(x, 0.03, z, (q) => q.turned([[0.04, 0], [0, -0.14]], 6));
    }
  }),
  kitecloak: shape((s) => {
    s.paint('#f4ead0', CLOTH);
    s.put(0, 0.5, 0, (q) => q.sheet([[-0.16, 0.24], [-0.5, -0.42], [0, -0.28], [0.5, -0.42], [0.16, 0.24]], 0.04), -0.25);
    s.paint('#d8402a', CLOTH);
    s.put(0, 0.5, 0.03, (q) => q.sheet([[0, 0.18], [-0.18, -0.08], [0, -0.26], [0.18, -0.08]], 0.03), -0.25);
  }),
  draghook: shape((s) => {
    iron(s);
    s.put(0, 0.3, 0, (q) => q.tube(0.05, 0.05, 0.5, 8));
    s.put(0.14, 0.24, 0, (q) => q.ring(0.16, 0.05, 14, 7), Math.PI / 2);
    s.put(0.3, 0.26, 0, (q) => q.turned([[0.055, 0], [0, 0.22]], 7));
    brass(s);
    s.put(0, 0.84, 0, (q) => q.ring(0.1, 0.035, 12, 6), Math.PI / 2);
  }),
  leadpouch: shape((s) => {
    s.paint('#6b4a30', LEATHER);
    s.turned([[0, 0], [0.32, 0.02], [0.38, 0.2], [0.2, 0.44], [0.26, 0.54], [0, 0.52]], 12);
    s.paint('#a9b3bd', { metal: 1, gloss: 0.9 });
    for (const [x, z] of [[-0.08, 0.05], [0.1, 0], [0, -0.1]]) s.put(x, 0.55, z, (q) => q.ball(0.1));
  }),
  corksoles: shape((s) => {
    for (const x of [-0.16, 0.16]) {
      s.paint('#d9a566', { grain: 1, soft: 0.5 });
      s.put(x, 0.08, 0, (q) => q.block(0.24, 0.14, 0.62, 0.06));
      s.paint('#d8402a', CLOTH);
      s.put(x, 0.18, 0.06, (q) => q.ring(0.12, 0.03, 12, 6), 0, 0, Math.PI / 2);
    }
  }),
  chainmail: shape((s) => {
    iron(s, '#8c949e');
    s.put(0, 0.1, 0, (q) => q.turned([[0.38, 0], [0.34, 0.3], [0.36, 0.52], [0.18, 0.66]], 12));
    for (const x of [-0.4, 0.4]) s.put(x, 0.5, 0, (q) => q.tube(0.15, 0.13, 0.24, 9), 0, 0, x * -3);
    s.paint('#d8402a', CLOTH);
    s.put(0, 0.4, 0, (q) => q.ring(0.36, 0.045, 16, 6));
  }),
  oilskin: shape((s) => {
    s.paint('#c9a02e', { gloss: 0.95, soft: 0.5 });
    s.put(0, 0.06, 0, (q) => q.turned([[0.42, 0], [0.32, 0.36], [0.28, 0.56], [0.1, 0.7]], 12));
    s.put(0, 0.68, -0.05, (q) => q.turned([[0.2, 0], [0.2, 0.12], [0, 0.26]], 10));
  }),
  wicktip: shape((s) => {
    s.paint('#f2e8c8', { gloss: 0.6, soft: 0.7 });
    s.tube(0.17, 0.15, 0.42, 12);
    s.paint('#ff9a2e', { glow: 1 });
    s.put(0, 0.44, 0, (q) => q.turned([[0, 0], [0.13, 0.12], [0.1, 0.28], [0, 0.52]], 9));
  }),
  featherpoise: shape((s) => {
    s.paint('#fff6df', CLOTH);
    s.put(0, 0.42, 0, (q) => q.sheet([[0, 0.5], [-0.16, 0.2], [-0.13, -0.26], [0, -0.4], [0.13, -0.26], [0.16, 0.2]], 0.03), -0.4, 0.4, 0.3);
    s.paint('#d8402a', CLOTH);
    s.put(0.1, 0.1, 0.12, (q) => q.block(0.05, 0.3, 0.05, 0.01), -0.4, 0.4, 0.3);
  }),
  bellbob: shape((s) => {
    brass(s);
    s.turned([[0.36, 0], [0.33, 0.06], [0.24, 0.2], [0.2, 0.42], [0.08, 0.52], [0, 0.52]], 16);
    s.put(0, 0.6, 0, (q) => q.ring(0.1, 0.035, 12, 6), Math.PI / 2);
    iron(s);
    s.put(0, 0.02, 0, (q) => q.ball(0.1));
  }),
  quicksilver: shape((s) => bobOf(s, '#d5e2ea', { metal: 1, gloss: 1 })),
  doorwedge: shape((s) => {
    s.paint('#b07a3f', WOOD);
    s.put(0, 0.16, 0, (q) => q.sheet([[-0.44, -0.14], [0.44, -0.14], [0.44, 0.26]], 0.42), 0, 0.5);
    brass(s);
    s.put(0.24, 0.3, -0.12, (q) => q.ball(0.07));
  }),
  tallowboots: shape((s) => {
    for (const x of [-0.17, 0.17]) boot(s, x, '#e8dcb8');
    s.paint('#ffcf70', { gloss: 1, glow: 0.3 });
    s.put(0, 0.02, 0.1, (q) => q.ball(0.4, 0.03, 0.36, 12));
  }),
  magnetstone: shape((s) => {
    s.paint('#c42f35', { gloss: 0.6 });
    for (const x of [-0.2, 0.2]) s.put(x, 0.14, 0, (q) => q.block(0.18, 0.44, 0.2, 0.04));
    s.put(0, 0.46, 0, (q) => q.block(0.58, 0.2, 0.2, 0.08));
    s.paint('#e9edf0', { metal: 0.9, gloss: 0.9 });
    for (const x of [-0.2, 0.2]) s.put(x, 0.0, 0, (q) => q.block(0.19, 0.16, 0.21, 0.03));
  }),
  scaleshield: shape((s) => {
    brass(s);
    s.put(0, 0.42, 0, (q) => q.turned([[0, 0.12], [0.2, 0.1], [0.42, 0.02], [0.46, -0.03], [0, -0.02]], 20), Math.PI / 2 - 0.3);
    s.paint('#d8402a', { gloss: 0.4 });
    s.put(0, 0.45, 0.1, (q) => q.ball(0.12, 0.12, 0.08));
  }),
  counterpoise: shape((s) => {
    bobOf(s, '#3d2b3f', { metal: 0.9, gloss: 0.8 });
    s.paint('#8ff5e0', { glow: 0.8 });
    s.put(0, 0.2, 0, (q) => q.ring(0.33, 0.03, 18, 6));
  }),
  ratchet: shape((s) => {
    iron(s);
    s.put(0, 0.3, 0, (q) => q.turned([[0.18, -0.24], [0.22, 0.1], [0.16, 0.26]], 10));
    brass(s);
    s.put(0.16, 0.32, 0.12, (q) => q.tube(0.17, 0.17, 0.08, 12, true), Math.PI / 2, 0.8);
    for (let k = 0; k < 8; k++) s.put(0.2 + Math.cos(k * 0.785) * 0.18, 0.32 + Math.sin(k * 0.785) * 0.18, 0.18, (q) => q.block(0.07, 0.07, 0.07, 0.01));
  }),
  corpsehook: shape((s) => {
    s.paint('#e8dcc0', { gloss: 0.4, grain: 0.3 });
    s.put(0, 0.14, 0, (q) => q.tube(0.06, 0.05, 0.56, 8), 0, 0, 0.4);
    s.put(0, 0.1, 0, (q) => q.ball(0.12, 0.09, 0.1));
    iron(s);
    s.put(-0.26, 0.72, 0, (q) => q.ring(0.15, 0.045, 14, 7), Math.PI / 2);
  }),
  gravebellows: shape((s) => {
    s.paint('#7a4a2a', LEATHER);
    s.put(0, 0.08, 0, (q) => q.turned([[0.3, 0], [0.36, 0.08], [0.24, 0.16], [0.36, 0.26], [0.24, 0.34], [0.32, 0.42], [0, 0.44]], 12));
    brass(s);
    s.put(0, 0.5, 0, (q) => q.turned([[0.08, 0], [0.05, 0.2], [0.09, 0.3]], 9));
  }),
  plumbline: shape((s) => {
    brass(s);
    s.put(0, 0.3, 0, (q) => q.turned([[0, -0.28], [0.14, 0], [0.12, 0.12], [0.04, 0.18], [0, 0.18]], 12));
    s.paint('#d8402a', CLOTH);
    s.put(0, 0.48, 0, (q) => q.tube(0.018, 0.018, 0.34, 5));
  }),
  miserstooth: shape((s) => {
    s.paint('#ffd873', { metal: 1, gloss: 0.95, glow: 0.12 });
    s.put(0, 0.44, 0, (q) => q.ball(0.24, 0.18, 0.2));
    for (const x of [-0.12, 0.12]) s.put(x, 0.36, 0, (q) => q.turned([[0.1, 0], [0.07, -0.2], [0, -0.32]], 8));
  }),
  beggarscup: shape((s) => {
    s.paint('#8c5a2a', WOOD);
    s.turned([[0, 0.03], [0.17, 0.03], [0.26, 0.36], [0.23, 0.36], [0.14, 0.08], [0, 0.08]], 11);
    s.paint('#f2c14e', { metal: 1, gloss: 0.9 });
    s.put(0.03, 0.12, 0, (q) => q.tube(0.09, 0.09, 0.03, 10), 0.4);
  }),
  springheel: shape((s) => {
    iron(s, '#8c949e');
    for (let k = 0; k < 4; k++) s.put(0, 0.06 + k * 0.1, 0, (q) => q.ring(0.17, 0.035, 14, 6), 0.16);
    s.paint('#5c3a26', LEATHER);
    s.put(0, 0.5, 0.06, (q) => q.block(0.28, 0.14, 0.5, 0.05));
  }),
  chaingrease: shape((s) => {
    s.paint('#6fa08c', { metal: 0.7, gloss: 0.5 });
    s.tube(0.24, 0.24, 0.34, 14);
    s.paint('#e8c15a', { gloss: 1 });
    s.put(0, 0.34, 0, (q) => q.ball(0.2, 0.1, 0.2));
    iron(s);
    s.put(0.2, 0.5, 0, (q) => q.ring(0.1, 0.04, 10, 6, 0.1), 1.2);
  }),
  sawbeam: shape((s) => {
    beamOf(s, 1, '#8c949e');
    iron(s, '#d5d9de');
    for (let k = 0; k < 7; k++) s.put((k - 3) * 0.12 * Math.cos(0.5) + 0.05, 0.2, -(k - 3) * 0.12 * Math.sin(0.5) + 0.08, (q) => q.turned([[0.055, 0], [0, 0.14]], 5));
  }),
  glassbob: shape((s) => bobOf(s, '#a8f0e4', GLASS)),
  thirdhand: shape((s) => {
    brass(s);
    s.tube(0.13, 0.09, 0.34, 9);
    s.put(0, 0.42, 0, (q) => q.block(0.24, 0.22, 0.1, 0.04));
    for (const x of [-0.09, -0.03, 0.03, 0.09]) s.put(x, 0.52, 0, (q) => q.tube(0.026, 0.022, 0.2, 6), 0, 0, x * -2);
    s.put(0.13, 0.4, 0, (q) => q.tube(0.028, 0.024, 0.18, 6), 0, 0, -0.9);
  }),
  saltbag: shape((s) => {
    s.paint('#e9edf0', CLOTH);
    s.turned([[0, 0], [0.3, 0.02], [0.34, 0.2], [0.16, 0.42], [0.22, 0.52], [0, 0.5]], 11);
    s.paint('#ffffff', { gloss: 0.8, grain: 0.5 });
    s.put(0.3, 0.04, 0.2, (q) => q.ball(0.16, 0.07, 0.14));
    s.paint('#4fa89a', CLOTH);
    s.put(0, 0.41, 0, (q) => q.ring(0.16, 0.035, 12, 6));
  }),
  longbeam: shape((s) => beamOf(s, 1.3, '#6b5a48')),
  shortbeam: shape((s) => beamOf(s, 0.6, '#8c5a2a')),
  mournermask: shape((s) => {
    s.paint('#f0e2cc', { gloss: 0.5, grain: 0.2 });
    s.put(0, 0.36, 0, (q) => q.ball(0.26, 0.34, 0.14, 14), -0.3);
    s.paint('#241a22');
    for (const x of [-0.1, 0.1]) s.put(x, 0.42, 0.12, (q) => q.ball(0.06, 0.03, 0.03), -0.3, 0, x * -2);
    s.paint('#4f7f96', { gloss: 1 });
    s.put(0.1, 0.28, 0.15, (q) => q.ball(0.025, 0.07, 0.02));
  }),
  keelstone: shape((s) => {
    s.paint('#c9b48c', { grain: 1 });
    s.put(0, 0.3, 0, (q) => q.sheet([[-0.4, 0.26], [0.4, 0.26], [0.16, -0.3], [-0.16, -0.3]], 0.42), 0, 0.4);
    s.paint('#8a6f55', { grain: 1 });
    s.put(0, 0.58, 0, (q) => q.block(0.86, 0.1, 0.5, 0.03), 0, 0.4);
  }),
  mercuryheart: shape((s) => {
    s.paint('#c9d6de', { metal: 1, gloss: 1 });
    for (const x of [-0.12, 0.12]) s.put(x, 0.42, 0, (q) => q.ball(0.18));
    s.put(0, 0.38, 0, (q) => q.turned([[0.27, 0], [0.16, -0.2], [0, -0.36]], 12));
    s.paint('#e8432c', { glow: 0.7 });
    s.put(0, 0.36, 0.17, (q) => q.ball(0.07));
  }),
  tollpurse: shape((s) => {
    s.paint('#8f1f17', CLOTH);
    s.turned([[0, 0], [0.26, 0.02], [0.3, 0.18], [0.13, 0.36], [0.2, 0.46], [0, 0.44]], 11);
    s.paint('#ffd873', { metal: 1, gloss: 0.9 });
    s.put(0, 0.2, 0.28, (q) => q.tube(0.12, 0.12, 0.03, 12), Math.PI / 2);
  }),
  apron: shape((s) => {
    s.paint('#c9a870', LEATHER);
    s.put(0, 0.4, 0, (q) => q.sheet([[-0.16, 0.32], [-0.32, 0.02], [-0.34, -0.38], [0.34, -0.38], [0.32, 0.02], [0.16, 0.32]], 0.04), -0.25);
    s.paint('#b8432c', { gloss: 0.6 });
    s.put(0.08, 0.26, 0.09, (q) => q.ball(0.1, 0.14, 0.02), -0.25);
  }),
  icenails: shape((s) => {
    s.paint('#8fd8e4', GLASS);
    for (let k = 0; k < 5; k++) s.put(-0.24 + k * 0.12, 0.04, (k % 2) * 0.14, (q) => q.turned([[0.06, 0.44], [0.075, 0.38], [0.03, 0.34], [0, 0]], 7), 0.2, 0, (k - 2) * 0.13);
  }),
  windlass: shape((s) => {
    s.paint('#8c5a2a', WOOD);
    s.put(-0.32, 0.26, 0, (q) => q.tube(0.2, 0.2, 0.64, 12), 0, 0, -Math.PI / 2);
    iron(s);
    for (const x of [-0.2, -0.05, 0.1, 0.25]) s.put(x, 0.26, 0, (q) => q.ring(0.22, 0.04, 14, 6), 0, 0, Math.PI / 2);
    brass(s);
    s.put(0.36, 0.26, 0, (q) => q.tube(0.035, 0.035, 0.34, 7));
  }),
  lampyoke: shape((s) => {
    s.paint('#8c5a2a', WOOD);
    s.put(0, 0.62, 0, (q) => q.block(0.96, 0.1, 0.12, 0.03));
    for (const x of [-0.4, 0.4]) {
      brass(s);
      s.put(x, 0.22, 0, (q) => q.turned([[0.13, 0], [0.13, 0.05], [0.05, 0.3]], 9));
      s.paint('#ffb040', { glow: 1 });
      s.put(x, 0.26, 0, (q) => q.ball(0.095));
    }
  }),
  twinbobs: shape((s) => {
    for (const x of [-0.22, 0.22]) s.put(x, 0, 0, (q) => bobOf(q, x < 0 ? '#3f3a3a' : '#b8742c', IRON), 0, 0, 0, 0.8);
  }),
};
