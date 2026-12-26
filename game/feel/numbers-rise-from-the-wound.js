/** Harm shown as a number that springs out of the very spot that was hit, bigger and redder for heavier blows. */
const LIFE = 0.85;

export class Numbers {
  constructor(canvas) {
    this.canvas = canvas;
    this.pen = canvas.getContext('2d');
    this.list = [];
  }

  /** `at` turns room coordinates into a place in the picture. */
  hear(events, at) {
    for (const e of events) {
      if (e.t === 'hit' && e.n > 0) this.add(at(e.x, e.z, 1.5 + (e.y ?? 0)), String(e.n), e.heavy ? '#ffce3a' : '#fff6df', 25 + Math.min(34, e.n * 0.8));
      else if (e.t === 'hurt') this.add(at(e.x, e.z, 1.9), `-${e.n}`, '#ff4a30', 44);
      else if (e.t === 'heal') this.add(at(e.x, e.z, 1.9), `+${e.n}`, '#7dffb0', 34);
      else if (e.t === 'silver') this.add(at(e.x, e.z, 1.2), `+${e.kg} KG`, '#fff0a8', 28);
      else if (e.t === 'block') this.add(at(e.x, e.z, 1.8), 'BLOCKED', '#fff6df', 30);
      else if (e.t === 'over' && e.kind === 'foe') this.over(at(e.x, e.z, 1));
      else if (e.t === 'leaded') this.add(at(e.x, e.z, 1.9), `+${e.kg} KG OF LEAD`, '#c9d4dc', 30);
    }
  }

  /** Several going over together share one line that counts them. */
  over(at) {
    const open = this.list.find((n) => n.count && n.t < 0.6);
    if (!open) {
      this.add(at, 'OVER THE EDGE', '#ffce3a', 32);
      this.list.at(-1).count = 1;
      return;
    }
    open.count++;
    open.text = `${open.count} OVER THE EDGE`;
    open.size = Math.min(52, 32 + open.count * 4);
    open.t = Math.min(open.t, 0.1);
  }

  add(at, text, colour, size) {
    const side = ((this.list.length % 5) - 2) * 11;
    this.list.push({ at, text, colour, size, side, t: 0 });
    if (this.list.length > 40) this.list.shift();
  }

  /** `under` may draw beneath the numbers; it says whether it drew anything. */
  draw(camera, dt, width, height, under) {
    const { pen, canvas } = this;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    } else if (this.drawn) pen.clearRect(0, 0, width, height);
    this.drawn = under(pen) || this.list.length > 0;
    if (!this.list.length) return;
    const scale = height / 800;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineJoin = 'round';
    for (const n of this.list) {
      n.t += dt;
      const k = n.t / LIFE;
      const spot = camera.onScreen(...n.at, width, height);
      if (!spot.shown || k >= 1) continue;
      const spring = k < 0.16 ? 0.5 + (k / 0.16) * 0.8 : 1.3 - Math.min(0.3, (k - 0.16) * 2);
      const size = n.size * spring * scale;
      const x = spot.x + n.side * scale;
      const y = spot.y - (14 + 52 * (1 - (1 - k) ** 3)) * scale;
      pen.globalAlpha = Math.min(1, (1 - k) * 3);
      pen.font = `800 ${size}px Bahnschrift, "DIN Alternate", "Arial Narrow", sans-serif`;
      pen.lineWidth = size * 0.24;
      pen.strokeStyle = '#2a120c';
      pen.strokeText(n.text, x, y);
      pen.fillStyle = n.colour;
      pen.fillText(n.text, x, y);
    }
    pen.globalAlpha = 1;
    this.list = this.list.filter((n) => n.t < LIFE);
  }
}
