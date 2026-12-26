/** Swings each pan of a room toward the tilt its weights ask for, and lifts or sinks twin pans on their beam. */
import { beamLift, heightAt, tiltFromWeights } from '../rules/every-coin-tips-the-room.js';

const SWING = 3.1;
const DAMPING = 0.62;
/** Degrees a room leans for each unit of wind. */
const WIND_LEAN = 1.3;

export function swayRoom(room, dt) {
  const hold = room.hold * (room.keel ?? 1);
  for (const pan of room.pans) {
    const rest = tiltFromWeights(pan, room.chains, room.bodies, hold);
    pan.kg = rest.kg;
    pan.restX = rest.x + room.leanX + room.windX * room.gust * WIND_LEAN;
    pan.restZ = rest.z + room.leanZ + room.windZ * room.gust * WIND_LEAN;
    pan.vx += (SWING * SWING * (pan.restX - pan.tx) - 2 * DAMPING * SWING * pan.vx) * dt;
    pan.vz += (SWING * SWING * (pan.restZ - pan.tz) - 2 * DAMPING * SWING * pan.vz) * dt;
    pan.tx += pan.vx * dt;
    pan.tz += pan.vz * dt;
  }
  if (room.pans.length === 2) balanceBeam(room, dt);
}

function balanceBeam(room, dt) {
  const [a, b] = room.pans;
  const want = beamLift(a.kg, b.kg);
  a.vl += (4 * (want - a.lift) - 3 * a.vl) * dt;
  a.lift += a.vl * dt;
  b.lift = -a.lift;
}

/** Puts a room at rest at once, as it hangs when nobody is there to see it sway. */
export function settleRoom(room) {
  for (const pan of room.pans) {
    const rest = tiltFromWeights(pan, room.chains, room.bodies, room.hold);
    Object.assign(pan, { kg: rest.kg, tx: rest.x + room.leanX, tz: rest.z + room.leanZ, vx: 0, vz: 0, vl: 0 });
    pan.restX = pan.tx;
    pan.restZ = pan.tz;
  }
  if (room.pans.length === 2) {
    const want = beamLift(room.pans[0].kg, room.pans[1].kg);
    room.pans[0].lift = want;
    room.pans[1].lift = -want;
  }
}

/** Whether the two sides of a beam room are close enough in height to step across at a point. */
export const pansMeet = (room, z) => Math.abs(heightAt(room.pans[0], -0.5, z) - heightAt(room.pans[1], 0.5, z)) < 1.1;
