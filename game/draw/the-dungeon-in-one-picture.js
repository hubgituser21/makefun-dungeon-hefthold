/** One frame of the dungeon: rooms on this floor, the floor waiting below, everything on them, light, shadow and finish. */
import { CREAM_HALLS } from '../models/creatures-of-the-cream-halls.js';
import { RAIN_CISTERNS } from '../models/creatures-of-the-rain-cisterns.js';
import { ROOTLESS_DEEP } from '../models/creatures-of-the-rootless-deep.js';
import { TALLOW_WORKS } from '../models/creatures-of-the-tallow-works.js';
import { FOUR_BOSSES } from '../models/four-bosses.js';
import { GEAR_MODELS } from '../models/forty-pieces-of-gear.js';
import { FURNITURE } from '../models/loot-and-furniture.js';
import { RIGGING } from '../models/chains-bridges-and-lamps.js';
import { WEIGHER } from '../models/the-weigher.js';
import { lightOf } from '../models/colours.js';
import { Abyss } from './abyss-of-every-floor.js';
import { Camera, FAR, NEAR } from './camera-over-the-room.js';
import { Cracks } from './cracks-where-things-landed.js';
import { paintFloor } from './floor-shows-what-will-hit.js';
import { bindTexture, dropTarget, openGl, program, smoothTarget, target } from './gl-canvas.js';
import { Finish } from './ink-bloom-and-grade.js';
import { ATTRIBUTES, Meshes } from './instanced-meshes.js';
import { hourOf, toward } from './light-of-every-floor.js';
import { Marks } from './marks-on-the-floor.js';
import { drawLamps, drawRoomShell } from './rooms-hang-in-the-picture.js';
import { Shadows } from './shadows-from-sun-and-torches.js';
import { Sparks } from './sparks-and-dust.js';
import { FRAGMENT, MAX_TORCHES, VERTEX } from './stone-in-torchlight-shader.js';
import { drawThings } from './things-stand-in-the-picture.js';
import { floorLevel, onFloor } from './where-things-stand.js';

export class Picture {
  constructor(canvas) {
    const gl = openGl(canvas);
    Object.assign(this, { canvas, gl, meshes: new Meshes(gl), shadows: new Shadows(gl), abyss: new Abyss(gl), finish: new Finish(gl), marks: new Marks(gl), sparks: new Sparks(), cracks: new Cracks(), camera: new Camera() });
    this.stone = program(gl, VERTEX, FRAGMENT, ATTRIBUTES);
    this.creatures = { ...CREAM_HALLS, ...TALLOW_WORKS, ...RAIN_CISTERNS, ...ROOTLESS_DEEP, ...FOUR_BOSSES };
    for (const set of [RIGGING, WEIGHER, FURNITURE]) for (const [name, shapes] of Object.entries(set)) this.meshes.add(name, shapes);
    for (const [id, shapes] of Object.entries(GEAR_MODELS)) this.meshes.add(`gear/${id}`, shapes);
    for (const [type, parts] of Object.entries(this.creatures)) parts.forEach((part, k) => this.meshes.add(`${type}/${k}`, part.shape));
    this.bars = new Map();
    this.lamps = new Map();
    this.level = null;
    this.light = null;
    /** Mist closes in around a boss, from 0 to 1. */
    this.closing = 0;
    this.built = 0;
    this.width = 0;
  }

  size(width, height) {
    if (width === this.width && height === this.height) return;
    const { gl } = this;
    this.smooth?.drop();
    dropTarget(gl, this.scene);
    Object.assign(this, { width, height });
    this.canvas.width = width;
    this.canvas.height = height;
    this.smooth = smoothTarget(gl, width, height);
    this.scene = target(gl, width, height, { color: gl.RGBA16F, depth: true });
    this.finish.size(width, height);
  }

  /** Only one far room may be built in a frame, so that walking in never stutters. */
  mayBuild(here) {
    if (here) return true;
    return this.built++ < 1;
  }

  /** Draws the world as it is now. look: { aim, hurt, live, hurry } */
  draw(world, dt, time, look = {}) {
    const here = world.rooms[world.here];
    const goal = floorLevel(world.floor);
    const ease = look.hurry || this.level === null ? 1 : 1 - Math.exp(-dt * 5);
    this.level = (this.level ?? goal) + (goal - (this.level ?? goal)) * ease;
    this.light = toward(this.light, hourOf(look.hour ?? here.floor), look.hurry === 1 ? 1 : ease * 0.4);
    this.closing += ((here.boss && !here.cleared ? 1 : 0) - this.closing) * (look.hurry === 1 ? 1 : ease * 0.4);
    this.built = 0;
    this.meshes.clear();
    this.marks.clear();
    this.floor = here.floor;
    this.hereZ = here.oz;
    this.watched = [world.weigher, ...here.bodies.filter((b) => b.boss)].map((b) => [here.ox + b.x, floorLevel(here.floor) + 1, here.oz + b.z]);
    const lights = this.standRooms(world, here, dt, time, look);
    this.camera.aim(this.width / this.height, time);
    const { right, up } = this.camera.axes();
    this.sparks.draw(this.marks, right, up);
    this.meshes.upload();
    const middle = [here.ox, floorLevel(here.floor), here.oz];
    this.shadows.draw(this.meshes, this.light.from, middle, lights, look.wide ? 26 : 15, (name) => !name.startsWith('room/') || name.startsWith(`room/${here.key}/`));
    this.paint(here, lights, time, look);
  }

  standRooms(world, here, dt, time, look) {
    const { floors } = world;
    const near = (room) => Math.hypot(room.ox - here.ox, room.oz - here.oz) < (look.wide ? 80 : 46);
    const lights = [];
    const more = [];
    const depth = look.deep ?? 1;
    for (let f = here.floor; f <= Math.min(floors.length, here.floor + depth); f++) {
      for (const key of floors[f - 1].keys) {
        const room = world.rooms[key];
        if (!near(room)) continue;
        const own = room === here;
        const matrices = drawRoomShell(this, world, room, own, time);
        const lamps = drawLamps(this, room, matrices, dt, time);
        drawThings(this, room, matrices, time, own);
        if (own) {
          this.here = { room, matrices };
          for (const l of lamps) lights.push({ ...l, reach: 15, power: this.light.torch * l.strength });
          this.fires(room, matrices, time, more);
          this.cracks.draw(this, room, matrices);
          paintFloor(this, room, matrices, world.weigher, look.aim, time);
        } else if (f === here.floor || depth > 1) for (const l of lamps) more.push({ ...l, reach: 10, power: 4, far: Math.hypot(room.ox - here.ox, room.oz - here.oz) });
      }
    }
    more.sort((a, b) => (a.far ?? 0) - (b.far ?? 0));
    return [...lights, ...more].slice(0, MAX_TORCHES);
  }

  /** Coals and burning oil light the room as well. */
  fires(room, matrices, time, more) {
    const warm = lightOf('#ff7a26');
    const add = (x, z, h, power) => {
      const pan = room.pans[room.pans.length > 1 && x > 0 ? 1 : 0];
      const w = onFloor(room, pan, matrices[pan.i], x, h, z);
      more.push({ x: w[0], y: w[1], z: w[2], warm, reach: 7, power: power * (0.9 + 0.1 * Math.sin(time * 17 + x * 5)) });
    };
    for (const b of room.bodies) if (b.kind === 'brazier' && !b.tipped && !b.fall) add(b.x, b.z, 1.3, 3);
    const { fire } = room.pools;
    let sum = 0;
    let sx = 0;
    let sz = 0;
    fire.forEach((v, k) => {
      if (v < 0.1) return;
      const i = k % room.w;
      sum += v;
      sx += (i + 0.5 - room.w / 2) * v;
      sz += ((k - i) / room.w + 0.5 - room.d / 2) * v;
    });
    if (sum > 0.2) add(sx / sum, sz / sum, 0.8, Math.min(6, 2 + sum * 0.5));
  }

  paint(here, lights, time, look) {
    const { gl, camera, stone } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.smooth.f);
    gl.viewport(0, 0, this.width, this.height);
    gl.depthMask(true);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    this.abyss.draw(this.light, time, camera.at[0] * 0.02, -camera.at[2] * 0.02 + camera.at[1] * 0.03, this.width / this.height);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(stone.p);
    const { at } = stone;
    gl.uniformMatrix4fv(at.uSee, false, camera.see);
    gl.uniform3fv(at.uEye, camera.eye);
    const { from, sun, sky, mist } = this.light;
    gl.uniform3fv(at.uSunDir, from);
    gl.uniform3fv(at.uSunColor, sun);
    gl.uniform3fv(at.uSkyColor, sky);
    gl.uniform3f(at.uDeepColor, mist[0] * 0.5, mist[1] * 0.5, mist[2] * 0.5);
    gl.uniform3fv(at.uMist, mist);
    gl.uniform1f(at.uFloorY, this.level);
    gl.uniform1f(at.uTopFade, this.level + (look.top ?? 7.5));
    gl.uniform1f(at.uTime, time);
    gl.uniform3f(at.uHere, here.ox, camera.at[1], here.oz);
    gl.uniform2f(at.uClose, 11.5 - this.closing * 0.7, 0.045 + this.closing * 0.2);
    gl.uniformMatrix4fv(at.uSunSee, false, this.shadows.sunSee);
    gl.uniformMatrix4fv(at.uLampSee, false, this.shadows.lampSee);
    bindTexture(gl, 0, at.uSunMap, this.shadows.sun.depth);
    bindTexture(gl, 1, at.uLampMap0, this.shadows.lamps[0].depth);
    bindTexture(gl, 2, at.uLampMap1, this.shadows.lamps[1].depth);
    const place = new Float32Array(MAX_TORCHES * 4);
    const glow = new Float32Array(MAX_TORCHES * 3);
    lights.forEach((l, k) => {
      place.set([l.x, l.y, l.z, l.reach], k * 4);
      glow.set(l.warm.map((v) => v * l.power), k * 3);
    });
    gl.uniform4fv(at.uTorch, place);
    gl.uniform3fv(at.uTorchColor, glow);
    gl.uniform1i(at.uTorches, lights.length);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    this.meshes.draw();
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    this.marks.draw(camera.see);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.smooth.f);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.scene.f);
    gl.blitFramebuffer(0, 0, this.width, this.height, 0, 0, this.width, this.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.blitFramebuffer(0, 0, this.width, this.height, 0, 0, this.width, this.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    this.finish.draw(this.scene, this.width, this.height, NEAR, FAR, { hurt: look.hurt ?? 0, time });
  }

  /** A place on the floor of the room the weigher is in, as a point in the picture. */
  placeOf(x, z, y = 0.5) {
    const { room, matrices } = this.here;
    const pan = room.pans[room.pans.length > 1 && x > 0 ? 1 : 0];
    return onFloor(room, pan, matrices[pan.i], x, y, z).slice(0, 3);
  }

  /** Frees rooms the weigher has left far behind. */
  forget(world) {
    for (const name of [...this.meshes.byName.keys()]) {
      if (!name.startsWith('room/')) continue;
      const room = world.rooms[name.split('/')[1]];
      if (!room || room.floor < world.floor || room.floor > world.floor + 2) this.meshes.drop(name);
    }
  }
}
