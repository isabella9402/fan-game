// Plays the built game to STAGE CLEAR with real taps: English won, Korean missed, reloading on the
// way. Run after a build: node scripts/clear_stage.mjs
import { chromium } from 'playwright';
import { openGame, play, readSave, ready } from './stage-lib.mjs';
import { serve } from './walk-lib.mjs';

const RUNS = [
  { lang: 'en', won: true },
  { lang: 'ko', won: false },
];
const size = { width: 390, height: 844, dpr: 3 };

const server = await serve();
const browser = await chromium.launch();
let failed = false;
try {
  for (const run of RUNS) {
    const errors = [];
    const label = `${run.lang} ${run.won ? 'won' : 'missed'}`;
    const started = Date.now();
    const page = await openGame(browser, size, errors);
    let reloads = 0;
    const save = await play(page, {
      ...run,
      reload: async (where) => {
        const before = await readSave(page);
        await page.reload();
        await ready(page);
        const after = await readSave(page);
        for (const key of ['queue', 'at', 'cards', 'money', 'quests', 'challenge', 'bias', 'player']) {
          if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) throw new Error(`${label}: reload at "${where}" changed ${key}`);
        }
        reloads++;
      },
    });
    const done = save.done['kpop.y1.s3'];
    if (done?.result !== (run.won ? 'won' : 'missed')) throw new Error(`${label}: ended ${JSON.stringify(done)}`);
    if (save.stage.phase !== 'play' || save.queue.length) throw new Error(`${label}: something is still open`);
    if (run.won && !done.side.length) throw new Error(`${label}: the side job was not done`);
    if (reloads < 5) throw new Error(`${label}: only ${reloads} reloads`);
    const extras = await page.evaluate(() => window.__game.state().extras);
    if (!extras) throw new Error(`${label}: nothing new in the room`);
    if (errors.length) throw new Error(`${label}: ${errors.join('\n')}`);
    console.log(`ok ${label}: STAGE CLEAR (${done.result}), ${reloads} reloads, ${extras} new things in the room, 0 errors, ${Math.round((Date.now() - started) / 1000)} s`);
    await page.context().close();
  }
} catch (e) {
  console.error(e);
  failed = true;
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
