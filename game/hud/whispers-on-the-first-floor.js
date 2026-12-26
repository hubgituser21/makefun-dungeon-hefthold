/** Says each thing worth knowing once, at the moment it first matters, and never again in that descent. */
const WHISPERS = {
  start: { when: (e, w) => w.floor === 1 && w.rooms[w.here].time > 5, big: 'SLIDE THE BOB', small: 'WHEEL: TIP IS LONG AND QUICK, ROOT IS SLOW AND HEAVY' },
  bridge: { when: (e) => e.some((x) => x.t === 'cross'), big: 'LEAN THE ROOM', small: 'RIGHT CLICK THROWS WEIGHT. WHAT STANDS LOW SLIDES OFF' },
  over: { when: (e) => e.some((x) => x.t === 'landed' && x.kind === 'foe'), big: 'NOT GONE', small: 'IT WAITS ON THE NEXT FLOOR, HURT AND ANGRY' },
  steep: { when: (e, w) => (w.weigher.sliding ?? 0) > 0.5, big: 'YOU ARE SLIDING', small: 'SHIFT BRACES. WALKING UPHILL TIPS IT BACK' },
};

export class Whispers {
  constructor(banners) {
    this.banners = banners;
    this.said = new Set();
  }

  /** Speaks at most one new line for what just happened. */
  hear(events, world) {
    if (world.floor > 2 || this.banners.left > 0) return;
    for (const [name, w] of Object.entries(WHISPERS)) {
      if (this.said.has(name) || !w.when(events, world)) continue;
      this.said.add(name);
      this.banners.show({ big: w.big, small: w.small, rank: 1 }, 3.4);
      return;
    }
  }
}
