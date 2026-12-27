/** The pages around the play: the title, the controls when paused, the end of a descent, and the full hanging map. */
import { FLOORS } from '../rules/12-floors-each-on-fewer-chains.js';
import { COUNTS } from './count-what-hangs-here.js';
import { drawMobile, whatHasBeenDone } from './the-dungeon-as-a-hanging-mobile.js';

const KEYS = [
  ['WASD', 'walk'], ['MOUSE', 'aim'], ['CLICK', 'swing'], ['WHEEL', 'slide the bob: tip is long and quick, root is slow and heavy'],
  ['RIGHT CLICK', 'throw a weight'], ['1 - 6', 'choose a weight'], ['SPACE', 'dash, or vault a shut door'], ['SHIFT', 'brace on a slope'], ['E', 'take, lift, open, sink'], ['TAB', 'the hanging map'],
];

const wide = (n, one, many = `${one}S`) => `${n} ${n === 1 ? one : many}`;

export class Pages {
  constructor(root) {
    this.box = document.createElement('div');
    this.box.className = 'page';
    root.append(this.box);
    this.name = '';
  }

  show(name, html = '') {
    if (this.name === name) return;
    this.name = name;
    this.box.className = `page ${name ? `on ${name}` : ''}`;
    this.box.innerHTML = html;
  }

  /** `kept` is the floor of a descent that can go on, if there is one. */
  title(kept) {
    this.show('title', `<h1>HEFTHOLD</h1><p class="slogan">EVERY COIN TIPS THE ROOM.</p><p class="go">${kept ? `ENTER: GO ON FROM FLOOR ${kept} · N: A NEW DUNGEON` : 'CLICK OR PRESS ENTER'}</p><p class="keys">${KEYS.slice(0, 5).map(([k, w]) => `<span><b>${k}</b> ${w.split(':')[0]}</span>`).join('')}</p>`);
  }

  paused() {
    this.show('paused', `<h2>HELD STILL</h2><ul>${KEYS.map(([k, w]) => `<li><b>${k}</b><span>${w}</span></li>`).join('')}</ul><p class="go">ESC TO GO ON</p>`);
  }

  dead(world) {
    this.show('dead', `<h2>TIPPED OFF ON FLOOR ${world.floor}</h2><p class="sum">${this.sum(world)}</p><p class="go">ENTER: CLIMB BACK TO THE TOP OF THIS FLOOR</p><p class="small">N: HANG A NEW DUNGEON</p>`);
  }

  won(world) {
    this.show('won', `<h2>THE LAST LINK HOLDS</h2><p class="sum">${this.sum(world)}</p><p class="go">ENTER: HANG A NEW DUNGEON</p>`);
  }

  sum(world) {
    const done = whatHasBeenDone(world);
    return `${wide(world.tippedOff, 'MONSTER')} TIPPED OFF · ${world.killed} SLAIN<br>${world.secretsFound}/${COUNTS.secrets} SECRETS · ${wide(done.cut, 'CHAIN')} CUT · ${wide(done.fallen, 'ROOM')} FALLEN`;
  }

  /** The whole mobile, from the first floor to one below the weigher. */
  map(world, time) {
    if (this.name !== 'atlas') this.show('atlas', '<canvas></canvas><div class="legend"></div>');
    const canvas = this.box.querySelector('canvas');
    const w = Math.round(canvas.clientWidth * devicePixelRatio);
    const h = Math.round(canvas.clientHeight * devicePixelRatio);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    const pen = canvas.getContext('2d');
    pen.clearRect(0, 0, w, h);
    const to = Math.min(FLOORS.length, Math.max(4, world.floor + 1));
    const from = Math.max(1, to - 3);
    drawMobile(pen, world, { from, to, box: { x: w * 0.03, y: h * 0.02, w: w * 0.94, h: h * 0.96 }, time });
    const done = whatHasBeenDone(world);
    const facts = [[`${done.seen}/${done.all}`, 'ROOMS SEEN'], [`${world.secretsFound}/${COUNTS.secrets}`, 'SECRETS FOUND'], [done.tipped, 'TIPPED OFF'], [done.cut, done.cut === 1 ? 'CHAIN CUT FOR GOOD' : 'CHAINS CUT FOR GOOD'], [done.held, done.held === 1 ? 'DOOR HELD BY BALLAST' : 'DOORS HELD BY BALLAST']];
    const line = facts.map(([n, words]) => `<div><b>${n}</b><span>${words}</span></div>`).join('');
    const legend = this.box.querySelector('.legend');
    if (legend.dataset.line !== line) {
      legend.dataset.line = line;
      legend.innerHTML = line;
    }
  }
}
