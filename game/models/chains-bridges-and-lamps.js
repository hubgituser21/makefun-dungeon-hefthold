/** What the dungeon hangs by and what joins it: links, brackets, bridges, beams, swinging lamps, shelves and the sinking scale. */
import { shape } from '../draw/mesh-from-shapes.js';

const IRON = { metal: 0.85, gloss: 0.5, grain: 0.25 };
const BRASS = { metal: 0.9, gloss: 0.65 };

export const RIGGING = {
  'chain-link': shape((s) => s.paint('#6e5f4f', IRON).ring(0.17, 0.075, 12, 7, 0.2)),
  'chain-worn': shape((s) => s.paint('#a5502c', { metal: 0.5, gloss: 0.3, grain: 0.6 }).ring(0.17, 0.068, 12, 7, 0.2)),
  bracket: shape((s) => {
    s.paint('#c9973f', BRASS);
    s.put(0, 0.05, 0, (q) => q.turned([[0, 0], [0.42, 0], [0.42, 0.12], [0.2, 0.2], [0.17, 0.42], [0, 0.42]], 10, true));
    s.put(0, 0.62, 0, (q) => q.ring(0.2, 0.07, 14, 8), Math.PI / 2);
    s.paint('#4a4038', IRON);
    for (let k = 0; k < 5; k++) s.put(Math.cos(k * 1.257) * 0.32, 0.15, Math.sin(k * 1.257) * 0.32, (q) => q.ball(0.055));
  }),
  'bracket-broken': shape((s) => {
    s.paint('#8d5a30', { ...BRASS, gloss: 0.2 });
    s.put(0, 0.05, 0, (q) => q.turned([[0, 0], [0.42, 0], [0.42, 0.12], [0.2, 0.2], [0, 0.22]], 10, true));
    s.paint('#a5502c', IRON);
    s.put(0.24, 0.12, 0.2, (q) => q.ring(0.17, 0.068, 12, 7, 0.2), 0.3, 0.7);
    s.put(0.7, 0.1, 0.4, (q) => q.ring(0.17, 0.068, 12, 7, 0.2), 1.3, -0.4);
  }),
  'bridge-plank': shape((s) => {
    s.paint('#a8743f', { grain: 0.6, gloss: 0.12 });
    s.block(0.3, 0.12, 1.35, 0.03);
  }),
  'bridge-rail': shape((s) => {
    s.paint('#c9973f', BRASS);
    s.block(1, 0.09, 0.09, 0.02);
  }),
  'bridge-bars': shape((s) => {
    s.paint('#4f463c', IRON);
    for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) s.put(0, 0, k, (q) => q.tube(0.045, 0.045, 1.25, 8));
    s.paint('#c9973f', BRASS);
    s.put(0, 1.2, 0, (q) => q.block(0.12, 0.12, 1.5, 0.03));
    s.put(0, 0.5, 0, (q) => q.block(0.09, 0.09, 1.5, 0.03));
  }),
  'door-post': shape((s) => {
    s.paint('#c4ac84', { grain: 0.8 });
    s.turned([[0.24, 0], [0.24, 0.3], [0.16, 0.4], [0.15, 1.2], [0.24, 1.32], [0, 1.32]], 8, true);
    s.paint('#c9973f', BRASS);
    s.put(0, 1.42, 0, (q) => q.ball(0.15));
  }),
  'lamp-arm': shape((s) => {
    s.paint('#4a4038', IRON);
    s.tube(0.09, 0.07, 3.9, 8);
    s.put(0, 3.8, 0, (q) => q.tube(0.06, 0.05, 1.5, 8), 0, 0, -Math.PI / 2);
    s.put(0.45, 3.35, 0, (q) => q.tube(0.045, 0.045, 0.72, 6), 0, 0, -0.85);
    s.paint('#c9973f', BRASS);
    s.put(0, 0, 0, (q) => q.turned([[0.32, 0], [0.32, 0.12], [0.14, 0.3], [0, 0.3]], 8, true));
    s.put(0, 3.95, 0, (q) => q.ball(0.13));
  }),
  'lamp-rod': shape((s) => s.paint('#5a4d40', IRON).tube(0.025, 0.025, 1, 6)),
  lamp: shape((s) => {
    s.paint('#c9973f', BRASS);
    s.put(0, -0.26, 0, (q) => q.turned([[0, -0.1], [0.12, -0.08], [0.32, 0.12], [0.36, 0.24], [0.31, 0.24], [0.1, 0.02], [0, 0]], 12));
    s.paint('#4a4038', IRON);
    for (let k = 0; k < 4; k++) s.put(Math.cos(k * 1.571) * 0.3, -0.02, Math.sin(k * 1.571) * 0.3, (q) => q.tube(0.018, 0.018, 0.55, 5), Math.sin(k * 1.571) * -0.55, 0, Math.cos(k * 1.571) * 0.55);
  }),
  'glow-coals': shape((s) => {
    s.paint('#ff7a1c', { glow: 1 });
    for (let k = 0; k < 7; k++) s.put(Math.cos(k * 2.4) * 0.14 * (k ? 1 : 0), 0.02 + (k % 3) * 0.03, Math.sin(k * 2.4) * 0.14 * (k ? 1 : 0), (q) => q.ball(0.1, 0.08, 0.1, 8));
  }),
  'glow-flame': shape((s) => s.paint('#ffb040', { glow: 1 }).turned([[0, 0], [0.13, 0.08], [0.15, 0.2], [0.07, 0.42], [0, 0.62]], 8)),
  shelf: shape((s) => {
    s.paint('#d9c9a4', { grain: 0.85 });
    s.block(1.25, 0.2, 1.1, 0.05);
    s.paint('#a08a68', { grain: 1 });
    s.put(0, -0.34, 0, (q) => q.block(0.9, 0.5, 0.8, 0.14));
    s.paint('#c9b48c', { grain: 0.8 });
    s.put(0, 0.3, 0.42, (q) => q.block(1.2, 0.44, 0.14, 0.04));
  }),
  'shelf-prize': shape((s) => {
    s.paint('#e8c15a', { metal: 1, gloss: 0.9, glow: 0.12 });
    for (let k = 0; k < 6; k++) s.put(Math.cos(k * 1.9) * 0.24, 0.16 + (k % 2) * 0.05, Math.sin(k * 1.9) * 0.18, (q) => q.tube(0.12, 0.12, 0.05, 10));
  }),
  scale: shape((s) => {
    s.paint('#c9973f', BRASS);
    s.turned([[0, 0.02], [1.18, 0.02], [1.4, 0.12], [1.4, 0.2], [1.3, 0.2], [1.12, 0.09], [0, 0.09]], 28);
    s.paint('#8c5f24', BRASS);
    s.put(0, 0.1, 0, (q) => q.ring(0.72, 0.035, 26, 6));
    s.put(0, 0.1, 0, (q) => q.ring(0.36, 0.03, 20, 6));
    for (let k = 0; k < 8; k++) s.put(Math.cos(k * 0.785) * 0.54, 0.1, Math.sin(k * 0.785) * 0.54, (q) => q.block(0.32, 0.02, 0.05, 0.005), 0, -k * 0.785);
  }),
  'scale-chain': shape((s) => s.paint('#6e5f4f', IRON).tube(0.035, 0.035, 1, 6)),
  beam: shape((s) => {
    s.paint('#a8743f', { grain: 0.7, gloss: 0.15 });
    s.block(13, 0.62, 0.7, 0.12);
    s.paint('#c9973f', BRASS);
    for (const x of [-6.2, -3, 3, 6.2]) s.put(x, 0, 0, (q) => q.block(0.34, 0.8, 0.88, 0.06));
    s.put(0, 0, 0, (q) => q.block(1.1, 1, 1, 0.14));
    s.put(0, 0, -0.55, (q) => q.turned([[0, 0], [0.42, 0], [0.34, 0.2], [0, 0.24]], 16), -Math.PI / 2);
    s.put(0, 0, 0.55, (q) => q.turned([[0, 0], [0.42, 0], [0.34, 0.2], [0, 0.24]], 16), Math.PI / 2);
    for (const x of [-6, 6]) s.put(x, -0.62, 0, (q) => q.ring(0.28, 0.08, 14, 8), Math.PI / 2);
  }),
  'floor-mark': shape((s) => s.paint('#ffffff', { glow: 1 }).block(1, 0.01, 1, 0.001)),
};
