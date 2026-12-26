/** Puts the parts together on the page and starts the clock. */
import { Picture } from '../draw/the-dungeon-in-one-picture.js';
import { Numbers } from '../feel/numbers-rise-from-the-wound.js';
import { Banners } from '../hud/banners-tell-what-happened.js';
import { Icons } from '../hud/icons-from-the-real-models.js';
import { Hud } from '../hud/six-pieces-of-hud.js';
import { Pages } from '../hud/title-pause-and-endings.js';
import { Music } from '../sound/music-leans-with-the-floor.js';
import { Sounds } from '../sound/struck-brass-and-falling-stone.js';
import { takeThePicture } from '../shots/four-pictures-of-one-descent.js';
import { Pace } from './fewer-pixels-when-slow.js';
import { KeysAndMouse } from './keys-and-mouse.js';
import { Descent } from './play-the-descent.js';

export function openTheGame(query) {
  const root = document.getElementById('hud');
  const canvas = document.getElementById('picture');
  const picture = new Picture(canvas);
  const sounds = new Sounds();
  const parts = {
    picture, sounds, music: new Music(sounds), keys: new KeysAndMouse(canvas), hud: new Hud(root, new Icons(picture)),
    banners: new Banners(root), pages: new Pages(root), numbers: new Numbers(document.getElementById('numbers')),
  };
  const pace = new Pace(() => fit());
  const fit = () => {
    const sharp = Math.min(devicePixelRatio, 2, 1920 / innerWidth) * pace.share;
    picture.size(Math.max(2, Math.round(innerWidth * sharp)), Math.max(2, Math.round(innerHeight * sharp)));
  };
  fit();
  addEventListener('resize', fit);
  if (query.has('shot')) {
    takeThePicture(query.get('shot'), parts, query);
    return;
  }
  const seed = Number(query.get('seed')) || 1 + (Date.now() % 1000000);
  const game = new Descent(parts, seed, query.get('room') ?? '');
  globalThis.hefthold = game;
  const tick = (now) => {
    pace.tick(now);
    game.frame(now);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
