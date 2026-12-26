// Replays one autopilot run and prints where it lingers. node tests/trace-a-run.mjs <seed> <novice|expert> [seconds in room before printing]
import { beginDescent } from '../game/play/begin-a-descent.js';
import { stepWorld } from '../game/play/step-the-whole-dungeon.js';
import { EXPERT, makeBot, NOVICE, think } from '../game/bots/autopilot-finds-the-way-down.js';
import { steepness } from '../game/rules/every-coin-tips-the-room.js';
import { doorWords } from '../game/rules/doors-open-at-one-tilt.js';

const [seed, kind, linger = 100] = process.argv.slice(2);
const world = beginDescent(Number(seed));
const bot = makeBot(kind === 'novice' ? NOVICE : EXPERT, Number(seed));
let since = 0;
let here = world.here;
const trail = [];
for (let k = 0; k < 60 * 60 * 25; k++) {
  const input = think(world, bot);
  stepWorld(world, input);
  since++;
  if (world.here !== here) { trail.push(`${here}:${(since / 60).toFixed(0)}`); here = world.here; since = 0; }
  if (world.weigher.hp <= 0 || world.won) break;
  if (since === linger * 60 || (since > linger * 60 && since < linger * 60 + 4)) {
    const room = world.rooms[here];
    const p = world.weigher;
    const pan = room.pans[p.pan];
    console.log(here, 'at', p.x.toFixed(2), p.z.toFixed(2), 'v', p.vx.toFixed(2), p.vz.toFixed(2), 'w', p.wx.toFixed(2), p.wz.toFixed(2), 'hp', p.hp, 'kg', p.kg, 'silver', p.silver, 'tilt', steepness(pan).toFixed(1), pan.tx.toFixed(1), pan.tz.toFixed(1), 'input', JSON.stringify(input));
    console.log(' foes', room.bodies.filter((b) => b.kind === 'foe').map((b) => `${b.type}@${b.x.toFixed(1)},${b.z.toFixed(1)} hp${b.hp} y${b.y}`).join(' '));
    console.log(' doors', room.doors.map((d) => doorWords(world.rooms, room, d)).join(' | '));
    if (since > linger * 60 + 2) break;
  }
}
console.log('trail', trail.slice(-30).join(' '), '->', world.here, 'hp', world.weigher.hp, 'won', world.won);
