/** Keeps the top of the deepest floor reached in the browser, so that a descent can go on another day. */
const KEY = 'hefthold-descent-1';

/** Turns a world into text. Pools of oil and water are packed as plain lists, numbers are kept whole. */
export const worldToText = (world) => JSON.stringify(world, (_, v) => {
  if (v instanceof Float32Array) return { floats: [...v] };
  if (v === Infinity) return { endless: true };
  return v;
});

export function worldFromText(text) {
  const world = JSON.parse(text, (_, v) => {
    if (v && Array.isArray(v.floats)) return Float32Array.from(v.floats);
    if (v && v.endless === true) return Infinity;
    return v;
  });
  const here = world.rooms[world.here];
  world.weigher = here.bodies.find((b) => b.kind === 'player');
  return world;
}

export function remember(world, store = globalThis.localStorage) {
  try {
    store.setItem(KEY, worldToText(world));
  } catch { /* a full or closed store only means that this descent is not kept */ }
}

export function recall(store = globalThis.localStorage) {
  try {
    const text = store.getItem(KEY);
    return text ? worldFromText(text) : null;
  } catch {
    return null;
  }
}

export function forgetDescent(store = globalThis.localStorage) {
  try {
    store.removeItem(KEY);
  } catch { /* nothing was kept */ }
}
