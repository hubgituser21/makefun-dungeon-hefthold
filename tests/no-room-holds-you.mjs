/** Sets a light, a usual and a very heavy weigher down in each of the 60 rooms, on the graphics card, and reports rooms that take too long to leave: node tests/no-room-holds-you.mjs [seconds] */
import { beginDescent } from '../game/play/begin-a-descent.js';
import { playOnTheCard, spentWords } from './on-the-graphics-card/play-on-the-card.mjs';

const LIMIT = Number(process.argv[2] ?? 120);
const LOADS = { light: { pack: ['corksoles'], silver: 5 }, usual: { pack: ['chainmail', 'longbeam'], silver: 30 }, heavy: { pack: ['chainmail', 'spikedboots', 'leadpouch', 'keelstone', 'anvilhead'], silver: 140 } };

const jobs = [];
for (const room of Object.keys(beginDescent(1).rooms)) for (const [load, carried] of Object.entries(LOADS)) for (const seed of [1, 2]) jobs.push({ seed, kind: 'expert', room, load, ...carried });
const played = await playOnTheCard(jobs, LIMIT);
const all = played.runs.sort((a, b) => b.steps - a.steps);
const stuck = all.filter((r) => r.end === 'time' || r.end === 'stuck');
const seconds = (r) => (r.steps / 60).toFixed(0);
console.log(`${all.length} tries, ${stuck.length} still inside after ${LIMIT} s; median ${seconds(all[all.length >> 1])} s, 95% under ${seconds(all[Math.floor(all.length * 0.05)])} s`);
for (const r of all.slice(0, Math.max(8, stuck.length))) console.log(' ', r.room, r.load, r.seed, `${seconds(r)} s`, stuck.includes(r) ? 'STILL INSIDE' : '', r.full ? 'TOO MUCH FOR THE CARD' : '');
console.log(spentWords(played));
process.exitCode = stuck.length ? 1 : 0;
