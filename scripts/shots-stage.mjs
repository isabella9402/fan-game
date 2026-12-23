// Screenshots of every screen of stage 3 at every phone and computer size, in both languages, with
// the layout checked on each. Run after a build: node scripts/shots-stage.mjs [folder]
// The stage is played with real taps: English won, Korean missed. A second argument such as
// 320x568 looks at that size alone.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { openGame, play, ready } from './stage-lib.mjs';
import { serve, SIZES } from './walk-lib.mjs';

const OUT = process.argv[2] ?? 'shots/stage';
const ASKED = process.argv[3] ? [process.argv[3]] : ['320x568', '390x844', '430x932', '1280x800'];
const WANTED = SIZES.filter((s) => ASKED.includes(`${s.width}x${s.height}`));
/** An iPhone with a notch: status bar above, home bar below. */
const NOTCH = { top: 47, bottom: 34, left: 0, right: 0 };
const RUNS = [
  { lang: 'en', won: true },
  { lang: 'ko', won: false },
];

/** What is wrong with the screen as it stands. */
const faults = (page, insets) =>
  page.evaluate((safe) => {
    const out = [];
    if (document.documentElement.scrollWidth > innerWidth) out.push(`the page scrolls sideways (${document.documentElement.scrollWidth})`);
    const frame = document.querySelector('.frame').getBoundingClientRect();
    const name = (el) => `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}"`;
    const panels = [...document.querySelectorAll('.frame .full, .frame .scrim, .frame .bottomsheet')];
    const over = panels.at(-1) ?? document.querySelector('.frame');
    const seen = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    };
    /** Under a panel is not on the screen; inside a list it may be further down. */
    // Not the atlas behind a picture (it is cut there), nor a mark over something off the screen.
    const live = [...document.querySelectorAll('.frame *')].filter(
      (el) => seen(el) && !el.closest('.cut, .mark, .arrowmark') && (over.contains(el) || !panels.length),
    );
    for (const el of live) {
      const r = el.getBoundingClientRect();
      const list = el.closest('.scroll');
      const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const touch = el.matches('button, input, [role=button]:not(.term)');
      if (text) {
        if (parseFloat(getComputedStyle(el).fontSize) < 13) out.push(`small text: ${name(el)} ${getComputedStyle(el).fontSize}`);
        if (getComputedStyle(el).display !== 'inline' && el.scrollWidth > el.clientWidth + 1) out.push(`cut text: ${name(el)}`);
      }
      if (list && el.getBoundingClientRect().right > list.getBoundingClientRect().right + 1) out.push(`cut at the side: ${name(el)}`);
      if (touch && (r.width < 43.5 || r.height < 43.5)) out.push(`touch target ${Math.round(r.width)}x${Math.round(r.height)}: ${name(el)}`);
      if (!text && !touch) continue;
      if (r.left < frame.left - 1 || r.right > frame.right + 1) out.push(`off the side: ${name(el)}`);
      if (list) continue;
      if (r.top < frame.top + safe.top - 1 || r.bottom > frame.bottom - safe.bottom + 1) out.push(`in the unsafe area or off screen: ${name(el)}`);
    }
    // A list that scrolls must not scroll sideways.
    for (const list of document.querySelectorAll('.frame .scroll')) if (list.scrollWidth > list.clientWidth + 1) out.push(`a list scrolls sideways: ${name(list)}`);
    // Signs must not lie over one another.
    const signs = (panels.length ? [] : [...document.querySelectorAll('.sign')]).filter(seen).map((el) => el.getBoundingClientRect());
    signs.forEach((a, i) =>
      signs.slice(i + 1).forEach((b) => {
        if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) out.push('two signs overlap');
      }),
    );
    // The dialogue is three lines at most.
    const line = document.querySelector('.box .line');
    if (line) {
      const rows = new Set([...line.querySelectorAll('[data-word]')].flatMap((w) => [...w.getClientRects()].map((r) => Math.round(r.top / 8))));
      if (line.scrollHeight > line.clientHeight + 2 || rows.size > 6) out.push('dialogue longer than three lines');
    }
    return [...new Set(out)];
  }, insets);

mkdirSync(OUT, { recursive: true });
const server = await serve();
const browser = await chromium.launch();
const bad = [];
let count = 0;
try {
  for (const size of WANTED) {
    for (const run of RUNS) {
      const errors = [];
      const tag = `${size.width}x${size.height}-${run.lang}`;
      const phone = size.width < 600;
      const insets = phone && size.width === 390 ? NOTCH : undefined;
      const page = await openGame(browser, size, errors, { insets });
      const shot = async (name) => {
        await page.screenshot({ path: `${OUT}/${tag}-${name}.png` });
        count++;
        for (const f of await faults(page, insets ?? { top: 0, bottom: 0 })) bad.push(`${tag}-${name}: ${f}`);
      };
      await play(page, {
        ...run,
        shot,
        reload: async () => {
          await page.reload();
          await ready(page);
        },
      });
      bad.push(...errors.map((e) => `${tag}: ${e}`));
      console.log(`${tag}: done`);
      await page.context().close();
    }
  }
} catch (e) {
  console.error(e);
  bad.push(String(e));
} finally {
  await browser.close();
  server.close();
}
console.log(`${count} screenshots in ${OUT}, violations ${bad.length}`);
for (const line of bad) console.log(`  ${line}`);
process.exit(bad.length ? 1 : 0);
