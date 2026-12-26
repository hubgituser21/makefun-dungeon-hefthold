/**
 * Plays the real page in real time with real key and mouse events: node tests/plays-by-keyboard.mjs <port> <seconds> [seed] [folder for pictures]
 * The autopilot only decides; every step, blow, dash and throw goes through the keyboard and the mouse like a person's.
 */
import { CARD, openEdge } from '../tools/drive-edge.mjs';

const [port = '8080', seconds = '60', seed = '1', folder = '', room = ''] = process.argv.slice(2);
const page = await openEdge({ width: 1280, height: 800 });
const held = new Set();
const KEY = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ShiftLeft: 'Shift' };

async function hold(code, on) {
  if (on === held.has(code)) return;
  if (on) held.add(code);
  else held.delete(code);
  await page.key(on ? 'keyDown' : 'keyUp', code, KEY[code]);
}

async function tap(code, key = code) {
  await page.key('keyDown', code, key);
  await page.key('keyUp', code, key);
}

const DECIDE = `(() => {
  const g = hefthold; const w = g.world; const p = w.weigher; const r = w.rooms[w.here];
  const wish = g.pilot(w, g.bot); const c = Math.cos(g.picture.camera.yaw), s = Math.sin(g.picture.camera.yaw);
  const at = g.picture.camera.onScreen(...g.picture.placeOf(wish.ax ?? p.x, wish.az ?? p.z, 0), innerWidth, innerHeight);
  return { mode: g.mode, here: w.here, floor: w.floor, hp: Math.round(p.hp), across: wish.mx * c - wish.mz * s, ahead: -(wish.mx * s + wish.mz * c),
    swing: !!wish.swing, dash: !!wish.dash, use: !!wish.use, throwIt: !!wish.throwIt, brace: !!wish.brace, stop: (wish.stop ?? p.stop) - g.keys.stop, slot: wish.slot ?? g.keys.slot, slotNow: g.keys.slot,
    x: Math.max(5, Math.min(1275, at.x)), y: Math.max(5, Math.min(795, at.y)), frames: g.frames, slow: g.slow, foes: r.bodies.filter(b => b.kind === 'foe').length, tipped: w.tippedOff, killed: w.killed, secrets: w.secretsFound };
})()`;

try {
  await page.go(`http://localhost:${port}/?seed=${seed}${room ? `&room=${room}` : ''}`);
  console.log(await page.ask(CARD));
  await page.until('Boolean(globalThis.hefthold)', 10000);
  await page.ask(`(async () => { const m = await import('./bots/autopilot-finds-the-way-down.js'); const g = hefthold; g.pilot = m.think; g.frames = 0; g.slow = [];
    const f = g.frame.bind(g); g.frame = (t) => { const a = performance.now(); f(t); const b = performance.now() - a; g.frames++; if (b > 14) g.slow.push([g.world.here, +b.toFixed(1)]); }; })()`);
  await page.rest(1500);
  await tap('Enter');
  await page.rest(200);
  const begun = Date.now();
  let mouse = false;
  let last = '';
  let shots = 0;
  let n = 0;
  const rooms = [];
  while (Date.now() - begun < seconds * 1000) {
    const d = await page.ask(DECIDE);
    n++;
    if (d.here !== last) {
      rooms.push(`${d.here}@${((Date.now() - begun) / 1000).toFixed(0)}s hp${d.hp}`);
      last = d.here;
    }
    if (d.mode === 'dead') {
      rooms.push('DIED');
      for (const code of [...held]) await hold(code, false);
      await tap('Enter');
      await page.rest(300);
      continue;
    }
    if (d.mode === 'won') { rooms.push('WON'); break; }
    await page.mouse('mouseMoved', d.x, d.y, mouse ? { button: 'left', buttons: 1 } : {});
    await hold('KeyD', d.across > 0.38);
    await hold('KeyA', d.across < -0.38);
    await hold('KeyW', d.ahead > 0.38);
    await hold('KeyS', d.ahead < -0.38);
    await hold('ShiftLeft', d.brace);
    if (d.stop !== 0) await page.mouse('mouseWheel', d.x, d.y, { deltaX: 0, deltaY: Math.sign(d.stop) * 100 });
    if (d.slot !== d.slotNow) await tap(`Digit${d.slot + 1}`, String(d.slot + 1));
    if (d.swing !== mouse) {
      mouse = d.swing;
      await page.mouse(mouse ? 'mousePressed' : 'mouseReleased', d.x, d.y, { button: 'left', clickCount: 1 });
    }
    if (d.dash) await tap('Space', ' ');
    if (d.use) await tap('KeyE', 'e');
    if (d.throwIt) {
      await page.mouse('mousePressed', d.x, d.y, { button: 'right', clickCount: 1 });
      await page.mouse('mouseReleased', d.x, d.y, { button: 'right', clickCount: 1 });
    }
    if (folder && Date.now() - begun > (shots + 1) * 4000 && shots < 40) await page.look(`${folder}/live${String(++shots).padStart(2, '0')}.jpg`, 80);
  }
  const d = await page.ask(DECIDE);
  console.log(rooms.join('  '));
  console.log({ floor: d.floor, hp: d.hp, tipped: d.tipped, killed: d.killed, secrets: d.secrets, fps: (d.frames / ((Date.now() - begun) / 1000)).toFixed(1), slowFrames: d.slow.length, worst: d.slow.sort((a, b) => b[1] - a[1]).slice(0, 5), decisions: n });
  if (page.troubles.length) console.log('TROUBLE', page.troubles.slice(0, 6).join('\n').slice(0, 2500));
} finally {
  await page.close();
}
