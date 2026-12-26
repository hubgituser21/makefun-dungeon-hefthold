/** Runs the game in the browser: fixed steps of the world, then everything that shows, sounds and reads it. */
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { weighTheBlow } from '../feel/heavy-blows-stop-the-clock.js';
import { drawWounds } from '../feel/wounds-show-over-heads.js';
import { landingSpot } from '../sim/weights-thrown-and-picked-up.js';
import { STEP } from '../sim/step-one-room.js';
import { EXPERT, makeBot, think } from '../bots/autopilot-finds-the-way-down.js';
import { nearestFloor } from '../rules/what-falls-waits-below.js';
import { beginDescent } from './begin-a-descent.js';
import { enterRoom } from './cross-bridges-and-ride-lifts.js';
import { forgetDescent, recall, remember } from './remember-the-descent.js';
import { stepWorld } from './step-the-whole-dungeon.js';
import { ThinkingAhead } from './the-plan-thinks-between-frames.js';
import { Whispers } from '../hud/whispers-on-the-first-floor.js';
import { wordsBeforeYou } from './what-stands-before-you.js';

export class Descent {
  constructor(parts, seed, room = '') {
    Object.assign(this, parts);
    this.plan = new ThinkingAhead();
    this.mode = 'title';
    this.time = 0;
    this.owed = 0;
    this.freeze = 0;
    this.hurt = 0;
    this.room = room;
    this.kept = room ? null : recall();
    this.hang(seed);
    this.pages.title(this.kept?.floor);
  }

  /** Hangs a new dungeon. Behind the title it is played by the autopilot. */
  hang(seed) {
    this.seed = seed;
    this.world = beginDescent(seed);
    if (this.world.rooms[this.room]) this.startIn(this.world.rooms[this.room]);
    this.bot = makeBot(EXPERT, seed);
    this.saved = structuredClone(this.world);
    this.savedFloor = this.world.floor;
    this.hurry = 1;
  }

  /** Practice: ?room=f3c begins in one room, with a pack such as its floor would have given. */
  startIn(room) {
    const { world } = this;
    world.weigher.pack = ['chainmail', 'spikedboots', 'longbeam', 'plumbline', 'anvilhead'].slice(0, Math.min(5, room.floor));
    world.weigher.silver = room.floor * 12;
    const spot = nearestFloor(room, room.startAt?.x ?? 0, room.startAt?.z ?? room.d * 0.3);
    enterRoom(world, room, spot.x, spot.z);
  }

  /** Goes on from the kept floor, or hangs a new dungeon. */
  begin(fresh = false) {
    this.sounds.wake().then(() => this.music.start());
    this.whispers = new Whispers(this.banners);
    if (this.kept && !fresh) {
      this.saved = this.kept;
      this.savedFloor = this.kept.floor;
      this.kept = null;
      this.climbBack();
      return;
    }
    this.kept = null;
    if (!this.room) forgetDescent();
    this.hang(this.seed);
    this.keys.stop = 2;
    this.keys.slot = 0;
    this.go('play');
    this.banners.hear([{ t: 'enter', key: this.world.here, floor: this.world.floor, first: true, waiting: 0 }], this.world);
  }

  go(mode) {
    this.mode = mode;
    if (mode === 'play') this.pages.show('');
  }

  /** Back to how this floor was when the weigher first came down to it, but rested. */
  climbBack() {
    this.world = structuredClone(this.saved);
    this.hurry = 1;
    this.go('play');
  }

  buttons() {
    const { keys } = this;
    const enter = keys.took('Enter');
    const escape = keys.took('Escape');
    const fresh = keys.took('KeyN');
    const tab = keys.took('Tab') || keys.took('KeyM');
    if (this.mode === 'title' && (enter || keys.clicked)) {
      keys.clicked = false;
      keys.left = false;
      this.begin();
    } else if (this.mode === 'title' && fresh) {
      this.begin(true);
    } else if (this.mode === 'play' && escape) {
      this.go('paused');
      this.pages.paused();
    } else if (this.mode === 'play' && tab) this.go('map');
    else if ((this.mode === 'paused' && (escape || enter)) || (this.mode === 'map' && (tab || escape || enter))) this.go('play');
    else if (this.mode === 'dead' && enter) this.climbBack();
    else if ((this.mode === 'dead' && fresh) || (this.mode === 'won' && enter)) {
      this.seed = (this.seed * 48271) % 2147483647;
      this.begin(true);
    }
  }

  frame(now) {
    const gone = Math.min(0.1, (now - (this.before ?? now)) / 1000);
    this.before = now;
    const dt = Math.abs(gone - STEP) < 0.0022 ? STEP : gone;
    this.time += dt;
    this.buttons();
    const running = this.mode === 'play' || this.mode === 'title' || this.mode === 'dead' || this.mode === 'won';
    if (running) this.advance(dt);
    this.show(dt, running);
  }

  advance(dt) {
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.owed = Math.min(this.owed + dt, STEP * 5);
    while (this.owed >= STEP - 1e-9 && this.freeze <= 0) {
      this.owed -= STEP;
      const before = this.world.here;
      const events = stepWorld(this.world, this.input());
      if (events.length) this.hear(events, before);
    }
  }

  input() {
    if (this.mode === 'title') return think(this.world, this.bot);
    return this.keys.read(this.picture.camera, this.world.rooms[this.world.here], this.world.weigher);
  }

  hear(events, before) {
    const { world, picture } = this;
    const same = before === world.here && picture.here?.room.key === before;
    if (same) {
      const at = (x, z, y) => picture.placeOf(x, z, y);
      this.sparks(events, at);
      this.numbers.hear(events, at);
    }
    const { stop, shake } = weighTheBlow(events);
    this.freeze = Math.max(this.freeze, stop);
    picture.camera.shake = Math.max(picture.camera.shake, shake);
    if (events.some((e) => e.t === 'hurt')) this.hurt = 1;
    if (this.mode === 'title') {
      if (world.weigher.hp <= 0 || world.floor > this.savedFloor + 2) this.hang(this.seed);
      return;
    }
    this.sounds.hear(events);
    this.banners.hear(events, world);
    this.whispers.hear(events, world);
    if (events.some((e) => e.t === 'enter')) this.entered();
    if (events.some((e) => e.t === 'dead')) this.end('dead');
    if (events.some((e) => e.t === 'won')) this.end('won');
  }

  sparks(events, at) {
    this.picture.sparks.hear(events, at);
  }

  entered() {
    const { world } = this;
    this.hurry = 0.6;
    if (world.floor === this.savedFloor || world.weigher.hp <= 0) return;
    this.savedFloor = world.floor;
    this.saved = structuredClone(world);
    this.saved.weigher = this.saved.rooms[world.here].bodies.find((b) => b.kind === 'player');
    this.saved.weigher.hp = this.saved.weigher.stats.vigor;
    if (!this.room) remember(this.saved);
    this.picture.forget(world);
  }

  end(mode) {
    this.go(mode);
    this.pages[mode](this.world);
  }

  show(dt, running) {
    const { world, picture, keys } = this;
    const room = world.rooms[world.here];
    const p = world.weigher;
    picture.camera.follow(room, p, dt, this.hurry);
    this.hurry = 0;
    this.hurt = Math.max(0, this.hurt - dt * 2.4);
    if (running) picture.sparks.step(this.freeze > 0 ? dt * 0.15 : dt);
    const aim = this.mode === 'play' ? { ...picture.camera.pointOnFloor(room, p, keys.nx, keys.ny), throwing: keys.throwing } : null;
    picture.draw(world, running ? dt : 0, this.time, { aim, hurt: Math.max(this.hurt, p.hp < 30 && this.mode === 'play' ? 0.28 : 0) });
    const foes = room.bodies.filter((b) => b.kind === 'foe');
    this.numbers.draw(picture.camera, dt, picture.width, picture.height, (pen) => drawWounds(pen, picture.camera, foes, (x, z, y) => picture.placeOf(x, z, y), picture.width, picture.height));
    this.banners.step(dt);
    const { root } = this.hud;
    root.classList.toggle('quiet', this.mode !== 'play');
    if (this.mode === 'play') {
      const spot = p.stats.throwing ? landingSpot(p, aim.x, aim.z) : aim;
      const words = this.plan.think(room, spot.x, spot.z, dt);
      this.hud.show(world, wordsBeforeYou(world, room, p, words, keys.throwing), this.time);
    } else if (this.mode === 'map') this.pages.map(world, this.time);
    const pan = room.pans[p.pan];
    this.music.play({ tilt: steepness(pan), side: pan.tx, foes: foes.filter((b) => !b.fall).length, land: room.land, boss: Boolean(room.boss) && !room.cleared });
  }
}
