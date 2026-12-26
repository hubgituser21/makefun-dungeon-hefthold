/** Sparks from struck brass, dust from landings, chips from chains, flames, spray, and glints on silver. */
const GRAVITY = 13;

export class Sparks {
  constructor() {
    this.list = [];
    this.luck = 1;
    this.lit = [];
  }

  chance() {
    this.luck = (this.luck * 16807) % 2147483647;
    return this.luck / 2147483647;
  }

  throwOut(at, count, colour, { speed = 4, size = 0.09, life = 0.5, up = 2, adds = true, weight = 1, grow = 0 } = {}) {
    for (let k = 0; k < count; k++) {
      const a = this.chance() * Math.PI * 2;
      const v = speed * (0.35 + this.chance() * 0.65);
      this.list.push({
        x: at[0], y: at[1], z: at[2], vx: Math.cos(a) * v, vy: up * (0.4 + this.chance()), vz: Math.sin(a) * v,
        t: 0, life: life * (0.6 + this.chance() * 0.6), size: size * (0.6 + this.chance() * 0.8), colour, adds, weight, grow,
      });
    }
    if (this.list.length > 900) this.list.splice(0, this.list.length - 900);
  }

  /** A tongue of flame over a burning cell; redrawn every frame, so it needs no memory. */
  flame(at, heat, time) {
    this.lit.push({ at, heat, time });
  }

  step(dt) {
    for (const s of this.list) {
      s.t += dt;
      s.vy -= GRAVITY * s.weight * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (!s.weight) {
        s.vx *= 1 - 3 * dt;
        s.vz *= 1 - 3 * dt;
      }
    }
    this.list = this.list.filter((s) => s.t < s.life);
  }

  draw(marks, right, up) {
    for (const s of this.list) {
      const left = 1 - s.t / s.life;
      const alpha = s.colour[3] * Math.min(1, left * 1.6);
      marks.puff([s.x, s.y, s.z], s.size * (1 + s.grow * (1 - left)), [s.colour[0], s.colour[1], s.colour[2], s.adds ? -alpha : alpha], right, up);
    }
    for (const f of this.lit) {
      for (let k = 0; k < 3; k++) {
        const t = (f.time * 1.6 + k * 0.33) % 1;
        const wob = Math.sin(f.time * 9 + k * 2.1) * 0.16;
        marks.puff([f.at[0] + wob, f.at[1] + 0.15 + t * 0.9, f.at[2] + wob * 0.6], 0.42 * (1 - t * 0.7), [2.8, 1 - t * 0.6, 0.16, -0.7 * (1 - t) * Math.min(1, f.heat * 1.4)], right, up);
      }
    }
    this.lit.length = 0;
  }

  /** Turns what happened in the room into sparks. `at` places a room point in the world. */
  hear(events, at) {
    for (const e of events) {
      if (e.x === undefined) continue;
      const p = at(e.x, e.z, 0.5);
      switch (e.t) {
        case 'hit': this.throwOut(at(e.x, e.z, 0.9), e.heavy ? 18 : 9, [3, 2, 0.8, 1], { speed: e.heavy ? 6 : 4, size: 0.1 }); break;
        case 'blow': if (e.stop >= 3 && e.onFloor) this.throwOut(p, 14, [0.8, 0.7, 0.52, 0.5], { speed: 4.5, size: 0.3, life: 0.6, up: 0.8, adds: false, weight: 0, grow: 1.2 }); break;
        case 'thud': this.throwOut(p, Math.min(26, 6 + e.kg * 0.4), [0.82, 0.74, 0.58, 0.55], { speed: 2 + e.kg * 0.05, size: 0.34, life: 0.7, up: 0.7, adds: false, weight: 0, grow: 1.4 }); break;
        case 'snap': this.throwOut(at(e.x, e.z, 1.4), 40, [3, 1.8, 0.6, 1], { speed: 7, up: 6, size: 0.12, life: 0.9 }); break;
        case 'clank': case 'gnaw': this.throwOut(at(e.x, e.z, 0.9), 7, [3, 1.9, 0.7, 1], { speed: 3, size: 0.07 }); break;
        case 'silver': this.throwOut(at(e.x, e.z, 0.6), 7, [2.6, 2.1, 0.8, 0.9], { speed: 1.4, up: 3, size: 0.08, weight: 0.6 }); break;
        case 'gear': case 'secret': case 'chest': case 'bought': this.throwOut(at(e.x, e.z, 0.7), 34, [2.4, 2.2, 1, 1], { speed: 3, up: 5, size: 0.1, life: 0.9 }); break;
        case 'heal': this.throwOut(at(e.x, e.z, 0.8), 16, [0.5, 2.2, 1, 0.8], { speed: 1.2, up: 3, size: 0.12, weight: 0 }); break;
        case 'hurt': this.throwOut(at(e.x, e.z, 1), 14, [2.2, 0.2, 0.1, 0.9], { speed: 4, size: 0.12 }); break;
        case 'dies': this.throwOut(at(e.x, e.z, 0.7), e.boss ? 90 : 18, [0.75, 0.68, 0.56, 0.6], { speed: e.boss ? 7 : 3, size: 0.4, up: 1.6, life: 0.9, adds: false, weight: 0, grow: 1.3 }); break;
        case 'burst': case 'splinter': this.throwOut(p, 22, [0.42, 0.24, 0.1, 0.95], { speed: 5, up: 5, size: 0.14, adds: false }); break;
        case 'crumble': case 'parapet': this.throwOut(p, 30, [0.8, 0.7, 0.52, 0.8], { speed: 4, up: 3, size: 0.26, adds: false, life: 0.8 }); break;
        case 'gust': case 'dash': this.throwOut(p, e.t === 'gust' ? 30 : 9, [0.9, 0.95, 0.9, 0.3], { speed: e.t === 'gust' ? 8 : 2.4, size: 0.32, up: 0.4, adds: false, weight: 0, grow: 1.5 }); break;
        case 'ring': this.throwOut(at(e.x, e.z, 0.3), 40, [2, 1.7, 0.8, 0.8], { speed: e.r * 2, size: 0.13, up: 0.4, weight: 0 }); break;
        case 'over': this.throwOut(p, 8, [0.85, 0.78, 0.6, 0.6], { speed: 2, size: 0.26, up: 1, adds: false, weight: 0.3, grow: 1 }); break;
        case 'splat': this.throwOut(p, 14, e.kind === 'water' ? [0.4, 1.4, 1.5, 0.8] : e.kind === 'ember' ? [3, 1.1, 0.2, 1] : [0.2, 0.12, 0.06, 0.9], { speed: 4, size: 0.12, adds: e.kind === 'ember' }); break;
        default:
      }
    }
  }
}
