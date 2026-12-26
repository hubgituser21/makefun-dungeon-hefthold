/** Draws the scene as the sun and the two nearest torches see it, so that everything standing throws a real shadow. */
import { program, target } from './gl-canvas.js';
import { ATTRIBUTES } from './instanced-meshes.js';
import { lookAt, multiply, orthographic, perspective } from './matrices.js';
import { SHADOW_FRAGMENT, SHADOW_VERTEX } from './stone-in-torchlight-shader.js';

const SUN_SIZE = 2048;
const LAMP_SIZE = 1024;
const NO_SHADOW = /^(chain|glow|flame|bridge-chain)/;
/** A torch does not stand in its own light. */
const OWN_LIGHT = /^lamp(-rod)?$/;

export class Shadows {
  constructor(gl) {
    this.gl = gl;
    this.pass = program(gl, SHADOW_VERTEX, SHADOW_FRAGMENT, ATTRIBUTES);
    this.sun = target(gl, SUN_SIZE, SUN_SIZE, { depth: true, compare: true });
    this.lamps = [0, 1].map(() => target(gl, LAMP_SIZE, LAMP_SIZE, { depth: true, compare: true }));
    this.sunSee = new Float32Array(16);
    this.lampSee = new Float32Array(32);
  }

  draw(meshes, sunDir, middle, torches, half = 17, casts = () => true) {
    const { gl } = this;
    this.casts = casts;
    gl.useProgram(this.pass.p);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.6, 3);
    const eye = [middle[0] + sunDir[0] * 40, middle[1] + sunDir[1] * 40, middle[2] + sunDir[2] * 40];
    this.sunSee = multiply(orthographic(half, 1, 90), lookAt(eye, middle));
    this.render(this.sun, this.sunSee, meshes, () => true);
    for (let k = 0; k < 2; k++) {
      const at = torches[k];
      if (!at) continue;
      const see = multiply(perspective(2.36, 1, 0.45, 26), lookAt([at.x, at.y, at.z], [at.x, at.y - 1, at.z], [0, 0, -1]));
      this.lampSee.set(see, k * 16);
      this.render(this.lamps[k], see, meshes, (name) => !OWN_LIGHT.test(name));
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  render(into, see, meshes, also) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.f);
    gl.viewport(0, 0, into.width, into.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.pass.at.uSee, false, see);
    meshes.draw((name) => !NO_SHADOW.test(name) && this.casts(name) && also(name));
  }
}
