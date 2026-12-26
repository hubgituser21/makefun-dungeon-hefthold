/** The fighting half of the autopilot: stands uphill, strikes downhill, braces before it slides, dashes out of warnings. */
import { insideWarning } from '../feel/attacks-draw-on-the-floor.js';
import { wedgeOf } from '../feel/hits-land-where-aimed.js';
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { floorAt } from '../sim/floor-cells.js';
import { roll } from '../sim/seeded-dice.js';
import { nextStep } from './find-a-way-over-the-floor.js';

/** Fills in the input for one step of a fight. */
export function fight(room, p, foes, bot, input) {
  const pan = room.pans[p.pan];
  const deg = steepness(pan);
  const foe = chooseFoe(room, p, foes, bot);
  const gap = Math.hypot(foe.x - p.x, foe.z - p.z) || 1;
  const wobble = bot.aimError * Math.sin(room.time * 3.1 + bot.dice);
  input.ax = foe.x - (foe.z - p.z) * wobble;
  input.az = foe.z + (foe.x - p.x) * wobble;
  input.stop = chooseStop(foe, gap, deg, pan, p, bot);
  const reach = wedgeOf(input.stop, p.stats).reach + foe.r * 0.5;
  input.swing = gap < reach && foe.pan === p.pan;
  if (escapeWarning(room, p, foes, bot, input)) return;
  if (bot.braces && deg > p.stats.grip - 2 && edgeAhead(room, p, pan, deg)) {
    bot.braced = (bot.braced ?? 0) + 1 / 60;
    input.brace = bot.braced % 5 < 2.5;
    if (input.brace) return;
  }
  const near = gap < reach - 0.4;
  const spot = near ? holdHighGround(foe, p, pan, deg, bot) : { x: foe.x, z: foe.z };
  walkTo(room, p, spot.x, spot.z, input, near ? 0.7 : 1);
}

function chooseFoe(room, p, foes, bot) {
  let best = foes[0];
  let bestCost = Infinity;
  for (const m of foes) {
    let cost = Math.hypot(m.x - p.x, m.z - p.z);
    if (bot.knows && (m.type === 'linkrat' || m.type === 'reeler' || m.type === 'dripcook')) cost -= 2;
    if (m.pan !== p.pan) cost += 6;
    if (!floorAt(room, m.x, m.z)) cost += 3;
    if (cost < bestCost) {
      bestCost = cost;
      best = m;
    }
  }
  return best;
}

/** Long and quick against small things, short and heavy when the slope will finish the work. */
function chooseStop(foe, gap, deg, pan, p, bot) {
  if (!bot.knows) return 2;
  const downhill = deg > 4 ? ((foe.x - p.x) * pan.tx + (foe.z - p.z) * pan.tz) / (gap * deg) : 0;
  if (downhill > 0.4 && gap < 2.4) return 4;
  if (foe.maxHp < 22) return 1;
  return gap < 2.3 ? 3 : 2;
}

function holdHighGround(foe, p, pan, deg, bot) {
  if (!bot.knows || deg < 3) return { x: p.x, z: p.z };
  return { x: foe.x - (pan.tx / deg) * 1.9, z: foe.z - (pan.tz / deg) * 1.9 };
}

function escapeWarning(room, p, foes, bot, input) {
  if (bot.dodgeIn > 0) return false;
  for (const m of foes) {
    const tele = m.tele;
    if (!tele || tele.t < bot.reaction || !insideWarning(tele, p.x, p.z, p.r)) continue;
    if (roll(bot) > bot.dodges) {
      bot.dodgeIn = 0.6;
      return false;
    }
    let best = null;
    let bestScore = -Infinity;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const x = p.x + Math.cos(a) * 2.7;
      const z = p.z + Math.sin(a) * 2.7;
      if (!floorAt(room, x, z) || !floorAt(room, p.x + Math.cos(a) * 1.4, p.z + Math.sin(a) * 1.4)) continue;
      const score = (insideWarning(tele, x, z, p.r) ? -10 : 0) + Math.hypot(x - tele.x, z - tele.z) - Math.hypot(x, z) * 0.35;
      if (score > bestScore) {
        bestScore = score;
        best = a;
      }
    }
    if (best === null) return false;
    input.mx = Math.cos(best);
    input.mz = Math.sin(best);
    input.dash = p.dashIn <= 0;
    input.swing = false;
    bot.dodgeIn = 0.25;
    return true;
  }
  return false;
}

function edgeAhead(room, p, pan, deg) {
  for (const far of [1, 2, 3]) if (!floorAt(room, p.x + (pan.tx / deg) * far, p.z + (pan.tz / deg) * far)) return true;
  return false;
}

/** No way round: go straight at it, swinging at whatever is piled up in between. */
function shoveThrough(p, x, z, input) {
  const gap = Math.hypot(x - p.x, z - p.z) || 1;
  input.mx = (x - p.x) / gap;
  input.mz = (z - p.z) / gap;
  input.ax = x;
  input.az = z;
  input.stop = 3;
  input.swing = true;
  return false;
}

export function walkTo(room, p, x, z, input, pace = 1) {
  const step = nextStep(room, p.x, p.z, x, z);
  if (!step) return shoveThrough(p, x, z, input);
  const dx = step.x - p.x;
  const dz = step.z - p.z;
  const gap = Math.hypot(dx, dz);
  if (gap < 0.12) return true;
  input.mx = (dx / gap) * pace;
  input.mz = (dz / gap) * pace;
  return true;
}
