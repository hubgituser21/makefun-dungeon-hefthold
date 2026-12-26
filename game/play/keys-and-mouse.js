/** Turns keys and mouse into what the weigher does: walk along the screen, aim at the floor, slide the bob with the wheel. */
const WALK = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const OURS = new Set([...Object.keys(WALK), 'Space', 'Tab', 'KeyE', 'KeyQ', 'KeyM', 'KeyR', 'KeyF', 'ShiftLeft', 'ShiftRight', 'Escape', 'Enter', 'KeyN', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6']);

export class KeysAndMouse {
  constructor(surface) {
    this.down = new Set();
    this.tapped = new Set();
    this.nx = 0;
    this.ny = 0;
    this.left = false;
    this.clicked = false;
    this.throwing = false;
    this.thrown = false;
    this.stop = 2;
    this.slot = 0;
    addEventListener('keydown', (e) => {
      if (!OURS.has(e.code)) return;
      e.preventDefault();
      if (!e.repeat) this.tapped.add(e.code);
      this.down.add(e.code);
      if (!e.repeat && e.code === 'KeyQ') this.throwing = true;
      if (!e.repeat && e.code === 'KeyR') this.slideBob(-1);
      if (!e.repeat && e.code === 'KeyF') this.slideBob(1);
      if (e.code.startsWith('Digit')) this.slot = Number(e.code[5]) - 1;
    });
    addEventListener('keyup', (e) => {
      this.down.delete(e.code);
      if (e.code === 'KeyQ') this.letFly();
    });
    addEventListener('blur', () => {
      this.down.clear();
      this.left = false;
      this.throwing = false;
    });
    const point = (e) => {
      const box = surface.getBoundingClientRect();
      this.nx = ((e.clientX - box.left) / box.width) * 2 - 1;
      this.ny = 1 - ((e.clientY - box.top) / box.height) * 2;
    };
    addEventListener('pointermove', point);
    surface.addEventListener('pointerdown', (e) => {
      point(e);
      if (e.button === 0) {
        this.left = true;
        this.clicked = true;
      }
      if (e.button === 2) this.throwing = true;
    });
    addEventListener('pointerup', (e) => {
      if (e.button === 0) this.left = false;
      if (e.button === 2) this.letFly();
    });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('wheel', (e) => {
      e.preventDefault();
      this.slideBob(Math.sign(e.deltaY));
    }, { passive: false });
  }

  slideBob(way) {
    this.stop = Math.max(0, Math.min(4, this.stop + way));
  }

  letFly() {
    if (this.throwing) this.thrown = true;
    this.throwing = false;
  }

  /** Whether a key went down since the last time this was asked. */
  took(code) {
    return this.tapped.delete(code);
  }

  /** The input for the coming steps. Taps are handed over once. */
  read(camera, room, p) {
    let across = 0;
    let ahead = 0;
    for (const [code, [x, y]] of Object.entries(WALK)) {
      if (!this.down.has(code)) continue;
      across += x;
      ahead += y;
    }
    const n = Math.hypot(across, ahead) || 1;
    const s = Math.sin(camera.yaw);
    const c = Math.cos(camera.yaw);
    const aim = camera.pointOnFloor(room, p, this.nx, this.ny);
    const input = {
      mx: (across * c - ahead * s) / n, mz: (-across * s - ahead * c) / n, ax: aim.x, az: aim.z,
      swing: this.left || this.clicked, dash: this.took('Space'), use: this.took('KeyE'), throwIt: this.thrown,
      brace: this.down.has('ShiftLeft') || this.down.has('ShiftRight'), stop: this.stop, slot: this.slot,
    };
    this.clicked = false;
    this.thrown = false;
    return input;
  }
}
