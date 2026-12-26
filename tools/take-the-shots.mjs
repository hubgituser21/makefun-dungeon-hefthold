/** Takes the screenshots from the running game: node tools/take-the-shots.mjs <port> <folder> [1=name?query ...] */
import { mkdirSync, statSync } from 'node:fs';
import { CARD, openEdge } from './drive-edge.mjs';

const [port = '8080', folder = 'screenshots', ...asked] = process.argv.slice(2);
const NAMES = { 1: '01-every-coin-tips-the-room', 2: '02-what-fell-is-waiting-below', 3: '03-the-bailiff-on-one-beam', 4: '04-the-dungeon-hangs-in-one-piece' };
const jobs = asked.length ? asked : Object.keys(NAMES);
mkdirSync(folder, { recursive: true });
const page = await openEdge({ width: 1280, height: 800 });
try {
  await page.go(`http://localhost:${port}/`);
  const card = await page.ask(CARD);
  if (!/NVIDIA/.test(card)) throw new Error(`drawn by the wrong card: ${card}`);
  console.log(card);
  for (const job of jobs) {
    const [shot, more = ''] = job.split('?');
    await page.go(`http://localhost:${port}/?shot=${shot}&${more}`);
    await page.until("document.documentElement.dataset.shot === 'ready'", 20000);
    await page.rest(700);
    const [, tag = ''] = more.match(/tag=([\w-]+)/) ?? [];
    const file = `${folder}/${NAMES[shot]}${tag}.jpg`;
    let quality = 88;
    do {
      await page.look(file, quality);
      quality -= 4;
    } while (statSync(file).size > 250 * 1024 && quality > 50);
    const said = await page.ask("document.querySelector('.plan').textContent + ' | ' + document.querySelector('.tilt').textContent");
    console.log(file, `${Math.round(statSync(file).size / 1024)} KiB`, said);
  }
  if (page.troubles.length) console.log(page.troubles.slice(0, 5).join('\n').slice(0, 2500));
} finally {
  await page.close();
}
