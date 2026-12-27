// Checks the rules the game is sold on: the plan is what happens, what falls is found below, cut chains stay cut.
import test from 'node:test';
import assert from 'node:assert/strict';
import { beginDescent } from '../game/play/begin-a-descent.js';
import { stepWorld } from '../game/play/step-the-whole-dungeon.js';
import { enterRoom } from '../game/play/cross-bridges-and-ride-lifts.js';
import { moveBodies } from '../game/sim/bodies-move-and-fall.js';
import { floorAt } from '../game/sim/floor-cells.js';
import { landWhatFell } from '../game/play/things-and-rooms-fall-through.js';
import { EXPERT, makeBot, think } from '../game/bots/autopilot-finds-the-way-down.js';
import { beginPlan, LOOKS_AHEAD, planWords, playPlanAhead } from '../game/rules/plan-shows-who-slides-off.js';
import { heightAt, steepness, tiltFromWeights } from '../game/rules/every-coin-tips-the-room.js';
import { chainsLeft, strainChain } from '../game/rules/cut-chains-stay-cut-for-good.js';
import { doorOpen } from '../game/rules/doors-open-at-one-tilt.js';
import { GEAR_IDS } from '../game/rules/40-pieces-of-gear-change-the-fight.js';
import { IDLE, stepRoom, weigherIn } from '../game/sim/step-one-room.js';
import { statsFrom } from '../game/rules/40-pieces-of-gear-change-the-fight.js';

const wait = (world, steps, input = {}) => {
  const out = [];
  for (let k = 0; k < steps; k++) out.push(...stepWorld(world, { ...IDLE, ax: world.weigher.x, az: world.weigher.z + 1, ...input }));
  return out;
};

test('ten kilograms of silver moved from one side to the other lean the floor the other way', () => {
  const pan = { i: 0, cx: 0, cz: 0, slabKg: 220 };
  const chains = [[-6, -4], [6, -4], [-6, 4], [6, 4]].map(([x, z]) => ({ x, z, pan: 0, cut: false }));
  const west = tiltFromWeights(pan, chains, [{ pan: 0, kg: 10, x: -5, z: 0, y: 0 }]);
  const east = tiltFromWeights(pan, chains, [{ pan: 0, kg: 10, x: 5, z: 0, y: 0 }]);
  assert.ok(west.x < 0 && east.x > 0 && Math.abs(west.x + east.x) < 1e-9);
  chains[3].cut = true;
  const cut = tiltFromWeights(pan, chains, []);
  assert.ok(cut.x > 0 && cut.z > 0, 'a room leans toward the corner it lost');
});

test('the plan line is what happens when the throw is made', () => {
  let checked = 0;
  let slid = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const world = beginDescent(seed);
    const p = world.weigher;
    const key = Object.keys(world.rooms).filter((k) => !world.rooms[k].boss && world.rooms[k].hadFoes)[seed % 40];
    const room = world.rooms[key];
    p.pack = ['anvilhead', 'leadpouch', 'keelstone', 'chainmail', 'counterpoise'].slice(0, 1 + (seed % 3));
    p.silver = 30;
    p.slot = seed % 3 ? 1 : 0;
    enterRoom(world, room, room.liftAt?.x ?? 0, room.liftAt?.z ?? 0);
    p.stats = statsFrom(p);
    for (let k = 0; k < 40; k++) stepRoom(room, { ...IDLE, ax: p.x, az: p.z + 1 });
    if (p.fall || !weigherIn(room)) continue;
    room.events = [];
    room.fell = [];
    const aim = { x: Math.sin(seed) * 5, z: Math.cos(seed) * 3 };
    const plan = beginPlan(room, aim.x, aim.z);
    if (!plan) continue;
    playPlanAhead(plan, LOOKS_AHEAD);
    const input = { ...IDLE, ax: aim.x, az: aim.z, throwIt: true, stop: p.stop, slot: p.slot };
    let peak = 0;
    let hits = 0;
    const over = [];
    for (let k = 0; k < LOOKS_AHEAD; k++) {
      stepRoom(room, k ? { ...input, throwIt: false } : input);
      peak = Math.max(peak, steepness(room.pans[weigherIn(room)?.pan ?? plan.pan]));
      for (const e of room.events) if (e.t === 'over') over.push(e.id);
      for (const e of room.events) if (e.t === 'hit') hits += e.n;
      room.events = [];
    }
    assert.equal(peak, plan.peak, `seed ${seed}: tilt`);
    assert.equal(hits, plan.hits, `seed ${seed}: harm done`);
    if (plan.lift !== null) assert.equal(room.pans[plan.pan].lift, plan.room.pans[plan.pan].lift, `seed ${seed}: beam`);
    assert.deepEqual(over, plan.over.map((e) => e.id), `seed ${seed}: who went over`);
    assert.match(planWords(plan), /^DROP .+ \+\d+ KG: (TILT \d+°|YOUR\sSIDE\s(SINKS|RISES)\s\d\.\d\sM), /);
    checked++;
    slid += over.length;
  }
  assert.ok(checked >= 25, `only ${checked} throws were checked`);
  assert.ok(slid > 0, 'nothing ever slid off');
  console.log(`${checked} throws planned and made, ${slid} things went over, every one foreseen`);
});

test('what falls off a floor is on the next one, thing for thing', () => {
  let fell = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const world = beginDescent(seed);
    const bot = makeBot(EXPERT, seed);
    for (let k = 0; k < 60 * 90 && !world.won && world.weigher.hp > 0; k++) {
      const floor = world.floor;
      const events = stepWorld(world, think(world, bot));
      for (const e of world.log.splice(0)) {
        if (e.t !== 'fell') continue;
        fell++;
        const under = world.rooms[e.key];
        const there = under.bodies.find((b) => b.id === e.id);
        assert.ok(there, `seed ${seed}: ${e.kind} ${e.id} is not in ${e.key}`);
        assert.equal(under.floor, floor + 1);
        assert.ok(there.fromAbove);
        if (e.kind === 'foe') assert.ok(there.angry);
      }
      if (events.some((e) => e.t === 'dead')) break;
    }
  }
  assert.ok(fell > 100, `only ${fell} things fell`);
  console.log(`${fell} things fell, ${fell} were found below`);
});

test('chains stay cut, and a room without chains becomes a room of the floor below', () => {
  const world = beginDescent(5);
  const key = world.here;
  const room = world.rooms[key];
  const things = room.bodies.length;
  for (const c of room.chains.slice(0, 3)) strainChain(room, c, 999);
  assert.equal(chainsLeft(room), 1);
  wait(world, 30);
  assert.equal(chainsLeft(room), 1);
  strainChain(room, room.chains.find((c) => !c.cut), 999);
  const events = wait(world, 120);
  assert.ok(events.some((e) => e.t === 'roomfell'));
  assert.equal(room.floor, 2);
  assert.ok(world.floors[1].keys.includes(key) && !world.floors[0].keys.includes(key));
  assert.ok(room.doors.length > 0, 'the fallen room has no way on');
  assert.ok(things > 0);
  for (const k of world.floors[0].keys) assert.ok(world.rooms[k].doors.every((d) => d.to !== key), 'a door still leads to the fallen room');
});

test('ballast left behind holds a door open and taking it shuts it', () => {
  const world = beginDescent(3);
  const room = world.rooms[world.here];
  room.bodies = room.bodies.filter((b) => b.kind === 'player');
  const p = world.weigher;
  const door = room.doors[0];
  Object.assign(p, { x: door.x - door.nx * 0.6, z: door.z - door.nz * 0.6 });
  p.silver = 200;
  wait(world, 240);
  assert.equal(doorOpen(world.rooms, room, door), false, 'a heavy purse should hang the sill too low');
  room.bodies.push({ id: 'ballast', kind: 'crate', kg: 150, x: -door.x * 0.86, z: -door.z * 0.86, y: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, r: 0.4, grip: 40, pan: 0, hp: 9 });
  wait(world, 240);
  assert.equal(doorOpen(world.rooms, room, door), true, 'ballast on the far side should level it');
});

test('every room can always be left: a leap over an edge never kills', () => {
  for (const seed of [1, 2]) {
    for (let floor = 1; floor < 12; floor++) {
      const world = beginDescent(seed);
      const room = world.rooms[world.floors[floor - 1].keys[seed]];
      enterRoom(world, room, 0, 0);
      world.weigher.hp = 1;
      Object.assign(world.weigher, { x: room.w / 2 + 1, z: 0, y: 0, vx: 1 });
      wait(world, 90);
      assert.equal(world.floor, floor + 1, `floor ${floor}`);
      assert.ok(world.weigher.hp >= 1);
    }
  }
});

test('a shut door can be vaulted with a dash, for a price that never kills', () => {
  const world = beginDescent(3);
  const room = world.rooms[world.here];
  room.bodies = room.bodies.filter((b) => b.kind === 'player');
  const p = world.weigher;
  const door = room.doors[0];
  Object.assign(p, { x: door.x - door.nx * 0.6, z: door.z - door.nz * 0.6, silver: 200 });
  wait(world, 240);
  assert.equal(doorOpen(world.rooms, room, door), false);
  p.hp = 3;
  const events = wait(world, 30, { mx: door.nx, mz: door.nz, dash: true });
  assert.ok(events.some((e) => e.t === 'vault' && e.n >= 6));
  assert.equal(world.here, door.to);
  assert.ok(p.hp >= 1);
});

test('a weight that comes down on a monster a floor below can kill it, and the dead stay dead', () => {
  const world = beginDescent(1);
  const above = world.rooms[world.here];
  const below = world.rooms.f2a;
  const foe = below.bodies.find((b) => b.kind === 'foe');
  foe.hp = 10;
  above.fell = [{ id: 'x:1', kind: 'anvil', type: 'anvil', kg: 40, r: 0.42, grip: 14, x: below.ox + foe.x - above.ox, z: below.oz + foe.z - above.oz }];
  const killed = world.killed;
  landWhatFell(world, above);
  assert.equal(foe.kind, 'corpse');
  assert.equal(world.killed, killed + 1);
  assert.equal(below.events.length, 0);
});

test('a barrel that rolls into a monster at speed hurts it', () => {
  const world = beginDescent(1);
  const room = world.rooms.f1b;
  enterRoom(world, room, -4, 3);
  const foe = room.bodies.find((b) => b.kind === 'foe');
  Object.assign(foe, { x: 1, z: 0, stun: 5 });
  room.bodies = [world.weigher, foe, { id: 'b:1', kind: 'barrel', type: 'oil', kg: 45, r: 0.42, grip: 8, hp: 14, pan: 0, x: -0.6, z: 0, y: 0, vx: 11, vy: 0, vz: 0, wx: 0, wz: 0 }];
  const before = foe.hp;
  wait(world, 30);
  assert.ok(foe.hp < before);
});

test('a boss tipped over hauls itself back for a quarter of its vigor, until it has too little left', () => {
  for (const key of ['f3c', 'f6d', 'f9d', 'f12e']) {
    const world = beginDescent(1);
    const room = world.rooms[key];
    enterRoom(world, room, 0, 0);
    const boss = room.bodies.find((b) => b.boss);
    let drops = 0;
    while (room.bodies.includes(boss) && drops < 9) {
      const before = boss.hp;
      Object.assign(boss, { fall: true, x: 30, z: 0, y: -8.9, vy: -9 });
      room.fell = [];
      moveBodies(room, 1 / 60);
      drops++;
      if (boss.gone) break;
      assert.equal(boss.hp, before - Math.round(boss.maxHp * 0.25), key);
      assert.ok(floorAt(room, boss.x, boss.z), key);
    }
    assert.equal(drops, 4, key);
    assert.deepEqual(room.fell, [boss]);
  }
});

test('all forty pieces of gear change something', () => {
  const p = { pack: [], silver: 5, moreVigor: 0 };
  const bare = JSON.stringify({ ...statsFrom(p), carried: 0, kg: 0, speed: 0 });
  for (const id of GEAR_IDS) {
    const worn = JSON.stringify({ ...statsFrom({ ...p, pack: [id] }), carried: 0, kg: 0, speed: 0 });
    assert.notEqual(worn, bare, `${id} does nothing but weigh`);
  }
});

test('standing still for five minutes breaks nothing', () => {
  for (const key of ['f1a', 'f2e', 'f8a']) {
    const world = beginDescent(4);
    const room = world.rooms[key];
    enterRoom(world, room, 0, 0);
    room.bodies = room.bodies.filter((b) => b.kind !== 'foe' || b.type === 'snitch');
    wait(world, 60, { mx: 0.6, mz: 0.3 });
    for (let k = 0; k < 60 * 300; k++) {
      world.weigher.hp = 100;
      stepWorld(world, { ...IDLE });
    }
    for (const b of world.rooms[world.here].bodies) assert.ok(Number.isFinite(b.x + b.z + b.y + b.vx + b.vz), `${key} ${b.kind}`);
  }
});

test('the same seed and the same input give the same dungeon', () => {
  const run = () => {
    const world = beginDescent(9);
    const bot = makeBot(EXPERT, 9);
    for (let k = 0; k < 3000; k++) stepWorld(world, think(world, bot));
    return JSON.stringify([world.here, world.killed, world.weigher.x, world.weigher.hp, heightAt(world.rooms[world.here].pans[0], 2, 2)]);
  };
  assert.equal(run(), run());
});
