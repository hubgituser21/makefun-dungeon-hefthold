/** Small helpers for colour and for luck that depends only on a place. */
const parts = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

export function mix(a, b, t) {
  const p = parts(a);
  const q = parts(b);
  return `#${p.map((v, k) => Math.round(v + (q[k] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join('')}`;
}

/** A colour as light: 0 to 1, linear. */
export const lightOf = (hex, strength = 1) => parts(hex).map((v) => ((v / 255) ** 2.2) * strength);

/** Always the same number from 0 to 1 for the same place. */
export function speck(i, j, k = 0) {
  let h = Math.imul(i * 374761393 + j * 668265263 + k * 2147483647, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
