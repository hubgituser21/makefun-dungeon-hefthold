/** Runs one monster for one step: its brain chooses, its drawn attack lands. */
import { insideWarning, tickWarning } from '../feel/attacks-draw-on-the-floor.js';
import { hurtMonster, hurtPlayer } from '../sim/harm-and-death.js';
import { bailiff } from '../bosses/the-bailiff-weighs-two-pans.js';
import { tallowmother } from '../bosses/mother-tallow-grows-heavier.js';
import { rainwright } from '../bosses/the-rainwright-floods-the-high-side.js';
import { lastweight } from '../bosses/the-last-counterweight-leans-the-floor.js';
import { dropCoals, ember, gust, lead, spit } from './casters-throw-uphill-of-you.js';
import { cling, leech, slick } from './clingers-outgrip-the-slope.js';
import { fly, sail } from './fliers-weigh-nothing.js';
import { gnaw, reel } from './gnawers-work-on-the-chains.js';
import { biteFloor, dig, magnet, split, wedge } from './heavies-choose-your-tilt.js';
import { hook, liftEveryone, ring, stalk, twin } from './hunters-hook-pair-and-ring.js';
import { ram, roll } from './rollers-race-downhill.js';
import { drag, hoard, thief } from './thieves-carry-off-ballast.js';

export const BRAINS = {
  stalk, roll, thief, cling, gnaw, fly, spit, ember, split, lead, gust, hoard, hook, ram, slick, wedge, reel, twin,
  sail, dig, drag, magnet, leech, ring, bailiff, tallowmother, rainwright, lastweight,
};

const SEES = 7.5;

export function monsterActs(room, m, p, dt) {
  m.cool = Math.max(0, m.cool - dt);
  if (m.struck > 0) m.struck -= dt;
  if (m.bleed > 0) {
    m.bleed -= dt;
    if (room.tick % 40 === 0) hurtMonster(room, m, 3);
  }
  if (m.kind !== 'foe' || m.y > 0) return;
  if (m.stun > 0) {
    m.stun -= dt;
    m.wx = 0;
    m.wz = 0;
    m.tele = null;
    return;
  }
  if (!p || p.hp <= 0 || p.fall) {
    m.wx = 0;
    m.wz = 0;
    return;
  }
  if (!m.awake) {
    if (Math.hypot(p.x - m.x, p.z - m.z) > SEES && room.time < 2.5) return;
    m.awake = true;
    m.cool = Math.max(m.cool, 0.5);
  }
  m.gripNow = 0;
  const slid = m.sliding > 0.6;
  BRAINS[m.brain](room, m, p, dt);
  if (slid && !m.boss) {
    m.wx *= 0.4;
    m.wz *= 0.4;
  }
  const tele = tickWarning(m, dt);
  if (tele) strike(room, m, p, tele);
}

/** The drawn shape comes true. */
function strike(room, m, p, tele) {
  room.events.push({ t: 'strike', x: tele.x, z: tele.z, fx: tele.fx, r: tele.r });
  if (tele.fx === 'rush') {
    m.vx += tele.ax * tele.rush;
    m.vz += tele.az * tele.rush;
  }
  if (tele.fx === 'leap') Object.assign(m, { x: tele.x, z: tele.z, vx: 0, vz: 0, pan: room.pans.length > 1 && tele.x > 0 ? 1 : 0 });
  if (tele.fx === 'bite') biteFloor(room, tele);
  if (tele.fx === 'coals') dropCoals(room, tele);
  if (tele.fx === 'toll') liftEveryone(room, tele);
  if (p.y > 0.6 && tele.fx !== 'toll') return;
  if (!insideWarning(tele, p.x, p.z, p.r)) return;
  hurtPlayer(room, p, tele.harm * (m.angry ? 1.25 : 1) * (p.stats.dread && m.angry ? 0.5 : 1), m, tele.knock);
}
