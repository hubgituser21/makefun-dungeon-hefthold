/**
 * WHAT FALLS WAITS BELOW.
 * Nothing that slides off an edge is lost. It lands on the next floor, under the spot it left, and stays there:
 * monsters hurt and angry, loot scattered, an anvil on whatever was standing beneath it.
 */
export const ANGRY = { speed: 1.25, harm: 1.25, silver: 1.5 };
const FALL_LEAVES = 0.6;

/** The room under a point of a floor: the one that holds it, else the nearest. */
export function roomUnder(rooms, wx, wz) {
  let best = null;
  let bestGap = Infinity;
  for (const room of rooms) {
    const gapX = Math.max(0, Math.abs(wx - room.ox) - room.w / 2);
    const gapZ = Math.max(0, Math.abs(wz - room.oz) - room.d / 2);
    const gap = gapX + gapZ;
    if (gap < bestGap) {
      bestGap = gap;
      best = room;
    }
  }
  return best;
}

/** The nearest cell of a room that has a floor, seen from a local point. */
export function nearestFloor(room, x, z) {
  let best = { x: 0, z: 0 };
  let bestGap = Infinity;
  for (let j = 0; j < room.d; j++) {
    for (let i = 0; i < room.w; i++) {
      if (!'.,:LT%'.includes(room.rows[j][i])) continue;
      const cx = i + 0.5 - room.w / 2;
      const cz = j + 0.5 - room.d / 2;
      const gap = Math.hypot(cx - x, cz - z);
      if (gap < bestGap) {
        bestGap = gap;
        best = { x: cx, z: cz };
      }
    }
  }
  return bestGap < 0.75 ? { x, z } : best;
}

/** Lands one fallen thing in the room below: hurts it, crushes what it hits, and counts it as waiting. */
export function landBelow(room, thing, wx, wz, doubled = false) {
  const spot = nearestFloor(room, wx - room.ox, wz - room.oz);
  Object.assign(thing, spot, { y: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, fall: false, gone: false, fromAbove: true, tele: null });
  for (const memory of ['corner', 'edge', 'goal', 'towing', 'held']) if (memory in thing) thing[memory] = null;
  thing.pan = room.pans.length > 1 && spot.x > 0 ? 1 : 0;
  const crushed = [];
  if (thing.kg > 0) {
    for (const under of room.bodies) {
      if (under.kind !== 'foe' || Math.hypot(under.x - spot.x, under.z - spot.z) > under.r + thing.r + 0.4) continue;
      const harm = Math.min(60, 6 + thing.kg * 0.35);
      under.hp -= harm;
      crushed.push({ id: under.id, harm });
    }
  }
  if (thing.kind === 'foe') {
    thing.hp = Math.ceil(thing.hp * (doubled ? FALL_LEAVES / 2 : FALL_LEAVES));
    thing.angry = true;
    thing.cool = 0.6;
  }
  room.bodies.push(thing);
  room.waiting += 1;
  return crushed;
}
