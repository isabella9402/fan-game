// Plays walk.html: taps, walking, talking in both languages, leaving and coming back.
// Usage: npm run build, then node scripts/smoke-walk.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { BASE, goTo, openWalk, ready, serve, SIZES, state, talkTo } from './walk-lib.mjs';

const bubbles = JSON.parse(await readFile(new URL('../content/walk/bubbles.json', import.meta.url), 'utf8'));
const server = await serve();
const browser = await chromium.launch();
const errors = [];
const text = (page) => page.locator('.bubble:not([hidden]) span').innerText();
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

async function says(page, id, lang, who) {
  await talkTo(page, id);
  const { bubble } = await state(page);
  const line = bubbles.find((l) => l.id === bubble.line);
  assert.equal(line.who, who);
  assert.equal(await text(page), line[lang], `${id} in ${lang}`);
}

async function phone() {
  const page = await openWalk(browser, SIZES[1], errors);
  const start = (await state(page)).tile;

  // A real tap on a tile: she moves at once and ends on that very tile.
  const target = [start[0] + 2, start[1] - 2];
  const point = await page.evaluate((t) => window.__walk.tilePoint(...t), target);
  await page.touchscreen.tap(point.x, point.y);
  assert.ok((await state(page)).moving, 'a tap is answered at once');
  await page.waitForFunction(() => !window.__walk.state().moving);
  assert.ok(same((await state(page)).tile, target), `tapped ${target}, stands at ${(await state(page)).tile}`);

  await goTo(page, 'shop-door');
  await goTo(page, 'cafe-door');
  for (const [id, who] of [['jo', 'jo'], ['tess', 'tess'], ['leti', 'leti'], ['passer.02', 'passer'], ['passer.09', 'passer']])
    await says(page, id, 'en', who);
  await page.getByRole('button', { name: '한국어' }).click();
  for (const [id, who] of [['jo', 'jo'], ['tess', 'tess'], ['leti', 'leti'], ['passer.03', 'passer']])
    await says(page, id, 'ko', who);

  // A thumb that misses Tess by 18 px still reaches her.
  await goTo(page, 'cross-middle.8');
  await page.waitForFunction(() => !window.__walk.state().bubble);
  const tess = await page.evaluate(() => window.__walk.personPoint('tess'));
  await page.touchscreen.tap(tess.x - 18, tess.y);
  await page.waitForFunction(() => window.__walk.state().bubble?.who === 'tess');

  const hide = (hidden) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  const asleep = await state(page);
  await page.waitForTimeout(500);
  assert.deepEqual([(await state(page)).running, (await state(page)).frames], [false, asleep.frames], 'no frames while hidden');
  await hide(false);
  await ready(page);
  assert.ok((await state(page)).ms - asleep.ms < 1000, 'time away is not made up');

  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByText('휴대폰을 세로로 돌려 주세요').waitFor();
  await page.waitForFunction(() => !window.__walk.state().running);
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);

  await page.reload();
  await ready(page);
  assert.equal((await state(page)).lang, 'ko', 'the language is remembered');
  await page.getByRole('button', { name: 'English' }).click();
  await goTo(page, 'cafe-door');
  await page.getByRole('button', { name: 'Back to start' }).click();
  await page.waitForFunction((at) => String(window.__walk.state().tile) === at, String(start));

  assert.equal(await page.evaluate(() => Object.keys(localStorage).join()), 'fangame.walk.lang', 'no save is written');
  await page.context().close();
  console.log('phone: tap, shop, cafe, Jo, Tess, Leti and passers in both languages, hidden, rotate, reload, back to start');
}

async function crowd() {
  const page = await openWalk(browser, SIZES[0], errors, 'test=1&crowd=150&fps=1');
  assert.equal((await state(page)).people, 150);
  await goTo(page, 'shop-door');
  await goTo(page, 'cafe-door');
  await page.context().close();
  console.log('crowd: 150 people, walked to both doors');
}

async function desktop() {
  const page = await openWalk(browser, SIZES[3], errors);
  const start = (await state(page)).tile;
  const press = async (key, ms) => {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
    await page.waitForFunction(() => !window.__walk.state().moving);
    return (await state(page)).tile;
  };
  // Start is on a crossing: two tiles up is the pavement under the album shop.
  const up = await press('ArrowUp', 600);
  assert.ok(same(up, [start[0], start[1] - 3]) || same(up, [start[0], start[1] - 2]), `arrow up: ${start} to ${up}`);
  const right = await press('KeyD', 600);
  assert.ok(right[0] >= up[0] + 2 && right[1] === up[1], `D walks right: ${up} to ${right}`);
  const down = await press('KeyS', 300);
  assert.ok(down[1] > right[1], `S walks down: ${right} to ${down}`);
  // Beside Tess, at the shop window.
  await page.evaluate(() => {
    const [x, y] = window.__walk.tileOf('tess');
    window.__walk.go(x + 1, y);
  });
  await page.waitForFunction(() => !window.__walk.state().moving);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__walk.state().bubble);
  await page.context().close();
  console.log('desktop: arrows, WASD, E talks to whoever is near');
}

async function oldGame() {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE);
  await page.getByRole('button', { name: 'Start' }).waitFor();
  await page.close();
  console.log('old prototype: still opens at the main link');
}

let failed = false;
try {
  for (const task of [phone, crowd, desktop, oldGame]) await task();
  assert.deepEqual(errors, [], 'page errors');
  console.log('smoke-walk: all passed, 0 page errors');
} catch (e) {
  failed = true;
  console.error(e.stack, errors);
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
