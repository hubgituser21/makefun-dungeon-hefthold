/**
 * LOOT SLIDES ON THE FLOOR, and so does everyone else.
 * Each thing lets go at a slope of its own; oil, glaze and water make it let go sooner, grating later.
 */
const RAD = Math.PI / 180;
const PULL = 13;
const DRAG = 9;

/** The slope at which a thing on this cell starts to slide, in degrees. */
export function gripOn(cell, thing, oil = 0, water = 0) {
  let grip = thing.grip;
  if (cell === ',' && !thing.nails) grip *= 0.5;
  if (cell === ':' || (cell === ',' && thing.nails)) grip = grip * 1.5 + 4;
  if (oil > 0.12 && !thing.oilskin) grip *= 0.3;
  else if (water > 0.12) grip *= 0.65;
  return grip;
}

/** Moves a thing's sliding speed one step: downhill past its grip, to a halt below it. */
export function slide(thing, tiltX, tiltZ, grip, dt) {
  const deg = Math.hypot(tiltX, tiltZ);
  const rolls = thing.grip < 5 ? 0.35 : 1;
  if (deg > grip) {
    const pull = PULL * (Math.sin(deg * RAD) - Math.sin(grip * RAD) * 0.72);
    thing.vx += (tiltX / deg) * pull * dt;
    thing.vz += (tiltZ / deg) * pull * dt;
    thing.sliding = Math.min(1, (thing.sliding ?? 0) + dt * 5);
    drag(thing, DRAG * 0.08 * rolls, dt);
  } else {
    thing.sliding = Math.max(0, (thing.sliding ?? 0) - dt * 5);
    drag(thing, (DRAG + (grip - deg) * 0.3) * rolls, dt);
  }
  const speed = Math.hypot(thing.vx, thing.vz);
  if (speed > 13) {
    thing.vx *= 13 / speed;
    thing.vz *= 13 / speed;
  }
}

function drag(thing, amount, dt) {
  const speed = Math.hypot(thing.vx, thing.vz);
  if (speed < 1e-4) {
    thing.vx = 0;
    thing.vz = 0;
    return;
  }
  const left = Math.max(0, speed - amount * dt) / speed;
  thing.vx *= left;
  thing.vz *= left;
}
