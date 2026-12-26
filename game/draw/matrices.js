/** The matrix arithmetic of the picture: 4 by 4, column first, right handed, y up. */
export const identity = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export function multiply(a, b, out = new Float32Array(16)) {
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4];
    const b1 = b[c * 4 + 1];
    const b2 = b[c * 4 + 2];
    const b3 = b[c * 4 + 3];
    for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b0 + a[r + 4] * b1 + a[r + 8] * b2 + a[r + 12] * b3;
  }
  return out;
}

/** Move, turn (z, then x, then y) and scale, in one matrix. */
export function placed(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const cx = Math.cos(rx);
  const s1 = Math.sin(rx);
  const cy = Math.cos(ry);
  const s2 = Math.sin(ry);
  const cz = Math.cos(rz);
  const s3 = Math.sin(rz);
  return new Float32Array([
    (cy * cz + s2 * s1 * s3) * sx, cx * s3 * sx, (-s2 * cz + cy * s1 * s3) * sx, 0,
    (-cy * s3 + s2 * s1 * cz) * sy, cx * cz * sy, (s2 * s3 + cy * s1 * cz) * sy, 0,
    s2 * cx * sz, -s1 * sz, cy * cx * sz, 0,
    x, y, z, 1,
  ]);
}

export function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
}

export function orthographic(half, near, far) {
  return new Float32Array([1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);
}

export function lookAt(eye, to, up = [0, 1, 0]) {
  const z = unit([eye[0] - to[0], eye[1] - to[1], eye[2] - to[2]]);
  const x = unit(cross(up, z));
  const y = cross(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
    -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]), -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]), -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]), 1,
  ]);
}

export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => {
  const n = Math.hypot(...v) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
};

export const transform = (m, x, y, z, w = 1) => [
  m[0] * x + m[4] * y + m[8] * z + m[12] * w,
  m[1] * x + m[5] * y + m[9] * z + m[13] * w,
  m[2] * x + m[6] * y + m[10] * z + m[14] * w,
  m[3] * x + m[7] * y + m[11] * z + m[15] * w,
];

export function inverse(m) {
  const out = new Float32Array(16);
  const a = [...m];
  const b = [...identity()];
  for (let c = 0; c < 4; c++) {
    let pivot = c;
    for (let r = c + 1; r < 4; r++) if (Math.abs(a[c * 4 + r]) > Math.abs(a[c * 4 + pivot])) pivot = r;
    for (let k = 0; k < 4; k++) {
      [a[k * 4 + c], a[k * 4 + pivot]] = [a[k * 4 + pivot], a[k * 4 + c]];
      [b[k * 4 + c], b[k * 4 + pivot]] = [b[k * 4 + pivot], b[k * 4 + c]];
    }
    const d = a[c * 4 + c] || 1e-9;
    for (let k = 0; k < 4; k++) {
      a[k * 4 + c] /= d;
      b[k * 4 + c] /= d;
    }
    for (let r = 0; r < 4; r++) {
      if (r === c) continue;
      const f = a[c * 4 + r];
      for (let k = 0; k < 4; k++) {
        a[k * 4 + r] -= f * a[k * 4 + c];
        b[k * 4 + r] -= f * b[k * 4 + c];
      }
    }
  }
  out.set(b);
  return out;
}
