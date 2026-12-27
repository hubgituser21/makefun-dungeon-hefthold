/** What each floor is hewn and hung with. The cloth always stands against the mist behind it, so that the edge of a room is plain to see. */
const TOLL = { stone: '#e9dcc0', trim: '#c9b48c', cloth: '#d8402a', metal: '#c9973f', keel: '#4d7468' };
const DUSK = { stone: '#e6d6da', trim: '#b9a0b8', cloth: '#e08a2c', metal: '#d3a04a', keel: '#4a3f6e' };
const FURNACE = { stone: '#dcd9cf', trim: '#a9a49b', cloth: '#1d6f80', metal: '#c07a30', keel: '#5a3226' };
const RAIN = { stone: '#d3dee8', trim: '#93a9c0', cloth: '#e2a32a', metal: '#8fa6b4', keel: '#34507e' };
const NIGHT = { stone: '#e8d3cc', trim: '#b9938f', cloth: '#1f8f8a', metal: '#d3a04a', keel: '#4a2038' };

const DRESS = [TOLL, TOLL, DUSK, FURNACE, FURNACE, FURNACE, RAIN, RAIN, RAIN, NIGHT, NIGHT, NIGHT];

export const dressOf = (floor) => DRESS[floor - 1];
