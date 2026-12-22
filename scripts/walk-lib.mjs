// Shared by the three walk scripts: serve dist/ and drive walk.html.
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const PORT = 5182;
export const BASE = `http://127.0.0.1:${PORT}/`;

export const SIZES = [
  { width: 320, height: 568, dpr: 2 },
  { width: 390, height: 844, dpr: 3 },
  { width: 430, height: 932, dpr: 3 },
  { width: 1280, height: 800, dpr: 1 },
];

/** Text is compressed as GitHub Pages does, so byte counts match the real site. */
export async function serve() {
  const dist = fileURLToPath(new URL('../dist', import.meta.url));
  if (!existsSync(join(dist, 'walk.html'))) throw new Error('dist/walk.html not found. Run: npm run build');
  const types = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.png': 'image/png', '.woff2': 'font/woff2',
  };
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, BASE).pathname);
    const file = resolve(dist, `.${path.endsWith('/') ? `${path}index.html` : path}`);
    try {
      if (!file.startsWith(dist + sep)) throw new Error('outside dist');
      let body = await readFile(file);
      const ext = extname(file);
      const headers = { 'content-type': types[ext] ?? 'application/octet-stream' };
      if (['.html', '.js', '.css', '.json'].includes(ext)) {
        body = gzipSync(body);
        headers['content-encoding'] = 'gzip';
      }
      res.writeHead(200, { ...headers, 'content-length': body.length }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(PORT, '127.0.0.1', ok));
  return server;
}

/** `before` runs ahead of the page load (routes); `art: false` does not wait for the pictures. */
export async function openWalk(browser, size, errors, query = 'test=1', { before, art = true, touch = size.width < 600 } = {}) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.dpr,
    isMobile: touch,
    hasTouch: touch,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('favicon') && errors.push(`console: ${m.text()} ${m.location().url}`));
  page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
  await before?.(page);
  await page.goto(`${BASE}walk.html?${query}`, before ? { waitUntil: 'domcontentloaded' } : {});
  await ready(page);
  if (art) await artReady(page);
  return page;
}

export const state = (page) => page.evaluate(() => window.__walk.state());

export const ready = (page) => page.waitForFunction(() => window.__walk?.state().running && window.__walk.state().frames > 5);

export const artReady = (page) => page.waitForFunction(() => Object.values(window.__walk.state().art).every(Boolean));

/** Walks to a tile (or the nearest the player can stop on) and waits until she stands. */
export async function goTile(page, x, y) {
  await page.evaluate((to) => window.__walk.go(...to), [x, y]);
  await page.waitForFunction(() => !window.__walk.state().moving);
}

/** Walks to a named spot and waits until she stands there. */
export async function goTo(page, spot) {
  await page.evaluate((name) => window.__walk.go(...window.__walk.spot(name)), spot);
  await page.waitForFunction(
    (name) => {
      const { tile, moving } = window.__walk.state();
      const to = window.__walk.spot(name);
      return !moving && Math.abs(tile[0] - to[0]) + Math.abs(tile[1] - to[1]) <= 1;
    },
    spot,
    { timeout: 30_000 },
  );
}

/** Walks up to someone and waits for what they say. */
export async function talkTo(page, id) {
  await page.evaluate((who) => window.__walk.talk(who), id);
  await page.waitForFunction((who) => window.__walk.state().bubble?.who === who, id, { timeout: 30_000 });
  await page.locator('.bubble:not([hidden])').waitFor();
}
