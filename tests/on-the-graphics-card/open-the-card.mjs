/** Opens a headless Edge on a page that can reach the NVIDIA card, serves it this repository, and watches the card's heat. */
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openEdge } from '../../tools/drive-edge.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.wgsl': 'text/plain' };
export const HOT = 75;

export const heat = () => new Promise((done) => execFile('nvidia-smi', ['--query-gpu=temperature.gpu,power.draw', '--format=csv,noheader,nounits'], (e, out) => {
  const [degrees, watts] = e ? [0, 0] : out.split(',').map(Number);
  done({ degrees, watts });
}));

export async function openTheCard() {
  const server = createServer(async (request, answer) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)).replace(/^[\\/]+/, '');
    try {
      if (!/^(game|tests)[\\/]/.test(path)) throw new Error('not served');
      const body = await readFile(join(ROOT, path));
      answer.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      answer.end(body);
    } catch {
      answer.writeHead(404);
      answer.end();
    }
  });
  await new Promise((go) => server.listen(0, '127.0.0.1', go));
  const page = await openEdge({ width: 320, height: 200 });
  await page.go(`http://localhost:${server.address().port}/tests/on-the-graphics-card/page.html`);
  const close = async () => {
    await page.close();
    server.close();
  };
  return { page, close };
}
