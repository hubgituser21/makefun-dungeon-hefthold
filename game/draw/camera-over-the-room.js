/** The eye above the dungeon. It looks down at a slant, follows the weigher, and never leans with the floor. */
import { inverse, lookAt, multiply, perspective, transform } from './matrices.js';
import { floorLevel, panMatrix } from './where-things-stand.js';

export const NEAR = 1;
export const FAR = 140;

export class Camera {
  constructor() {
    this.at = [0, 0, 0];
    this.yaw = 0.3;
    this.pitch = 0.92;
    this.far = 25;
    this.fov = 0.56;
    this.shake = 0;
    this.eye = [0, 10, 10];
    this.see = new Float32Array(16);
    this.back = new Float32Array(16);
  }

  /** Moves toward a spot between the weigher and the middle of the room. `hurry` of 1 goes there at once. */
  follow(room, p, dt, hurry = 0) {
    const pan = room.pans[p.pan];
    const want = [
      room.ox + p.x * 0.62 + pan.cx * 0.1,
      floorLevel(room.floor) + pan.lift * 0.5 + (p.fall ? Math.max(-14, p.y) * 0.8 : 0) + 0.4,
      room.oz + p.z * 0.6 + 0.4,
    ];
    const ease = hurry || 1 - Math.exp(-dt * 5);
    for (let k = 0; k < 3; k++) this.at[k] += (want[k] - this.at[k]) * ease;
    this.shake = Math.max(0, this.shake - dt * 2.6);
  }

  aim(aspect, time = 0) {
    const wide = aspect < 1.5 ? 1.5 / aspect : 1;
    const far = this.far * wide;
    const j = this.shake * this.shake * 0.35;
    const at = [this.at[0] + Math.sin(time * 71) * j, this.at[1] + Math.sin(time * 83 + 1) * j, this.at[2]];
    this.eye = [
      at[0] + Math.sin(this.yaw) * Math.cos(this.pitch) * far,
      at[1] + Math.sin(this.pitch) * far,
      at[2] + Math.cos(this.yaw) * Math.cos(this.pitch) * far,
    ];
    this.see = multiply(perspective(this.fov, aspect, NEAR, FAR), lookAt(this.eye, at));
    this.back = inverse(this.see);
  }

  /** The picture's own right and up, for sparks that face the eye. */
  axes() {
    const m = this.see;
    const tidy = (x, y, z) => { const n = Math.hypot(x, y, z) || 1; return [x / n, y / n, z / n]; };
    return { right: tidy(m[0], m[4], m[8]), up: tidy(m[1], m[5], m[9]) };
  }

  /** Where the pointer touches the leaning floor, in room coordinates. nx and ny run from -1 to 1, y up. */
  pointOnFloor(room, p, nx, ny) {
    const near = transform(this.back, nx, ny, -1);
    const far = transform(this.back, nx, ny, 1);
    const a = near.slice(0, 3).map((v) => v / near[3]);
    const b = far.slice(0, 3).map((v) => v / far[3]);
    const pan = room.pans[p.pan];
    const into = inverse(panMatrix(room, pan));
    const la = transform(into, ...a);
    const lb = transform(into, ...b);
    const t = la[1] / (la[1] - lb[1] || 1e-6);
    return { x: la[0] + (lb[0] - la[0]) * t + pan.cx, z: la[2] + (lb[2] - la[2]) * t + pan.cz };
  }

  /** Where a place in the world shows on screen, in pixels. */
  onScreen(x, y, z, width, height) {
    const c = transform(this.see, x, y, z);
    return { x: ((c[0] / c[3]) * 0.5 + 0.5) * width, y: (0.5 - (c[1] / c[3]) * 0.5) * height, shown: c[3] > 0 };
  }
}
