/** Poses the weigher: stride, brace, dash, and the steelyard sweeping its wedge with the bob where the wheel has set it. */
import { LANDS_AT, STOPS } from '../feel/hits-land-where-aimed.js';
import { multiply, placed } from './matrices.js';

const ease = (t) => t * t * (3 - 2 * t);

/** Where the bob sits along the beam for each stop: far out at the tip, close in at the root. */
export const bobAt = (stop) => 2.3 - stop * 0.42;

/** How far the beam has turned, from drawn back through the blow to rest, in radians around the weigher. */
function sweep(p) {
  const s = p.swing;
  if (!s) return { turn: 0.55, raise: 0.5, heavy: 0 };
  const half = STOPS[s.stop].half + 0.35;
  const t = s.t / s.time;
  const heavy = s.stop >= 3 ? 1 : 0;
  const back = heavy ? 0.9 : 0.4;
  if (t < LANDS_AT) {
    const k = ease(t / LANDS_AT);
    return { turn: s.side * (half + back * Math.sin(k * Math.PI) * 0.4) * (1 - 2 * k * k * k), raise: heavy * (1 - k) * 1.5 + 0.12, heavy };
  }
  const k = ease((t - LANDS_AT) / (1 - LANDS_AT));
  return { turn: -s.side * half * (1 - k) + 0.55 * k, raise: 0.12 + k * 0.38, heavy };
}

export function drawWeigher(meshes, p, base, time) {
  const pace = Math.hypot(p.wx, p.wz);
  p.stride = (p.stride ?? 0) + pace * 0.036;
  const s = Math.sin(p.stride * 3.6);
  const go = Math.min(1, pace / 3);
  const low = p.braced ? 0.16 : 0;
  const dash = p.dashing > 0 ? 1 : 0;
  const slip = p.fall ? 1 : Math.min(1, p.sliding ?? 0) * (p.braced ? 0.2 : 1);
  const flash = Math.max(0, p.flash ?? 0);
  const { turn, raise, heavy } = sweep(p);
  const body = multiply(base, placed(0, 0.42 - low + Math.abs(s) * 0.05 * go, 0, 0.1 * go + dash * 0.5 - slip * 0.35, turn * 0.35, s * 0.04 * go));
  meshes.put('weigher-coat', body, 1, 1, 1, flash);
  meshes.put('weigher-head', multiply(body, placed(0, 1.16, 0.02, -0.06 - dash * 0.3 + slip * 0.2, -turn * 0.3, Math.sin(time * 2) * 0.02)), 1, 1, 1, flash);
  meshes.put('weigher-leg', multiply(base, placed(-0.15, 0.48 - low * 0.6, 0, s * 0.85 * go + slip * Math.sin(time * 18) * 0.6, 0, p.braced ? -0.38 : 0)), 1, 1, 1, flash);
  meshes.put('weigher-leg', multiply(base, placed(0.15, 0.48 - low * 0.6, 0, -s * 0.85 * go - slip * Math.sin(time * 18) * 0.6, 0, p.braced ? 0.38 : 0)), 1, 1, 1, flash);
  const beam = multiply(base, multiply(placed(0, 1.02 - low, 0, 0, turn, 0), placed(0.18, 0, 0.3, -raise * 0.7 + (heavy ? 0.1 : 0.05), 0, 0)));
  if (!p.hoist) {
    meshes.put('steelyard', beam, 1, 1, 1, flash);
    meshes.put('steelyard-bob', multiply(beam, placed(0, -0.1, bobAt(p.swing?.stop ?? p.stop), raise * 0.7, 0, p.swing ? Math.sin(p.swing.t * 20) * 0.2 : 0)), 1, 1, 1, flash);
  }
  const lift = p.hoist ? -2.7 : -1.25 - raise * 0.5;
  meshes.put('weigher-arm', multiply(body, placed(-0.3, 1.02, 0.05, lift, turn * 0.6 + 0.35, 0)), 1, 1, 1, flash);
  meshes.put('weigher-arm', multiply(body, placed(0.3, 1.02, 0.05, lift, turn * 0.6 - 0.15, 0)), 1, 1, 1, flash);
}
