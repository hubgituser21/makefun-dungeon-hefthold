/** The light of every floor: teal day on the Toll Steps, lamplight over a deep teal dark in the Linen Halls, violet dusk under the bailiff's beam, furnace glow, blue rain, red night. */
import { lightOf } from '../models/colours.js';
import { unit } from './matrices.js';

const HOURS = [
  { from: [-0.52, 0.72, 0.36], sun: [0.92, 0.75, 0.5], sky: [0.17, 0.24, 0.24], torch: 3.6, mist: '#4aa799' },
  { from: [-0.78, 0.39, 0.21], sun: [0.34, 0.3, 0.3], sky: [0.09, 0.16, 0.19], torch: 8, mist: '#14524f', high: '#2c8078', low: '#04191f' },
  { from: [-0.76, 0.42, 0.22], sun: [1.0, 0.4, 0.36], sky: [0.17, 0.13, 0.3], torch: 4.4, mist: '#7a5ca6', high: '#dd8684', low: '#281850' },
  { from: [-0.5, 0.66, 0.4], sun: [0.62, 0.6, 0.6], sky: [0.2, 0.15, 0.14], torch: 3.6, mist: '#74321a', high: '#321514', low: '#cc5a1a' },
  { from: [-0.6, 0.56, 0.4], sun: [0.58, 0.54, 0.54], sky: [0.18, 0.13, 0.13], torch: 4, mist: '#6b2c16', high: '#2b1211', low: '#c64f16' },
  { from: [-0.7, 0.44, 0.35], sun: [0.56, 0.48, 0.48], sky: [0.16, 0.12, 0.12], torch: 4.6, mist: '#602410', high: '#220d0d', low: '#c04212' },
  { from: [-0.4, 0.78, 0.36], sun: [0.62, 0.76, 0.9], sky: [0.15, 0.22, 0.36], torch: 3.4, mist: '#3f78bd', high: '#a8d0f2', low: '#173468' },
  { from: [-0.52, 0.66, 0.36], sun: [0.52, 0.68, 0.86], sky: [0.13, 0.2, 0.34], torch: 3.9, mist: '#3569ad', high: '#8dbbe6', low: '#122a5a' },
  { from: [-0.62, 0.52, 0.3], sun: [0.44, 0.6, 0.8], sky: [0.11, 0.18, 0.32], torch: 4.5, mist: '#2b5a9c', high: '#70a2d6', low: '#0e204a' },
  { from: [-0.55, 0.62, 0.32], sun: [0.8, 0.5, 0.52], sky: [0.2, 0.13, 0.2], torch: 4.2, mist: '#78304a', high: '#b8606c', low: '#260e28' },
  { from: [-0.68, 0.48, 0.3], sun: [0.82, 0.42, 0.42], sky: [0.18, 0.11, 0.18], torch: 4.8, mist: '#66213c', high: '#9c4252', low: '#1c0a20' },
  { from: [-0.8, 0.36, 0.2], sun: [0.92, 0.38, 0.34], sky: [0.16, 0.09, 0.16], torch: 5.4, mist: '#541430', high: '#7c2a34', low: '#120618' },
];

/** Without colours of its own, the abyss is the mist: darker below, with daylight in it above. */
const above = (mist) => mist.map((v, k) => (v * 0.7 + [0.62, 0.92, 0.78][k] * 0.3) * 1.12);
const below = (mist) => mist.map((v, k) => v * [0.34, 0.5, 0.56][k]);

const hours = HOURS.map((h) => {
  const mist = lightOf(h.mist);
  return { ...h, from: unit(h.from), mist, high: h.high ? lightOf(h.high) : above(mist), low: h.low ? lightOf(h.low) : below(mist), shaft: h.high ? lightOf(h.high, 0.35) : [0.1, 0.124, 0.084] };
});

/** The light of a floor. */
export const hourOf = (floor) => hours[floor - 1];

/** Moves one light toward another, so that a leap carries the evening along. */
export function toward(now, goal, share) {
  if (!now) return structuredClone(goal);
  const blend = (a, b) => (Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * share) : a + (b - a) * share);
  return { from: unit(blend(now.from, goal.from)), sun: blend(now.sun, goal.sun), sky: blend(now.sky, goal.sky), torch: blend(now.torch, goal.torch), mist: blend(now.mist, goal.mist), high: blend(now.high, goal.high), low: blend(now.low, goal.low), shaft: blend(now.shaft, goal.shaft) };
}
