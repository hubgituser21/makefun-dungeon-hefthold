/** Flat see-through shapes: drawn attacks, the reach of a swing, oil, water and fire, and every spark and puff of dust. */
import { program } from './gl-canvas.js';

const FLOATS = 9;
const VERTEX = `
in vec3 aPos; in vec4 aCol; in vec2 aUv; uniform mat4 uSee; out vec4 vCol; out vec2 vUv;
void main() { vCol = aCol; vUv = aUv; gl_Position = uSee * vec4(aPos, 1.0); }`;
const FRAGMENT = `
in vec4 vCol; in vec2 vUv; out vec4 outColor;
void main() {
  float a = abs(vCol.a);
  if (vUv.x > -5.0) { float r = length(vUv); a *= smoothstep(1.0, 0.25, r); }
  if (a < 0.004) discard;
  outColor = vec4(vCol.rgb * a, vCol.a < 0.0 ? 0.0 : a);
}`;

export class Marks {
  constructor(gl) {
    this.gl = gl;
    this.pass = program(gl, VERTEX, FRAGMENT, { aPos: 0, aCol: 1, aUv: 2 });
    this.vao = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    this.data = new Float32Array(FLOATS * 60000);
    this.n = 0;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    [[3, 0], [4, 12], [2, 28]].forEach(([size, off], k) => {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, size, gl.FLOAT, false, FLOATS * 4, off);
    });
    gl.bindVertexArray(null);
  }

  clear() {
    this.n = 0;
  }

  point(p, c, u = -9, v = -9) {
    if ((this.n + 1) * FLOATS > this.data.length) return;
    this.data.set([p[0], p[1], p[2], c[0], c[1], c[2], c[3], u, v], this.n * FLOATS);
    this.n++;
  }

  /** A triangle of one colour. Alpha below zero adds light instead of covering. */
  tri(a, b, c, colour, colourB = colour, colourC = colour) {
    this.point(a, colour);
    this.point(b, colourB);
    this.point(c, colourC);
  }

  /** A soft round spot between four corners. */
  spot(a, b, c, d, colour) {
    this.point(a, colour, -1, -1);
    this.point(b, colour, 1, -1);
    this.point(c, colour, 1, 1);
    this.point(a, colour, -1, -1);
    this.point(c, colour, 1, 1);
    this.point(d, colour, -1, 1);
  }

  /** A soft spot that faces the eye. */
  puff(at, size, colour, right, up) {
    const s = size;
    this.spot(
      [at[0] - right[0] * s - up[0] * s, at[1] - right[1] * s - up[1] * s, at[2] - right[2] * s - up[2] * s],
      [at[0] + right[0] * s - up[0] * s, at[1] + right[1] * s - up[1] * s, at[2] + right[2] * s - up[2] * s],
      [at[0] + right[0] * s + up[0] * s, at[1] + right[1] * s + up[1] * s, at[2] + right[2] * s + up[2] * s],
      [at[0] - right[0] * s + up[0] * s, at[1] - right[1] * s + up[1] * s, at[2] - right[2] * s + up[2] * s],
      colour,
    );
  }

  draw(see) {
    if (this.n === 0) return;
    const { gl } = this;
    gl.useProgram(this.pass.p);
    gl.uniformMatrix4fv(this.pass.at.uSee, false, see);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * FLOATS);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-2, -4);
    gl.drawArrays(gl.TRIANGLES, 0, this.n);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}
