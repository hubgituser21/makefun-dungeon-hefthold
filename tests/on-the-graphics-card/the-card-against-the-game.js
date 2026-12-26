/** Runs in the page: takes moments out of real descents, lets the game and the card each make the next step, and compares every number. */
import { EXPERT, makeBot, NOVICE, think } from '../../game/bots/autopilot-finds-the-way-down.js';
import { beginDescent } from '../../game/play/begin-a-descent.js';
import { enterRoom } from '../../game/play/cross-bridges-and-ride-lifts.js';
import { stepWorld } from '../../game/play/step-the-whole-dungeon.js';
import { nearestFloor } from '../../game/rules/what-falls-waits-below.js';
import { differences, offsetOf, packWorld, sizeOf } from './a-world-as-plain-numbers.js';
import { layWorlds, readWorld, stepWorlds } from './worlds-on-the-card.js';

const KINDS = { novice: NOVICE, expert: EXPERT };

/** `silver` makes a weigher heavy enough to need shut doors vaulted; `frail` leaves chains one blow from parting; `falls` lets the room go at once. */
function begin({ seed, kind, room, pack, silver = 40, frail, falls }) {
  const world = beginDescent(seed);
  world.bot = makeBot(KINDS[kind], seed);
  if (pack) Object.assign(world.weigher, { pack: [...pack], silver });
  if (room) {
    const to = world.rooms[room];
    const spot = nearestFloor(to, to.startAt?.x ?? 0, to.startAt?.z ?? 0);
    enterRoom(world, to, spot.x, spot.z);
    for (const c of to.chains) if (frail && !c.sound) c.hp = 1;
    if (falls) {
      for (const c of to.chains) c.cut = true;
      to.dropping = 0.0001;
    }
  }
  return world;
}

const over = (world) => world.won || world.weigher.hp <= 0;
const step = (world) => stepWorld(world, think(world, world.bot));

/** Plays once to see what happens when, and picks moments: some of every sort of event, and some where nothing happened. */
function pickMoments(run, steps, each, quiet, seen) {
  const world = begin(run);
  const picked = new Map();
  for (let k = 0; k < steps && !over(world); k++) {
    const events = step(world);
    const names = new Set(events.map((e) => (e.t === 'over' || e.t === 'landed' ? `${e.t} ${e.kind}` : e.t)));
    for (const name of names) {
      if ((seen[name] ?? 0) >= each) continue;
      seen[name] = (seen[name] ?? 0) + 1;
      picked.set(k, [...names].join(', '));
    }
    if (k % quiet === quiet - 1 && !picked.has(k)) picked.set(k, 'nothing');
  }
  return picked;
}

/** Where the weigher is in a packed world, for a look at what went apart. */
function weigherIn(words) {
  const floats = new Float32Array(words.buffer);
  const at = offsetOf('World', 'rooms') + words[offsetOf('World', 'here')] * sizeOf('Room') + offsetOf('Room', 'b') + words[offsetOf('World', 'pi')] * sizeOf('Body');
  const own = (name) => floats[offsetOf('World', 'p') + offsetOf('Weigher', name)];
  const body = (name) => floats[at + offsetOf('Body', name)];
  return { x: body('x'), z: body('z'), hp: body('hp'), dashing: own('dashing'), dashX: own('dashX'), dashZ: own('dashZ'), load: own('load') };
}

export async function compare(card, runs, { steps = 2400, each = 3, quiet = 200, near = 2e-3 } = {}) {
  const seen = {};
  const moments = [];
  for (const run of runs) {
    const picked = pickMoments(run, steps, each, quiet, seen);
    const world = begin(run);
    const last = Math.max(-1, ...picked.keys());
    for (let k = 0; k <= last; k++) {
      if (!picked.has(k)) {
        step(world);
        continue;
      }
      const before = new Int32Array(sizeOf('World'));
      const after = new Int32Array(sizeOf('World'));
      packWorld(world, before);
      before[offsetOf('World', 'limit')] = 1e9;
      const where = world.here;
      step(world);
      packWorld(world, after);
      moments.push({ before, after, what: picked.get(k), where: `${run.kind} ${run.seed} ${where} step ${k}` });
    }
  }
  let same = 0;
  const wrong = [];
  for (let at = 0; at < moments.length; at += 96) {
    const part = moments.slice(at, at + 96);
    const lot = layWorlds(card, part.length, () => null, (words, k) => words.set(part[k].before));
    await stepWorlds(lot, 1);
    for (const [k, m] of part.entries()) {
      const made = await readWorld(lot, k);
      const off = differences(m.after, made, near);
      if (off.length === 0) same++;
      else wrong.push({ what: m.what, where: m.where, count: off.length, off: off.slice(0, 7), before: weigherIn(m.before), card: weigherIn(made) });
    }
    lot.free();
  }
  return { moments: moments.length, same, wrong, seen };
}
