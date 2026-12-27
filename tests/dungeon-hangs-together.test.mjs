// Checks the dungeon as built: every map reads, every floor connects, every room has a way out, the counts are real.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOOR_MAPS, ROOM_COUNT } from '../game/rooms/floors/all-twelve-floors.js';
import { hangDungeon } from '../game/rooms/hang-the-dungeon.js';
import { edgePoint } from '../game/rooms/bridges-and-shelves.js';
import { GEAR_IDS } from '../game/rules/40-pieces-of-gear-change-the-fight.js';
import { BOSSES, MONSTERS } from '../game/rules/24-monsters-answer-the-tilt.js';
import { BRAINS } from '../game/monsters/each-monster-takes-its-turn.js';
import { floorAt } from '../game/sim/floor-cells.js';
import { hourOf } from '../game/draw/light-of-every-floor.js';
import { lightOf } from '../game/models/colours.js';
import { dressOf } from '../game/models/stone-and-cloth-of-every-floor.js';

test('the counts on the title line are the counts in the code', () => {
  assert.equal(FLOOR_MAPS.length, 12);
  assert.equal(ROOM_COUNT, 60);
  assert.equal(Object.keys(MONSTERS).length, 24);
  assert.equal(Object.keys(BOSSES).length, 4);
  assert.equal(GEAR_IDS.length, 40);
});

test('every monster has a brain of its own and appears somewhere', () => {
  const brains = Object.values(MONSTERS).map((m) => m.brain);
  assert.equal(new Set(brains).size, 24);
  for (const b of brains) assert.ok(BRAINS[b], b);
  const used = new Set(FLOOR_MAPS.flatMap((f) => Object.values(f.rooms).flatMap((r) => r.foes)));
  for (const id of [...Object.keys(MONSTERS), ...Object.keys(BOSSES)]) assert.ok(used.has(id), `${id} is never met`);
});

test('no two rooms share a map or a name', () => {
  const rooms = FLOOR_MAPS.flatMap((f) => Object.values(f.rooms));
  assert.equal(new Set(rooms.map((r) => r.map.join('/'))).size, 60);
  assert.equal(new Set(rooms.map((r) => r.name)).size, 60);
});

for (const seed of [1, 2, 3, 77]) {
  test(`seed ${seed}: floors connect, rooms can be left, 36 shelves hang`, () => {
    const world = hangDungeon(seed);
    let shelves = 0;
    const gear = new Set();
    for (const [k, floor] of world.floors.entries()) {
      const reached = new Set([floor.start]);
      const queue = [floor.start];
      while (queue.length) for (const d of world.rooms[queue.pop()].doors) if (!reached.has(d.to)) { reached.add(d.to); queue.push(d.to); }
      assert.equal(reached.size, 5, `floor ${k + 1}`);
      const lifts = floor.keys.filter((key) => world.rooms[key].hasLift).length;
      assert.equal(lifts, k === 11 ? 0 : 1, `lift on floor ${k + 1}`);
      for (const key of floor.keys) {
        const room = world.rooms[key];
        shelves += room.shelves.length;
        for (const b of room.bodies) {
          assert.ok(floorAt(room, b.x, b.z) || b.kind === 'silver', `${key} ${b.kind} stands on air at ${b.x},${b.z}`);
          if (b.kind === 'gear') gear.add(b.type);
          if (b.holds) gear.add(b.holds);
          if (b.kind === 'stall' && b.sells !== 'mend') gear.add(b.sells);
        }
        assert.ok(openEdges(room) > 0, `${key} has no open edge to leap from`);
        for (const d of room.doors) assert.ok(floorAt(room, d.x - d.nx * 0.5, d.z - d.nz * 0.5), `${key} door ${d.side}`);
      }
    }
    assert.equal(shelves, 36);
    console.log(`seed ${seed}: ${gear.size} different pieces of gear lie in the rooms`);
  });
}

function openEdges(room) {
  let n = 0;
  for (const side of ['N', 'S', 'E', 'W']) {
    const span = side === 'N' || side === 'S' ? room.w : room.d;
    for (let at = -Math.floor(span / 2); at <= Math.floor(span / 2); at++) {
      const e = edgePoint(room, side, at);
      if (e && '.,:%'.includes(room.rows[e.j][e.i])) n++;
    }
  }
  return n;
}

test('on every floor the stone and the cloth stand out from the abyss behind them', () => {
  const bright = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let floor = 1; floor <= 12; floor++) {
    const { mist, low } = hourOf(floor);
    const dress = dressOf(floor);
    for (const behind of [mist, low]) {
      assert.ok(bright(lightOf(dress.stone)) > bright(behind) * 2, `floor ${floor}: stone on mist`);
      assert.ok(apart(lightOf(dress.cloth), behind) > 0.12, `floor ${floor}: cloth on mist`);
    }
  }
});
