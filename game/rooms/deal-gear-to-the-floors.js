/** Deals the forty pieces of gear over the dungeon, light and plain ones early, strange ones late, none twice until all are out. */
import { GEAR, GEAR_IDS } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { diceFrom, seedOf } from '../sim/seeded-dice.js';

/** Which tiers a floor may hand out. */
const tiersOf = (floor) => (floor <= 3 ? [1] : floor <= 6 ? [1, 2] : floor <= 9 ? [2, 3] : [1, 2, 3]);

export function dealGear(seed) {
  const dice = diceFrom(seedOf(`${seed}/gear`));
  const deck = [...GEAR_IDS];
  for (let k = deck.length - 1; k > 0; k--) {
    const j = Math.floor(dice() * (k + 1));
    [deck[k], deck[j]] = [deck[j], deck[k]];
  }
  const left = [...deck];
  const draw = (floor) => {
    if (left.length === 0) left.push(...deck);
    const k = left.findIndex((id) => tiersOf(floor).includes(GEAR[id].tier));
    return left.splice(k < 0 ? 0 : k, 1)[0];
  };
  return {
    /** What one room needs: a piece on its floor, one in its chest, two on a stall. A map may name its own piece. */
    next(floor, def) {
      const map = def.map.join('');
      const out = {};
      if (map.includes('g')) out.gear = def.gear ? take(left, def.gear) : draw(floor);
      if (def.hides) out.gear2 = draw(floor);
      if (map.includes('T')) out.stock = [draw(floor), draw(floor)];
      return out;
    },
    /** What the rooms did not use goes to the secret shelves, so all forty are somewhere in every dungeon. */
    forShelves: () => [...left],
  };
}

function take(left, id) {
  const k = left.indexOf(id);
  if (k >= 0) left.splice(k, 1);
  return id;
}
