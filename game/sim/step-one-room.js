/** One sixtieth of a second of one room, always in the same order. No clock, no screen, no chance outside the room's dice. */
import { chainsLeft } from '../rules/cut-chains-stay-cut-for-good.js';
import { monsterActs } from '../monsters/each-monster-takes-its-turn.js';
import { moveBodies, pushApart } from './bodies-move-and-fall.js';
import { heal } from './harm-and-death.js';
import { strainParapets } from './parapets-give-way.js';
import { runDownhill } from './oil-fire-and-water-run-downhill.js';
import { swayRoom } from './room-sways-on-its-chains.js';
import { flyShots } from './shots-fly-over-the-floor.js';
import { breakThings } from './things-break-spill-and-open.js';
import { weigherActs } from './weigher-swings-and-braces.js';

export const STEP = 1 / 60;
export const IDLE = { mx: 0, mz: 0, ax: 0, az: 0, swing: false, dash: false, brace: false, throwIt: false, use: false };

export const weigherIn = (room) => room.bodies.find((b) => b.kind === 'player');
export const foesIn = (room) => room.bodies.filter((b) => b.kind === 'foe' && !b.fall);

export function stepRoom(room, input = IDLE, dt = STEP) {
  room.tick += 1;
  room.time += dt;
  const p = weigherIn(room);
  blowWind(room);
  swayRoom(room, dt);
  if (p) weigherActs(room, p, input, dt);
  for (const m of [...room.bodies]) if (m.kind === 'foe' && !m.fall && !m.gone) monsterActs(room, m, p, dt);
  flyShots(room, p, dt);
  pushApart(room);
  moveBodies(room, dt);
  breakThings(room);
  strainParapets(room);
  runDownhill(room, dt);
  restChains(room, dt);
  room.bodies = room.bodies.filter((b) => !b.gone);
  noticeQuiet(room, p);
}

/** Wind comes in gusts of a little over two seconds out of every six. */
function blowWind(room) {
  if (!room.wind) {
    room.gust = 0;
    return;
  }
  const beat = room.time % 6;
  room.gust = beat > 3.4 && beat < 5.7 ? room.wind * Math.sin(((beat - 3.4) / 2.3) * Math.PI) : 0;
}

function restChains(room, dt) {
  for (const c of room.chains) {
    if (c.shake > 0) c.shake = Math.max(0, c.shake - dt * 3);
    if (c.reel > 0) c.reel = Math.max(0, c.reel - dt * 0.25);
  }
  if (room.dropping > 0) room.dropping += dt;
}

/** The moment the last monster is dead or over the edge, the room goes quiet and the weigher gets breath back. */
function noticeQuiet(room, p) {
  if (room.cleared || !p) return;
  if (room.bodies.some((b) => b.kind === 'foe')) return;
  room.cleared = true;
  if (!room.hadFoes) return;
  heal(room, p, 8);
  room.events.push({ t: 'cleared', chains: chainsLeft(room), boss: Boolean(room.boss) });
}
