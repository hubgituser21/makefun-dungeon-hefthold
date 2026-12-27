/**
 * CUT CHAINS STAY CUT.
 * Every room hangs by its chains. A chain that breaks never comes back: the room leans on the ones left.
 * When the last one goes, the whole room drops with everything on it and becomes a room of the floor below.
 */
export const CHAIN_HP = 90;

/** The chains of a pan that still hold. */
export const chainsLeft = (room, pan = -1) => room.chains.filter((c) => !c.cut && (pan < 0 || c.pan === pan)).length;

/** Strains one chain. Returns true on the blow that cuts it. */
export function strainChain(room, chain, harm) {
  if (chain.cut || chain.sound) return false;
  chain.hp -= harm;
  chain.shake = 1;
  if (chain.hp > 0) return false;
  chain.hp = 0;
  chain.cut = true;
  chain.snapped = true;
  room.events.push({ t: 'snap', x: chain.x, z: chain.z, left: chainsLeft(room) });
  if (chainsLeft(room, chain.pan) === 0) room.dropping = room.dropping || 0.0001;
  return true;
}

/** The chain nearest a point within reach, or null. */
export function chainNear(room, x, z, reach) {
  let best = null;
  let bestGap = reach;
  for (const c of room.chains) {
    if (c.cut) continue;
    const gap = Math.hypot(c.x - x, c.z - z);
    if (gap < bestGap) {
      bestGap = gap;
      best = c;
    }
  }
  return best;
}

/**
 * Where a room that lost its last chain comes to rest: its own place on the floor below, or the nearest free one.
 * `taken` holds the places in use as "gx,gz".
 */
export function placeForFallenRoom(taken, gx, gz) {
  let best = null;
  let bestGap = Infinity;
  for (let x = gx - 3; x <= gx + 3; x++) {
    for (let z = gz - 3; z <= gz + 3; z++) {
      if (taken.has(`${x},${z}`)) continue;
      const touches = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => taken.has(`${x + a},${z + b}`));
      const gap = Math.abs(x - gx) + Math.abs(z - gz) + (touches ? 0 : 20);
      if (gap < bestGap) {
        bestGap = gap;
        best = { gx: x, gz: z };
      }
    }
  }
  return best;
}

/** What a fallen room hangs by once it has snagged on the chains of the floor below: two, on opposite corners. */
export function snagOnTheWayDown(room) {
  for (const [k, c] of room.chains.entries()) {
    c.cut = k % 4 === 1 || k % 4 === 2;
    c.hp = c.cut ? 0 : CHAIN_HP;
  }
  room.fallenFrom = room.floor;
  room.dropping = 0;
}
