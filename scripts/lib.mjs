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
  await page.goto(URL_BASE);
  return page;
}

export const screenName = (page) =>
  page.evaluate(() => (document.querySelector('.overlay [data-screen]') ?? document.querySelector('[data-screen]'))?.getAttribute('data-screen'));

export const readSave = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY);

const button = (page, name) => page.getByRole('button', { name, exact: true });

/** Fill the three slots; a slot the engine refuses is replaced by rest or clips. */
export async function fillPlan(page, plan) {
  for (const id of plan) {
    if (await page.getByRole('button', { name: 'Live this week' }).count()) break;
    const card = page.locator(`[data-action="${id}"]`);
    if (await card.isEnabled()) await card.click();
    else await page.locator('[data-action="content"]').click();
  }
}

/** One tap on a story screen (news, plan, live, chat, recap). */
export async function advance(page, name, plan) {
  if (name === 'news') await page.locator('.actions button.primary').click();
  else if (name === 'plan') {
    await fillPlan(page, plan);
    await button(page, 'Live this week').click();
  } else if (name === 'live' || name === 'chat') {
    await page.locator('.actions button:not(:disabled)').first().click();
  } else if (name === 'recap') await page.locator('.actions button.primary').click();
  else throw new Error(`advance: unexpected screen ${name}`);
}

export async function pressAtZero(page) {
  await page.waitForFunction(() => {
    const text = document.querySelector('[data-testid="digit"]')?.textContent;
    return text === 'NOW';
  }, undefined, { polling: 'raf' });
  await page.locator('.actions button.big').click();
}

/** Pick any free seat and type the code; retries when the seat goes while typing. */
export async function takeSeat(page) {
  for (let tries = 0; tries < 8; tries++) {
    const name = await screenName(page);
    if (name === 'ticket-won' || name === 'ticket-lost') return name;
    if (name === 'ticket-map') {
      // Evaluated in the page: a seat can vanish between finding and tapping it.
      await page.evaluate(() => [...document.querySelectorAll('.seat.free')].at(-1)?.click());
    } else if (name === 'ticket-code') {
      const code = await page.getByTestId('code').textContent();
      await page.keyboard.type(code);
    }
    await page.waitForTimeout(100);
  }
  return screenName(page);
}
