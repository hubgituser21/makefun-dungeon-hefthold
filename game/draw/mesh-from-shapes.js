/** Builds every model in the game from simple solids: chamfered blocks, tubes, balls, rings and turned profiles. */
import { identity, multiply, placed, unit } from './matrices.js';

export const VERTEX_BYTES = 32;

export class Shapes {
  constructor() {
    this.count = 0;
    this.floats = new Float32Array(8 * 1536);
    this.bytes = new Uint8Array(this.floats.buffer);
    this.at = identity();
    this.look = new Uint8Array([255, 255, 255, 0, 0, 60, 0, 0]);
  }

  /** Sets the colour and surface of what comes next. metal, gloss, grain, glow and soft run from 0 to 1. */
  paint(hex, { metal = 0, gloss = 0.2, grain = 0, glow = 0, soft = 0 } = {}) {
    const n = parseInt(hex.slice(1), 16);
    this.look = new Uint8Array([n >> 16, (n >> 8) & 255, n & 255, glow * 255, metal * 255, gloss * 255, grain * 255, soft * 255]);
    return this;
  }

  /** Builds something moved, turned and scaled against the current place. */
  put(x, y, z, build, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const was = this.at;
    this.at = multiply(was, placed(x, y, z, rx, ry, rz, sx, sy, sz));
    build(this);
    this.at = was;
    return this;
  }

  corner(p, n) {
    if ((this.count + 1) * 8 > this.floats.length) this.grow();
    const m = this.at;
    const at = this.count * 8;
    const f = this.floats;
    f[at] = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
    f[at + 1] = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
    f[at + 2] = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14];
    const nx = m[0] * n[0] + m[4] * n[1] + m[8] * n[2];
    const ny = m[1] * n[0] + m[5] * n[1] + m[9] * n[2];
    const nz = m[2] * n[0] + m[6] * n[1] + m[10] * n[2];
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    f[at + 3] = nx / long;
    f[at + 4] = ny / long;
    f[at + 5] = nz / long;
    this.bytes.set(this.look, this.count * VERTEX_BYTES + 24);
    this.count++;
  }

  grow() {
    const more = new Float32Array(this.floats.length * 2);
    more.set(this.floats);
    this.floats = more;
    this.bytes = new Uint8Array(more.buffer);
  }

  face(a, b, c, n, nb = n, nc = n) {
    this.corner(a, n);
    this.corner(b, nb);
    this.corner(c, nc);
  }

  plate(a, b, c, d, n) {
    this.face(a, b, c, n);
    this.face(a, c, d, n);
  }

  /** A block around the origin with its edges cut off, so every edge catches light. */
  block(w, h, d, cut = Math.min(w, h, d) * 0.12) {
    const s = [w / 2, h / 2, d / 2];
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3;
      const c = (a + 2) % 3;
      for (const side of [-1, 1]) {
        const p = (u, v) => {
          const out = [0, 0, 0];
          out[a] = side * s[a];
          out[b] = u * (s[b] - cut);
          out[c] = v * (s[c] - cut);
          return out;
        };
        const n = [0, 0, 0];
        n[a] = side;
        if (side > 0) this.plate(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), n);
        else this.plate(p(-1, -1), p(-1, 1), p(1, 1), p(1, -1), n);
      }
      for (const sb of [-1, 1]) for (const sc of [-1, 1]) this.chamfer(s, cut, a, b, c, sb, sc);
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) this.tip(s, cut, x, y, z);
    return this;
  }

  chamfer(s, cut, a, b, c, sb, sc) {
    const p = (along, onB) => {
      const out = [0, 0, 0];
      out[a] = along * (s[a] - cut);
      out[b] = sb * (s[b] - (onB ? 0 : cut));
      out[c] = sc * (s[c] - (onB ? cut : 0));
      return out;
    };
    const n = [0, 0, 0];
    n[b] = sb;
    n[c] = sc;
    if (sb * sc > 0) this.plate(p(-1, true), p(1, true), p(1, false), p(-1, false), n);
    else this.plate(p(-1, true), p(-1, false), p(1, false), p(1, true), n);
  }

  tip(s, cut, x, y, z) {
    const a = [x * s[0], y * (s[1] - cut), z * (s[2] - cut)];
    const b = [x * (s[0] - cut), y * s[1], z * (s[2] - cut)];
    const c = [x * (s[0] - cut), y * (s[1] - cut), z * s[2]];
    if (x * y * z > 0) this.face(a, b, c, [x, y, z]);
    else this.face(a, c, b, [x, y, z]);
  }

  /** A turned profile: pairs of radius and height from bottom to top, swept around the y axis. */
  turned(profile, sides = 14, flat = false) {
    for (let k = 0; k < profile.length - 1; k++) {
      const [r0, y0] = profile[k];
      const [r1, y1] = profile[k + 1];
      const slope = unit([y1 - y0, r0 - r1, 0]);
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2;
        const a1 = ((i + 1) / sides) * Math.PI * 2;
        const am = flat ? (a0 + a1) / 2 : 0;
        const n0 = flat ? [Math.cos(am) * slope[0], slope[1], Math.sin(am) * slope[0]] : [Math.cos(a0) * slope[0], slope[1], Math.sin(a0) * slope[0]];
        const n1 = flat ? n0 : [Math.cos(a1) * slope[0], slope[1], Math.sin(a1) * slope[0]];
        const p00 = [Math.cos(a0) * r0, y0, Math.sin(a0) * r0];
        const p10 = [Math.cos(a1) * r0, y0, Math.sin(a1) * r0];
        const p01 = [Math.cos(a0) * r1, y1, Math.sin(a0) * r1];
        const p11 = [Math.cos(a1) * r1, y1, Math.sin(a1) * r1];
        if (r0 > 0) this.face(p00, p01, p10, n0, n0, n1);
        if (r1 > 0) this.face(p10, p01, p11, n1, n0, n1);
      }
    }
    return this;
  }

  /** An upright tube standing on the origin, closed at both ends. */
  tube(r0, r1, h, sides = 12, flat = false) {
    return this.turned([[0, 0], [r0, 0], [r1, h], [0, h]], sides, flat);
  }

  ball(rx, ry = rx, rz = rx, sides = 14) {
    const rows = Math.max(5, sides >> 1);
    const p = (i, j) => {
      const a = (i / sides) * Math.PI * 2;
      const b = (j / rows) * Math.PI - Math.PI / 2;
      return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
    };
    const at = (v) => [v[0] * rx, v[1] * ry, v[2] * rz];
    const normal = (v) => unit([v[0] / rx, v[1] / ry, v[2] / rz]);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < sides; i++) {
        const a = p(i, j);
        const b = p(i, j + 1);
        const c = p(i + 1, j + 1);
        const d = p(i + 1, j);
        if (j < rows - 1) this.face(at(a), at(b), at(c), normal(a), normal(b), normal(c));
        if (j > 0) this.face(at(a), at(c), at(d), normal(a), normal(c), normal(d));
      }
    }
    return this;
  }

  /** A ring lying flat around the y axis; `stretch` pulls it into a chain link along x. */
  ring(big, small, sides = 16, round = 8, stretch = 0) {
    const p = (i, j, r) => {
      const a = (i / sides) * Math.PI * 2;
      const b = (j / round) * Math.PI * 2;
      const pull = Math.cos(a) >= 0 ? stretch : -stretch;
      return [Math.cos(a) * (big + Math.cos(b) * r) + (r ? pull : 0), Math.sin(b) * r, Math.sin(a) * (big + Math.cos(b) * r)];
    };
    const normal = (i, j) => {
      const a = (i / sides) * Math.PI * 2;
      const b = (j / round) * Math.PI * 2;
      return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
    };
    for (let i = 0; i < sides; i++) {
      for (let j = 0; j < round; j++) {
        const a = p(i, j, small);
        const b = p(i, j + 1, small);
        const c = p(i + 1, j + 1, small);
        const d = p(i + 1, j, small);
        this.face(a, b, c, normal(i, j), normal(i, j + 1), normal(i + 1, j + 1));
        this.face(a, c, d, normal(i, j), normal(i + 1, j + 1), normal(i + 1, j));
      }
    }
    return this;
  }

  /** A flat sheet of cloth or blade with thickness, given its outline in x and y. */
  sheet(outline, thick) {
    const n = outline.length;
    for (let k = 1; k < n - 1; k++) {
      const [a, b, c] = [outline[0], outline[k], outline[k + 1]];
      this.face([...a, thick / 2], [...b, thick / 2], [...c, thick / 2], [0, 0, 1]);
      this.face([...a, -thick / 2], [...c, -thick / 2], [...b, -thick / 2], [0, 0, -1]);
    }
    for (let k = 0; k < n; k++) {
      const a = outline[k];
      const b = outline[(k + 1) % n];
      const out = unit([b[1] - a[1], a[0] - b[0], 0]);
      this.plate([...a, -thick / 2], [...b, -thick / 2], [...b, thick / 2], [...a, thick / 2], out);
    }
    return this;
  }

  /** The finished vertices, packed for the graphics card. */
  packed() {
    return { bytes: this.floats.subarray(0, this.count * 8), count: this.count };
  }
}

export const shape = (build) => {
  const s = new Shapes();
  build(s);
  return s;
};
