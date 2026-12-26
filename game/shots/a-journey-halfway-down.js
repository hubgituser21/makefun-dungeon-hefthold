/** A real descent played by the autopilot to the middle of the dungeon, for the picture of the map. */
import { beginDescent } from '../play/begin-a-descent.js';

export function journeyForTheMap() {
  return beginDescent(11);
}
