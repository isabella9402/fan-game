// First load of the built game: Fast 4G, cache off. Quality bar lines 3 (3 s) and 4 (3 MB gzip).
// Usage: npm run build, then node scripts/measure_load.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const PORT = 5181;
const MAX_MS = 3000;
const MAX_BYTES = 3 * 1024 * 1024;
const dist = fileURLToPath(new URL('../dist', import.meta.url));
if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/ not found. Run: npm run build');
  process.exit(1);
}

const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
};
const compressible = new Set(['.html', '.js', '.css', '.json', '.svg']);

// Compresses text like GitHub Pages does, so the byte count matches the real site.
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = resolve(dist, `.${path.endsWith('/') ? `${path}index.html` : path}`);
  try {
    if (!file.startsWith(dist + sep)) throw new Error('outside dist');
    let body = await readFile(file);
    const ext = extname(file);
    const headers = { 'content-type': types[ext] ?? 'application/octet-stream' };
    if (compressible.has(ext)) {
      body = gzipSync(body);
      headers['content-encoding'] = 'gzip';
    }
    res.writeHead(200, { ...headers, 'content-length': body.length }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok, fail) => server.once('error', fail).listen(PORT, '127.0.0.1', ok));

let browser;
let failed = false;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  // Chrome DevTools "Fast 4G" preset.
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 165,
    downloadThroughput: (9_000_000 * 0.9) / 8,
    uploadThroughput: (1_500_000 * 0.9) / 8,
  });
  const urls = new Map();
  const loaded = [];
  cdp.on('Network.requestWillBeSent', (e) => urls.set(e.requestId, e.request.url));
  cdp.on('Network.loadingFinished', (e) => loaded.push([urls.get(e.requestId), e.encodedDataLength]));

  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'commit' });
  // performance.now() counts from the start of this navigation.
  const handle = await page.waitForFunction(
    () => [...document.querySelectorAll('button')].some((b) => !b.disabled && b.offsetHeight > 0) && performance.now(),
    undefined,
    { polling: 'raf', timeout: 30_000 },
  );
  const ms = await handle.jsonValue();
  await page.waitForLoadState('networkidle');

  const bytes = loaded.reduce((sum, [, n]) => sum + n, 0);
  for (const [url, n] of loaded) console.log(`  ${(n / 1024).toFixed(1).padStart(8)} KB  ${url}`);
  console.log(`first button clickable: ${(ms / 1000).toFixed(2)} s (limit ${MAX_MS / 1000} s)`);
  console.log(`transferred: ${(bytes / 1024).toFixed(1)} KB (limit ${MAX_BYTES / 1024} KB)`);
  failed = ms > MAX_MS || bytes > MAX_BYTES;
} finally {
  await browser?.close();
  server.close();
}
if (failed) {
  console.error('over the limit');
  process.exit(1);
}
