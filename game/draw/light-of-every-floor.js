/** The hour of the day on every floor. The sun sinks as the weigher goes down, so torches count for more and shadows grow. */
import { lightOf } from '../models/colours.js';
import { unit } from './matrices.js';

const HOURS = [
  { from: [-0.52, 0.72, 0.36], sun: [0.92, 0.75, 0.5], sky: [0.17, 0.24, 0.24], torch: 3.6, mist: '#4aa799' },
  { from: [-0.78, 0.39, 0.21], sun: [0.88, 0.43, 0.22], sky: [0.1, 0.17, 0.18], torch: 5.6, mist: '#2e897f' },
  { from: [-0.76, 0.42, 0.22], sun: [0.8, 0.42, 0.19], sky: [0.11, 0.18, 0.19], torch: 5.2, mist: '#2f8a80' },
  { from: [-0.5, 0.66, 0.4], sun: [0.72, 0.52, 0.28], sky: [0.14, 0.18, 0.13], torch: 4.6, mist: '#4d9077' },
  { from: [-0.6, 0.56, 0.4], sun: [0.68, 0.45, 0.22], sky: [0.12, 0.17, 0.13], torch: 5, mist: '#438769' },
  { from: [-0.7, 0.44, 0.35], sun: [0.66, 0.36, 0.16], sky: [0.1, 0.15, 0.12], torch: 5.6, mist: '#35755e' },
  { from: [-0.4, 0.78, 0.36], sun: [0.62, 0.78, 0.82], sky: [0.15, 0.25, 0.3], torch: 3.8, mist: '#3fa3b0' },
  { from: [-0.52, 0.66, 0.36], sun: [0.52, 0.7, 0.78], sky: [0.13, 0.23, 0.29], torch: 4.3, mist: '#3593a4' },
  { from: [-0.62, 0.52, 0.3], sun: [0.44, 0.62, 0.72], sky: [0.11, 0.2, 0.27], torch: 5, mist: '#2a8094' },
  { from: [-0.55, 0.62, 0.32], sun: [0.85, 0.58, 0.46], sky: [0.13, 0.2, 0.22], torch: 4.3, mist: '#3a918d' },
  { from: [-0.68, 0.48, 0.3], sun: [0.85, 0.46, 0.34], sky: [0.11, 0.18, 0.2], torch: 4.9, mist: '#2c7f7e' },
  { from: [-0.8, 0.36, 0.2], sun: [0.92, 0.4, 0.26], sky: [0.09, 0.16, 0.19], torch: 5.6, mist: '#206b6e' },
];

const hours = HOURS.map((h) => ({ ...h, from: unit(h.from), mist: lightOf(h.mist) }));

/** The light of a floor. */
export const hourOf = (floor) => hours[floor - 1];

/** Moves one light toward another, so that a leap carries the evening along. */
export function toward(now, goal, share) {
  if (!now) return structuredClone(goal);
  const blend = (a, b) => (Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * share) : a + (b - a) * share);
  return { from: unit(blend(now.from, goal.from)), sun: blend(now.sun, goal.sun), sky: blend(now.sky, goal.sky), torch: blend(now.torch, goal.torch), mist: blend(now.mist, goal.mist) };
}
