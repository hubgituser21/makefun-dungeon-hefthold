/** Runs in the page: plays many descents, or leaves many rooms, all at once, and gives the card rest between batches. */
import { EXPERT, makeBot, NOVICE } from '../../game/bots/autopilot-finds-the-way-down.js';
import { beginDescent } from '../../game/play/begin-a-descent.js';
import { enterRoom } from '../../game/play/cross-bridges-and-ride-lifts.js';
import { nearestFloor } from '../../game/rules/what-falls-waits-below.js';
import { offsetOf } from './a-world-as-plain-numbers.js';
import { askWorlds, layWorlds, stepWorlds } from './worlds-on-the-card.js';

const KINDS = { novice: NOVICE, expert: EXPERT };
const BATCH_MS = 60;
const LOOK_EVERY = 900;
const rest = (ms) => new Promise((go) => setTimeout(go, ms));
/** The watcher outside sets this while the card is too warm. */
export const watch = { pause: false, steps: 0, running: 0, busy: 0 };

/** A descent from the first floor, or with `room` and `pack` a weigher set down in one room to leave it. */
function worldFor({ seed, kind, room, pack, silver }) {
  const world = beginDescent(seed);
  world.bot = makeBot(KINDS[kind], seed);
  if (!room) return world;
  Object.assign(world.weigher, { pack: [...pack], silver });
  const to = world.rooms[room];
  const spot = nearestFloor(to, to.startAt?.x ?? 0, to.startAt?.z ?? 0);
  enterRoom(world, to, spot.x, spot.z);
  return world;
}

export async function playMany(card, jobs, seconds, share) {
  const lot = layWorlds(card, jobs.length, (k) => worldFor(jobs[k]), (words, k) => {
    words[offsetOf('World', 'limit')] = seconds * 60;
    words[offsetOf('World', 'leaves')] = jobs[k].room ? 1 : 0;
  });
  const t = performance.now();
  let n = 4;
  let looked = 0;
  Object.assign(watch, { steps: 0, running: jobs.length });
  while (watch.running > 0 && watch.steps < seconds * 60 + 1) {
    while (watch.pause) await rest(500);
    const ms = await stepWorlds(lot, n, share);
    watch.steps += n;
    watch.busy = lot.busy;
    n = Math.max(1, Math.min(200, Math.round(n * Math.max(0.5, Math.min(2, BATCH_MS / ms)))));
    if (watch.steps - looked < LOOK_EVERY) continue;
    looked = watch.steps;
    watch.running = (await askWorlds(lot)).filter((r) => r[0] === 0).length;
  }
  const told = await askWorlds(lot);
  const keys = Object.keys(worldFor({ seed: 1, kind: 'novice' }).rooms);
  const out = told.map((r, k) => ({
    ...jobs[k], end: ['time', 'won', 'died', 'time', 'stuck', 'left'][r[0]], floor: r[1], steps: r[2], killed: r[3], tipped: r[4], secrets: r[5], fallenRooms: r[6],
    hurt: ['', 'hurt', 'leapt', 'hauled'][r[7]], hurtRoom: keys[r[8]], here: keys[r[9]], full: r[10], stays: [...r.subarray(12, 12 + r[11])].map((s) => s / 60),
  }));
  const spent = { seconds: (performance.now() - t) / 1000, busy: lot.busy / 1000, steps: watch.steps };
  lot.free();
  return { runs: out, spent };
}
