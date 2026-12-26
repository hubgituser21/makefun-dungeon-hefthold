/** Music written as it plays: a hammered dulcimer over a low pull. It pans to the low side and grows denser as the floor tips. */
const NOTE = (n) => 146.83 * 2 ** (n / 12);
const LANDS = [
  { scale: [0, 2, 3, 5, 7, 9, 10], roots: [0, 0, 5, 3, 0, 10, 5, 7], beat: 0.27, tone: 'triangle' },
  { scale: [0, 1, 3, 5, 7, 8, 10], roots: [0, 1, 0, 5, 0, 1, 10, 0], beat: 0.24, tone: 'sawtooth' },
  { scale: [0, 2, 4, 6, 7, 9, 11], roots: [0, 7, 2, 0, 9, 7, 2, 7], beat: 0.29, tone: 'sine' },
  { scale: [0, 2, 3, 6, 7, 8, 11], roots: [0, 0, 8, 7, 0, 3, 6, 7], beat: 0.25, tone: 'triangle' },
];
const AHEAD = 0.18;

export class Music {
  constructor(sounds) {
    this.sounds = sounds;
    this.at = 0;
    this.k = 0;
    this.luck = 77;
    this.line = 3;
  }

  start() {
    const { ctx } = this.sounds;
    if (this.bus || !ctx) return;
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.34;
    this.dark = ctx.createBiquadFilter();
    this.dark.type = 'lowpass';
    this.dark.frequency.value = 3200;
    this.pan = ctx.createStereoPanner();
    const echo = ctx.createDelay(1);
    echo.delayTime.value = 0.41;
    const back = ctx.createGain();
    back.gain.value = 0.36;
    this.bus.connect(this.dark).connect(this.pan).connect(this.sounds.out);
    this.dark.connect(echo).connect(back).connect(echo);
    back.connect(this.pan);
    this.at = ctx.currentTime + 0.1;
  }

  chance() {
    this.luck = (this.luck * 16807) % 2147483647;
    return this.luck / 2147483647;
  }

  /** Called every frame: how steep the floor is, which way it leans on screen, how many monsters stand, which land. */
  play({ tilt, side, foes, land, boss }) {
    const { ctx } = this.sounds;
    if (!this.bus || ctx.state !== 'running') return;
    this.pan.pan.setTargetAtTime(Math.max(-0.7, Math.min(0.7, side / 18)), ctx.currentTime, 0.3);
    this.dark.frequency.setTargetAtTime(1500 + tilt * 190 + foes * 160, ctx.currentTime, 0.4);
    if (this.at < ctx.currentTime - 0.5) this.at = ctx.currentTime + 0.05;
    const mode = LANDS[land - 1];
    while (this.at < ctx.currentTime + AHEAD) {
      this.beat(mode, tilt, foes, boss);
      this.at += mode.beat * (boss ? 0.82 : 1);
      this.k++;
    }
  }

  beat(mode, tilt, foes, boss) {
    const k = this.k % 12;
    const bar = Math.floor(this.k / 12) % mode.roots.length;
    const root = mode.roots[bar];
    if (k === 0) this.pluck(NOTE(root - 24), 2.6, 0.5, 'sine');
    if (k === 6) this.pluck(NOTE(root - 17), 1.6, 0.26, 'sine');
    if (k % 3 === 0 || (foes > 0 && k % 3 === 2)) this.pluck(NOTE(root + mode.scale[[0, 4, 2, 4][Math.floor(k / 3)]]), 0.8, 0.15, mode.tone);
    const busy = 0.3 + Math.min(0.4, foes * 0.08) + tilt * 0.012;
    if (this.chance() < busy) {
      this.line = Math.max(0, Math.min(13, this.line + Math.round((this.chance() - 0.5) * 5)));
      const n = mode.scale[this.line % 7] + 12 * Math.floor(this.line / 7);
      this.pluck(NOTE(n + 12), 0.9, 0.17, mode.tone);
    }
    if (foes > 0 && (k === 0 || k === 5 || k === 6 || (boss && k % 2 === 0))) this.drum(k === 0 ? 74 : 110, k === 0 ? 0.6 : 0.32);
  }

  pluck(freq, length, gain, tone) {
    const { ctx } = this.sounds;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, this.at);
    g.gain.exponentialRampToValueAtTime(tone === 'sawtooth' ? gain * 0.45 : gain, this.at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, this.at + length);
    g.connect(this.bus);
    for (const [r, v] of [[1, 1], [2.003, 0.35]]) {
      const o = ctx.createOscillator();
      const part = ctx.createGain();
      part.gain.value = v;
      o.type = r === 1 ? tone : 'sine';
      o.frequency.value = freq * r;
      o.connect(part).connect(g);
      o.start(this.at);
      o.stop(this.at + length);
    }
  }

  drum(freq, gain) {
    const { ctx } = this.sounds;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(freq * 1.8, this.at);
    o.frequency.exponentialRampToValueAtTime(freq * 0.6, this.at + 0.16);
    g.gain.setValueAtTime(gain, this.at);
    g.gain.exponentialRampToValueAtTime(0.0001, this.at + 0.24);
    o.connect(g).connect(this.bus);
    o.start(this.at);
    o.stop(this.at + 0.26);
  }
}
