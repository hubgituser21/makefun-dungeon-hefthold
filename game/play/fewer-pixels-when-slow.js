/** Watches how long frames take and gives up sharpness, never speed: a slow machine draws fewer pixels. */
const STEPS = [1, 0.8, 0.62, 0.5];

export class Pace {
  constructor(resize) {
    this.resize = resize;
    this.level = 0;
    this.slow = 0;
    this.last = 0;
  }

  get share() {
    return STEPS[this.level];
  }

  /** Called with every frame's time stamp. Forty slow frames in a row's worth lowers the picture one step. */
  tick(now) {
    const gone = now - this.last;
    this.last = now;
    if (gone > 250) return;
    this.slow = Math.max(0, this.slow + (gone > 23 ? 1 : -0.6));
    if (this.slow < 40 || this.level === STEPS.length - 1) return;
    this.slow = 0;
    this.level++;
    this.resize();
  }
}
