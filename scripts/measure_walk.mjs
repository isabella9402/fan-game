// walk.html: first load on Fast 4G with the cache off (quality bar lines 3 and 4), then frame
// rates in headless Chromium with 30 and 150 people. Usage: npm run build, then node scripts/measure_walk.mjs
import { chromium } from 'playwright';
import { BASE, goTo, openWalk, serve } from './walk-lib.mjs';

const MAX_MS = 3000;
const MAX_BYTES = 3 * 1024 * 1024;
const PHONE = { width: 390, height: 844, dpr: 3 };

const server = await serve();
const browser = await chromium.launch();
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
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
  await page.goto(`${BASE}walk.html`, { waitUntil: 'commit' });
  // The canvas takes its real size with the first drawn frame: the street can be tapped.
  const handle = await page.waitForFunction(
    () => document.querySelector('canvas')?.width > 300 && performance.now(),
    undefined,
    { polling: 'raf' },
  );
  const ms = await handle.jsonValue();
  await page.waitForLoadState('networkidle');
  const bytes = loaded.reduce((sum, [, n]) => sum + n, 0);
  for (const [url, n] of loaded) console.log(`  ${(n / 1024).toFixed(1).padStart(8)} KB  ${url.slice(0, 100)}`);
  console.log(`street drawn: ${(ms / 1000).toFixed(2)} s (limit ${MAX_MS / 1000} s)`);
  console.log(`transferred: ${(bytes / 1024).toFixed(1)} KB (limit ${MAX_BYTES / 1024} KB)`);
  failed = ms > MAX_MS || bytes > MAX_BYTES;
  await page.context().close();

  console.log('frame rate (headless Chromium, no graphics card: says nothing about an iPhone):');
  for (const crowd of [30, 150]) {
    const walk = await openWalk(browser, PHONE, [], `test=1&fps=1&crowd=${crowd}`);
    for (const spot of ['shop-door', 'cafe-door', 'shop-door']) await goTo(walk, spot);
    console.log(`  ${crowd} people, ${await walk.locator('.fps').innerText()}`);
    await walk.context().close();
  }
} finally {
  await browser.close();
  server.close();
}
if (failed) {
  console.error('over the limit');
  process.exit(1);
}
