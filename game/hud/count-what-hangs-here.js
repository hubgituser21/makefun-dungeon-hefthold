/** Counts the whole game from its own tables, so that the line on screen can never claim more than there is. */
import { SECRETS_PER_FLOOR } from '../rules/a-reason-to-open-the-next-door.js';
import { FLOORS } from '../rules/floors-hang-by-fewer-chains.js';
import { GEAR_IDS } from '../rules/gear-changes-the-fight.js';
import { BOSSES, MONSTERS } from '../rules/monsters-answer-the-tilt.js';
import { ROOM_COUNT } from '../rooms/floors/all-twelve-floors.js';

export const COUNTS = {
  floors: FLOORS.length,
  rooms: ROOM_COUNT,
  monsters: Object.keys(MONSTERS).length,
  gear: GEAR_IDS.length,
  bosses: Object.keys(BOSSES).length,
  secrets: FLOORS.length * SECRETS_PER_FLOOR,
};

export const countLine = () => `${COUNTS.floors} FLOORS · ${COUNTS.rooms} ROOMS · ${COUNTS.monsters} MONSTERS · ${COUNTS.gear} GEAR · ${COUNTS.bosses} BOSSES · ${COUNTS.secrets} SECRETS`;
