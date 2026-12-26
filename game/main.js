/** HEFTHOLD. The rules stand first, because everything else only shows what they decide. */
import './rules/every-coin-tips-the-room.js';
import './rules/what-falls-waits-below.js';
import './rules/cut-chains-stay-cut.js';
import './rules/doors-open-at-one-tilt.js';
import './rules/gear-changes-the-fight.js';
import './rules/monsters-answer-the-tilt.js';
import './rules/a-reason-to-open-the-next-door.js';
import './feel/hits-land-where-aimed.js';
import './rules/loot-slides-on-the-floor.js';
import './rules/floors-hang-by-fewer-chains.js';
import './rules/torches-swing-with-the-room.js';
import './rules/plan-shows-who-slides-off.js';
import { openTheGame } from './play/open-the-game.js';

openTheGame(new URLSearchParams(location.search));
