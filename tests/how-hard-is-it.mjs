// Measures difficulty: plays many descents with a novice and an expert autopilot and prints how far they get.
// The runs are played side by side on the graphics card, which works half the time and rests when it gets warm.
// node tests/how-hard-is-it.mjs [runs] [novice|expert|both] [minutes of play allowed per run]
import { playOnTheCard, spentWords } from './on-the-graphics-card/play-on-the-card.mjs';

const runs = Number(process.argv[2] ?? 150);
const which = process.argv[3] ?? 'both';
const minutes = Number(process.argv[4] ?? 12);
const kinds = ['novice', 'expert'].filter((kind) => which === 'both' || which === kind);
const jobs = kinds.flatMap((kind) => Array.from({ length: runs }, (_, k) => ({ seed: k + 1, kind })));
const played = await playOnTheCard(jobs, minutes * 60);
for (const kind of kinds) report(kind, played.runs.filter((r) => r.kind === kind));
console.log(spentWords(played));

function report(name, all) {
  const middle = (list, share = 0.5) => list[Math.min(list.length - 1, Math.floor(list.length * share))];
  const mean = (of) => all.reduce((n, r) => n + of(r), 0) / all.length;
  const reached = (r) => (r.end === 'won' ? 13 : r.floor);
  const floors = all.map(reached).sort((a, b) => a - b);
  const stays = all.flatMap((r) => r.stays).sort((a, b) => a - b);
  console.log(`${name}: ${all.length} runs`);
  console.log(`  floor reached: median ${middle(floors)}, lowest ${floors[0]}, highest ${floors.at(-1)} (13 = finished); won ${all.filter((r) => r.end === 'won').length}`);
  console.log(`  seconds in a room: median ${middle(stays).toFixed(0)}, 90% under ${middle(stays, 0.9).toFixed(0)}, longest ${stays.at(-1).toFixed(0)}`);
  console.log(`  a run: ${mean((r) => r.steps / 3600).toFixed(1)} min, ${mean((r) => r.killed).toFixed(0)} killed, ${mean((r) => r.tipped).toFixed(0)} tipped off, ${mean((r) => r.secrets).toFixed(1)} secrets, ${mean((r) => r.fallenRooms).toFixed(1)} rooms fallen`);
  const ends = {};
  for (const r of all) {
    const words = r.end === 'died' ? `died (${r.hurt} in ${r.hurtRoom})` : r.end;
    ends[words] = (ends[words] ?? 0) + 1;
  }
  console.log('  ends:', Object.entries(ends).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([words, n]) => `${n}x ${words}`).join('; '));
  for (const r of all.filter((x) => x.end === 'stuck')) console.log(`  STUCK: seed ${r.seed} in ${r.here}`);
  for (const r of all.filter((x) => x.full)) console.log(`  TOO MUCH FOR THE CARD: seed ${r.seed} (${r.full})`);
  const by = {};
  for (const f of floors) by[f] = (by[f] ?? 0) + 1;
  console.log('  by floor:', JSON.stringify(by));
}
