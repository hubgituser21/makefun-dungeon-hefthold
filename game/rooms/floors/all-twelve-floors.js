/** The dungeon from top to bottom. */
import tollSteps from './01-the-toll-steps.js';
import linenHalls from './02-the-linen-halls.js';
import bailiffsBeam from './03-the-bailiffs-beam.js';
import tallowVats from './04-the-tallow-vats.js';
import wickLofts from './05-the-wick-lofts.js';
import mothersKitchen from './06-mother-tallows-kitchen.js';
import glazedCisterns from './07-the-glazed-cisterns.js';
import twinGutters from './08-the-twin-gutters.js';
import rainwrightsDrum from './09-the-rainwrights-drum.js';
import windwardRibs from './10-the-windward-ribs.js';
import twoChainDare from './11-the-two-chain-dare.js';
import lastLink from './12-the-last-link.js';

export const FLOOR_MAPS = [
  tollSteps, linenHalls, bailiffsBeam, tallowVats, wickLofts, mothersKitchen,
  glazedCisterns, twinGutters, rainwrightsDrum, windwardRibs, twoChainDare, lastLink,
];

export const ROOM_COUNT = FLOOR_MAPS.reduce((n, f) => n + Object.keys(f.rooms).length, 0);
