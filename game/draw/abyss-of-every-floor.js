/** The abyss behind everything: mist in slow layers from the low colour of the floor to its high one, with shafts of light falling into it. */
import { program } from './gl-canvas.js';

const VERTEX = `out vec2 vAt; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vAt = p; gl_Position = vec4(p * 2.0 - 1.0, 0.9999, 1.0); }`;

const FRAGMENT = `
in vec2 vAt; out vec4 outColor;
uniform vec3 uMist; uniform vec3 uLow; uniform vec3 uHigh; uniform vec3 uShaft; uniform float uTime; uniform vec2 uShift; uniform float uAspect;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 x) { vec2 i = floor(x); vec2 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float cloud(vec2 p) { float v = 0.0; float a = 0.5; for (int k = 0; k < 5; k++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; } return v; }
void main() {
  vec2 p = vec2(vAt.x * uAspect, vAt.y);
  float far = cloud(p * 1.6 + uShift * 0.4 + vec2(uTime * 0.008, uTime * 0.004));
  float near = cloud(p * 3.4 + uShift + vec2(-uTime * 0.014, uTime * 0.01) + far);
  vec3 color = mix(uLow, uHigh, smoothstep(0.1, 1.05, vAt.y * 0.62 + far * 0.62));
  color = mix(color, uMist * 1.35, smoothstep(0.42, 0.8, near) * 0.5);
  float shaft = smoothstep(0.62, 0.95, noise(vec2(p.x * 2.3 - vAt.y * 1.1 + uShift.x * 0.3, 3.0 + uTime * 0.02))) * smoothstep(0.0, 1.0, vAt.y);
  color += uShaft * shaft;
  outColor = vec4(color, 1.0);
}`;

export class Abyss {
  constructor(gl) {
    this.gl = gl;
    this.pass = program(gl, VERTEX, FRAGMENT);
  }

  draw({ mist, low, high, shaft }, time, shiftX, shiftY, aspect) {
    const { gl } = this;
    gl.useProgram(this.pass.p);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.uniform3fv(this.pass.at.uMist, mist);
    gl.uniform3fv(this.pass.at.uLow, low);
    gl.uniform3fv(this.pass.at.uHigh, high);
    gl.uniform3fv(this.pass.at.uShaft, shaft);
    gl.uniform1f(this.pass.at.uTime, time);
    gl.uniform2f(this.pass.at.uShift, shiftX, shiftY);
    gl.uniform1f(this.pass.at.uAspect, aspect);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
  }
}
