/** Dice whose whole state is one number, so a room can be copied and played ahead with the same luck. */
export function roll(holder) {
  holder.dice = (holder.dice + 0x6d2b79f5) | 0;
  let t = Math.imul(holder.dice ^ (holder.dice >>> 15), 1 | holder.dice);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const diceFrom = (seed) => {
  const holder = { dice: seed | 0 };
  return () => roll(holder);
};

export const between = (holder, lo, hi) => lo + (hi - lo) * roll(holder);
export const pick = (holder, list) => list[Math.floor(roll(holder) * list.length)];

export function seedOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h | 0;
}
