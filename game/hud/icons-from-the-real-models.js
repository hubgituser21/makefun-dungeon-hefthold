/** Draws each piece of gear once with the game's own meshes and light, and keeps it as a small picture for the pack. */
import { program, target } from '../draw/gl-canvas.js';
import { ATTRIBUTES } from '../draw/instanced-meshes.js';
import { lookAt, multiply, orthographic, placed } from '../draw/matrices.js';

const SIZE = 192;
const VERTEX = `
in vec3 aPos; in vec3 aNor; in vec4 aCol; in vec4 aMat; in vec4 iM0; in vec4 iM1; in vec4 iM2; in vec4 iM3; in vec4 iTint;
uniform mat4 uSee; out vec3 vNor; out vec4 vCol; out vec4 vMat;
void main() { mat4 m = mat4(iM0, iM1, iM2, iM3); vNor = mat3(m) * aNor; vCol = aCol * vec4(iTint.rgb, 1.0); vMat = aMat; gl_Position = uSee * m * vec4(aPos, 1.0); }`;
const FRAGMENT = `
in vec3 vNor; in vec4 vCol; in vec4 vMat; out vec4 outColor;
void main() {
  vec3 n = normalize(vNor); vec3 base = pow(vCol.rgb, vec3(2.2));
  float key = max(0.0, dot(n, normalize(vec3(-0.5, 0.8, 0.6)))); float fill = n.y * 0.25 + 0.45;
  float shine = pow(max(0.0, dot(n, normalize(vec3(-0.25, 0.75, 0.8)))), 24.0) * (0.25 + vMat.x);
  vec3 c = base * (key * 1.5 + fill) + shine * (base + 0.3); c = mix(c, base * 1.8, vCol.a);
  outColor = vec4(pow(c / (c + 0.55) * 1.35, vec3(1.0 / 2.2)), 1.0);
}`;

export class Icons {
  constructor(picture) {
    this.picture = picture;
    this.pass = program(picture.gl, VERTEX, FRAGMENT, ATTRIBUTES);
    this.sheet = target(picture.gl, SIZE, SIZE, { color: picture.gl.RGBA8, depth: true });
    this.done = new Map();
  }

  /** The icon of one mesh as a data address. */
  of(name) {
    const known = this.done.get(name);
    if (known) return known;
    const { gl, meshes } = this.picture;
    const [middle, half] = this.measure(name);
    meshes.clear();
    meshes.put(name, placed(0, 0, 0, 0, 0.5, 0));
    meshes.upload();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sheet.f);
    gl.viewport(0, 0, SIZE, SIZE);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.pass.p);
    const eye = [middle[0] + 1.5, middle[1] + 3.6, middle[2] + 6];
    gl.uniformMatrix4fv(this.pass.at.uSee, false, multiply(orthographic(half, 0.1, 20), lookAt(eye, middle)));
    meshes.draw();
    const bytes = new Uint8ClampedArray(SIZE * SIZE * 4);
    gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    meshes.clear();
    const url = this.upright(bytes);
    this.done.set(name, url);
    return url;
  }

  measure(name) {
    const box = this.picture.meshes.byName.get(name).box;
    const middle = [0, 1, 2].map((k) => (box[0][k] + box[1][k]) / 2);
    const half = Math.max(0.16, Math.hypot(...[0, 1, 2].map((k) => box[1][k] - box[0][k])) * 0.44);
    return [[middle[0] * 0.88 + middle[2] * 0.48, middle[1], middle[2] * 0.88 - middle[0] * 0.48], half];
  }

  upright(bytes) {
    const from = document.createElement('canvas');
    from.width = SIZE;
    from.height = SIZE;
    from.getContext('2d').putImageData(new ImageData(bytes, SIZE, SIZE), 0, 0);
    const to = document.createElement('canvas');
    to.width = SIZE / 2;
    to.height = SIZE / 2;
    const pen = to.getContext('2d');
    pen.translate(0, SIZE / 2);
    pen.scale(1, -1);
    pen.drawImage(from, 0, 0, SIZE / 2, SIZE / 2);
    return to.toDataURL();
  }
}
