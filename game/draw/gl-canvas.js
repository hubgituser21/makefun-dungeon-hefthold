/** Opens WebGL 2 on a canvas and makes the few objects the renderer needs: programs, targets, textures. */
export function openGl(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) throw new Error('This game needs WebGL 2.');
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('OES_texture_float_linear');
  return gl;
}

export function program(gl, vert, frag, attributes = {}) {
  const p = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\nprecision highp int;\n${source}`);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${gl.getShaderInfoLog(s)}\n${numbered(source)}`);
    gl.attachShader(p, s);
  }
  for (const [name, at] of Object.entries(attributes)) gl.bindAttribLocation(p, at, name);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let k = 0; k < n; k++) {
    const name = gl.getActiveUniform(p, k).name.replace(/\[0\]$/, '');
    at[name] = gl.getUniformLocation(p, name);
  }
  return { p, at };
}

const numbered = (source) => source.split('\n').map((l, k) => `${k + 1}: ${l}`).join('\n');

export function texture(gl, width, height, internal, format, type, filter, compare = false) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (compare) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  }
  return t;
}

/** A drawing target with one colour texture, a depth texture, or both. */
export function target(gl, width, height, { color = null, depth = false, compare = false, linear = true } = {}) {
  const f = gl.createFramebuffer();
  const out = { f, width, height, color: null, depth: null };
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  if (color) {
    out.color = texture(gl, width, height, color, color === gl.R8 ? gl.RED : gl.RGBA, color === gl.RGBA16F ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, linear ? gl.LINEAR : gl.NEAREST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out.color, 0);
  } else {
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
  }
  if (depth) {
    out.depth = texture(gl, width, height, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, compare ? gl.LINEAR : gl.NEAREST, compare);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, out.depth, 0);
  }
  return out;
}

/** A multisampled target that is resolved into a plain one after drawing. */
export function smoothTarget(gl, width, height, samples = 4) {
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  const n = Math.min(samples, gl.getParameter(gl.MAX_SAMPLES));
  const color = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, color);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, width, height);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
  const depth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, width, height);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  return { f, width, height, drop: () => { gl.deleteRenderbuffer(color); gl.deleteRenderbuffer(depth); gl.deleteFramebuffer(f); } };
}

export function dropTarget(gl, t) {
  if (!t) return;
  if (t.color) gl.deleteTexture(t.color);
  if (t.depth) gl.deleteTexture(t.depth);
  gl.deleteFramebuffer(t.f);
}

export function bindTexture(gl, unit, location, tex) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform1i(location, unit);
}
