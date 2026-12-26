/** The last look of the picture: soft corners of shade, a thin ink line around things, glow from coals, and the final colours. */
import { bindTexture, dropTarget, program, target } from './gl-canvas.js';

const VERTEX = `out vec2 vAt; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vAt = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const DEPTH = `
uniform vec2 uRange;
float away(float d) { float z = d * 2.0 - 1.0; return 2.0 * uRange.x * uRange.y / (uRange.y + uRange.x - z * (uRange.y - uRange.x)); }`;

const SHADE = `
in vec2 vAt; out vec4 outColor; uniform sampler2D uDepth; uniform vec2 uPixel; uniform float uSpread; ${DEPTH}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float here = away(texture(uDepth, vAt).r);
  if (here > uRange.y * 0.95) { outColor = vec4(1.0); return; }
  float turn = hash(gl_FragCoord.xy) * 6.283; float dark = 0.0;
  float dx = away(texture(uDepth, vAt + vec2(uPixel.x, 0.0)).r) - away(texture(uDepth, vAt - vec2(uPixel.x, 0.0)).r);
  float dy = away(texture(uDepth, vAt + vec2(0.0, uPixel.y)).r) - away(texture(uDepth, vAt - vec2(0.0, uPixel.y)).r);
  for (int k = 0; k < 14; k++) {
    float a = turn + float(k) * 2.39996; float r = (float(k) + 0.6) / 14.0;
    vec2 off = vec2(cos(a), sin(a)) * r * uSpread / here;
    vec2 steps = off / uPixel;
    float flatDepth = here + clamp(dx, -0.4, 0.4) * 0.5 * steps.x + clamp(dy, -0.4, 0.4) * 0.5 * steps.y;
    float there = away(texture(uDepth, vAt + off).r);
    float gap = flatDepth - there;
    dark += smoothstep(0.05, 0.35, gap) * smoothstep(2.4, 0.5, gap);
  }
  outColor = vec4(vec3(1.0 - dark / 14.0 * 1.25), 1.0);
}`;

const SOFTEN = `
in vec2 vAt; out vec4 outColor; uniform sampler2D uFrom; uniform vec2 uStep;
void main() { vec4 c = vec4(0.0); float n = 0.0;
  for (int k = -4; k <= 4; k++) { float w = exp(-float(k * k) * 0.12); c += texture(uFrom, vAt + uStep * float(k)) * w; n += w; }
  outColor = c / n; }`;

const BRIGHT = `
in vec2 vAt; out vec4 outColor; uniform sampler2D uFrom;
void main() { vec3 c = min(texture(uFrom, vAt).rgb, vec3(6.0)); float v = max(c.r, max(c.g, c.b)); outColor = vec4(c * smoothstep(1.05, 2.1, v), 1.0); }`;

const FINISH = `
in vec2 vAt; out vec4 outColor;
uniform sampler2D uColor; uniform sampler2D uDepth; uniform sampler2D uShade; uniform sampler2D uGlowA; uniform sampler2D uGlowB;
uniform vec2 uPixel; uniform float uInk; uniform float uHurt; uniform float uTime; ${DEPTH}
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float edge(vec2 o) { float a = away(texture(uDepth, vAt + o).r); float b = away(texture(uDepth, vAt - o).r); return a + b; }
void main() {
  vec3 color = texture(uColor, vAt).rgb;
  float here = away(texture(uDepth, vAt).r);
  color *= mix(1.0, texture(uShade, vAt).r, 0.85);
  float bend = max(abs(edge(vec2(uPixel.x, 0.0)) - 2.0 * here), abs(edge(vec2(0.0, uPixel.y)) - 2.0 * here));
  float ink = smoothstep(0.28, 0.95, bend) * uInk * smoothstep(58.0, 30.0, here);
  color = mix(color, color * vec3(0.24, 0.17, 0.15), ink);
  color += texture(uGlowA, vAt).rgb * 0.22 + texture(uGlowB, vAt).rgb * 0.2;
  vec2 m = vAt - 0.5;
  color *= 1.0 - dot(m, m) * 0.42;
  color = film(color * 0.92);
  float grey = dot(color, vec3(0.3, 0.59, 0.11));
  color = mix(vec3(grey), color, 1.14);
  color = mix(color, vec3(0.72, 0.06, 0.03), uHurt * 0.7 * smoothstep(0.2, 0.75, dot(m, m) * 1.6));
  outColor = vec4(pow(max(color, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

export class Finish {
  constructor(gl) {
    this.gl = gl;
    this.shade = program(gl, VERTEX, SHADE);
    this.soften = program(gl, VERTEX, SOFTEN);
    this.bright = program(gl, VERTEX, BRIGHT);
    this.finish = program(gl, VERTEX, FINISH);
    this.parts = [];
  }

  size(width, height) {
    const { gl } = this;
    for (const t of this.parts) dropTarget(gl, t);
    const half = (n, by) => Math.max(2, Math.floor(n / by));
    this.shadeA = target(gl, half(width, 2), half(height, 2), { color: gl.RGBA8 });
    this.shadeB = target(gl, half(width, 2), half(height, 2), { color: gl.RGBA8 });
    this.glowA = target(gl, half(width, 4), half(height, 4), { color: gl.RGBA16F });
    this.glowA2 = target(gl, half(width, 4), half(height, 4), { color: gl.RGBA16F });
    this.glowB = target(gl, half(width, 16), half(height, 16), { color: gl.RGBA16F });
    this.glowB2 = target(gl, half(width, 16), half(height, 16), { color: gl.RGBA16F });
    this.parts = [this.shadeA, this.shadeB, this.glowA, this.glowA2, this.glowB, this.glowB2];
  }

  run(pass, into, width, height, set) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, into ? into.f : null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(pass.p);
    set(pass.at);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  blur(from, spare, stepScale = 1) {
    const { gl } = this;
    this.run(this.soften, spare, spare.width, spare.height, (at) => {
      bindTexture(gl, 0, at.uFrom, from.color);
      gl.uniform2f(at.uStep, stepScale / from.width, 0);
    });
    this.run(this.soften, from, from.width, from.height, (at) => {
      bindTexture(gl, 0, at.uFrom, spare.color);
      gl.uniform2f(at.uStep, 0, stepScale / from.height);
    });
  }

  draw(scene, width, height, near, far, { ink = 0.75, hurt = 0, time = 0, spread = 0.85 } = {}) {
    const { gl } = this;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.run(this.shade, this.shadeA, this.shadeA.width, this.shadeA.height, (at) => {
      bindTexture(gl, 0, at.uDepth, scene.depth);
      gl.uniform2f(at.uPixel, 1 / width, 1 / height);
      gl.uniform2f(at.uRange, near, far);
      gl.uniform1f(at.uSpread, spread);
    });
    this.blur(this.shadeA, this.shadeB, 0.8);
    this.run(this.bright, this.glowA, this.glowA.width, this.glowA.height, (at) => bindTexture(gl, 0, at.uFrom, scene.color));
    this.blur(this.glowA, this.glowA2, 1.2);
    this.run(this.soften, this.glowB, this.glowB.width, this.glowB.height, (at) => {
      bindTexture(gl, 0, at.uFrom, this.glowA.color);
      gl.uniform2f(at.uStep, 1 / this.glowA.width, 1 / this.glowA.height);
    });
    this.blur(this.glowB, this.glowB2, 1.3);
    this.run(this.finish, null, width, height, (at) => {
      bindTexture(gl, 0, at.uColor, scene.color);
      bindTexture(gl, 1, at.uDepth, scene.depth);
      bindTexture(gl, 2, at.uShade, this.shadeA.color);
      bindTexture(gl, 3, at.uGlowA, this.glowA.color);
      bindTexture(gl, 4, at.uGlowB, this.glowB.color);
      gl.uniform2f(at.uPixel, 1 / width, 1 / height);
      gl.uniform2f(at.uRange, near, far);
      gl.uniform1f(at.uInk, ink);
      gl.uniform1f(at.uHurt, hurt);
      gl.uniform1f(at.uTime, time);
    });
  }
}
