/** A descent written down and read back plays on exactly as it would have. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { EXPERT, makeBot, think } from '../game/bots/autopilot-finds-the-way-down.js';
import { beginDescent } from '../game/play/begin-a-descent.js';
import { forgetDescent, recall, remember, worldFromText, worldToText } from '../game/play/remember-the-descent.js';
import { stepWorld } from '../game/play/step-the-whole-dungeon.js';

const run = (world, bot, steps) => { for (let k = 0; k < steps; k++) stepWorld(world, think(world, bot)); };

test('a kept descent goes on just as the one that was never put down', () => {
  const world = beginDescent(5);
  const bot = makeBot(EXPERT, 5);
  run(world, bot, 60 * 25);
  const again = worldFromText(worldToText(world));
  const twin = structuredClone(bot);
  run(world, bot, 60 * 20);
  run(again, twin, 60 * 20);
  assert.equal(worldToText(again), worldToText(world));
});

test('a browser without room to keep things only forgets', () => {
  const full = { setItem() { throw new Error('full'); }, getItem() { throw new Error('closed'); }, removeItem() { throw new Error('closed'); } };
  remember(beginDescent(1), full);
  assert.equal(recall(full), null);
  forgetDescent(full);
});
