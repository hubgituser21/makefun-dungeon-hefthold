/** Moves a creature's joints from what it is doing: its stride, its wind-up, its slide down the slope, its fall. */
import { multiply, placed } from './matrices.js';

const ANGRY_TINT = [1.22, 0.78, 0.7];

/** Where in its stride and strike a monster is. */
export function poseOf(b, time) {
  const pace = Math.hypot(b.wx, b.wz);
  b.stride = (b.stride ?? 0) + pace * 0.055;
  const windup = b.tele ? Math.min(1, b.tele.t / b.tele.time) : 0;
  const strike = b.struck > 0 ? b.struck / 0.25 : 0;
  return {
    phase: b.stride * 3.4, pace: Math.min(1, pace / 2), windup, strike, time: time + (b.turn ?? 0),
    slide: b.fall ? 1 : Math.min(1, b.sliding ?? 0), roll: b.spin ?? 0, stun: b.stun > 0 ? 1 : 0, dead: b.kind === 'corpse',
  };
}

/** The turn of one joint in one pose: rx, ry, rz and a small lift. */
function jointTurn(joint, q) {
  const s = Math.sin(q.phase);
  const flail = q.slide * Math.sin(q.time * 17);
  switch (joint) {
    case 'legA': return [s * 0.8 * q.pace + flail * 0.5, 0, 0, 0];
    case 'legB': return [-s * 0.8 * q.pace - flail * 0.5, 0, 0, 0];
    case 'armA': return [-s * 0.5 * q.pace - q.windup * 2.3 + q.strike * 0.9 - q.slide * 1.9, 0, -q.slide * (0.6 + flail * 0.4), 0];
    case 'armB': return [s * 0.5 * q.pace - q.windup * 2.3 + q.strike * 0.9 - q.slide * 1.9, 0, q.slide * (0.6 - flail * 0.4), 0];
    case 'wingA': return [0, 0, -0.3 - Math.sin(q.time * 9) * 0.5 - q.slide * 0.8, 0];
    case 'wingB': return [0, 0, 0.3 + Math.sin(q.time * 9) * 0.5 + q.slide * 0.8, 0];
    case 'head': return [q.windup * -0.35 + q.strike * 0.4, Math.sin(q.time * 1.7) * 0.16 + q.stun * Math.sin(q.time * 14) * 0.4, 0, Math.abs(s) * 0.035 * q.pace];
    case 'tail': return [-Math.PI / 2 - 0.25, Math.sin(q.time * 4.1) * 0.35, 0, 0];
    case 'spin': return [0, q.time * 1.6, 0, 0];
    case 'roll': return [q.roll, 0, 0, 0];
    case 'sway': return [0.08 + Math.sin(q.time * 2.2) * 0.1 - q.windup * 0.4, 0, Math.sin(q.time * 1.7) * 0.12, Math.sin(q.time * 2.9) * 0.1];
    case 'body': return [q.windup * -0.16 + q.strike * 0.22 - q.slide * 0.25, 0, s * 0.04 * q.pace, Math.abs(s) * 0.05 * q.pace + Math.sin(q.time * 2.4) * 0.012];
    default: return [0, 0, 0, 0];
  }
}

/** Queues every part of a creature. `base` stands it on the floor; a dead one lies on its side. */
export function drawCreature(meshes, type, parts, base, b, pose) {
  const swell = b.swell ?? 1;
  const squash = pose.windup > 0 ? 1 - pose.windup * 0.07 : 1 + pose.strike * 0.08;
  const lie = pose.dead ? placed(0, b.r * 0.55, 0, 0, 0, 1.45, swell) : placed(0, 0, 0, 0, 0, 0, swell * (2 - squash), swell * squash, swell * (2 - squash));
  const body = multiply(base, lie);
  const tint = pose.dead ? [0.55, 0.55, 0.58] : b.angry ? ANGRY_TINT : [1, 1, 1];
  parts.forEach((part, k) => {
    const [rx, ry, rz, up] = pose.dead ? [0.3 * ((k % 3) - 1), 0, 0, 0] : jointTurn(part.joint, pose);
    meshes.put(`${type}/${k}`, multiply(body, placed(part.at[0], part.at[1] + up, part.at[2], rx, ry, rz)), ...tint, Math.max(0, b.flash ?? 0));
  });
}
