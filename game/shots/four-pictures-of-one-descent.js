/** The four screenshots: ?shot=1 to ?shot=4. Each lays out a room, then lets the game itself run up to the moment shown. */
import { landWeigher, landWhatFell } from '../play/things-and-rooms-fall-through.js';
import { beginDescent } from '../play/begin-a-descent.js';
import { wordsBeforeYou } from '../play/what-stands-before-you.js';
import { ThinkingAhead } from '../play/the-plan-thinks-between-frames.js';
import { drawWounds } from '../feel/wounds-show-over-heads.js';
import { stepWorld } from '../play/step-the-whole-dungeon.js';
import { settleRoom } from '../sim/room-sways-on-its-chains.js';
import { IDLE, STEP } from '../sim/step-one-room.js';
import { journeyForTheMap } from './a-journey-halfway-down.js';
import { layOut, putWeigher } from './set-a-scene.js';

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
    ['anvil', 7, 2.2], ['anvil', 6.1, 1.5], ['chest', 7.1, 1.1], ['silver', 6.6, 2.6, 18], ['silver', 5.6, 2.5, 16], ['silver', 6.1, 2, 14], ['silver', 5.2, 1.8, 12], ['silver', 7.2, 1.8, 18],
    ['bellbob', 5.1, 0.9],
    ['snitch', -2.2, 0.7], ['page', -2, -0.7], ['crabclerk', 0.4, 1.7],
    ['kegboar', 1.6, -1.6, 2], ['page', 3, 0.2, 2], ['page', 5.6, -2, 2], ['linkrat', 5, -0.7, 2], ['kegboar', 7.6, 0.1, 6], ['page', 7.7, -1.2, 5],
  ]);
  const aim = { ax: -1.9, az: 0 };
  frameOf(parts.picture.camera, room, { x: Number(q.get('x') ?? 2.1), y: Number(q.get('y') ?? 0), z: Number(q.get('z') ?? 0.85), far: Number(q.get('far') ?? 21.5), pitch: Number(q.get('pitch') ?? 0.56), yaw: Number(q.get('yaw') ?? 0.2) });
  film(parts, world, Number(q.get('at') ?? 34), (k) => ({ ...aim, swing: k > 4, brace: true, stop: 3, slot: 1 }), { hour: Number(q.get('hour') ?? 0) || undefined });
  const words = new ThinkingAhead().now(room, 5.5, 1.5);
  parts.hud.root.classList.add('cover');
  return { world, line: { words, mood: 'plan' }, headline: 'EVERY COIN TIPS THE ROOM.', look: { hour: Number(q.get('hour') ?? 0) || undefined } };
}

/** 2: down a floor, among everything that was tipped off the one above, each thing on the stone it broke. */
function waiting(parts, q) {
  const world = beginDescent(11);
  const above = putWeigher(world, 'f3b', 1, 0, { pack: ['anvilhead', 'kitecloak', 'chainmail'], silver: 40, hp: 62, slot: 0, stop: 3 });
  const below = world.rooms.f4a;
  layOut(below, world.weigher, [['silver', -3.4, 1.8, 5], ['silver', 4.2, -2.2, 4], ['barrel', -5.6, -2.6], [q.get('gear') ?? 'glassbob', Number(q.get('gx') ?? 0.5), Number(q.get('gz') ?? 1.2)]]);
  below.bodies.shift();
  const falling = [['page', -3.4, 0.7], ['kegboar', 3.6, 0.2], ['crabclerk', -3.2, -2], ['page', 2.6, 2.1], ['snitch', -0.9, 2.3], ['kegboar', 1.6, -2.6], ['anvil', 5.4, 2.2]];
  layOut(above, world.weigher, falling);
  for (const b of above.bodies) if (b !== world.weigher) Object.assign(b, { ax: -b.x, az: -b.z });
  above.fell = above.bodies.filter((b) => b !== world.weigher);
  above.bodies = [world.weigher];
  landWhatFell(world, above);
  Object.assign(world.weigher, { x: 0.2, z: 0.1 });
  landWeigher(world, above);
  const told = above.events.concat(below.events);
  above.events = [];
  below.events = [];
  frameOf(parts.picture.camera, below, { x: Number(q.get('x') ?? 0.4), y: Number(q.get('y') ?? 1.5), z: Number(q.get('z') ?? -0.6), far: Number(q.get('far') ?? 16), pitch: Number(q.get('pitch') ?? 0.6), yaw: Number(q.get('yaw') ?? 0.2) });
  film(parts, world, Number(q.get('at') ?? 15), (k) => ({ ax: 3, az: -0.4, swing: k > 8, brace: true, stop: 3 }));
  parts.banners.hear(told, world);
  parts.banners.step = () => {};
  parts.hud.root.classList.add('shout');
  return { world, line: wordsBeforeYou(world, below, world.weigher, '', false) };
}

/** 3: the bailiff on one pan, the weigher on the other, one beam between them, and what the next throw will do to both. */
function bailiff(parts, q) {
  const world = beginDescent(11);
  const room = putWeigher(world, 'f3c', -4.2, 0.6, { pack: ['anvilhead', 'thirdhand', 'spikedboots'], silver: 40, hp: 58, slot: 1, stop: 4 });
  const boss = room.bodies.find((b) => b.boss);
  Object.assign(boss, { x: 4.6, z: 0.2, hp: boss.maxHp * 0.62 });
  world.weigher.x = -4.2;
  settleRoom(room);
  frameOf(parts.picture.camera, room, { x: Number(q.get('x') ?? 0), y: Number(q.get('y') ?? 1.7), z: Number(q.get('z') ?? 0), far: Number(q.get('far') ?? 26.5), pitch: Number(q.get('pitch') ?? 0.31), yaw: Number(q.get('yaw') ?? 0) });
  film(parts, world, Number(q.get('at') ?? 60), (k) => ({ ax: 4, az: 0.2, brace: true, swing: k > 20 }), { top: 9 });
  const words = new ThinkingAhead().now(room, boss.x, boss.z);
  parts.hud.root.classList.add('shout', 'foe');
  return { world, line: { words, mood: 'plan' }, look: { top: 9 } };
}

/** 4: the whole hanging map, halfway down. */
function atlas(parts, q) {
  return { world: journeyForTheMap(Number(q.get('seed') ?? 27), Number(q.get('floor') ?? 5)), atlas: true };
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
