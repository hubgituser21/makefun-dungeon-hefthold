/** Hangs one room from its map: slab, pans, chains, pools, and everything standing on it. The result is plain data. */
import { CHAIN_HP } from '../rules/cut-chains-stay-cut-for-good.js';
import { FLOORS, missingChains } from '../rules/12-floors-each-on-fewer-chains.js';
import { diceFrom, seedOf } from '../sim/seeded-dice.js';
import { crowdRoom, fillRoom } from './place-things-in-a-room.js';

export const ROOM_PITCH = { x: 22, z: 16 };
const SLAB_KG = 220;

export function hangRoom(def, key, floor, gx, gz, seed) {
  const rules = FLOORS[floor - 1];
  const w = Math.max(...def.map.map((r) => r.length));
  const d = def.map.length;
  const dice = diceFrom(seedOf(`${seed}/${key}/chains`));
  const room = {
    key, name: def.name, floor, gx, gz, w, d, ox: gx * ROOM_PITCH.x, oz: gz * ROOM_PITCH.z, rows: [], bodies: [], shots: [], events: [], fell: [],
    pans: [], chains: [], doors: [], shelves: [], pools: { oil: new Float32Array(w * d), water: new Float32Array(w * d), fire: new Float32Array(w * d) },
    hold: rules.hold * (def.hold ?? 1), leanX: 0, leanZ: 0, wind: def.wind ?? rules.wind ?? 0, windX: 0, windZ: 0, gust: 0,
    dice: seedOf(`${seed}/${key}`), ids: 0, tick: 0, time: 0, shape: 0, waiting: 0, dropping: 0,
    seen: false, cleared: false, boss: def.boss ?? null, trader: false, hasLift: false, liftAt: null, startAt: null, land: rules.land,
  };
  const blow = dice() * Math.PI * 2;
  room.windX = Math.cos(blow);
  room.windZ = Math.sin(blow);
  addPans(room, def);
  fillRoom(room, def);
  addChains(room, def.chains ?? rules.chains, dice);
  crowdRoom(room, def);
  room.hadFoes = room.bodies.some((b) => b.kind === 'foe');
  return room;
}

/** One slab, or two on a beam when the map is split down the middle. */
function addPans(room, def) {
  const blank = { lift: 0, vl: 0, tx: 0, tz: 0, vx: 0, vz: 0, restX: 0, restZ: 0, kg: 0, cz: 0, slabKg: SLAB_KG };
  if (def.beam) {
    room.pans.push({ ...blank, i: 0, cx: -room.w / 4 - 0.25 }, { ...blank, i: 1, cx: room.w / 4 + 0.25 });
    room.beam = true;
  } else room.pans.push({ ...blank, i: 0, cx: 0 });
}

function addChains(room, count, dice) {
  if (count === 1) {
    room.chains.push({ x: 0, z: 0, pan: 0, hp: CHAIN_HP, max: CHAIN_HP, cut: false, sound: true, shake: 0, reel: 0 });
    return;
  }
  for (const pan of room.pans) {
    const gone = missingChains(count, dice);
    const halfX = (room.beam ? room.w / 4 : room.w / 2) - 0.6;
    const halfZ = room.d / 2 - 0.6;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], k) => {
      const at = nearestSlab(room, pan.cx + sx * halfX, sz * halfZ);
      room.chains.push({ ...at, pan: pan.i, hp: CHAIN_HP, max: CHAIN_HP, cut: gone.includes(k), sound: false, shake: 0, reel: 0 });
    });
  }
}

/** Chains hold on to stone: the slab or wall cell nearest a corner. */
function nearestSlab(room, x, z) {
  let best = { x, z };
  let bestGap = Infinity;
  room.rows.forEach((row, j) => {
    for (let i = 0; i < room.w; i++) {
      if (row[i] === ' ') continue;
      const cx = i + 0.5 - room.w / 2;
      const cz = j + 0.5 - room.d / 2;
      const gap = Math.hypot(cx - x, cz - z);
      if (gap < bestGap) {
        bestGap = gap;
        best = { x: cx, z: cz };
      }
    }
  });
  return best;
}
