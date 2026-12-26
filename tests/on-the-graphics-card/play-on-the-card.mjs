/** Hands a list of runs to the card, keeps an eye on its heat, and brings back how each run ended. */
import { heat, HOT, openTheCard } from './open-the-card.mjs';

/** `share` is the part of the time the card may work: half by default, so that a laptop stays cool. */
export async function playOnTheCard(jobs, seconds, { share = Number(process.env.HEFTHOLD_CARD_SHARE) || 0.5, patience = 900 } = {}) {
  const { page, close } = await openTheCard();
  const warm = { degrees: 0, watts: 0, looks: 0, most: 0, pauses: 0 };
  try {
    await page.ask(`globalThis.out = null; globalThis.jobs = ${JSON.stringify(jobs)};
      (async () => {
        globalThis.many = await import('./many-runs-at-once.js');
        const card = await (await import('./worlds-on-the-card.js')).openCard();
        if (!/nvidia/i.test(card.name)) throw new Error('the wrong card: ' + card.name);
        return many.playMany(card, jobs, ${seconds}, ${share});
      })().then((r) => { out = r; }, (e) => { out = { failed: e.message }; }); 0`);
    const until = Date.now() + patience * 1000;
    let out = null;
    let paused = false;
    while (!(out = await page.ask('out')) && Date.now() < until) {
      const now = await heat();
      warm.looks++;
      warm.watts += now.watts;
      warm.degrees = Math.max(warm.degrees, now.degrees);
      warm.most = Math.max(warm.most, now.watts);
      const tooHot = paused ? now.degrees > HOT - 8 : now.degrees > HOT;
      if (tooHot !== paused) {
        paused = tooHot;
        warm.pauses += paused ? 1 : 0;
        await page.ask(`globalThis.many && (many.watch.pause = ${paused}); 0`);
      }
      await page.rest(1500);
    }
    if (!out) throw new Error(`not done after ${patience} s: ${JSON.stringify(await page.ask('({ ...many.watch })'))}`);
    if (out.failed) throw new Error(out.failed);
    return { ...out, warm: { degrees: warm.degrees, watts: warm.watts / warm.looks, most: warm.most, pauses: warm.pauses } };
  } finally {
    await close();
  }
}

export const spentWords = ({ spent, warm }) => `${spent.seconds.toFixed(0)} s on the card, ${spent.busy.toFixed(0)} of them at work; ${warm.watts.toFixed(0)} W on average, ${warm.most.toFixed(0)} at most, ${warm.degrees}°C, ${warm.pauses} pauses to cool`;
