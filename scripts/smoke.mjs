// Plays all 7 weeks twice on the built game, reloading once in every phase and once mid seat map.
// Run 1 wins a ticket; run 2 fakes a miss and ends on the home path. Usage: build, then node scripts/smoke.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { advance, openPage, pressAtZero, readSave, screenName, serve, takeSeat } from './lib.mjs';

const server = await serve();
const browser = await chromium.launch();
const errors = [];

const comparable = ({ savedAt, ...rest }) => rest;

/** Reload, continue from the title if it shows, and demand the same place and the same save. */
async function reload(page, where) {
  const before = await readSave(page);
  const screen = await screenName(page);
  await page.reload();
  if ((await screenName(page)) === 'title') await page.getByRole('button', { name: 'Continue', exact: true }).click();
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

async function play(win) {
  const label = win ? 'run 1 (win)' : 'run 2 (home)';
  const page = await openPage(browser, { width: 390, height: 844 }, errors);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const reloaded = new Set();
  const once = async (key) => {
    if (reloaded.has(key)) return;
    reloaded.add(key);
    await reload(page, `${label} ${key}`);
  };
  const weeks = new Set();
  let faked = 0;
  // Two shifts before the sale pay for the trip.
  const plans = [['work', 'msg', 'rest'], ['work', 'practice', 'browse'], ['msg', 'rest', 'content'], ['msg', 'work', 'rest']];

  for (let i = 0; i < 400; i++) {
    const name = await screenName(page);
    const save = await readSave(page);
    if (save) weeks.add(save.at.week);
    if (name.startsWith('end-')) {
      await once('end');
      assert.equal(name, win ? 'end-concert' : 'end-home', `${label}: ending`);
      assert.equal(save.ticket, win ? 'won' : 'lost');
      assert.equal(weeks.size, 7, `${label}: weeks seen`);
      for (const phase of ['news', 'plan', 'live', 'chat', 'recap', 'end']) assert.ok(reloaded.has(phase), `${label}: no reload in ${phase}`);
      assert.ok(reloaded.has('ticket-choose'), `${label}: no reload in the rush`);
      if (!win) assert.equal(faked, 2, 'missed the sale and the returns');
      await page.getByRole('button', { name: 'Prototype stats', exact: true }).click();
      const stats = await page.locator('.overlay .stats').innerText();
      assert.match(stats, /Week 7: \d+ s/);
      assert.match(stats, win ? /ticket: won, pressed \d+ ms (early|late)/ : /ticket: faked/);
      console.log(`${label}: passed; reloads at ${[...reloaded].join(', ')}${win ? ', ticket-map' : ''}`);
      return page.context().close();
    }
    // The first screen is not stored until the first tap.
    if (name === 'ticket-choose') {
      await once(name);
      if (!win) {
        await page.getByRole('button', { name: 'Prototype: fake a miss' }).click();
        faked++;
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
        continue;
      }
      // Slower seats so the reload check cannot run out of them.
      await page.getByRole('button', { name: /Relaxed mode/ }).click();
      await page.locator('[data-tier="normal"]').click();
      await pressAtZero(page);
      await once('ticket-queue');
      await reloadOnMap(page);
      assert.equal(await takeSeat(page), 'ticket-won', 'front of the queue in relaxed mode gets a seat');
      await once('ticket-won');
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      continue;
    }
    if (name === 'plan' && !reloaded.has('plan')) {
      // Reload with a half-filled week.
      await page.locator('[data-action="rest"]').click();
      await once('plan');
      await page.locator('.slot.filled').click();
    }
    if (name !== 'plan' && save) await once(name);
    await advance(page, name, plans[(save?.at.week ?? 1) % plans.length]);
  }
  throw new Error(`${label}: never finished`);
}

let failed = false;
try {
  await play(true);
  await play(false);
  assert.deepEqual(errors, [], 'page errors');
  console.log('smoke: both runs passed, 0 page errors');
} catch (e) {
  failed = true;
  console.error(e.message, errors);
} finally {
  await browser.close();
  server.close();
}
if (failed) process.exit(1);
