// Shared by shots.mjs and smoke.mjs: serve dist/ and drive the game through its screens.
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PORT = 5182;
export const URL_BASE = `http://127.0.0.1:${PORT}/`;
export const SAVE_KEY = 'fangame.proto';

export async function serve() {
  const dist = fileURLToPath(new URL('../dist', import.meta.url));
  if (!existsSync(join(dist, 'index.html'))) throw new Error('dist/ not found. Run: npm run build');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, URL_BASE).pathname);
    const file = resolve(dist, `.${path.endsWith('/') ? `${path}index.html` : path}`);
    try {
      if (!file.startsWith(dist + sep)) throw new Error('outside dist');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(PORT, '127.0.0.1', ok));
  return server;
}

/** A phone-like page with a fixed random seed; page and console errors are collected. */
export async function openPage(browser, viewport, errors) {
  const touch = viewport.width < 600;
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch });
  await context.addInitScript(() => {
    let s = 12345;
    Math.random = () => (s = (s * 48271) % 2147483647) / 2147483647;
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('favicon') && errors.push(`console: ${m.text()} ${m.location().url}`));
  // The grey-box prototype moved to old.html; index.html is the new game.
  await page.goto(`${URL_BASE}old.html`);
  return page;
}

export const screenName = (page) =>
  page.evaluate(() => (document.querySelector('.overlay [data-screen]') ?? document.querySelector('[data-screen]'))?.getAttribute('data-screen'));

export const readSave = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY);

const button = (page, name) => page.getByRole('button', { name, exact: true });

/** Every new screen ignores taps for a moment; a script has to wait like a thumb does. */
export const settled = (page) => page.locator('.phone:not([data-guard])').waitFor();

export async function tap(page, target) {
  await settled(page);
  await (typeof target === 'string' ? page.getByRole('button', { name: target, exact: true }) : target).click();
}

/** Fill the three slots; a slot the engine refuses is replaced by rest or clips. */
export async function fillPlan(page, plan) {
  await settled(page);
  const full = async () => (await page.locator('.slot.filled').count()) === 3;
  for (const id of plan) {
    if (await full()) break;
    const card = page.locator(`[data-action="${id}"]`);
    if (await card.isEnabled()) await card.click();
    else await page.locator('[data-action="content"]').click();
  }
}

/** One tap on a story screen (news, plan, live, chat, recap). */
export async function advance(page, name, plan, answer = 'first') {
  if (name === 'plan') {
    await fillPlan(page, plan);
    await tap(page, 'Live this week');
  } else if (name === 'news' || name === 'recap') await tap(page, page.locator('.actions button.primary'));
  else if (name === 'live' || name === 'chat') await tap(page, page.locator('.actions button:not(:disabled)')[answer]());
  else throw new Error(`advance: unexpected screen ${name}`);
}

// ---------- the engine, for building saves a script could not click its way to quickly ----------

export async function loadEngine() {
  const { createServer: createVite } = await import('vite');
  const vite = await createVite({
    root: fileURLToPath(new URL('..', import.meta.url)),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    logLevel: 'error',
  });
  const load = (path) => vite.ssrLoadModule(path);
  return {
    step: await load('/src/engine/step.ts'),
    ticket: await load('/src/engine/ticket.ts'),
    rng: await load('/src/engine/rng.ts'),
    balance: await load('/src/engine/balance.ts'),
    content: (await load('/src/content/load.ts')).content,
    close: () => vite.close(),
  };
}

/** Plays the story in the engine (first choice each time) until `done`; a rush on the way is missed. */
function playUntil(E, save, done, plan) {
  let s = save;
  for (let i = 0; i < 3000 && !done(s); i++) {
    if (s.at.phase === 'plan') {
      for (const id of plan) s = E.step.step(s, { type: 'plan', id: E.step.canPlan(s, id) ? id : 'rest' }, E.content);
      s = E.step.step(s, { type: 'confirmPlan' }, E.content);
    } else if (s.at.phase === 'milestone' && s.rush && !E.ticket.isOver(s.rush)) {
      s = E.step.step(s, { type: 'ticket/fakeLose', at: 0 }, E.content);
    } else {
      const next = E.step.legalActions(s, E.content).find((a) => a.type === 'continue' || a.type === 'choose');
      if (!next) break;
      s = E.step.step(s, next, E.content);
    }
  }
  return s;
}

/** The rush seed that sitting down will draw from this save. */
const seedFrom = (E, rng) => Math.floor(E.rng.nextRandom(rng)[0] * 0x100000000);

/**
 * A save about to sit down: the sale (week 5) or the night (week 6), with the given wallet and
 * friendship. `seed` is a test on the rush seed (clock error, crowd) that the save must satisfy.
 */
export function rushSave(E, { week = 5, money = 400, bond = 3, practiced = false, saved, seed } = {}) {
  let s = playUntil(E, E.step.newSave(7), (x) => x.at.week === week && x.at.phase === 'milestone', ['rest', 'rest', 'rest']);
  const round = week === 5 ? 'first' : 'returns';
  const rush = E.ticket.startRush(round, practiced, bond);
  const proxy = money < E.ticket.tripCost('normal', rush.close);
  let rng = 1;
  while (seed && !seed(seedFrom(E, rng))) rng += 1;
  const flags = { ...s.flags, ...(saved ? { 'pay.saved': saved === 'card' ? 1 : 2 } : {}), ...(practiced ? { practiced: 1 } : {}) };
  return { ...s, money, bond: { c: bond }, flags, rng, rush: { ...rush, proxy }, savedAt: Date.now() };
}

/** A finished run for the end screens, or the story after the sale up to `until`. */
export function endSave(E, ticket, until = (x) => x.at.ref === 'end') {
  let s = rushSave(E, {});
  const act = (a) => (s = E.step.step(s, a, E.content));
  if (ticket !== 'lost') {
    if (ticket === 'friend') s = rushSave(E, { money: 100 });
    const at = 1000;
    act({ type: 'ticket/sit', at });
    const open = s.rush.openAt;
    act({ type: 'ticket/login', at });
    act({ type: 'ticket/method', at, method: 'card' });
    act({ type: 'ticket/book', at: open });
    const entry = s.rush.entryAt;
    act({ type: 'ticket/captcha', at: entry, text: E.ticket.securityCode(s.rush).code });
    act({ type: 'ticket/section', at: entry, section: 'B' });
    act({ type: 'ticket/pick', at: entry, seat: E.ticket.freeCells(s.rush, 'B', entry)[0] });
    act({ type: 'ticket/agree', at: entry });
    act({ type: 'ticket/pay', at: entry });
  }
  return { ...playUntil(E, s, until, ['rest', 'rest', 'rest']), savedAt: Date.now() };
}

/** Puts a save in storage and opens the game on it, past the title if the title shows. */
export async function inject(page, save) {
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, JSON.stringify(save)]);
  await page.reload();
  if ((await screenName(page)) === 'title') await tap(page, 'Continue');
}

// ---------- driving SeatPop ----------

export const stage = (page, name, timeout = 45_000) => page.locator(`[data-screen="ticket-${name}"]`).waitFor({ timeout });

export async function sit(page, { relaxed = false } = {}) {
  await stage(page, 'sit');
  await tap(page, page.locator('.modes button').nth(relaxed ? 1 : 0));
  await tap(page, page.locator('.actions button.primary'));
}

const bookButton = (page) => page.locator('.actions button.big:not(:disabled)');

export async function prepare(page, { login = true, method = 'card', clock = true } = {}) {
  await stage(page, 'prep');
  await settled(page);
  const tasks = page.locator('.tasks li');
  if (login) await tasks.nth(0).locator('button').click();
  if (method) await tasks.nth(1).locator('button').nth(method === 'card' ? 0 : 1).click();
  if (clock) await tasks.nth(2).locator('button').click();
}

/** Waits for 20:00:00 on the given clock, then `late` ms more, and presses 예매하기. */
export async function book(page, { by = 'server', late = 0 } = {}) {
  await page.waitForFunction(
    (id) => document.querySelector(`[data-testid="${id}"]`)?.textContent.startsWith('20:00'),
    `${by}-clock`,
    { polling: 'raf', timeout: 45_000 },
  );
  if (late) await page.waitForTimeout(late);
  await settled(page);
  await bookButton(page).click();
}

export async function typeCaptcha(page) {
  await stage(page, 'captcha');
  await settled(page);
  const code = await page.getByTestId('captcha').getAttribute('data-code');
  for (const letter of code) await page.locator('.keys button', { hasText: letter }).click();
}

export async function openSection(page, section) {
  await tap(page, page.locator(`.sections [data-section="${section}"]`));
  await stage(page, 'map');
  await settled(page);
}

/** The open seat farthest from the stage: the last to be taken. */
export const tapBackSeat = (page) => page.evaluate(() => [...document.querySelectorAll('.seat.free')].at(-1)?.click());

/** Picks until a seat is held: falls back to the list and another section when one empties. */
export async function holdSeat(page, section = 'B') {
  for (let tries = 0; tries < 25; tries++) {
    await settled(page);
    const name = await screenName(page);
    if (name === 'ticket-sections') {
      const open = page.locator('.sections button:not(:disabled)');
      const preferred = page.locator(`.sections [data-section="${section}"]:not(:disabled)`);
      await (tries === 0 && (await preferred.count()) ? preferred : open.nth(tries % (await open.count()))).click();
    } else if (name === 'ticket-map') await tapBackSeat(page);
    else return name;
    await page.waitForTimeout(100);
  }
  return screenName(page);
}

export async function payNow(page) {
  await stage(page, 'pay');
  await settled(page);
  const methods = page.locator('.methods button');
  if (await methods.count()) await methods.first().click();
  await page.locator('button.agree').click();
  await page.locator('.actions button.primary').click();
}

/** Impatient taps on one spot, every 150 to 200 ms, for `ms` milliseconds. */
export async function mash(page, point, ms) {
  const end = Date.now() + ms;
  for (let i = 0; Date.now() < end; i++) {
    await page.touchscreen.tap(point.x, point.y);
    await page.waitForTimeout([150, 170, 200][i % 3]);
  }
}

export async function middle(locator) {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The prototype's test miss: menu, button, confirm. */
export async function fakeMiss(page) {
  await tap(page, 'Menu');
  await tap(page, 'Prototype: fake a miss');
  await tap(page, 'Lose this ticket');
}

/** A clean win on sale day with everything prepared. */
export async function winSale(page, options) {
  await sit(page, options);
  await prepare(page);
  await book(page);
  await typeCaptcha(page);
  await holdSeat(page);
  await payNow(page);
  await stage(page, 'won');
}

/** Watches the night's timetable and takes the first seat that comes back. */
export async function catchNightSeat(page, E) {
  const { rush } = await readSave(page);
  for (const ticket of E.ticket.nightTickets(rush)) {
    const wait = ticket.from + 80 - Date.now();
    if (wait < -500) continue;
    await page.waitForTimeout(Math.max(0, wait));
    await settled(page);
    const tab = page.locator(`.tabs [data-section="${ticket.section}"]`);
    if ((await tab.getAttribute('aria-pressed')) === 'true') await page.locator('.actions button.refresh').click();
    else await tab.click();
    const seat = page.locator('.seat.free');
    try {
      await seat.first().waitFor({ timeout: 900 });
      await seat.first().click({ timeout: 900 });
      await stage(page, 'pay', 1500);
      return ticket;
    } catch {
      // Gone before we got there: wait for the next one.
    }
  }
  throw new Error('no night seat caught');
}

/** Runs tasks a few at a time: each has its own page, and most of their time is waiting. */
export async function pool(tasks, size) {
  const queue = [...tasks];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await queue.shift()();
  }));
}
