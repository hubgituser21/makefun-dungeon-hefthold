/** The travelling half of the autopilot: gathers what lies about, weighs doors open, rides scales, and leaps when stuck. */
import { ballastSpotFor, doorOpen, sillGap } from '../rules/doors-open-at-one-tilt.js';
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { FLOORS } from '../rules/12-floors-each-on-fewer-chains.js';
import { GEAR, PACK_SLOTS } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { kgOnLift } from '../play/cross-bridges-and-ride-lifts.js';
import { floorAt } from '../sim/floor-cells.js';
import { nearestUse } from '../sim/weights-thrown-and-picked-up.js';
import { foesIn, IDLE } from '../sim/step-one-room.js';
import { fight, walkTo } from './autopilot-fights-with-the-slope.js';

export const EXPERT = { reaction: 0.16, dodges: 0.92, aimError: 0.04, braces: true, knows: true, wants: 5, leapHp: 40 };
export const NOVICE = { reaction: 0.42, dodges: 0.38, aimError: 0.24, braces: false, knows: false, wants: 2, leapHp: 60 };

/** Looks into every room of a floor before going down. */
export const EXPLORER = { ...EXPERT, roams: true, leapHp: 1000 };

export const makeBot = (kind, seed = 1) => ({ ...kind, dice: seed * 7919, dodgeIn: 0, stuck: 0, pressIn: 0, room: '', inRoom: 0 });

/** Chooses the input for one step of the whole game. */
export function think(world, bot) {
  const room = world.rooms[world.here];
  const p = world.weigher;
  const input = { ...IDLE, ax: p.x + p.ax, az: p.z + p.az, stop: p.stop, slot: p.slot };
  bot.dodgeIn -= 1 / 60;
  bot.pressIn -= 1 / 60;
  if (bot.room !== room.key) Object.assign(bot, { room: room.key, inRoom: 0, stuck: 0, throws: 0, light: false });
  bot.inRoom += 1 / 60;
  if (p.fall || p.hp <= 0) return input;
  const foes = foesIn(room).filter((m) => m.y < 1);
  if (foes.length > 0) {
    fight(room, p, foes, bot, input);
    if (bot.inRoom > 100 && room.floor < FLOORS.length) leap(room, p, input, bot);
    return input;
  }
  if (!gather(room, p, bot, input)) travel(world, room, p, bot, input);
  const deg = steepness(room.pans[p.pan]);
  if (deg > p.stats.grip + 4 && p.dashIn <= 0 && Math.hypot(input.mx, input.mz) > 0.3) input.dash = true;
  else if (!input.dash && deg > p.stats.grip - 1) input.brace = true;
  return input;
}

const press = (bot) => {
  if (bot.pressIn > 0) return false;
  bot.pressIn = 0.3;
  return true;
};

/** Picks up what is worth its weight. Returns true while busy. */
function gather(room, p, bot, input) {
  if (bot.inRoom > 60) return false;
  const good = room.bodies.filter((b) => {
    if (b.fall || b.gone || b.fresh > 0) return false;
    if (b.kind === 'tonic') return p.hp < p.stats.vigor - 25;
    if (b.kind === 'chest') return !b.opened;
    if (b.kind === 'silver') return !b.sack && p.silver < 45;
    if (b.kind === 'gear') return p.pack.length < Math.min(bot.wants, PACK_SLOTS) && p.stats.carried + GEAR[b.type].kg < 95 && !b.passed;
    if (b.kind === 'stall') return b.sells === 'mend' && !b.sold && p.silver >= b.price && p.hp < p.stats.vigor - 35;
    return false;
  });
  let best = null;
  let bestGap = Infinity;
  for (const b of good) {
    const gap = Math.hypot(b.x - p.x, b.z - p.z);
    if (gap < bestGap) {
      bestGap = gap;
      best = b;
    }
  }
  if (!best) return false;
  if (best.kind !== 'silver' && bestGap < 1.2) {
    if (press(bot)) input.use = true;
    bot.stuck += 1 / 60;
    if (bot.stuck > 4) best.passed = true;
    return true;
  }
  if (!walkTo(room, p, best.x, best.z, input)) return false;
  bot.stuck += 1 / 60;
  if (bot.stuck > 14) return false;
  return true;
}

/** Heads for the lift room, or the boss of the last floor, one door at a time. */
function travel(world, room, p, bot, input) {
  if (bot.inRoom > 45) bot.sawEnoughOf = room.floor;
  const unseen = bot.roams && bot.sawEnoughOf !== room.floor ? doorToward(world, room, (r) => !r.seen) : null;
  if (room.hasLift && !unseen) return rideLift(room, p, bot, input);
  const door = unseen ?? doorToward(world, room);
  if (!door) return leap(room, p, input, bot);
  if (!doorOpen(world.rooms, room, door, p.stats.slack) && !door.barred) weighOpen(room, p, door, bot, input);
  if (input.throwIt) return undefined;
  walkTo(room, p, door.x - door.nx * 0.5, door.z - door.nz * 0.5, input);
  const near = Math.hypot(p.x - door.x, p.z - door.z) < 1.1;
  if (near) {
    input.mx = door.nx * 0.8 + (door.x - p.x) * Math.abs(door.nz) * 2;
    input.mz = door.nz * 0.8 + (door.z - p.z) * Math.abs(door.nx) * 2;
    bot.stuck += 1 / 60;
    if (bot.inRoom > 40 && p.dashIn <= 0 && !door.barred) input.dash = true;
  }
  if (bot.inRoom > 75 && room.floor < FLOORS.length) leap(room, p, input, bot);
  return undefined;
}

/** Throws ballast to the side that brings the sill level with its bridge. */
function weighOpen(room, p, door, bot, input) {
  const near = Math.hypot(p.x - door.x, p.z - door.z) < 1.4;
  if (!near || Math.abs(sillGap(room, door)) < 0.4 || bot.throws >= 6 || !press(bot)) return;
  const spot = ballastSpotFor(room, door);
  if (p.silver < 4 && p.pack.length === 0) return;
  input.slot = p.silver >= 4 ? 0 : p.pack.length;
  input.ax = spot.x;
  input.az = spot.z;
  input.throwIt = true;
  bot.throws++;
  bot.pressIn = 1.6;
}

function rideLift(room, p, bot, input) {
  const at = room.liftAt;
  const gap = Math.hypot(p.x - at.x, p.z - at.z);
  if (bot.light) return bot.knows && bot.inRoom < 70 ? loadLift(room, p, bot, input) : leap(room, p, input);
  if (gap > 0.7 && !p.hoist) return walkTo(room, p, at.x, at.z, input) || leap(room, p, input, bot);
  if (kgOnLift(room) >= FLOORS[room.floor - 1].lift && !p.hoist) {
    if (press(bot)) input.use = true;
    return undefined;
  }
  bot.light = true;
  return undefined;
}

/** Hoists the nearest loose weight and sets it on the scale, until the scale is heavy enough to sink. */
function loadLift(room, p, bot, input) {
  const at = room.liftAt;
  const gap = Math.hypot(p.x - at.x, p.z - at.z);
  const onScale = kgOnLift(room) + (gap < 1.2 ? 0 : p.kg);
  if (p.hoist || onScale >= FLOORS[room.floor - 1].lift) {
    if (gap > 0.5) return walkTo(room, p, at.x, at.z, input);
    if (press(bot)) input.use = true;
    return undefined;
  }
  let best = null;
  let bestGap = Infinity;
  for (const b of room.bodies) {
    if (!['crate', 'anvil', 'barrel', 'corpse'].includes(b.kind) || b.fall || b.kg > 130) continue;
    if (Math.hypot(b.x - at.x, b.z - at.z) < 1.4) continue;
    const far = Math.hypot(b.x - p.x, b.z - p.z);
    if (far < bestGap) {
      bestGap = far;
      best = b;
    }
  }
  if (!best) return leap(room, p, input);
  if (bestGap > 1.3) return walkTo(room, p, best.x, best.z, input) || leap(room, p, input);
  if (press(bot) && nearestUse(room, p) === best) input.use = true;
  else walkTo(room, p, best.x, best.z, input);
  return undefined;
}

/** Runs for the nearest open edge and dashes over it. Always there, and never deadly. */
export function leap(room, p, input) {
  let best = null;
  let bestGap = Infinity;
  for (let j = 0; j < room.d; j++) {
    for (let i = 0; i < room.w; i++) {
      const x = i + 0.5 - room.w / 2;
      const z = j + 0.5 - room.d / 2;
      if (!floorAt(room, x, z)) continue;
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if ([1, 2, 3, 4].some((far) => (room.rows[j + nz * far]?.[i + nx * far] ?? ' ') !== ' ') || room.doors.some((d) => Math.hypot(d.x - x, d.z - z) < 1.8)) continue;
        const gap = Math.hypot(x - p.x, z - p.z);
        if (gap < bestGap) {
          bestGap = gap;
          best = { x, z, nx, nz };
        }
      }
    }
  }
  if (!best) return;
  if (bestGap > 0.6) {
    walkTo(room, p, best.x, best.z, input);
    return;
  }
  input.mx = best.nx;
  input.mz = best.nz;
  input.brace = false;
  input.dash = p.dashIn <= 0;
}

const floorEnds = (r) => r.hasLift || (r.floor === FLOORS.length && r.boss);

/** The first door on the shortest way to a room that fits: by default, where this floor ends. */
function doorToward(world, room, goal = floorEnds) {
  const from = { [room.key]: null };
  const queue = [room.key];
  while (queue.length) {
    const key = queue.shift();
    const r = world.rooms[key];
    if (key !== room.key && goal(r)) {
      let k = key;
      while (from[k] && from[k].from !== room.key) k = from[k].from;
      return from[k];
    }
    for (const d of r.doors) {
      if (d.to in from) continue;
      from[d.to] = d;
      queue.push(d.to);
    }
  }
  return null;
}
