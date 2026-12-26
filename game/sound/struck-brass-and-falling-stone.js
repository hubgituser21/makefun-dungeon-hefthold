/** Every sound effect, made on the spot: struck brass, thuds as deep as the thing is heavy, chains, coins, wind, whistles. */
export class Sounds {
  constructor() {
    this.ctx = null;
    this.last = new Map();
  }

  /** Browsers allow sound only after a key or a click. */
  wake() {
    if (this.ctx) return this.ctx.resume();
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.out = ctx.createDynamicsCompressor();
    this.out.threshold.value = -16;
    this.out.ratio.value = 5;
    this.loud = ctx.createGain();
    this.loud.gain.value = 0.7;
    this.out.connect(this.loud).connect(ctx.destination);
    const n = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, n, n);
    const data = this.noise.getChannelData(0);
    let luck = 22222;
    for (let k = 0; k < n; k++) {
      luck = (luck * 16807) % 2147483647;
      data[k] = (luck / 2147483647) * 2 - 1;
    }
    return Promise.resolve();
  }

  /** A gain that rises at once and dies away, placed left or right. */
  tail(gain, length, side = 0, delay = 0) {
    const t = this.ctx.currentTime + delay;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.8, Math.min(0.8, side));
    g.connect(pan).connect(this.out);
    return { g, t };
  }

  tone(kind, from, to, length, gain, side = 0, delay = 0) {
    const { g, t } = this.tail(gain, length, side, delay);
    const o = this.ctx.createOscillator();
    o.type = kind;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
    o.connect(g);
    o.start(t);
    o.stop(t + length + 0.02);
  }

  hiss(kind, from, to, length, gain, side = 0, q = 0.8, delay = 0) {
    const { g, t } = this.tail(gain, length, side, delay);
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = kind;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + length);
    s.connect(f).connect(g);
    s.start(t, (t * 7.3) % 0.8);
    s.stop(t + length + 0.02);
  }

  /** Brass: partials that do not quite fit together. */
  brass(pitch, length, gain, side = 0, delay = 0) {
    [1, 2.76, 5.4, 8.93].forEach((r, k) => this.tone('sine', pitch * r, pitch * r * 0.995, length / (1 + k * 0.7), gain / (1 + k * 1.3), side, delay));
  }

  thud(kg, side, gain = 0.5) {
    const deep = 170 / Math.cbrt(Math.max(1, kg));
    this.tone('sine', deep * 2.4, deep, 0.14 + kg * 0.0016, Math.min(0.9, gain * (0.4 + kg / 160)), side);
    this.hiss('lowpass', 900, 160, 0.1 + kg * 0.0006, gain * 0.5, side);
  }

  /** Lets a kind of sound speak only so often. */
  every(key, seconds) {
    const now = this.ctx.currentTime;
    if (now - (this.last.get(key) ?? -9) < seconds) return false;
    this.last.set(key, now);
    return true;
  }

  hear(events) {
    if (!this.ctx) return;
    for (const e of events) this.one(e, (e.x ?? 0) / 12);
  }

  one(e, side) {
    switch (e.t) {
      case 'swing': this.hiss('bandpass', [1500, 1200, 900, 620, 420][e.stop], [2600, 2000, 1500, 900, 300][e.stop], 0.13 + e.stop * 0.05, 0.22 + e.stop * 0.05, side, 1.4); break;
      case 'blow': if (e.hits) this.thud(20 + e.stop * 38, side, 0.6); else if (e.stop > 2 && e.onFloor) this.thud(50, side, 0.4); break;
      case 'hit': if (this.every('hit', 0.03)) { this.hiss('bandpass', 2400, 500, 0.09, 0.4, side); if (e.heavy) this.brass(190, 0.5, 0.16, side); } break;
      case 'dies': this.tone('triangle', e.boss ? 210 : 330, e.boss ? 38 : 80, e.boss ? 1.6 : 0.3, 0.34, side); this.hiss('lowpass', 1200, 200, 0.22, 0.24, side); break;
      case 'hurt': this.tone('sawtooth', 210, 70, 0.22, 0.32, side); this.thud(70, side, 0.6); break;
      case 'block': this.brass(520, 0.7, 0.24, side); break;
      case 'heal': [392, 494, 587, 784].forEach((f, k) => this.tone('sine', f, f, 0.4, 0.13, side, k * 0.06)); break;
      case 'silver': [1870, 2480, 3120].forEach((f, k) => this.tone('sine', f, f * 0.99, 0.14, 0.09, side, k * 0.035)); break;
      case 'gear': case 'bought': this.brass(440, 0.6, 0.14, side); this.brass(660, 0.7, 0.12, side, 0.09); break;
      case 'secret': [523, 659, 784, 1047, 1319].forEach((f, k) => this.brass(f, 0.9, 0.1, side, k * 0.08)); break;
      case 'throw': this.hiss('bandpass', 500, 1300, 0.22, 0.2, side, 1.2); break;
      case 'hoist': this.thud(e.kg * 0.5, side, 0.3); break;
      case 'thud': if (this.every('thud', 0.04)) { this.thud(e.kg, side, 0.55); if (e.kind === 'silver' || e.kind === 'anvil') this.brass(e.kind === 'anvil' ? 240 : 1300, 0.4, 0.12, side); } break;
      case 'bump': if (this.every('bump', 0.08)) this.thud(24, side, 0.2); break;
      case 'over': this.tone('sine', e.kind === 'foe' ? 900 : 640, 110, 0.95, 0.15, side); break;
      case 'landed': if (this.every('landed', 0.1)) this.thud(e.kg ?? 60, 0, 0.18); break;
      case 'snap': this.brass(130, 2.2, 0.5, side); this.hiss('highpass', 5200, 900, 0.3, 0.6, side); for (let k = 0; k < 6; k++) this.brass(300 + k * 90, 0.2, 0.12, side, 0.1 + k * 0.05); break;
      case 'clank': case 'gnaw': if (this.every(e.t, 0.1)) this.brass(e.t === 'gnaw' ? 700 : 330, 0.22, 0.14, side); break;
      case 'reel': if (this.every('reel', 0.25)) this.brass(210, 0.12, 0.07, side); break;
      case 'ring': this.brass(262, 1.9, 0.36, side); break;
      case 'gust': this.hiss('bandpass', 300, 1500, 0.5, 0.5, side, 0.7); break;
      case 'dash': this.hiss('bandpass', 700, 2200, 0.16, 0.24, side, 0.9); break;
      case 'burst': case 'splinter': this.hiss('bandpass', 1300, 260, 0.24, 0.5, side); this.thud(40, side, 0.4); break;
      case 'crumble': case 'parapet': this.hiss('lowpass', 700, 90, 0.6, 0.6, side); this.thud(150, side, 0.6); break;
      case 'splat': this.hiss('lowpass', 900, 220, 0.18, 0.36, side); break;
      case 'coals': this.hiss('highpass', 1800, 5200, 0.5, 0.2, side); break;
      case 'chest': this.brass(350, 0.5, 0.14, side); this.thud(40, side, 0.3); break;
      case 'strike': if (this.every('strike', 0.05)) this.thud(30 + (e.r ?? 1) * 30, side, 0.5); break;
      case 'poor': case 'lightlift': this.tone('square', 150, 120, 0.13, 0.12, side); this.tone('square', 120, 96, 0.16, 0.12, side, 0.13); break;
      case 'vault': this.brass(290, 0.5, 0.2); this.thud(60, 0, 0.5); break;
      case 'cross': for (let k = 0; k < 3; k++) this.thud(9, k % 2 ? 0.2 : -0.2, 0.2); break;
      case 'lift': this.brass(98, 2.4, 0.3); this.hiss('lowpass', 420, 90, 1.6, 0.3); break;
      case 'climbs': for (let k = 0; k < 4; k++) this.thud(26 + k * 9, side, 0.3); this.brass(73, 1.8, 0.3, side, 0.2); break;
      case 'leapt': this.thud(160, 0, 0.8); break;
      case 'roomfell': this.thud(900, 0, 0.9); this.hiss('lowpass', 500, 50, 2.2, 0.8); break;
      case 'cleared': [294, 370, 440].forEach((f, k) => this.brass(f, 1.1, 0.12, 0, k * 0.1)); break;
      case 'dead': this.tone('sawtooth', 160, 30, 1.8, 0.4); break;
      case 'won': [294, 370, 440, 587, 740, 880].forEach((f, k) => this.brass(f, 2.6, 0.14, 0, k * 0.16)); break;
      default:
    }
  }
}
