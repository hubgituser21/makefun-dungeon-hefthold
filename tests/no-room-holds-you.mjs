/** Drops a light and a very heavy weigher into each of the 60 rooms and reports rooms that take too long to leave: node tests/no-room-holds-you.mjs [seconds] */
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { EXPERT, makeBot, think } from '../game/bots/autopilot-finds-the-way-down.js';
import { beginDescent } from '../game/play/begin-a-descent.js';
import { enterRoom } from '../game/play/cross-bridges-and-ride-lifts.js';
import { stepWorld } from '../game/play/step-the-whole-dungeon.js';
import { nearestFloor } from '../game/rules/what-falls-waits-below.js';

const LIMIT = Number(process.argv[2] ?? 120);
const LOADS = { light: { pack: ['corksoles'], silver: 5 }, usual: { pack: ['chainmail', 'longbeam'], silver: 30 }, heavy: { pack: ['chainmail', 'spikedboots', 'leadpouch', 'keelstone', 'anvilhead'], silver: 140 } };

function leave(key, load, seed) {
  const world = beginDescent(seed);
  const room = world.rooms[key];
  Object.assign(world.weigher, { pack: [...LOADS[load].pack], silver: LOADS[load].silver });
  const spot = nearestFloor(room, room.startAt?.x ?? 0, room.startAt?.z ?? 0);
  enterRoom(world, room, spot.x, spot.z);
  const bot = makeBot(EXPERT, seed);
  for (let k = 0; k < LIMIT * 60; k++) {
    world.weigher.hp = 100;
    stepWorld(world, think(world, bot));
    if (world.here !== key || world.won) return { key, load, seed, time: k / 60 };
  }
  const p = world.weigher;
  const pan = room.pans[p.pan];
  return { key, load, seed, time: LIMIT, stuck: `at ${p.x.toFixed(1)},${p.z.toFixed(1)} tilt ${Math.hypot(pan.tx, pan.tz).toFixed(0)} foes ${room.bodies.filter((b) => b.kind === 'foe').map((b) => b.type)}` };
}

if (isMainThread) {
  const jobs = [];
  for (const key of Object.keys(beginDescent(1).rooms)) for (const load of Object.keys(LOADS)) for (const seed of [1, 2]) jobs.push([key, load, seed]);
  const n = Math.max(2, Math.min(8, availableParallelism() - 2));
  const all = [];
  let open = n;
  for (let k = 0; k < n; k++) {
    new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % n === k), argv: process.argv.slice(2) }).on('message', (m) => {
      all.push(...m);
      if (--open) return;
      all.sort((a, b) => b.time - a.time);
      const stuck = all.filter((r) => r.stuck);
      console.log(`${all.length} tries, ${stuck.length} still inside after ${LIMIT} s; median ${all[Math.floor(all.length / 2)].time.toFixed(0)} s, 95% under ${all[Math.floor(all.length * 0.05)].time.toFixed(0)} s`);
      for (const r of all.slice(0, 26)) console.log(r.key, r.load, r.seed, `${r.time.toFixed(0)} s`, r.stuck ?? '');
      process.exitCode = stuck.length ? 1 : 0;
    });
  }
} else parentPort.postMessage(workerData.map((job) => leave(...job)));
