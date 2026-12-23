// Screenshots of walk.html at five sizes and their real pixel ratios, with checks: no resampled
// canvas, no horizontal scroll, every bubble line fits. Usage: npm run build, then node scripts/shots-walk.mjs
import { mkdir, readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { assertTiles, covered, goTo, openTile, openWalk, serve, SIZES, state, talkTo, tilesAcross } from './walk-lib.mjs';

const out = fileURLToPath(new URL('../shots/walk/', import.meta.url));
const bubbles = JSON.parse(await readFile(new URL('../content/walk/bubbles.json', import.meta.url), 'utf8'));
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const server = await serve();
const browser = await chromium.launch();
const problems = [];
let count = 0;

/** Runs in the page. */
function measure() {
  const bad = [];
  const dpr = devicePixelRatio;
  const canvas = document.querySelector('canvas');
  const rect = canvas.getBoundingClientRect();
  const { zoom } = window.__walk.state();
  const whole = (v) => Math.abs(v - Math.round(v)) < 0.02;
  // Blur: the canvas must show one of its pixels on one device pixel, in whole art pixels.
  if (Math.abs(rect.width * dpr - canvas.width) > 0.02 || Math.abs(rect.height * dpr - canvas.height) > 0.02)
    bad.push(`canvas ${canvas.width}x${canvas.height} shown at ${rect.width * dpr}x${rect.height * dpr} device px`);
  if (canvas.width % zoom || canvas.height % zoom) bad.push(`canvas is not whole art pixels at zoom ${zoom}`);
  if (!whole(rect.left * dpr) || !whole(rect.top * dpr)) bad.push(`canvas starts between device pixels`);
  if (document.scrollingElement.scrollWidth > innerWidth) bad.push('horizontal scroll');
  const frame = document.querySelector('.frame').getBoundingClientRect();
  for (const el of document.querySelectorAll('.top .panel, button, .bubble:not([hidden])')) {
    const r = el.getBoundingClientRect();
    const name = `${el.tagName.toLowerCase()} "${el.textContent.slice(0, 24)}"`;
    if (el.scrollWidth > el.clientWidth + 1) bad.push(`text overflow: ${name}`);
    if (r.left < frame.left - 0.5 || r.right > frame.right + 0.5 || r.top < frame.top - 0.5 || r.bottom > frame.bottom + 0.5)
      bad.push(`outside the frame: ${name}`);
    if (el.tagName === 'BUTTON' && (r.width < 44 || r.height < 44)) bad.push(`tap target ${r.width}x${r.height}: ${name}`);
    if (parseFloat(getComputedStyle(el).fontSize) < 13) bad.push(`text under 13px: ${name}`);
  }
  // Each language in its own font, the switch button included.
  for (const el of document.querySelectorAll('.tag, .title h1, .hint, button, .bubble:not([hidden])')) {
    // The Korean name on the switch has its own three-letter cut.
    const want = !el.matches(':lang(ko)') ? 'WalkText' : el.matches('.switch') ? 'WalkKoName' : 'WalkKo';
    if (getComputedStyle(el).fontFamily.replace(/"/g, '').split(',')[0] !== want) bad.push(`font of ${el.textContent.slice(0, 24)} is not ${want}`);
  }
  if (![...document.fonts].every((f) => f.family.replace(/"/g, '') !== 'WalkKo' || f.status !== 'error')) bad.push('Korean font failed');
  return bad;
}

/** Every line the street can say, in both languages, at this size. */
function measureLines(lines) {
  const bubble = document.querySelector('.bubble');
  const bad = [];
  const was = [bubble.hidden, bubble.firstElementChild.textContent, bubble.lang];
  bubble.hidden = false;
  for (const line of lines)
    for (const lang of ['en', 'ko']) {
      bubble.lang = lang;
      bubble.firstElementChild.textContent = line[lang];
      const rows = bubble.firstElementChild.getClientRects().length;
      if (bubble.scrollWidth > bubble.clientWidth + 1 || rows > 3) bad.push(`${line.id}.${lang}: ${rows} rows`);
    }
  [bubble.hidden, bubble.firstElementChild.textContent, bubble.lang] = was;
  return bad;
}

async function run(size) {
  const tag = `${size.width}x${size.height}`;
  const errors = [];
  const shot = async (page, name, standing = true) => {
    if (standing) (await covered(page)).forEach((c) => problems.push(`${tag} ${name}: ${c} covers the player`));
    (await page.evaluate(measure)).forEach((b) => problems.push(`${tag} ${name}: ${b}`));
    await page.screenshot({ path: `${out}${tag}-${name}.png` });
    count++;
  };
  let page = await openWalk(browser, size, errors, 'test=1&fps=1');
  const s = await state(page);
  const tiles = await tilesAcross(page);
  console.log(`${tag}@${size.dpr}: zoom ${s.zoom}, ${tiles.toFixed(1)} tiles across, art ${JSON.stringify(s.art)}`);
  assertTiles(tiles, tag);
  await shot(page, 'start');
  const to = await openTile(page, 4);
  await page.evaluate((t) => window.__walk.go(...t), to.tile);
  await page.waitForTimeout(120);
  await shot(page, 'marker', false);
  await page.evaluate(() => window.__walk.go(...window.__walk.spot('cafe-door')));
  await page.waitForTimeout(900);
  await shot(page, 'mid-walk', false);
  await goTo(page, 'queue-2');
  await page.waitForTimeout(400);
  await shot(page, 'cafe-queue');
  await talkTo(page, 'leti');
  await shot(page, 'bubble-en');
  await goTo(page, 'shop-door');
  await page.getByRole('button', { name: '한국어' }).click();
  await page.waitForFunction(() => document.documentElement.classList.contains('ko-font'));
  await talkTo(page, 'tess');
  await shot(page, 'bubble-ko');
  (await page.evaluate(measureLines, bubbles)).forEach((b) => problems.push(`${tag} line ${b}`));
  await page.context().close();
  // The Korean HUD with its hint still up, and a Korean bubble over it.
  page = await openWalk(browser, size, errors);
  await page.getByRole('button', { name: '한국어' }).click();
  await page.waitForFunction(() => document.documentElement.classList.contains('ko-font'));
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'ko-hud');
  await talkTo(page, 'leti');
  await shot(page, 'ko-bubble');
  await page.context().close();
  // The farthest and closest levels, reached by the keys (nothing on screen does this).
  page = await openWalk(browser, size, errors);
  for (const [name, key] of [['widest', '-'], ['closest', '+']]) {
    for (let i = 0; i < 12; i++) await page.keyboard.press(key);
    console.log(`${tag} ${name}: zoom ${(await state(page)).zoom}, ${(await tilesAcross(page)).toFixed(1)} tiles`);
    await shot(page, name);
    await talkTo(page, 'tess');
    await shot(page, `${name}-bubble`);
    await page.evaluate(() => window.__walk.go(...window.__walk.spot('start')));
    await page.waitForFunction(() => !window.__walk.state().moving, undefined, { timeout: 90_000 });
  }
  await page.context().close();
  // The first build's view, to compare.
  page = await openWalk(browser, size, errors, 'test=1&view=128');
  await shot(page, 'view-128');
  await page.context().close();
  errors.forEach((e) => problems.push(`${tag}: ${e}`));
}

try {
  await Promise.all(SIZES.map((size) => run(size).catch((e) => problems.push(`${size.width}: ${e.message.split('\n')[0]}`))));
} finally {
  await browser.close();
  server.close();
}
console.log(`${count} screenshots in ${out}`);
console.log(`violations: ${problems.length}`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
