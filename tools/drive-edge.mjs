/** Starts a headless Edge of its own on the real graphics card, and drives one page in it: open, press, move, look, close. */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const rest = (ms) => new Promise((go) => setTimeout(go, ms));

export async function openEdge({ width = 1280, height = 800, url = 'about:blank', mute = true } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'hefthold-edge-'));
  const child = spawn(EDGE, [
    '--headless=new', '--use-angle=d3d11', '--force_high_performance_gpu', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${width},${height}`, '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-sync', '--autoplay-policy=no-user-gesture-required', ...(mute ? ['--mute-audio'] : []), 'about:blank',
  ], { stdio: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let k = 0; k < 100 && !existsSync(portFile); k++) await rest(100);
  await rest(150);
  const port = readFileSync(portFile, 'utf8').split('\n')[0].trim();
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const socket = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((go, no) => { socket.onopen = go; socket.onerror = no; });
  const waiting = new Map();
  const troubles = [];
  let id = 0;
  socket.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) {
      const w = waiting.get(d.id);
      waiting.delete(d.id);
      if (d.error) w.no(new Error(d.error.message));
      else w.go(d.result);
    } else if (d.method === 'Runtime.exceptionThrown') troubles.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
    else if (d.method === 'Runtime.consoleAPICalled') troubles.push(`${d.params.type}: ${d.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  };
  const send = (method, params = {}) => new Promise((go, no) => {
    waiting.set(++id, { go, no });
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const page = {
    send, troubles, rest,
    async go(to) {
      await send('Page.navigate', { url: to });
      await rest(400);
    },
    async ask(code) {
      const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async until(code, ms = 30000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await page.ask(code).catch(() => false)) return true;
        await rest(60);
      }
      throw new Error(`waited in vain for ${code}\n${troubles.join('\n')}`);
    },
    async look(file, quality = 85) {
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality });
      writeFileSync(file, Buffer.from(data, 'base64'));
    },
    key: (type, code, key = code) => send('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: keyNumber(code) }),
    mouse: (type, x, y, more = {}) => send('Input.dispatchMouseEvent', { type, x, y, ...more }),
    async close() {
      socket.close();
      try {
        execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      } catch { /* it had gone already */ }
      await rest(500);
      rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
    },
  };
  if (url !== 'about:blank') await page.go(url);
  return page;
}

const keyNumber = (code) => {
  if (code.startsWith('Key')) return code.charCodeAt(3);
  if (code.startsWith('Digit')) return code.charCodeAt(5);
  return { Space: 32, ShiftLeft: 16, Tab: 9, Escape: 27, Enter: 13 }[code] ?? 0;
};

/** The name of the graphics card the page draws with. */
export const CARD = `(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL); })()`;
