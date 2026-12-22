// Screenshots of every screen and every SeatPop message at four sizes, with layout checks
// (quality bar line 6). Usage: npm run build, then node scripts/shots.mjs
import { mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import {
  advance, book, catchNightSeat, endSave, fillPlan, holdSeat, inject, loadEngine, openPage, openSection, payNow, pool,
  prepare, rushSave, SAVE_KEY, screenName, serve, settled, sit, stage, tap, tapBackSeat, typeCaptcha,
} from './lib.mjs';

const SIZES = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 1280, height: 800 },
];
const out = fileURLToPath(new URL('../shots/', import.meta.url));

/** Runs in the page. Returns layout violations for what is on screen now. */
function measure() {
  const bad = [];
  const phone = document.querySelector('.phone').getBoundingClientRect();
  const top = document.querySelector('.overlay') ?? document.querySelector('.phone');
  const label = (el) => `${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 30)}"`;

  for (const b of top.querySelectorAll('button')) {
    const r = b.getBoundingClientRect();
    // Security keys are tapped in a hurry: 56 px.
    const min = b.closest('.keys') ? 55.5 : 43.5;
    if (r.width < min || r.height < min) bad.push(`tap target ${r.width.toFixed(1)}x${r.height.toFixed(1)}: ${label(b)}`);
    // Primary actions belong to the thumb: the bottom bar starts below the middle.
    if (b.closest('.actions') && r.top + r.height / 2 < phone.top + phone.height / 2) bad.push(`action above the middle: ${label(b)}`);
  }
  for (const el of [document.documentElement, ...top.querySelectorAll('.body, .actions, .status, .screen')]) {
    if (el.scrollWidth > el.clientWidth + 1) bad.push(`horizontal scroll ${el.scrollWidth}>${el.clientWidth}: ${el.className || el.tagName}`);
  }
  const walker = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent.trim()) continue;
    const el = node.parentElement;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size < 12.9) bad.push(`text ${size}px: ${label(el)}`);
    const range = document.createRange();
    range.selectNodeContents(node);
    // The nearest box that should contain the words.
    const box = (el.closest('button, .card, .bubble, p, h1, h2, span') ?? el).getBoundingClientRect();
    for (const r of range.getClientRects()) {
      const inButton = el.closest('button');
      if (r.left < box.left - 1 || r.right > box.right + 1 || r.right > phone.right + 1 || r.left < phone.left - 1) {
        bad.push(`text overflows sideways: ${label(el)}`);
      } else if (inButton && (r.top < box.top - 2 || r.bottom > box.bottom + 2)) {
        bad.push(`text overflows its button: ${label(el)}`);
      }
    }
  }
  const bar = top.querySelector('.actions')?.getBoundingClientRect();
  if (bar && bar.bottom > phone.bottom + 1) bad.push(`bottom bar is cut off by ${Math.round(bar.bottom - phone.bottom)}px`);
  const body = top.querySelector('.body');
  return { bad: [...new Set(bad)], below: body ? body.scrollHeight - body.clientHeight : 0 };
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const E = await loadEngine();
const server = await serve();
const browser = await chromium.launch();
const problems = [];
const scrolls = [];
const names = new Set();
const quiet = (seed) => E.ticket.crowdOf({ seed }) < 0.8;

/** One scenario at one size, on its own page. */
function scene(size, label, run) {
  return async () => {
    const tag = `${size.width}x${size.height}`;
    const errors = [];
    const page = await openPage(browser, size, errors);
    const taken = new Set();
    const shot = async (name) => {
      if (taken.has(name)) return;
      taken.add(name);
      const { bad, below } = await page.evaluate(measure);
      bad.forEach((b) => problems.push(`${tag} ${name}: ${b}`));
      if (below > 1) scrolls.push(`${tag} ${name}: ${below}px`);
      names.add(`${tag}-${name}`);
      await page.screenshot({ path: `${out}${tag}-${name}.png` });
    };
    const open = async (options) => inject(page, rushSave(E, options));
    try {
      await run({ page, shot, open, size, tag });
    } catch (e) {
      await page.screenshot({ path: `${out}${tag}-FAILED-${label}.png` });
      problems.push(`${tag} ${label}: ${e.message.split('\n')[0]}`);
    }
    errors.forEach((e) => problems.push(`${tag} ${label}: ${e}`));
    await page.context().close();
  };
}

const week = async (page) => parseInt(await page.locator('.status b').first().textContent());

/** Plays story screens until `done`, shooting each kind once. */
async function story(page, shot, done, plan) {
  for (let i = 0; i < 200; i++) {
    await settled(page);
    const name = await screenName(page);
    if (await done(name)) return;
    if (name === 'plan') {
      await shot('plan-empty');
      await fillPlan(page, plan);
      await shot('plan');
    } else if (name === 'live' || name === 'chat') {
      if ((await page.locator('.actions button.choice').count()) > 1) await shot(`${name}-choices`);
      else if (await page.getByRole('button', { name: 'Show all messages' }).count()) await shot('chat-arriving');
      else if (await page.locator('.story .mine, .bubble.mine').count()) await shot(`${name}-reply`);
    } else await shot(name);
    await advance(page, name, plan);
  }
  throw new Error('story never got there');
}

const scenes = {
  async story({ page, shot }) {
    await shot('title');
    await tap(page, 'Settings');
    await shot('settings');
    await tap(page, 'Close');
    await tap(page, 'Start');
    await story(page, shot, async (n) => n === 'plan' && (await week(page)) === 3, ['work', 'msg', 'rest']);
  },

  async plans({ page, shot }) {
    await tap(page, 'Start');
    await advance(page, 'news');
    await fillPlan(page, ['work', 'work', 'work']);
    await tap(page, 'Live this week');
    await story(page, async () => {}, (n) => n === 'plan');
    await fillPlan(page, ['rest', 'work', 'practice']);
    await page.locator('.slot.filled').first().click();
    await shot('plan-removed-rest');
    await page.locator('[data-action="content"]').click();
    await shot('plan-too-tiring');
    for (let i = 0; i < 3; i++) await page.locator('.slot.filled').first().click();
    await fillPlan(page, ['rest', 'rest', 'practice']);
    await tap(page, 'Live this week');
    await story(page, async () => {}, (n) => n === 'recap');
    await shot('recap-practice');
    await advance(page, 'recap');
    await story(page, async () => {}, (n) => n === 'plan');
    await shot('plan-practiced');
  },

  async ends({ page, shot, size, tag }) {
    await inject(page, endSave(E, 'won'));
    await shot('end-concert');
    await inject(page, endSave(E, 'friend'));
    await shot('end-home-tess');
    await inject(page, endSave(E, 'lost'));
    await shot('end-home');
    await tap(page, 'Prototype stats');
    await shot('stats-empty');
    await tap(page, 'Close');
    await inject(page, endSave(E, 'friend', (x) => x.at.week === 6 && x.at.phase === 'recap'));
    await shot('recap-nothing-to-buy');
    await page.reload();
    await shot('title-continue');
    await tap(page, 'New game');
    await shot('confirm');
    await page.evaluate((key) => localStorage.setItem(key, '{broken'), SAVE_KEY);
    await page.reload();
    await shot('title-save-warning');
    await page.evaluate((key) => localStorage.setItem(key, '{"v":99}'), SAVE_KEY);
    await page.reload();
    await shot('blocked-newer');
    if (size.width < 500) {
      await page.setViewportSize({ width: size.height, height: size.width });
      await page.screenshot({ path: `${out}${tag}-sideways.png` });
    }
  },

  // Early press, the prep screens, a clean win.
  async win({ page, shot, open }) {
    // Relaxed: seats go slowly enough to stop for screenshots on a loaded machine.
    await open({ seed: quiet });
    await shot('rush-sit');
    await sit(page, { relaxed: true });
    await stage(page, 'prep');
    await settled(page);
    await shot('rush-prep');
    await page.locator('.actions button.big').click();
    await stage(page, 'notopen');
    await shot('rush-not-open');
    await tap(page, page.locator('.body button.wide'));
    await prepare(page);
    await shot('rush-prep-server-clock');
    await page.locator('.ring-box .ring:not([hidden])').waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1500);
    await shot('rush-prep-ring');
    await book(page, { late: 100 });
    await stage(page, 'queue');
    await shot('rush-queue');
    await tap(page, page.locator('button.trap'));
    await shot('rush-queue-confirm');
    await tap(page, page.locator('.dialog button.primary'));
    await stage(page, 'captcha');
    await settled(page);
    await shot('rush-captcha');
    const code = await page.getByTestId('captcha').getAttribute('data-code');
    const wrong = await page.locator('.keys button').allTextContents();
    for (const letter of wrong.filter((l) => !code.includes(l)).slice(0, 4)) await page.locator('.keys button', { hasText: letter }).click();
    await shot('rush-captcha-wrong');
    await typeCaptcha(page);
    await stage(page, 'sections');
    await settled(page);
    await shot('rush-sections');
    await openSection(page, 'B');
    await shot('rush-map');
    await tap(page, page.locator('.actions button').nth(1));
    await shot('rush-map-loading');
    const rush = (await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY)).rush;
    let gone;
    while (gone === undefined) {
      await page.waitForTimeout(200);
      gone = E.ticket.saleSeats(rush, 'B', rush.snapAt).find((c) => !E.ticket.saleSeats(rush, 'B', Date.now()).includes(c));
    }
    await page.locator('.seat').nth(gone).click();
    await shot('rush-map-taken');
    await settled(page);
    await tapBackSeat(page);
    await stage(page, 'pay');
    await settled(page);
    await shot('rush-pay-saved');
    await payNow(page);
    await stage(page, 'won');
    await settled(page);
    await shot('rush-won');
    await tap(page, 'Continue');
    await tap(page, page.locator('.actions button:not(:disabled)').first());
  },

  // No floor money, unsaved card, bank transfer, verification.
  async unsaved({ page, shot, open }) {
    await open({ money: 200 });
    await sit(page, { relaxed: true });
    await prepare(page, { method: null });
    await book(page);
    await typeCaptcha(page);
    await stage(page, 'sections');
    await settled(page);
    await shot('rush-sections-no-money');
    await holdSeat(page);
    await stage(page, 'pay');
    await settled(page);
    await shot('rush-pay-unsaved');
    await page.locator('.methods button').nth(1).click();
    await shot('rush-pay-bank-refused');
    await page.locator('.methods button').nth(0).click();
    await page.locator('button.agree').click();
    await page.locator('.actions button.primary').click();
    await page.getByText('카드 인증 중입니다.').waitFor();
    await shot('rush-pay-verifying');
  },

  // Login forgotten, then a section that emptied since the list was drawn.
  async noSeats({ page, shot, open }) {
    await open({ seed: (seed) => Math.abs(E.ticket.crowdOf({ seed }) - 0.5) < 0.03 });
    await sit(page);
    await prepare(page, { login: false });
    await book(page);
    await stage(page, 'prep');
    await settled(page);
    await shot('rush-needs-login');
    await tap(page, page.locator('.actions button.big'));
    await typeCaptcha(page);
    await stage(page, 'sections');
    const { rush } = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
    for (let at = rush.entryAt; ; at += 100) {
      if (!E.ticket.saleSeats(rush, 'A', at).length) {
        await page.waitForTimeout(Math.max(0, at + 100 - Date.now()));
        break;
      }
    }
    await tap(page, page.locator('.sections [data-section="A"]'));
    await shot('rush-sections-no-seats');
  },

  async soldOut({ page, shot, open }) {
    await open({});
    await sit(page);
    await prepare(page);
    await book(page, { late: 3200 });
    await stage(page, 'lost');
    await settled(page);
    await shot('rush-lost-sold-out');
  },

  // A middling press: seats go while nobody picks one.
  async seatsGone({ page, shot, open }) {
    await open({});
    await sit(page);
    await prepare(page);
    await book(page, { late: 1500 });
    await typeCaptcha(page);
    await stage(page, 'lost', 60_000);
    await settled(page);
    await shot('rush-lost-seats-gone');
  },

  async payTimeout({ page, shot, open }) {
    await open({});
    await sit(page);
    await prepare(page);
    await book(page);
    await typeCaptcha(page);
    await holdSeat(page);
    await stage(page, 'lost', 30_000);
    await settled(page);
    await shot('rush-lost-payment');
    await tap(page, 'Continue');
  },

  async joTab({ page, shot, open }) {
    await open({ bond: 8, seed: quiet });
    await sit(page);
    await prepare(page);
    await book(page, { late: 3200 });
    await stage(page, 'jo-offer');
    await settled(page);
    await shot('rush-jo-offer');
    await tap(page, "Use Jo's tab");
    await stage(page, 'sections');
    await settled(page);
    await shot('rush-jo-sections');
    await stage(page, 'lost', 60_000);
    await settled(page);
    await shot('rush-lost-jo-tab');
  },

  async proxy({ page, shot, open }) {
    await open({ money: 100 });
    await shot('rush-sit-tess');
    await sit(page);
    await prepare(page, { method: null });
    await shot('rush-prep-tess');
    await book(page);
    await typeCaptcha(page);
    await stage(page, 'sections');
    await settled(page);
    await shot('rush-sections-tess');
    await holdSeat(page);
    await stage(page, 'pay');
    await settled(page);
    await shot('rush-pay-tess');
    await payNow(page);
    await stage(page, 'won');
    await settled(page);
    await shot('rush-won-tess');
  },

  // The night with Jo: her banner, the cooldown message, then a miss.
  async nightJo({ page, shot, open }) {
    // Relaxed, and a seed whose C seat comes late enough to be photographed.
    const lateC = (seed) => E.ticket.nightTickets({ seed, openAt: 0, relaxed: true }).some((t) => t.section === 'C' && t.from > 30_000);
    await open({ week: 6, bond: 8, saved: 'card', seed: lateC });
    await shot('rush-sit-night');
    await sit(page, { relaxed: true });
    await stage(page, 'captcha');
    await settled(page);
    await shot('rush-night-captcha');
    await typeCaptcha(page);
    await stage(page, 'night');
    await settled(page);
    await shot('rush-night');
    await tap(page, page.locator('.tabs [data-section="B"]'));
    await page.locator('.seat').first().waitFor();
    await shot('rush-night-map');
    await page.locator('.actions button.refresh').click();
    await shot('rush-night-too-soon');
    await page.locator('.jo-banner').waitFor({ timeout: 90_000 });
    await shot('rush-night-jo-banner');
    await page.locator('.jo-banner').click();
    await page.locator('.seat.free').first().waitFor({ timeout: 1000 }).catch(() => {});
    await shot('rush-night-jo-seat');
    await stage(page, 'lost', 90_000);
    await settled(page);
    await shot('rush-lost-night');
  },

  async nightWin({ page, shot, open }) {
    await open({ week: 6, saved: 'card' });
    await sit(page);
    await typeCaptcha(page);
    await stage(page, 'night');
    await catchNightSeat(page, E);
    await settled(page);
    await shot('rush-night-pay');
    await payNow(page);
    await stage(page, 'won');
    await settled(page);
    await shot('rush-won-night');
  },

  // A win carried over from an older version has no numbers to show.
  async earlierWin({ page, shot }) {
    const save = rushSave(E, {});
    await inject(page, { ...save, rush: { ...save.rush, stage: 'won', seed: 0, section: 'B', seat: 20 } });
    await stage(page, 'won');
    await settled(page);
    await shot('rush-won-earlier');
  },

  async faked({ page, shot, open }) {
    await open({});
    await settled(page);
    await tap(page, 'Menu');
    await shot('rush-menu');
    await tap(page, 'Prototype: fake a miss');
    await shot('rush-confirm-fake');
    await tap(page, 'Lose this ticket');
    await stage(page, 'lost');
    await settled(page);
    await shot('rush-lost-faked');
    await tap(page, 'Menu');
    await tap(page, 'Prototype stats');
    await shot('stats-last-result');
  },
};

try {
  const only = process.argv[2];
  const tasks = SIZES.flatMap((size) =>
    Object.entries(scenes)
      .filter(([label]) => !only || label === only)
      .map(([label, run]) => scene(size, label, run)),
  );
  await pool(tasks, 8);
} finally {
  await browser.close();
  server.close();
  await E.close();
}

console.log(`${names.size} screenshots`);
if (scrolls.length) console.log(`needs a scroll (not a failure):\n  ${scrolls.sort().join('\n  ')}`);
console.log(`violations: ${problems.length}`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
process.exit(0);
