// Plays walk.html: taps, walking, talking in both languages, leaving and coming back.
// Usage: npm run build, then node scripts/smoke-walk.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { artReady, assertTiles, BASE, covered, goTile, goTo, openTile, openWalk, ready, serve, SIZES, state, talkTo, tilesAcross } from './walk-lib.mjs';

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
  const to = await openTile(page);
  await page.touchscreen.tap(to.x, to.y);
  assert.ok((await state(page)).moving, 'a tap is answered at once');
  await still(page);
  assert.ok(same((await state(page)).tile, to.tile), `tapped ${to.tile}, stands at ${(await state(page)).tile}`);

  await goTo(page, 'shop-door');
  await goTo(page, 'cafe-door');
  const passers = (await page.evaluate(() => window.__walk.cast())).filter((id) => id.startsWith('passer'));
  for (const id of ['jo', 'tess', 'leti', passers[1], passers.at(-1)]) await says(page, id, 'en', id.split('.')[0]);
  await page.getByRole('button', { name: '한국어' }).click();
  for (const id of ['jo', 'tess', 'leti', passers[2]]) await says(page, id, 'ko', id.split('.')[0]);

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
  assertTiles(await tilesAcross(page), 'desktop');
  const start = (await state(page)).tile;
  const moved = [];
  for (const [key, axis, sign] of [['ArrowUp', 1, -1], ['ArrowDown', 1, 1], ['ArrowLeft', 0, -1], ['KeyD', 0, 1]]) {
    await goTile(page, ...start);
    const from = (await state(page)).tile;
    await page.keyboard.down(key);
    await page.waitForTimeout(500);
    await page.keyboard.up(key);
    await still(page);
    const to = (await state(page)).tile;
    assert.equal(to[1 - axis], from[1 - axis], `${key} keeps to its line: ${from} to ${to}`);
    assert.ok((to[axis] - from[axis]) * sign >= 0, `${key} the right way: ${from} to ${to}`);
    if (to[axis] !== from[axis]) moved.push(key);
  }
  assert.ok(moved.length >= 3, `keys that walked: ${moved}`);
  // Beside Tess, at the shop window.
  await page.evaluate(() => {
    const [x, y] = window.__walk.tileOf('tess');
    window.__walk.go(x + 1, y);
  });
  await page.waitForFunction(() => !window.__walk.state().moving, undefined, { timeout: 90_000 });
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__walk.state().bubble);
  await page.context().close();
  console.log('desktop: arrows, WASD, E talks to whoever is near');
}

/** The whole-number zoom at the sizes the design names. */
async function zooms() {
  const table = [[320, 568, 2, 3], [375, 667, 2, 3], [375, 812, 3, 5], [390, 844, 3, 5], [430, 932, 3, 6], [1280, 800, 1, 2]];
  const seen = [];
  for (const [width, height, dpr, zoom] of table) {
    const page = await openWalk(browser, { width, height, dpr }, errors);
    const tiles = await tilesAcross(page);
    assert.equal((await state(page)).zoom, zoom, `${width}@${dpr}`);
    assertTiles(tiles, `${width}@${dpr}`);
    seen.push(`${width}@${dpr} x${zoom} ${tiles.toFixed(1)}`);
    await page.context().close();
  }
  console.log(`zoom and tiles across: ${seen.join(', ')}`);
}

async function oldGame() {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE);
  await page.getByRole('button', { name: 'Start' }).waitFor();
  await page.close();
  console.log('old prototype: still opens at the main link');
}

// ---------- regressions found by QA ----------

const still = (page) => page.waitForFunction(() => !window.__walk.state().moving, undefined, { timeout: 90_000 });
const moving = async (page) => (await state(page)).moving;
const middle = (box) => [box.x + box.width / 2, box.y + box.height / 2];

/** World time against wall time while tapping every 30 ms. */
async function tapRate() {
  const page = await openWalk(browser, SIZES[1], errors);
  const clock = () => page.evaluate(() => ({ world: window.__walk.state().ms, wall: performance.now() }));
  const point = await openTile(page, 4);
  const a = await clock();
  let taps = 0;
  for (const end = Date.now() + 3000; Date.now() < end; taps++) {
    await page.touchscreen.tap(point.x, point.y + (taps % 2) * 40);
    await page.waitForTimeout(30);
  }
  const b = await clock();
  const ratio = (b.world - a.world) / (b.wall - a.wall);
  assert.ok(Math.abs(ratio - 1) < 0.02, `${taps} taps: world time x${ratio.toFixed(3)}`);
  await page.context().close();
  console.log(`qa: ${taps} fast taps, world time x${ratio.toFixed(3)}`);
}

async function speech() {
  const page = await openWalk(browser, SIZES[1], errors);
  await talkTo(page, 'tess');
  const { bubble } = await state(page);
  assert.ok(['left', 'right', 'below'].includes(bubble.side), `stands ${bubble.side} of the speaker`);
  // The tail points at the speaker's head.
  const tip = await page.evaluate(() => {
    const el = document.querySelector('.bubble');
    return el.getBoundingClientRect().left + parseFloat(el.style.getPropertyValue('--tail'));
  });
  const head = await page.evaluate(() => window.__walk.personPoint('tess'));
  assert.ok(Math.abs(tip - head.x) <= 3, `tail at ${tip}, speaker at ${head.x}`);
  const tails = await page.evaluate(() => {
    const el = document.querySelector('.bubble');
    const read = () => ['::before', '::after'].map((p) => {
      const s = getComputedStyle(el, p);
      return [s.borderTopStyle, s.borderTopWidth, s.borderBottomStyle, s.borderBottomWidth].join(' ');
    });
    const was = el.classList.contains('below');
    el.classList.remove('below');
    const above = read();
    el.classList.add('below');
    const below = read();
    el.classList.toggle('below', was);
    return { above, below };
  });
  assert.match(tails.above[0], /^solid 9px/, 'tail under a bubble above');
  assert.match(tails.below[0], /solid 9px$/, 'tail over a bubble below');
  // A tap on the bubble is not a walk order.
  await page.touchscreen.tap(...middle(await page.locator('.bubble').boundingBox()));
  assert.equal(await moving(page), false, 'tap on the bubble');
  // Walking away ends it, well before it would have run out.
  await page.evaluate(() => window.__walk.go(...window.__walk.spot('bus-stop')));
  await page.waitForTimeout(200);
  assert.equal((await state(page)).bubble, null, 'bubble after walking away');
  assert.ok(await page.locator('.bubble').isHidden());
  await page.context().close();
  console.log('qa: bubble anchored to the speaker, tail both ways, gone on walking away, takes its own taps');
}

async function cards() {
  const page = await openWalk(browser, SIZES[1], errors);
  for (const card of ['.title', '.hint']) {
    await page.touchscreen.tap(...middle(await page.locator(card).boundingBox()));
    assert.equal(await moving(page), false, `tap on ${card}`);
  }
  const hint = middle(await page.locator('.hint').boundingBox());
  const away = await openTile(page);
  await goTile(page, ...away.tile);
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.hint')).opacity === '0');
  await page.touchscreen.tap(...hint);
  assert.ok(await moving(page), 'the faded hint is out of the way');
  await still(page);

  // A thumb resting on the screen does not stop the other finger.
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id]) => ({ x, y, id })) });
  await touch('touchStart', [[20, 700, 1]]);
  await still(page);
  const there = await openTile(page, 3);
  await touch('touchStart', [[20, 700, 1], [there.x, there.y, 2]]);
  await page.waitForTimeout(100);
  assert.ok((await state(page)).moving, 'second finger');
  await touch('touchEnd', []);
  assert.equal(await page.evaluate(() => visualViewport.scale), 1);
  await page.context().close();
  console.log('qa: cards take their own taps, hint fades, a second finger still taps');
}

/** A thumb just off a small body still reaches it: 44 px of reach around a 39 px person. */
async function nearMiss() {
  const page = await openWalk(browser, SIZES[0], errors);
  await talkTo(page, 'tess');
  await page.evaluate(() => window.__walk.go(...window.__walk.state().tile));
  const tess = await page.evaluate(() => window.__walk.personPoint('tess'));
  const { zoom, dpr } = await state(page);
  const off = (13 * zoom) / dpr + 1.5;
  await page.touchscreen.tap(tess.x + (tess.x < 160 ? -off : off), tess.y);
  await page.waitForFunction(() => window.__walk.state().bubble?.who === 'tess');
  await page.context().close();
  console.log(`qa: a tap ${off.toFixed(1)} px beside Tess's middle, outside her picture, still reaches her`);
}

/**
 * At the far corners of the map: the screen never looks past it, no backdrop shows, and no card or
 * button lies over the player.
 */
async function edges() {
  const under = [];
  for (const [size, query] of [[SIZES[1], 'test=1'], [SIZES[0], 'test=1'], [SIZES[4], 'test=1'], [SIZES[2], 'test=1&view=292'], [SIZES[3], 'test=1']]) {
    const page = await openWalk(browser, size, errors, query);
    const [cols, rows] = (await state(page)).map;
    for (const [x, y] of [[cols >> 1, rows - 1], [0, rows - 1], [cols - 1, rows - 1], [cols - 1, 0], [0, 0]]) {
      await goTile(page, x, y);
      const { view, tile } = await state(page);
      const where = `${size.width}x${size.height} ${query} at ${tile}`;
      assert.ok(view.x >= 0 && view.y >= 0 && view.x + view.width <= view.mapWidth && view.y + view.height <= view.mapHeight + 120 * size.dpr,
        `${where}: ${JSON.stringify(view)}`);
      (await covered(page)).forEach((c) => under.push(`${where}: ${c}`));
      const shot = (await page.screenshot()).toString('base64');
      const flat = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const c = document.createElement('canvas');
        [c.width, c.height] = [image.width, image.height];
        const g = c.getContext('2d');
        g.drawImage(image, 0, 0);
        const pixels = g.getImageData(0, 0, c.width, c.height).data;
        let count = 0;
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i] === 0x2b && pixels[i + 1] === 0x27 && pixels[i + 2] === 0x43) count++;
        return count;
      }, shot);
      assert.equal(flat, 0, `${where}: backdrop on screen`);
    }
    await page.context().close();
  }
  assert.deepEqual(under, [], 'the player is under the HUD');
  console.log('qa: at the corners of the map nothing shows past it and the player is never under the HUD');
}

async function network() {
  // Which pictures fit this map: between a new map and its art, some do not.
  const normal = await openWalk(browser, SIZES[1], errors);
  const { art: fits } = await state(normal);
  await normal.context().close();
  const late = await openWalk(browser, SIZES[1], errors, 'test=1', {
    art: false,
    before: (page) => page.route('**/*.png', async (route) => {
      await new Promise((ok) => setTimeout(ok, 3000));
      await route.continue();
    }),
  });
  assert.deepEqual((await state(late)).art, { ground: false, over: false, people: false }, 'street shows before its pictures');
  await late.touchscreen.tap(195, 500);
  assert.ok(await moving(late), 'and can be walked');
  await artReady(late);
  assert.deepEqual((await state(late)).art, fits);
  await late.context().close();

  // Failed requests are the point here, so they are not errors.
  const lost = [];
  const failed = await openWalk(browser, SIZES[1], lost, 'test=1', { art: false, before: (page) => page.route('**/*.png', (r) => r.abort()) });
  await talkTo(failed, 'tess');
  assert.deepEqual(lost.filter((e) => e.startsWith('pageerror')), []);
  await failed.context().close();

  const hung = await openWalk(browser, SIZES[1], lost, 'test=1', {
    art: false,
    before: (page) => page.route('**/town.street.over-*.png', () => {}),
  });
  await hung.waitForTimeout(9000);
  assert.deepEqual((await state(hung)).art, { ...fits, over: false }, 'one picture never answers');
  assert.ok((await state(hung)).running);
  await hung.context().close();
  console.log('qa: late, failed and unanswered pictures leave a walkable street');
}

async function keys() {
  const page = await openWalk(browser, SIZES[3], errors);
  const beside = async () => {
    const [x, y] = await page.evaluate(() => window.__walk.tileOf('tess'));
    await goTile(page, x + 1, y);
    await page.waitForFunction(() => !window.__walk.state().bubble);
  };
  await beside();
  await page.getByRole('button', { name: '한국어' }).click();
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__walk.state().bubble, null, { timeout: 2000 });
  await page.keyboard.press('Space');
  await page.waitForTimeout(150);
  assert.equal((await state(page)).lang, 'ko', 'Space after a click does not press the button again');
  await page.getByRole('button', { name: '처음으로' }).click();
  const start = (await state(page)).tile;
  await goTile(page, ...(await openTile(page, 4)).tile);
  const stood = (await state(page)).tile;
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await still(page);
  assert.ok(!same((await state(page)).tile, start), `Space after Back to start: from ${stood} back to ${start}`);
  // Tabbed to on purpose, a button still answers Space and Enter.
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    if ((await page.evaluate(() => document.activeElement.textContent)) === 'English') break;
  }
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'English');
  await page.keyboard.press('Space');
  assert.equal((await state(page)).lang, 'en');
  await page.keyboard.press('Enter');
  assert.equal((await state(page)).lang, 'ko');

  // A key takes over from a click walk at the next tile: the long way is dropped.
  await page.evaluate(() => window.__walk.go(...window.__walk.spot('bus-stop')));
  await page.waitForTimeout(300);
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(400);
  await page.keyboard.up('ArrowLeft');
  await still(page);
  const [end, far] = [(await state(page)).tile, await page.evaluate(() => window.__walk.spot('bus-stop'))];
  assert.ok(Math.abs(end[0] - far[0]) + Math.abs(end[1] - far[1]) > 1, `a key drops the walk to the bus: at ${end}`);

  // Keys do not walk her onto somebody.
  await page.evaluate(() => {
    const [x, y] = window.__walk.tileOf('jo');
    window.__walk.go(x, y + 1);
  });
  await page.waitForFunction(() => !window.__walk.state().moving, undefined, { timeout: 90_000 });
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(150);
  await page.keyboard.up('KeyW');
  await still(page);
  assert.notDeepEqual((await state(page)).tile, await page.evaluate(() => window.__walk.tileOf('jo')), 'W onto Jo');
  await page.context().close();
  console.log('qa: keys work after clicks and during a click walk, Tab still presses buttons, nobody is walked onto');
}

async function shortWindow() {
  const page = await openWalk(browser, { width: 911, height: 420, dpr: 1.5 }, errors, 'test=1', { touch: false });
  assert.ok((await state(page)).running);
  assert.ok(await page.locator('.rotate').isHidden(), 'no rotate cover on a computer');
  assert.equal((await page.locator('.frame').boundingBox()).width, 390);
  await page.context().close();
  console.log('qa: a short desktop window plays');
}

let failed = false;
try {
  for (const task of [phone, crowd, zooms, desktop, oldGame, tapRate, speech, nearMiss, cards, edges, network, keys, shortWindow]) await task();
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
