// Plays all 7 weeks three times on the built game and checks what QA found: reloads in every
// phase, double taps, arriving chat bubbles, both kinds of miss, the Tess case and blocked saves.
// Usage: npm run build, then node scripts/smoke.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {
  advance, fillPlan, openPage, pressCountdown, readSave, SAVE_KEY, screenName, serve, settled, takeSeat, tap, URL_BASE,
} from './lib.mjs';

const server = await serve();
const browser = await chromium.launch();
const errors = [];
const PHONE = { width: 390, height: 844 };

const comparable = ({ savedAt, ...rest }) => rest;
const heading = (page) => page.locator('.body h2').first().textContent();
const choiceCount = async (page) => Object.keys((await readSave(page))?.choices ?? {}).length;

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

async function reloadOnMap(page) {
  await page.locator('.seats').waitFor();
  const before = (await readSave(page)).rush;
  const free = await page.locator('.seat.free').count();
  await page.waitForTimeout(1100);
  await page.reload();
  // A live sale skips the title: seats are going.
  assert.equal(await screenName(page), 'ticket-map', 'mid-map reload lands on the map');
  const after = (await readSave(page)).rush;
  assert.deepEqual([after.seats, after.mapAt, after.group], [before.seats, before.mapAt, before.group], 'same map carries on');
  const left = await page.locator('.seat.free').count();
  assert.ok(left < free, `time away still takes seats (${free} -> ${left})`);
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

async function play({ label, plans, rush, onRecap, ending, answer }) {
  const page = await openPage(browser, PHONE, errors);
  await tap(page, 'Start');
  const reloaded = new Set();
  const once = async (key) => {
    if (reloaded.has(key)) return;
    reloaded.add(key);
    await reload(page, `${label} ${key}`);
  };
  const weeks = new Set();
  const seen = { arrival: false, jo: false };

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
      return { page, seen, reloaded };
    }
    if (name.startsWith('ticket-')) {
      await rush(page, save, once);
      continue;
    }
    if (name === 'plan' && !reloaded.has('plan')) {
      // Reload with a half-filled week.
      await page.locator('[data-action="rest"]').click();
      await once('plan');
      await page.locator('.slot.filled').click();
    }
    if (name !== 'plan' && save) await once(name);
    if (name === 'chat') {
      if (!seen.arrival && (await page.getByRole('button', { name: 'Show all messages' }).count())) {
        await checkArrival(page);
        seen.arrival = true;
      }
      if ((await page.locator('.thread').innerText()).includes('that one hurt')) seen.jo = true;
    }
    if (name === 'recap') await onRecap?.(page, save);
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

const factsText = (page) => page.locator('.body').innerText();

async function winRun() {
  const { page, seen } = await play({
    label: 'run 1 (win)',
    ending: 'end-concert',
    // Two shifts before the sale pay for the trip.
    plans: [['work', 'msg', 'rest'], ['work', 'practice', 'browse'], ['msg', 'rest', 'content'], ['msg', 'work', 'rest']],
    onRecap: async (p, save) => {
      if (save.plan.includes('practice')) assert.match(await factsText(p), /window is wider.*0\.6 s of zero/s);
    },
    rush: async (p, save, once) => {
      await once('ticket-choose');
      // Slower seats so the reload check cannot run out of them.
      await tap(p, p.getByRole('button', { name: /Relaxed mode/ }));
      await tap(p, p.locator('[data-tier="normal"]'));
      await pressCountdown(p);
      await once('ticket-queue');
      await reloadOnMap(p);
      // A double tap on the lowest free seat must not type on the keypad that replaces it.
      await doubleTap(p, p.locator('.seat.free').last());
      if ((await screenName(p)) === 'ticket-code') assert.equal((await p.locator('.typed').innerText()).trim(), '', 'a digit was typed by a double tap');
      assert.equal(await takeSeat(p), 'ticket-won', 'front of the queue in relaxed mode gets a seat');
      assert.match(await factsText(p), /You tapped .*front of the queue/s);
      await once('ticket-won');
      await tap(p, 'Continue');
    },
  });
  assert.ok(seen.arrival, 'saw arriving bubbles');
  assert.equal((await readSave(page)).ticket, 'won');
  await tap(page, 'Prototype stats');
  const stats = await page.locator('.overlay .stats').innerText();
  assert.match(stats, /Week 7: \d+ s/);
  assert.match(stats, /ticket: won, tapped \d+ ms (early|late)/);
  console.log('run 1 (win): passed; double taps, arriving bubbles, reloads incl. mid seat map');
  await page.context().close();
}

async function homeRun() {
  let misses = 0;
  const { page, seen } = await play({
    label: 'run 2 (home)',
    ending: 'end-home',
    plans: [['work', 'msg', 'rest'], ['work', 'msg', 'browse'], ['msg', 'rest', 'content'], ['msg', 'work', 'rest']],
    rush: async (p, save, once) => {
      await once('ticket-choose');
      if (save.rush.round === 'first') {
        await tap(p, p.locator('[data-tier="normal"]'));
        await pressCountdown(p, 'early');
        await p.locator('[data-reason="sold-out-before-turn"]').waitFor();
        assert.equal(await heading(p), 'Sold out before your turn');
        assert.match(await factsText(p), /You tapped [\d.]+ s early.*back of the queue.*Next time: Within 0\.4 s of zero puts you at the front \(0\.6 s with practice\)/s);
      } else {
        await tap(p, 'Prototype: fake a miss');
        assert.equal(await heading(p), 'No seat this year');
      }
      misses++;
      await tap(p, 'Continue');
    },
  });
  assert.equal(misses, 2, 'missed the sale and the returns');
  assert.ok(seen.jo, "Jo's message after the second miss");
  assert.match(await factsText(page), /The jar by the window says NEXT YEAR/);
  console.log("run 2 (home): passed; back of queue sold out, second miss, Jo's message, jar ending");
  await page.context().close();
}

async function tessRun() {
  let nothing = false;
  const { page } = await play({
    label: 'run 3 (Tess)',
    ending: 'end-home',
    plans: [['rest', 'content', 'rest']],
    // Last answers raise the bond less: Jo does not share the room, so week 6 is out of reach.
    answer: 'last',
    onRecap: async (p, save) => {
      if (save.at.week !== 6) return;
      assert.match(await factsText(p), /none for you this time.*Tess already has her seat/s);
      nothing = true;
    },
    rush: async (p, save, once) => {
      await once('ticket-choose');
      await tap(p, 'Tap for Tess (costs you nothing)');
      await pressCountdown(p);
      await p.locator('.seats').waitFor();
      assert.equal(await takeSeat(p), 'ticket-won');
      assert.equal(await heading(p), 'You got Tess her seat!');
      await tap(p, 'Continue');
    },
  });
  assert.ok(nothing, 'week 6 says there is nothing to buy');
  assert.match(await factsText(page), /Tess got in/);
  console.log('run 3 (Tess): passed; proxy win, nothing to buy in week 6');
  await page.context().close();
}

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
  assert.equal(await page.locator('.actions button').isDisabled(), true);
  assert.equal(await page.locator('.actions button').textContent(), 'Too tired for that shift');

  // Sideways phone.
  await page.setViewportSize({ width: 844, height: 390 });
  assert.ok(await page.getByText('Please turn your phone upright').isVisible());
  assert.ok(await page.locator('.phone').isHidden());
  await page.setViewportSize(PHONE);

  // Another tab moves on: this one blocks on its next write.
  const other = await page.context().newPage();
  await other.goto(URL_BASE);
  await tap(other, 'Continue');
  await tap(other, other.locator('.slot.filled').first());
  await page.locator('.slot.filled').first().click();
  assert.equal(await screenName(page), 'blocked');
  assert.match(await factsText(page), /open in another tab\. Reload to continue/);
  assert.equal(await page.locator('button').count(), 1, 'only Reload is offered');

  await page.evaluate((key) => localStorage.setItem(key, '{"v":99}'), SAVE_KEY);
  await page.reload();
  assert.equal(await screenName(page), 'blocked');
  assert.match(await factsText(page), /newer version/);
  assert.equal(await page.getByRole('button', { name: 'Start' }).count(), 0, 'no Start on a newer save');
  console.log('edges: passed; refused plan, sideways cover, stale tab, newer save');
  await page.context().close();
}

let failed = false;
try {
  await winRun();
  await homeRun();
  await tessRun();
  await edges();
  assert.deepEqual(errors, [], 'page errors');
  console.log('smoke: all passed, 0 page errors');
} catch (e) {
  failed = true;
  console.error(e.stack, errors);
} finally {
  await browser.close();
  server.close();
}
if (failed) process.exit(1);
