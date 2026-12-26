/** The four screenshots: ?shot=1 to ?shot=4. Each lays out a room, then lets the game itself run up to the moment shown. */
import { landWhatFell } from '../play/things-and-rooms-fall-through.js';
import { beginDescent } from '../play/begin-a-descent.js';
import { ThinkingAhead } from '../play/the-plan-thinks-between-frames.js';
import { STEP } from '../sim/step-one-room.js';
import { drawWounds } from '../feel/wounds-show-over-heads.js';
import { stepWorld } from '../play/step-the-whole-dungeon.js';
import { IDLE } from '../sim/step-one-room.js';
import { journeyForTheMap } from './a-journey-halfway-down.js';
import { layOut, play, putWeigher } from './set-a-scene.js';

/** Runs the world and everything that shows it, step by step, as the game's own loop does. */
function film(parts, world, steps, input, look = {}) {
  const { picture, numbers } = parts;
  for (let k = 0; k < steps; k++) {
    parts.time += STEP;
    const before = world.here;
    const wish = { ...IDLE, stop: world.weigher.stop, slot: world.weigher.slot, ...(typeof input === 'function' ? input(k) : input) };
    const events = stepWorld(world, wish);
    if (before === world.here && picture.here) {
      const at = (x, z, y) => picture.placeOf(x, z, y);
      picture.sparks.hear(events, at);
      numbers.hear(events, at);
    }
    picture.sparks.step(STEP);
    picture.draw(world, STEP, parts.time, { ...look, hurry: k < 2 ? 1 : 0 });
    numbers.draw(picture.camera, STEP, picture.width, picture.height, () => false);
  }
}

const frameOf = (camera, room, { x = 0, y = 0, z = 0, far = 24, pitch = 0.78, yaw = 0.2 }) => {
  camera.at = [room.ox + x, -(room.floor - 1) * 15 + y, room.oz + z];
  Object.assign(camera, { far, pitch, yaw, shake: 0 });
};

/** 1: the room at its worst lean, two monsters past the edge, and what one more weight would do. */
function cover(parts, q) {
  const world = beginDescent(11);
  const pack = ['anvilhead', 'spikedboots', 'chainmail', 'draghook', 'windlass'];
  const room = putWeigher(world, 'f2b', -4.2, 0, { pack, silver: 34, hp: 76, slot: 1, stop: 3 });
  const p = world.weigher;
  layOut(room, p, [
    ['anvil', 7, 2.3], ['anvil', 6.1, 1.6], ['chest', 7.1, 1.2], ['silver', 6.6, 2.7, 18], ['silver', 5.6, 2.6, 16], ['silver', 6.2, 2.1, 14], ['silver', 5.2, 1.9, 12], ['silver', 7.2, 1.9, 18],
    ['tonic', 6.8, 0.7], ['bellbob', 5.2, 1],
    ['snitch', -2.2, 0.7], ['page', -2, -0.7], ['crabclerk', 0.4, 1.7],
    ['kegboar', 1.4, -1.6, 2], ['page', 3, 0.3, 2], ['page', 5.6, -2, 2], ['linkrat', 5.2, -0.6, 2], ['kegboar', 8.2, 0.1, 6], ['page', 8.3, -1.2, 5],
  ]);
  const aim = { ax: -1.9, az: 0 };
  frameOf(parts.picture.camera, room, { x: Number(q.get('x') ?? 0.7), y: 0, z: Number(q.get('z') ?? 0.9), far: Number(q.get('far') ?? 24), pitch: Number(q.get('pitch') ?? 0.76), yaw: Number(q.get('yaw') ?? 0.16) });
  film(parts, world, Number(q.get('at') ?? 34), (k) => ({ ...aim, swing: k > 4, brace: true, stop: 3, slot: 1 }), { hour: Number(q.get('hour') ?? 0) || undefined });
  const words = new ThinkingAhead().now(room, 5.5, 1.5);
  parts.hud.root.classList.add('cover');
  return { world, line: { words, mood: 'plan' }, headline: 'EVERY COIN TIPS THE ROOM.', look: { hour: Number(q.get('hour') ?? 0) || undefined } };
}

/** 2: down a floor, among everything that was tipped off the one above. */
function waiting(parts, q) {
  const world = beginDescent(11);
  const above = putWeigher(world, 'f4b', 0, 0, { pack: ['anvilhead', 'plumbline', 'chainmail'], silver: 40, hp: 62, slot: 0, stop: 2 });
  const crowd = ['page', 'kegboar', 'dripcook', 'censerape', 'ooze', 'crabclerk', 'snitch'];
  layOut(above, world.weigher, crowd.map((type, k) => [type, Math.cos(k * 0.9) * 3, Math.sin(k * 0.9) * 3]));
  above.fell = above.bodies.filter((b) => b.kind === 'foe');
  above.bodies = [world.weigher];
  landWhatFell(world, above);
  above.weigherFell = true;
  return { world, q };
}

/** 3: the bailiff on one pan, the weigher on the other, one beam between them. */
function bailiff(parts, q) {
  const world = beginDescent(11);
  const room = putWeigher(world, 'f3c', -4.4, 0.4, { pack: ['anvilhead', 'spikedboots', 'chainmail'], silver: 30, hp: 58, slot: 0, stop: 4 });
  layOut(room, world.weigher, [['bailiff', 4.2, 0.2], ['brazier', 0, 0]].filter(([k]) => k !== 'brazier'));
  frameOf(parts.picture.camera, room, { x: 0, y: 1.2, z: 0.6, far: Number(q.get('far') ?? 22), pitch: Number(q.get('pitch') ?? 0.62), yaw: Number(q.get('yaw') ?? 0.12) });
  film(parts, world, Number(q.get('at') ?? 70), { ax: 4, az: 0.2, brace: true });
  return { world, line: { words: '', mood: 'plan' } };
}

/** 4: the whole hanging map, halfway down. */
function atlas() {
  return { world: journeyForTheMap(), atlas: true };
}

const PICTURES = { 1: cover, 2: waiting, 3: bailiff, 4: atlas };

export function takeThePicture(which, parts, q) {
  parts.time = 3;
  const still = PICTURES[which](parts, q);
  const { picture, numbers, hud, pages } = parts;
  const { world } = still;
  const room = world.rooms[world.here];
  const hold = () => {
    if (still.atlas) pages.map(world, parts.time);
    else {
      picture.draw(world, 0, parts.time, still.look ?? {});
      numbers.draw(picture.camera, 0, picture.width, picture.height, (pen) => drawWounds(pen, picture.camera, room.bodies.filter((b) => b.kind === 'foe'), (x, z, y) => picture.placeOf(x, z, y), picture.width, picture.height));
      hud.show(world, still.line, parts.time, still.headline);
    }
    hud.root.classList.toggle('quiet', Boolean(still.atlas));
    document.documentElement.dataset.shot = 'ready';
    globalThis.shotWorld = world;
    requestAnimationFrame(hold);
  };
  hold();
}
