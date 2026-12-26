/** Keeps every mesh on the graphics card and draws all copies of one with a single call. */
import { VERTEX_BYTES } from './mesh-from-shapes.js';

const FLOATS = 20;
export const ATTRIBUTES = { aPos: 0, aNor: 1, aCol: 2, aMat: 3, iM0: 4, iM1: 5, iM2: 6, iM3: 7, iTint: 8 };

export class Meshes {
  constructor(gl) {
    this.gl = gl;
    this.byName = new Map();
    this.copies = gl.createBuffer();
    this.room = 0;
    this.data = new Float32Array(FLOATS * 4096);
  }

  has(name) {
    return this.byName.has(name);
  }

  add(name, shapes) {
    const { gl } = this;
    const { bytes, count } = shapes.packed();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, VERTEX_BYTES, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, VERTEX_BYTES, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, VERTEX_BYTES, 24);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, VERTEX_BYTES, 28);
    this.byName.set(name, { vao, buffer, count, list: [], box: boxOf(bytes) });
  }

  drop(name) {
    const mesh = this.byName.get(name);
    if (!mesh) return;
    this.gl.deleteBuffer(mesh.buffer);
    this.gl.deleteVertexArray(mesh.vao);
    this.byName.delete(name);
  }

  clear() {
    for (const mesh of this.byName.values()) mesh.list.length = 0;
  }

  /** Queues one copy. Tint multiplies the colour; `flash` whitens it, below zero it lets the copy fade out. */
  put(name, matrix, r = 1, g = 1, b = 1, flash = 0) {
    const mesh = this.byName.get(name);
    if (!mesh) throw new Error(`no mesh called ${name}`);
    mesh.list.push(matrix, r, g, b, flash);
  }

  /** Sends this frame's copies to the card once; every pass draws from the same buffer. */
  upload() {
    const { gl } = this;
    let n = 0;
    for (const mesh of this.byName.values()) n += mesh.list.length / 5;
    if (n * FLOATS > this.data.length) this.data = new Float32Array(n * FLOATS * 2);
    let at = 0;
    for (const mesh of this.byName.values()) {
      mesh.first = at;
      mesh.copies = mesh.list.length / 5;
      for (let k = 0; k < mesh.list.length; k += 5) {
        this.data.set(mesh.list[k], at * FLOATS);
        this.data[at * FLOATS + 16] = mesh.list[k + 1];
        this.data[at * FLOATS + 17] = mesh.list[k + 2];
        this.data[at * FLOATS + 18] = mesh.list[k + 3];
        this.data[at * FLOATS + 19] = mesh.list[k + 4];
        at++;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.copies);
    if (at > this.room) {
      this.room = at * 2;
      gl.bufferData(gl.ARRAY_BUFFER, this.room * FLOATS * 4, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, at * FLOATS);
  }

  draw(filter = null) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.copies);
    for (const [name, mesh] of this.byName) {
      if (!mesh.copies || (filter && !filter(name, mesh))) continue;
      gl.bindVertexArray(mesh.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.copies);
      for (let k = 0; k < 5; k++) {
        gl.enableVertexAttribArray(4 + k);
        gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, FLOATS * 4, mesh.first * FLOATS * 4 + k * 16);
        gl.vertexAttribDivisor(4 + k, 1);
      }
      gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.count, mesh.copies);
    }
    gl.bindVertexArray(null);
  }
}

/** The smallest and largest corner of a mesh. */
function boxOf(floats) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let v = 0; v < floats.length; v += VERTEX_BYTES / 4) {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], floats[v + k]);
      hi[k] = Math.max(hi[k], floats[v + k]);
    }
  }
  return [lo, hi];
}
