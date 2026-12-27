/** The whole HUD, six pieces: the headline, vigor, the pack with every weight, the hanging map, the plan, the count. */
import { steepness } from '../rules/every-coin-tips-the-room.js';
import { FLOORS } from '../rules/12-floors-each-on-fewer-chains.js';
import { GEAR, PACK_SLOTS } from '../rules/40-pieces-of-gear-change-the-fight.js';
import { STOPS } from '../feel/hits-land-where-aimed.js';
import { countLine } from './count-what-hangs-here.js';
import { drawMobile } from './the-dungeon-as-a-hanging-mobile.js';

const make = (parent, kind, className, text = '') => {
  const e = document.createElement(kind);
  e.className = className;
  e.textContent = text;
  parent.append(e);
  return e;
};

export class Hud {
  constructor(root, icons) {
    this.icons = icons;
    this.root = root;
    this.head = make(root, 'div', 'head');
    this.map = make(root, 'div', 'map');
    this.mapCanvas = make(this.map, 'canvas', 'mobile');
    this.tilt = make(this.map, 'div', 'tilt');
    const low = make(root, 'div', 'low');
    this.plan = make(low, 'div', 'plan');
    const row = make(low, 'div', 'row');
    const vigor = make(row, 'div', 'vigor');
    this.vigorNumber = make(vigor, 'b', 'vigor-number');
    make(vigor, 'span', 'vigor-word', 'VIGOR');
    const tube = make(vigor, 'div', 'tube');
    this.late = make(tube, 'i', 'late');
    this.fill = make(tube, 'i', 'fill');
    this.pack = make(row, 'div', 'pack');
    this.slots = Array.from({ length: PACK_SLOTS + 1 }, (_, k) => {
      const slot = make(this.pack, 'div', 'slot');
      const out = { slot, key: make(slot, 'em', 'key', String(k + 1)), icon: make(slot, 'img', 'icon'), kg: make(slot, 'b', 'kg'), was: '' };
      out.icon.alt = '';
      return out;
    });
    this.bob = make(row, 'div', 'bob');
    this.stops = STOPS.map((s) => make(this.bob, 'i', 'stop'));
    this.bobWord = make(this.bob, 'span', 'bob-word');
    make(root, 'div', 'count', countLine());
    this.shown = {};
  }

  /** Changes the page only where something is different from the frame before. */
  put(key, value, act) {
    if (this.shown[key] === value) return;
    this.shown[key] = value;
    act(value);
  }

  show(world, line, time, headline) {
    const p = world.weigher;
    const room = world.rooms[world.here];
    const boss = room.bodies.find((b) => b.boss && b.kind === 'foe');
    this.put('head', headline ?? (boss ? room.boss : `FLOOR ${room.floor} · ${room.name}`), (v) => { this.head.textContent = v; });
    this.put('boss', boss ? Math.max(0, Math.round((boss.hp / boss.maxHp) * 200) / 2) : -1, (v) => {
      this.head.classList.toggle('boss', v >= 0);
      this.head.style.setProperty('--left', `${v}%`);
    });
    this.put('hp', Math.ceil(p.hp), (v) => { this.vigorNumber.textContent = v; });
    this.put('fill', Math.round((p.hp / p.stats.vigor) * 100), (v) => {
      this.fill.style.width = `${v}%`;
      this.late.style.width = `${v}%`;
      this.root.classList.toggle('dying', v < 30);
    });
    this.put('words', line.words, (v) => {
      this.plan.textContent = v || '';
      this.plan.style.visibility = v ? 'visible' : 'hidden';
    });
    this.put('mood', line.mood, (v) => { this.plan.className = `plan ${v}`; });
    this.showPack(p);
    this.put('stop', p.stop, (v) => {
      this.stops.forEach((s, k) => s.classList.toggle('on', k === v));
      this.bobWord.textContent = `BOB: ${STOPS[v].name}`;
    });
    const deg = Math.round(steepness(room.pans[p.pan]));
    this.put('tilt', deg, (v) => { this.tilt.textContent = `TILT ${v}°`; });
    if (Math.floor(time * 12) !== this.mapAt) {
      this.mapAt = Math.floor(time * 12);
      this.showMap(world, time);
    }
  }

  showPack(p) {
    this.slots.forEach((s, k) => {
      const id = k === 0 ? 'silver' : p.pack[k - 1] ?? '';
      const kg = k === 0 ? p.silver : id ? GEAR[id].kg : 0;
      this.put(`slot${k}`, `${id}/${kg}/${p.slot === k}`, () => {
        s.slot.classList.toggle('on', p.slot === k);
        s.slot.classList.toggle('bare', !kg);
        s.kg.textContent = kg ? `${kg} KG` : '';
        if (s.was !== id) {
          s.was = id;
          if (id) s.icon.src = this.icons.of(k === 0 ? 'sack' : `gear/${id}`);
          s.icon.style.visibility = id ? 'visible' : 'hidden';
        }
      });
    });
  }

  /** The small map: this floor and the one that catches what falls from it. */
  showMap(world, time) {
    const c = this.mapCanvas;
    const w = Math.round(c.clientWidth * devicePixelRatio);
    const h = Math.round(c.clientHeight * devicePixelRatio);
    if (!w) return;
    if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
    const pen = c.getContext('2d');
    pen.clearRect(0, 0, w, h);
    const to = Math.min(FLOORS.length, world.floor + 1);
    drawMobile(pen, world, { from: to - 1, to, box: { x: w * 0.03, y: h * 0.04, w: w * 0.94, h: h * 0.94 }, time, words: false });
  }
}
