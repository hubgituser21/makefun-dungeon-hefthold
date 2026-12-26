/** Hit-stop and shake: a blow that lands holds the world still for a moment, longer the heavier it was. */

/** Seconds the world stands still, and how hard the picture shakes, for what just happened. */
export function weighTheBlow(events) {
  let stop = 0;
  let shake = 0;
  for (const e of events) {
    if (e.t === 'blow' && e.hits > 0) {
      stop = Math.max(stop, [0.03, 0.035, 0.05, 0.075, 0.11][e.stop]);
      shake = Math.max(shake, [0.12, 0.16, 0.26, 0.45, 0.7][e.stop]);
    } else if (e.t === 'blow' && e.stop === 4) shake = Math.max(shake, 0.35);
    else if (e.t === 'hurt') {
      stop = Math.max(stop, 0.07);
      shake = Math.max(shake, 0.5);
    } else if (e.t === 'snap') {
      stop = Math.max(stop, 0.16);
      shake = 1.3;
    } else if (e.t === 'strike') shake = Math.max(shake, Math.min(0.8, (e.r ?? 1) * 0.16));
    else if (e.t === 'thud') shake = Math.max(shake, Math.min(0.9, (e.kg * e.speed) / 900));
    else if (e.t === 'dies' && e.boss) {
      stop = 0.3;
      shake = 1.4;
    } else if (e.t === 'roomfell' || e.t === 'leapt') shake = 1.5;
    else if (e.t === 'dead') stop = 0.4;
  }
  return { stop, shake };
}
