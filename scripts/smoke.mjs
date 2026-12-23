// Plays the built game end to end: two full 7-week runs (a clean win; two misses and the home
// ending), then every branch of the ticket rush from saves built by the engine, and the earlier
// double-tap, stale-tab and sideways checks. Usage: npm run build, then node scripts/smoke.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {
  advance, book, catchNightSeat, fakeMiss, fillPlan, holdSeat, inject, loadEngine, mash, middle, openPage, openSection, payNow, pool, prepare,
  readSave, rushSave, SAVE_KEY, screenName, serve, settled, sit, stage, tap, typeCaptcha, URL_BASE, winSale,
} from './lib.mjs';

const E = await loadEngine();
const server = await serve();
const browser = await chromium.launch();
const errors = [];
const PHONE = { width: 390, height: 844 };

const comparable = ({ savedAt, ...rest }) => rest;
const heading = (page) => page.locator('.body h2').first().textContent();
const text = (page) => page.locator('.body').innerText();
const choiceCount = async (page) => Object.keys((await readSave(page))?.choices ?? {}).length;
const rushOf = async (page) => (await readSave(page)).rush;
const continueOn = (page) => tap(page, 'Continue');

/** Two thumb taps 80 ms apart on the same spot. */
async function doubleTap(page, locator) {
  await settled(page);
  const box = await locator.boundingBox();
  const at = [box.x + box.width / 2, box.y + box.height / 2];
  await page.touchscreen.tap(...at);
  await page.waitForTimeout(80);
  await page.touchscreen.tap(...at);
}

async function showWholeBurst(page) {
  const all = page.getByRole('button', { name: 'Show all messages' });
  if (await all.count()) await tap(page, all);
}

/** Reload, continue from the title if it shows, and demand the same place and the same save. */
async function reload(page, where) {
  if ((await screenName(page)) === 'chat') await showWholeBurst(page);
  const before = await readSave(page);
  const screen = await screenName(page);
  await page.reload();
  if ((await screenName(page)) === 'title') await tap(page, 'Continue');
  assert.equal(await screenName(page), screen, `${where}: screen after reload`);
  assert.deepEqual(comparable(await readSave(page)), comparable(before), `${where}: save after reload`);
}

/** Bubbles come on their own, and not while the tab is hidden. */
async function checkArrival(page) {
  const count = () => page.locator('.bubble').count();
  const hide = (hidden) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  const before = await count();
  await page.waitForTimeout(1600);
  assert.equal(await count(), before, 'no bubble arrives while hidden');
  await hide(false);
  await page.waitForFunction((n) => document.querySelectorAll('.bubble').length > n, before, { timeout: 3000 });
}

/** Story taps done as double taps: none may choose something or skip a reply. */
async function doubleTapStory(page, name) {
  const first = page.locator('.actions button:not(:disabled)').first();
  await settled(page);
  const choosing = (await page.locator('.actions button.choice').count()) > 0;
  const before = await choiceCount(page);
  const step = (await readSave(page)).at;
  await doubleTap(page, first);
  await page.waitForTimeout(100);
  assert.equal(await choiceCount(page), before + (choosing ? 1 : 0), `${name}: a double tap picked an extra choice`);
  if (choosing) assert.deepEqual((await readSave(page)).at, step, `${name}: a double tap skipped the reply`);
}

/** Seven weeks through the UI; `rush` handles the ticket days. */
async function playWeeks({ label, plans, rush, ending, answer }) {
  const page = await openPage(browser, PHONE, errors);
  await tap(page, 'Start');
  const reloaded = new Set();
  const once = async (key) => {
    if (reloaded.has(key)) return;
    reloaded.add(key);
    await reload(page, `${label} ${key}`);
  };
  const weeks = new Set();
  let arrival = false;

  for (let i = 0; i < 600; i++) {
    await settled(page);
    const name = await screenName(page);
    const save = await readSave(page);
    if (save) weeks.add(save.at.week);
    if (name.startsWith('end-')) {
      assert.equal(name, ending, `${label}: ending`);
      assert.equal(weeks.size, 7, `${label}: weeks seen`);
      await once('end');
      for (const phase of ['news', 'plan', 'live', 'chat', 'recap']) assert.ok(reloaded.has(phase), `${label}: no reload in ${phase}`);
      return { page, arrival };
    }
    if (name.startsWith('ticket-')) {
      await rush(page, save);
      continue;
    }
    if (name === 'plan' && !reloaded.has('plan')) {
      // Reload with a half-filled week.
      await page.locator('[data-action="rest"]').click();
      await once('plan');
      await page.locator('.slot.filled').click();
    }
    if (name !== 'plan' && save) await once(name);
    if (name === 'chat' && !arrival && (await page.getByRole('button', { name: 'Show all messages' }).count())) {
      await checkArrival(page);
      arrival = true;
    }
    if (name === 'recap' && save.at.week === 7) {
      await doubleTap(page, page.locator('.actions button.primary'));
      await settled(page);
      assert.equal(await screenName(page), ending, `${label}: double tap on Finish stays on the end screen`);
      assert.equal((await readSave(page)).at.ref, 'end', `${label}: the finished save survives`);
      continue;
    }
    if (answer && (name === 'live' || name === 'chat')) await advance(page, name, undefined, answer);
    else if (name === 'live' || name === 'chat') await doubleTapStory(page, `${label} ${name}`);
    else await advance(page, name, plans[(save?.at.week ?? 1) % plans.length]);
  }
  throw new Error(`${label}: never finished`);
}

// ---------- full runs ----------

async function cleanWin() {
  const { page, arrival } = await playWeeks({
    label: 'full win',
    ending: 'end-concert',
    plans: [['work', 'msg', 'rest'], ['work', 'practice', 'browse'], ['msg', 'rest', 'content'], ['msg', 'work', 'rest']],
    rush: async (p) => {
      await stage(p, 'sit');
      // A double tap on "Sit down" must not press 예매하기, which appears under the thumb.
      await doubleTap(p, p.locator('.actions button.primary'));
      await stage(p, 'prep');
      assert.equal((await rushOf(p)).earlyCount, 0, 'a double tap on Sit down pressed 예매하기');
      await prepare(p);
      await book(p);
      assert.ok((await rushOf(p)).number < 1500, 'a press at 20:00:00 gets a low number');
      await typeCaptcha(p);
      // A double tap on a section must not take a seat.
      await doubleTap(p, p.locator('.sections [data-section="B"]'));
      await stage(p, 'map');
      await holdSeat(p);
      await doubleTap(p, p.locator('button.agree'));
      assert.equal(await screenName(p), 'ticket-pay');
      assert.equal((await rushOf(p)).agreed, true);
      assert.equal(await p.locator('.methods button').count(), 0, 'saved card: two taps');
      await p.locator('.actions button.primary').click();
      await stage(p, 'won');
      assert.match(await text(p), /예매가 완료되었습니다[\s\S]*You got a seat![\s\S]*row \d, seat \d[\s\S]*Queue number/);
      await reload(p, 'result');
      await continueOn(p);
    },
  });
  assert.ok(arrival, 'saw arriving bubbles');
  assert.equal((await readSave(page)).ticket, 'won');
  await tap(page, 'Prototype stats');
  const stats = await page.locator('.overlay .stats').innerText();
  assert.match(stats, /ticket: won, queue number \d+, security characters [\d.]+ s, first seat tap [\d.]+ s, already taken \d/);
  console.log('full run, win: passed; saved card, double taps, arriving bubbles, reloads, stats');
  await page.context().close();
}

async function twoMisses() {
  let rushes = 0;
  const { page } = await playWeeks({
    label: 'full home',
    ending: 'end-home',
    plans: [['rest', 'work', 'content'], ['work', 'rest', 'browse']],
    // Last answers and no messages: Jo's bond stays low, so no second tab.
    answer: 'last',
    rush: async (p, save) => {
      await sit(p);
      if (save.rush.round === 'first') {
        await prepare(p);
        await book(p, { late: 3200 });
        await stage(p, 'lost');
        assert.equal(await heading(p), 'Sold out before your turn');
        assert.match(await text(p), /You pressed 3\.\d s after opening and got number [\d,]+\.[\s\S]*Next time:/);
      } else {
        await typeCaptcha(p);
        await stage(p, 'night');
        await stage(p, 'lost', 60_000);
        assert.equal(await heading(p), 'No seat this tour');
        assert.match(await text(p), /3 seats came back tonight, 3 of them in a section you did not have open/);
      }
      rushes++;
      await continueOn(p);
    },
  });
  assert.equal(rushes, 2, 'missed the sale and the night');
  assert.match(await text(page), /The jar by the window says NEXT YEAR/);
  console.log('full run, home: passed; sold out before your turn, night missed, jar ending');
  await page.context().close();
}

// ---------- rush branches ----------

async function open(options) {
  const page = await openPage(browser, PHONE, errors);
  await inject(page, rushSave(E, options));
  return page;
}

async function earlyThenRefresh() {
  const page = await open({});
  await sit(page);
  await prepare(page);
  await tap(page, page.locator('.actions button.big'));
  await stage(page, 'notopen');
  assert.match(await text(page), /예매 오픈 전입니다/);
  await tap(page, page.locator('.body button.wide'));
  await stage(page, 'prep');
  await book(page);
  await stage(page, 'queue');
  assert.equal((await rushOf(page)).earlyCount, 1);
  await page.context().close();
  console.log('rush: early press, refresh, press again');
}

async function phoneClock() {
  // Slow phone by more than 2.6 s: pressing on its 20:00 is after the seats are gone.
  const slow = await open({ seed: (seed) => E.ticket.skewMs({ seed }) < -2700 });
  await sit(slow);
  await prepare(slow, { clock: false });
  assert.equal(await slow.getByTestId('server-clock').count(), 0, 'no server time before 서버시간');
  await book(slow, { by: 'phone' });
  await stage(slow, 'lost');
  assert.match(await text(slow), /Your phone is [23]\.\d s slow[\s\S]*Next time: Open 서버시간/);
  await slow.context().close();
  const fast = await open({ seed: (seed) => E.ticket.skewMs({ seed }) > 1500 });
  await sit(fast);
  await prepare(fast, { clock: false });
  await book(fast, { by: 'phone' });
  await stage(fast, 'notopen');
  await fast.context().close();
  console.log('rush: pressing by the phone clock, slow (sold out) and fast (not open)');
}

async function alreadyTaken() {
  const page = await open({ seed: (seed) => E.ticket.crowdOf({ seed }) < 0.8 });
  await sit(page);
  await prepare(page);
  await book(page);
  await typeCaptcha(page);
  await openSection(page, 'B');
  await page.waitForTimeout(2500);
  // A dot that was free on the snapshot and has been taken since.
  const rush = await rushOf(page);
  const then = E.ticket.saleSeats(rush, 'B', rush.snapAt);
  const now = E.ticket.saleSeats(rush, 'B', Date.now());
  const gone = then.find((cell) => !now.includes(cell));
  assert.ok(gone !== undefined, 'someone bought a seat meanwhile');
  await page.locator('.seat').nth(gone).click();
  assert.match(await text(page), /이미 선택된 좌석입니다[\s\S]*Back rows are safer/);
  assert.equal((await rushOf(page)).misses, 1);
  await holdSeat(page);
  await payNow(page);
  await stage(page, 'won');
  await page.context().close();
  console.log('rush: already-taken hit, then a second pick');
}

async function unsavedCard() {
  const page = await open({});
  await sit(page);
  await prepare(page, { method: null });
  await book(page);
  await typeCaptcha(page);
  await holdSeat(page);
  await stage(page, 'pay');
  await tap(page, page.locator('.methods button').nth(1));
  assert.match(await text(page), /국내 은행 계좌로만 입금할 수 있습니다/);
  await page.locator('button.agree').click();
  assert.equal(await page.locator('.actions button.primary').isDisabled(), true, 'cannot pay by bank transfer');
  await page.locator('.methods button').nth(0).click();
  await page.locator('.actions button.primary').click();
  await page.getByText('카드 인증 중입니다.').waitFor();
  await stage(page, 'won');
  await page.context().close();
  console.log('rush: unsaved card, bank transfer refused, card verified');
}

async function paymentTimeout() {
  const page = await open({});
  await sit(page);
  await prepare(page);
  await book(page);
  await typeCaptcha(page);
  await holdSeat(page);
  await stage(page, 'pay');
  await stage(page, 'lost', 25_000);
  assert.match(await text(page), /결제 시간이 초과되었습니다[\s\S]*not finished within 15 seconds/);
  await page.context().close();
  console.log('rush: payment timeout');
}

async function reloadInQueue() {
  const page = await open({});
  await sit(page);
  await prepare(page);
  await book(page, { late: 300 });
  await stage(page, 'queue');
  const before = await rushOf(page);
  // The trap asks first; cancel keeps the place.
  await tap(page, page.locator('button.trap'));
  await tap(page, page.locator('.dialog button.primary'));
  assert.equal((await rushOf(page)).number, before.number);
  await page.waitForTimeout(800);
  await page.reload();
  await stage(page, 'queue');
  const after = await rushOf(page);
  assert.ok(after.reloaded && after.number > before.number + 1000, `the place is lost: ${before.number} -> ${after.number}`);
  await page.context().close();
  console.log('rush: reload in the queue loses the place; cancel does not');
}

async function joTab() {
  // A quiet night: the tab holds only 7 seats.
  const page = await open({ bond: 8, seed: (seed) => E.ticket.crowdOf({ seed }) < 0.8 });
  await sit(page);
  await prepare(page);
  await book(page, { late: 3200 });
  await stage(page, 'jo-offer');
  assert.match(await text(page), /You pressed 3\.\d s after opening/);
  await tap(page, "Use Jo's tab");
  await stage(page, 'sections');
  await holdSeat(page);
  await payNow(page);
  await stage(page, 'won');
  await page.context().close();
  console.log("rush: sold out, Jo's tab, won on it");
}

async function nightWin() {
  const page = await open({ week: 6, saved: 'card' });
  await sit(page);
  await typeCaptcha(page);
  await stage(page, 'night');
  await catchNightSeat(page, E);
  await payNow(page);
  await stage(page, 'won');
  assert.equal((await readSave(page)).ticket, 'won');
  await page.context().close();
  console.log('rush: night round won');
}

async function tess() {
  const page = await open({ money: 100 });
  assert.match(await text(page), /Tap for Tess/);
  await sit(page);
  await prepare(page, { method: null });
  await book(page);
  await typeCaptcha(page);
  assert.equal(await page.locator('.sections [data-section="A"]').isDisabled(), true, 'no floor seats for Tess');
  await holdSeat(page);
  await payNow(page);
  await stage(page, 'won');
  assert.match(await text(page), /You got Tess her seat![\s\S]*coins stay with you/);
  const save = await readSave(page);
  assert.deepEqual([save.money, save.ticket, save.flags['ticket.friend']], [100, 'lost', 1]);
  await page.context().close();
  console.log('rush: the Tess case');
}

// ---------- impatient thumbs ----------

async function mashBooking() {
  const page = await open({ bond: 3, seed: (seed) => E.ticket.crowdOf({ seed }) < 0.8 });
  await stage(page, 'sit');
  await settled(page);
  // Sit down and keep hammering: the taps may press 예매하기 early, and nothing else.
  await mash(page, await middle(page.locator('.actions button.primary')), 2500);
  let rush = await rushOf(page);
  assert.ok(['prep'].includes(rush.stage) && rush.lost === null, `after mashing Sit down: ${rush.stage}`);
  if (rush.notOpen) await tap(page, page.locator('.body button.wide'));
  await prepare(page);
  const spot = await middle(page.locator('.actions button.big'));
  await page.waitForFunction(() => document.querySelector('[data-testid="server-clock"]')?.textContent.startsWith('20:00'), null, { polling: 'raf', timeout: 45_000 });
  // Hammer 예매하기 from the opening, through the queue and onto the security keys.
  await mash(page, spot, 9000);
  await stage(page, 'captcha');
  rush = await rushOf(page);
  assert.deepEqual([rush.stage, rush.lost, rush.reloaded, rush.codeTries], ['captcha', null, false, 0], 'mashing touched the next screens');
  assert.ok(rush.pressAt - rush.openAt < 500, 'the first mashed press counted at once');
  assert.equal((await page.locator('.typed').innerText()).trim(), '', 'mashing typed a letter');
  assert.equal(await page.getByRole('button', { name: /fake a miss/ }).count(), 0, 'no fake miss on a rush screen');
  await page.context().close();
  console.log('mash: Sit down and 예매하기 lose nothing and touch nothing further on');
}

async function mashPay() {
  const page = await open({});
  await sit(page);
  await prepare(page);
  await book(page);
  await typeCaptcha(page);
  await holdSeat(page);
  await stage(page, 'pay');
  await tap(page, page.locator('button.agree'));
  await mash(page, await middle(page.locator('.actions button.primary')), 3000);
  assert.equal(await screenName(page), 'ticket-won', 'mashing 결제하기 skipped the result');
  const said = await page.locator('.body').innerText();
  await tap(page, 'Continue');
  await tap(page, 'Menu');
  await tap(page, 'Prototype stats');
  const again = await page.locator('.last-result').innerText();
  for (const fact of [/예매가 완료되었습니다/, /Section [ABC]/, /Queue number [\d,]+/]) {
    assert.match(said, fact);
    assert.match(again, fact, 'the result can be read again');
  }
  await page.context().close();
  console.log('mash: 결제하기 leaves the result on screen; stats repeat it');
}

async function mashJoTab() {
  const page = await open({ bond: 8, seed: (seed) => E.ticket.crowdOf({ seed }) < 0.8 });
  await sit(page);
  await prepare(page);
  await book(page, { late: 3200 });
  await stage(page, 'jo-offer');
  await settled(page);
  await mash(page, await middle(page.getByRole('button', { name: "Use Jo's tab" })), 2500);
  // The tab never opened or opened once; either way nothing on it was touched.
  const rush = await rushOf(page);
  assert.ok(['jo-offer', 'map'].includes(rush.stage) && rush.section === null && rush.lost !== 'faked', rush.stage);
  await page.context().close();
  console.log("mash: Use Jo's tab touches nothing further on");
}

async function menuFakeMiss() {
  const page = await open({});
  await sit(page);
  await stage(page, 'prep');
  await tap(page, 'Menu');
  assert.equal(await page.getByRole('button', { name: 'Title screen' }).count(), 0);
  await tap(page, 'Prototype: fake a miss');
  await tap(page, 'Keep playing');
  assert.equal((await rushOf(page)).stage, 'prep');
  await fakeMiss(page);
  await stage(page, 'lost');
  assert.match(await text(page), /fake a miss/);
  await tap(page, 'Menu');
  assert.equal(await page.getByRole('button', { name: /fake a miss/ }).count(), 0, 'only during a rush');
  await page.context().close();
  console.log('menu: fake a miss asks first, only while a rush runs');
}

// ---------- the rest of the game ----------

async function edges() {
  const page = await openPage(browser, PHONE, errors);
  // Removing the rest leaves a shift with no energy: confirm is refused and says why.
  await tap(page, 'Start');
  await advance(page, 'news');
  await fillPlan(page, ['work', 'work', 'work']);
  await tap(page, 'Live this week');
  for (let i = 0; i < 60; i++) {
    await settled(page);
    const name = await screenName(page);
    if (name === 'plan') break;
    await advance(page, name);
  }
  await fillPlan(page, ['rest', 'work', 'content']);
  await page.locator('.slot.filled').first().click();
  await page.locator('[data-action="content"]').click();
  assert.equal(await page.locator('.actions button').textContent(), 'Too tired for that shift');

  await page.setViewportSize({ width: 844, height: 390 });
  assert.ok(await page.getByText('Please turn your phone upright').isVisible());
  assert.ok(await page.locator('.phone').isHidden());
  await page.setViewportSize(PHONE);

  // Another tab moves on: this one blocks on its next write.
  const other = await page.context().newPage();
  await other.goto(`${URL_BASE}old.html`);
  await tap(other, 'Continue');
  await tap(other, other.locator('.slot.filled').first());
  await page.locator('.slot.filled').first().click();
  assert.equal(await screenName(page), 'blocked');
  assert.match(await text(page), /open in another tab\. Reload to continue/);
  assert.equal(await page.locator('button').count(), 1, 'only Reload is offered');

  await page.evaluate((key) => localStorage.setItem(key, '{"v":99}'), SAVE_KEY);
  await page.reload();
  assert.equal(await screenName(page), 'blocked');
  assert.match(await text(page), /newer version/);
  assert.equal(await page.getByRole('button', { name: 'Start' }).count(), 0, 'no Start on a newer save');
  await page.context().close();
  console.log('edges: refused plan, sideways cover, stale tab, newer save');
}

let failed = false;
try {
  const only = process.argv[2];
  const all = [cleanWin, twoMisses, earlyThenRefresh, phoneClock, alreadyTaken, unsavedCard, paymentTimeout, reloadInQueue, joTab, nightWin, tess, mashBooking, mashPay, mashJoTab, menuFakeMiss, edges];
  await pool(
    all.filter((task) => !only || task.name === only).map((task) => async () => {
      try {
        await task();
      } catch (e) {
        e.message = `${task.name}: ${e.message}`;
        throw e;
      }
    }),
    4,
  );
  assert.deepEqual(errors, [], 'page errors');
  console.log('smoke: all passed, 0 page errors');
} catch (e) {
  failed = true;
  console.error(e.stack, errors);
} finally {
  await browser.close();
  server.close();
  await E.close();
}
process.exit(failed ? 1 : 0);
