/** HEFTHOLD. The rules stand first, because everything else only shows what they decide. */
import './rules/every-coin-tips-the-room.js';
import './rules/what-falls-waits-below.js';
import './rules/cut-chains-stay-cut-for-good.js';
import './rules/doors-open-at-one-tilt.js';
import './rules/40-pieces-of-gear-change-the-fight.js';
import './rules/24-monsters-answer-the-tilt.js';
import './rules/36-secrets-worth-the-next-door.js';
import './rules/12-floors-each-on-fewer-chains.js';
import './feel/hits-land-where-aimed.js';
import './rules/loot-slides-on-the-floor.js';
import './rules/plan-shows-who-slides-off.js';
import './rules/torches-swing-with-the-room.js';
import { openTheGame } from './play/open-the-game.js';

openTheGame(new URLSearchParams(location.search));
