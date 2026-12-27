/**
 * The tests on the graphics card play a second writing of the rules, so this one holds it to the first: from the same moment
 * the game and the card each make one step, and every number is compared. Rooms, gear and rare events are all visited.
 * node tests/the-card-agrees-with-the-game.mjs [rooms to visit]
 */
import { GEAR_IDS } from '../game/rules/40-pieces-of-gear-change-the-fight.js';
import { beginDescent } from '../game/play/begin-a-descent.js';
import { openTheCard } from './on-the-graphics-card/open-the-card.mjs';

const ENOUGH = 0.97;
const rooms = Object.keys(beginDescent(1).rooms);
const visits = Number(process.argv[2] ?? rooms.length);
const runs = [{ seed: 1, kind: 'expert' }, { seed: 2, kind: 'novice' }];
for (let n = 0; n < visits; n++) {
  const room = rooms[(n * 7) % rooms.length];
  const run = { seed: 1 + (n % 7), kind: n % 2 ? 'novice' : 'expert', room, pack: [0, 1, 2].map((k) => GEAR_IDS[(n * 3 + k) % GEAR_IDS.length]) };
  if (n % 5 === 1) Object.assign(run, { pack: ['chainmail', 'leadpouch'], silver: 190 });
  if (n % 5 === 2) Object.assign(run, { pack: ['sawbeam', 'longbeam'], frail: true });
  if (n % 5 === 3 && !room.startsWith('f12')) run.falls = true;
  runs.push(run);
}

const { page, close } = await openTheCard();
try {
  await page.ask(`globalThis.out = null; (async () => {
    const card = await (await import('./worlds-on-the-card.js')).openCard();
    return (await import('./the-card-against-the-game.js')).compare(card, ${JSON.stringify(runs)}, { steps: 1200, each: 12, quiet: 400 });
  })().then((r) => { out = r; }, (e) => { out = { failed: e.message }; }); 0`);
  let r = null;
  while (!(r = await page.ask('out'))) await page.rest(500);
  if (r.failed) throw new Error(r.failed);
  const share = r.same / r.moments;
  console.log(`${r.moments} moments, ${r.same} the same to the last number (${(share * 100).toFixed(1)}%), ${Object.keys(r.seen).length} sorts of event`);
  const show = (v) => (typeof v === 'number' ? +v.toFixed(4) : v);
  for (const w of r.wrong.slice(0, 12)) console.log(`  ${w.where} [${w.what}]: ${w.off.slice(0, 3).map((o) => `${o.name} ${show(o.game)} on the card ${show(o.card)}`).join('; ')}`);
  process.exitCode = share >= ENOUGH ? 0 : 1;
} finally {
  await close();
}
