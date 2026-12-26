/**
 * FLOORS HANG BY FEWER CHAINS the deeper they are.
 * The reason a floor is harder is always in sight: chains gone, rooms sharing one beam, glaze underfoot, wind.
 * chains: how many each room starts with. hold: how stiff they are. lift: kilograms its sinking scale asks for.
 */
export const FLOORS = [
  { name: 'THE TOLL STEPS', land: 1, chains: 4, hold: 1.25, lift: 90, why: 'FOUR CHAINS TO A ROOM' },
  { name: 'THE LINEN HALLS', land: 1, chains: 4, hold: 1.1, lift: 105, why: 'LINK RATS HAVE FOUND THE CHAINS' },
  { name: "THE BAILIFF'S BEAM", land: 1, chains: 4, hold: 1.05, lift: 115, why: 'TWO ROOMS HANG ON ONE BEAM' },
  { name: 'THE TALLOW VATS', land: 2, chains: 4, hold: 1, lift: 125, why: 'OIL RUNS TO THE LOW SIDE' },
  { name: 'THE WICK LOFTS', land: 2, chains: 3, hold: 1.1, lift: 135, why: 'THREE CHAINS TO A ROOM' },
  { name: "MOTHER TALLOW'S KITCHEN", land: 2, chains: 3, hold: 1.1, lift: 140, why: 'THREE CHAINS, AND SHE IS HEAVY' },
  { name: 'THE GLAZED CISTERNS', land: 3, chains: 4, hold: 0.95, lift: 145, why: 'THE FLOORS ARE GLAZED' },
  { name: 'THE TWIN GUTTERS', land: 3, chains: 3, hold: 1, lift: 150, why: 'TWIN PANS, THREE CHAINS' },
  { name: "THE RAINWRIGHT'S DRUM", land: 3, chains: 3, hold: 1, lift: 155, why: 'WATER POOLS WHERE YOU STAND' },
  { name: 'THE WINDWARD RIBS', land: 4, chains: 4, hold: 0.85, lift: 160, wind: 5, why: 'THE WIND LEANS ON EVERYTHING' },
  { name: 'THE TWO-CHAIN DARE', land: 4, chains: 2, hold: 1.5, lift: 165, wind: 3, why: 'TWO CHAINS TO A ROOM' },
  { name: 'THE LAST LINK', land: 4, chains: 1, hold: 3.2, lift: 0, wind: 2, why: 'THE WHOLE FLOOR HANGS BY ONE CHAIN' },
];

export const LANDS = [
  { name: 'THE CREAM HALLS', stone: '#e9dcc0', trim: '#c9b48c', cloth: '#d8402a', metal: '#c9973f', mist: '#4fa89a' },
  { name: 'THE TALLOW WORKS', stone: '#e2c795', trim: '#b98d54', cloth: '#b93a1e', metal: '#b8742c', mist: '#3f9484' },
  { name: 'THE RAIN CISTERNS', stone: '#d5dccb', trim: '#9fb3a0', cloth: '#d65a3a', metal: '#6fa08c', mist: '#3c9fa6' },
  { name: 'THE ROOTLESS DEEP', stone: '#ecd3c0', trim: '#c49a86', cloth: '#c42f35', metal: '#d3a04a', mist: '#2f8c8e' },
];

export const landOf = (floor) => LANDS[FLOORS[floor - 1].land - 1];

/** Which chains a new room starts without, given how many its floor allows. A room may ask for its own. */
export function missingChains(count, dice) {
  if (count >= 4) return [];
  if (count === 3) return [Math.floor(dice() * 4)];
  if (count === 2) return dice() < 0.5 ? [0, 3] : [1, 2];
  return [0, 1, 2, 3];
}
