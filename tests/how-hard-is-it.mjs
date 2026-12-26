// Measures difficulty: plays many descents with a novice and an expert autopilot and prints how far they get.
// Runs are independent, so they are shared out over half the processor's threads.
// node tests/how-hard-is-it.mjs [runs] [novice|expert|both] [minutes of play allowed per run]
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { beginDescent } from '../game/play/begin-a-descent.js';
import { stepWorld } from '../game/play/step-the-whole-dungeon.js';
import { EXPERT, makeBot, NOVICE, think } from '../game/bots/autopilot-finds-the-way-down.js';

const KINDS = { novice: NOVICE, expert: EXPERT };

export function playOnce(seed, kind, minutes = 40) {
  const world = beginDescent(seed);
  const bot = makeBot(kind, seed);
  const rooms = [];
  let since = 0;
  let here = world.here;
  let cause = 'time';
  let lastHurt = '';
  let k = 0;
  for (; k < minutes * 3600; k++) {
    const events = stepWorld(world, think(world, bot));
    since++;
    for (const e of events) if (e.t === 'hurt' || e.t === 'leapt' || e.t === 'hauled') lastHurt = `${e.t} in ${world.here}`;
    if (world.here !== here) {
      rooms.push({ key: here, s: since / 60 });
      here = world.here;
      since = 0;
    }
    if (since > 60 * 240) { cause = `stuck in ${here}`; break; }
    if (world.weigher.hp <= 0) { cause = `died (${lastHurt})`; break; }
    if (world.won) { cause = 'won'; break; }
  }
  return { seed, floor: world.floor, cause, minutes: k / 3600, tipped: world.tippedOff, killed: world.killed, secrets: world.secretsFound, rooms, fallenRooms: world.fallenRooms };
}

if (!isMainThread && workerData?.seeds) {
  for (const seed of workerData.seeds) parentPort.postMessage(playOnce(seed, KINDS[workerData.kind], workerData.minutes));
} else if (process.argv[1]?.endsWith('how-hard-is-it.mjs')) {
  const runs = Number(process.argv[2] ?? 24);
  const which = process.argv[3] ?? 'both';
  const minutes = Number(process.argv[4] ?? 40);
  for (const kind of Object.keys(KINDS)) {
    if (which !== 'both' && which !== kind) continue;
    const t0 = performance.now();
    report(kind, await shareOut(kind, runs, minutes), t0);
  }
}

async function shareOut(kind, runs, minutes) {
  const hands = Math.max(1, Math.min(runs, availableParallelism() >> 1));
  const piles = Array.from({ length: hands }, () => []);
  for (let s = 1; s <= runs; s++) piles[s % hands].push(s);
  const all = [];
  await Promise.all(piles.map((seeds) => new Promise((done, fail) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { seeds, kind, minutes } });
    w.on('message', (r) => all.push(r));
    w.on('error', fail);
    w.on('exit', done);
  })));
  return all;
}

function report(name, all, t0) {
  const floors = all.map((r) => (r.cause === 'won' ? 13 : r.floor)).sort((a, b) => a - b);
  const times = all.flatMap((r) => r.rooms.map((x) => x.s)).sort((a, b) => a - b);
  const mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
  console.log(`${name}: ${all.length} runs in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  console.log(`  floor reached: median ${floors[floors.length >> 1]}, lowest ${floors[0]}, highest ${floors.at(-1)} (13 = finished); won ${all.filter((r) => r.cause === 'won').length}`);
  console.log(`  seconds in a room: median ${times[times.length >> 1]?.toFixed(0)}, 90% under ${times[Math.floor(times.length * 0.9)]?.toFixed(0)}, longest ${times.at(-1)?.toFixed(0)}`);
  console.log(`  a run: ${mean(all.map((r) => r.minutes)).toFixed(1)} min, ${mean(all.map((r) => r.killed)).toFixed(0)} killed, ${mean(all.map((r) => r.tipped)).toFixed(0)} tipped off, ${mean(all.map((r) => r.secrets)).toFixed(1)} secrets, ${mean(all.map((r) => r.fallenRooms)).toFixed(1)} rooms fallen`);
  const ends = {};
  for (const r of all) ends[r.cause] = (ends[r.cause] ?? 0) + 1;
  console.log('  ends:', Object.entries(ends).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([a, b]) => `${b}x ${a}`).join('; '));
  const stuck = all.filter((r) => r.cause.startsWith('stuck')).map((r) => `seed ${r.seed} ${r.cause}`);
  if (stuck.length) console.log('  STUCK:', stuck.slice(0, 12).join('; '));
  const by = {};
  for (const f of floors) by[f] = (by[f] ?? 0) + 1;
  console.log('  by floor:', JSON.stringify(by));
}
