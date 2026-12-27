/** Large words for the few moments that deserve them: what waited below, a secret, a chain gone, a room fallen. */
import { FLOORS } from '../rules/12-floors-each-on-fewer-chains.js';
import { COUNTS } from './count-what-hangs-here.js';

const CHAINS = ['NO CHAIN', 'ONE CHAIN', 'TWO CHAINS', 'THREE CHAINS'];

/** The banner for one event, or null. Higher ranks push lower ones aside. */
export function bannerFor(e, world) {
  switch (e.t) {
    case 'enter': {
      if (e.waiting > 0) return { big: `${e.waiting} THING${e.waiting === 1 ? '' : 'S'}`, small: `YOU TIPPED OFF ${e.waiting === 1 ? 'IS' : 'ARE'} DOWN HERE`, rank: 3 };
      const room = world.rooms[e.key];
      if (e.first && room.boss) return { big: room.boss, small: FLOORS[e.floor - 1].why, rank: 4 };
      if (e.first && world.floors[e.floor - 1].start === e.key) return { big: FLOORS[e.floor - 1].name, small: FLOORS[e.floor - 1].why, rank: 2 };
      return null;
    }
    case 'secret': return { big: `SECRET ${e.n}/${COUNTS.secrets}`, small: e.words, rank: 5 };
    case 'snap': return { big: 'CHAIN CUT', small: e.left ? `${CHAINS[e.left] ?? `${e.left} CHAINS`} LEFT. THE ROOM LEANS ON THEM` : 'NOTHING HOLDS THIS ROOM', rank: 4 };
    case 'roomfell': return { big: 'THE ROOM FELL', small: `IT IS PART OF FLOOR ${e.floor} NOW`, rank: 6 };
    case 'leapt': return { big: `FLOOR ${e.floor}`, small: e.n ? `THE LEAP COST ${e.n} VIGOR` : 'THE CLOAK CARRIED YOU', rank: 2 };
    case 'climbs': return { big: 'IT HAULS ITSELF BACK', small: `THE DROP COST IT ${e.n} VIGOR`, rank: 4 };
    case 'vault': return { big: 'VAULTED', small: `THE BARS COST ${e.n} VIGOR`, rank: 2 };
    case 'windlass': return { big: 'WOUND BACK UP', small: 'THE WINDLASS HOLDS ONCE A FLOOR', rank: 3 };
    case 'cleared': return e.boss ? { big: 'THE BARS SINK', small: 'THE WAY DOWN IS OPEN', rank: 5 } : null;
    default: return null;
  }
}

export class Banners {
  constructor(root) {
    this.box = document.createElement('div');
    this.box.className = 'banner';
    this.big = document.createElement('b');
    this.small = document.createElement('span');
    this.box.append(this.big, this.small);
    root.append(this.box);
    this.left = 0;
    this.rank = 0;
  }

  hear(events, world) {
    for (const e of events) {
      const banner = bannerFor(e, world);
      if (banner && (this.left <= 0 || banner.rank >= this.rank)) this.show(banner);
    }
  }

  show({ big, small, rank = 1 }, seconds = 2) {
    this.big.textContent = big;
    this.small.textContent = small;
    this.rank = rank;
    this.left = seconds;
    this.box.classList.remove('on');
    void this.box.offsetWidth;
    this.box.classList.add('on');
  }

  step(dt) {
    if (this.left <= 0) return;
    this.left -= dt;
    if (this.left <= 0) this.box.classList.remove('on');
  }
}
