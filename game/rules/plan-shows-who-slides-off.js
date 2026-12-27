/**
 * THE PLAN SHOWS WHO SLIDES OFF.
 * Before a weight is thrown, the room is copied and the throw is played out in the copy with the very same step the
 * game uses. The line on screen is what happened there: how far the floor tips, whom the weight hits and how hard,
 * which side of a shared beam sinks, and who goes over the edge.
 */
import { heldInSlot, landingSpot } from '../sim/weights-thrown-and-picked-up.js';
import { IDLE, stepRoom, weigherIn } from '../sim/step-one-room.js';
import { steepness } from './every-coin-tips-the-room.js';

/** How far ahead the plan looks, in steps: a little under three seconds. */
export const LOOKS_AHEAD = 165;

/** Copies the room and makes the throw in the copy. Returns null when the slot holds nothing. */
export function beginPlan(room, aimX, aimZ) {
  const p = weigherIn(room);
  if (!p || p.fall || p.hp <= 0) return null;
  const held = heldInSlot(p, p.slot);
  if (!held) return null;
  const copy = structuredClone(room);
  copy.events = [];
  copy.fell = [];
  return {
    room: copy, held, spot: landingSpot(p, aimX, aimZ), aimX, aimZ, steps: 0, peak: 0, over: [], hits: 0, done: false,
    pan: p.pan, lift: room.pans.length > 1 ? room.pans[p.pan].lift : null, input: { ...IDLE, ax: aimX, az: aimZ, throwIt: true, stop: p.stop, slot: p.slot },
  };
}

/** Plays the copy some steps further; the plan is ready when `done`. */
export function playPlanAhead(plan, steps) {
  for (let k = 0; k < steps && plan.steps < LOOKS_AHEAD; k++) {
    stepRoom(plan.room, plan.input);
    plan.input = { ...plan.input, throwIt: false };
    plan.steps++;
    const me = weigherIn(plan.room);
    plan.peak = Math.max(plan.peak, steepness(plan.room.pans[me?.pan ?? plan.pan]));
    for (const e of plan.room.events) {
      if (e.t === 'over') plan.over.push(e);
      else if (e.t === 'hit') plan.hits += e.n;
    }
    plan.room.events = [];
  }
  plan.done = plan.steps >= LOOKS_AHEAD;
  return plan;
}

/** The finished plan as one line. */
export function planWords(plan) {
  const foes = plan.over.filter((e) => e.kind === 'foe').length;
  const loot = plan.over.filter((e) => e.kind === 'silver' || e.kind === 'gear').reduce((n, e) => n + e.kg, 0);
  const me = plan.over.some((e) => e.kind === 'player');
  let ends = foes === 0 ? 'NOBODY SLIDES OFF' : `${foes} SLIDE${foes === 1 ? 'S' : ''} OFF`;
  if (me) ends = foes ? `${ends}, AND SO DO YOU` : 'YOU SLIDE OFF';
  else if (foes === 0 && loot > 0) ends = `${loot} KG OF LOOT GOES OVER`;
  else if (foes === 0 && plan.hits > 0) ends = `HITS FOR ${plan.hits}`;
  return `DROP ${plan.held.name} +${plan.held.kg} KG: ${leanWords(plan)}, ${ends}`;
}

/** On one pan the lean matters. On a shared beam it matters more which side goes down, and how far. */
function leanWords(plan) {
  const moved = plan.lift === null ? 0 : plan.room.pans[plan.pan].lift - plan.lift;
  if (Math.abs(moved) < 0.25) return `TILT ${Math.round(plan.peak)}°`;
  return `YOUR\u00a0SIDE\u00a0${moved < 0 ? 'SINKS' : 'RISES'}\u00a0${Math.abs(moved).toFixed(1)}\u00a0M`;
}
