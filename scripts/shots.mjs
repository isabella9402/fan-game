// Screenshots of every screen at four sizes, with layout checks (quality bar line 6).
// Usage: npm run build, then node scripts/shots.mjs
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { advance, fillPlan, openPage, pressCountdown, SAVE_KEY, screenName, serve, settled, takeSeat } from './lib.mjs';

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
    if (r.width < 43.5 || r.height < 43.5) bad.push(`tap target ${r.width.toFixed(1)}x${r.height.toFixed(1)}: ${label(b)}`);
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

await mkdir(out, { recursive: true });
const server = await serve();
const browser = await chromium.launch();
const problems = [];
const scrolls = [];

try {
  // Each size has its own context and save, so they can run side by side.
  await Promise.all(SIZES.map(async (size) => {
    const tag = `${size.width}x${size.height}`;
    const errors = [];
    const page = await openPage(browser, size, errors);
    const taken = new Set();
    const shot = async (name) => {
      if (taken.has(name)) return;
      taken.add(name);
      const { bad, below } = await page.evaluate(measure);
      bad.forEach((b) => problems.push(`${tag} ${name}: ${b}`));
      // A feed, a story or a chat may scroll; the screens you decide on should not.
      if (below > 1 && !/(news|live|chat|recap|stats)/.test(name)) scrolls.push(`${tag} ${name}: ${below}px below the fold`);
      else if (below > 1) scrolls.push(`${tag} ${name} (reading screen): ${below}px`);
      await page.screenshot({ path: `${out}${tag}-${name}.png` });
    };
    const tap = async (name) => {
      await settled(page);
      await page.getByRole('button', { name, exact: true }).click();
    };
    const newGame = async () => {
      await tap('New game');
      await tap('Erase and start over');
    };
    const tier = async () => {
      await settled(page);
      await page.locator('[data-tier="normal"]').click();
    };
    const plans = [
      ['work', 'msg', 'rest'],
      ['work', 'msg', 'browse'],
      ['msg', 'rest', 'content'],
      ['msg', 'work', 'rest'],
    ];

    const week = async () => parseInt(await page.locator('.status b').first().textContent());

    /** Plays story screens until one starting with `stop`, shooting each kind once. */
    const playTo = async (stop, prefix = '', plan, answer) => {
      for (let i = 0; i < 400; i++) {
        await settled(page);
        const name = await screenName(page);
        if (name.startsWith(stop)) return name;
        const mine = plan ?? plans[((await week()) - 1) % plans.length];
        if (name === 'plan') {
          await shot(`${prefix}plan-empty`);
          await fillPlan(page, mine);
          await shot(`${prefix}plan`);
        } else if (name === 'live' || name === 'chat') {
          if ((await page.locator('.actions button.choice').count()) > 1) await shot(`${prefix}${name}-choices`);
          else if (await page.getByRole('button', { name: 'Show all messages' }).count()) await shot(`${prefix}chat-arriving`);
          else if (await page.locator('.story .mine, .bubble.mine').count()) await shot(`${prefix}${name}-reply`);
        } else await shot(`${prefix}${name}`);
        await advance(page, name, mine, answer);
      }
      throw new Error(`never reached ${stop}`);
    };

    // Run 1: earn enough, win the sale.
    await shot('title');
    await tap('Settings');
    await shot('settings');
    await tap('Close');
    await tap('Start');
    await playTo('ticket-');
    await settled(page);
    await shot('ticket-choose');
    await tier();
    await page.locator('.actions button.big:not(:disabled)').waitFor();
    await shot('ticket-countdown');
    await pressCountdown(page);
    await shot('ticket-queue');
    await page.locator('.seats').waitFor();
    await shot('ticket-map');
    await settled(page);
    await page.evaluate(() => [...document.querySelectorAll('.seat.free')].at(-1).click());
    await page.getByTestId('code').waitFor();
    await page.keyboard.type('12');
    await shot('ticket-code');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    await takeSeat(page);
    await shot('ticket-won');
    await tap('Continue');
    await playTo('end-', 'won-');
    await shot('end-concert');
    await tap('Prototype stats');
    await shot('stats');
    await tap('Close');
    await newGame();

    // Run 2: close friend, middle of the queue, seats run out so the second tab shows, then a miss.
    await playTo('ticket-', 'lost-', ['msg', 'work', 'rest']);
    await tier();
    await pressCountdown(page, 800);
    await shot('ticket-queue-middle');
    await page.getByRole('heading', { name: "Jo's tab is in!" }).waitFor({ timeout: 30_000 });
    await shot('ticket-second-tab');
    await page.getByRole('heading', { name: 'Sold out this round' }).waitFor({ timeout: 30_000 });
    await shot('ticket-lost');
    await tap('Continue');
    await playTo('ticket-', 'lost-', ['rest', 'content', 'browse']);
    await settled(page);
    await shot('ticket-returns');
    await tap('Prototype: fake a miss');
    await shot('ticket-lost-returns');
    await tap('Continue');
    await playTo('end-', 'lost-', ['rest', 'content', 'browse']);
    await shot('end-home');
    await newGame();

    // Run 3: never work, so the sale offers to hunt a seat for Tess; week 6 has nothing to buy.
    await playTo('ticket-', 'poor-', ['rest', 'content', 'rest'], 'last');
    await settled(page);
    await shot('ticket-proxy');
    await tap('Tap for Tess (costs you nothing)');
    await pressCountdown(page);
    await page.locator('.seats').waitFor();
    await takeSeat(page);
    await shot('ticket-won-tess');
    await tap('Continue');
    // Recaps were shot once already; this one is the week with nothing to buy.
    for (let i = 0; i < 60; i++) {
      await settled(page);
      const name = await screenName(page);
      if (name === 'recap' && (await week()) === 6) break;
      await advance(page, name, ['rest', 'content', 'rest'], 'last');
    }
    if (!(await page.getByText('none for you this time').count())) problems.push(`${tag}: nothing-to-buy recap not reached`);
    await shot('recap-nothing-to-buy');
    await playTo('end-', 'poor-', ['rest', 'content', 'rest'], 'last');
    await shot('end-home-tess');
    await newGame();

    // Run 4: overwork, practice, then tap far too early.
    await playTo('plan', 'tired-');
    await fillPlan(page, ['work', 'work', 'work']);
    await tap('Live this week');
    for (let i = 0; i < 60 && !((await screenName(page)) === 'plan' && (await week()) === 2); i++) {
      await settled(page);
      await advance(page, await screenName(page));
    }
    await fillPlan(page, ['rest', 'work', 'practice']);
    await page.locator('.slot.filled').first().click();
    await shot('plan-removed-rest');
    await page.locator('[data-action="content"]').click();
    await shot('plan-too-tiring');
    for (let i = 0; i < 3; i++) await page.locator('.slot.filled').first().click();
    await fillPlan(page, ['rest', 'rest', 'practice']);
    await tap('Live this week');
    for (let i = 0; i < 60 && (await screenName(page)) !== 'recap'; i++) {
      await settled(page);
      await advance(page, await screenName(page));
    }
    await shot('recap-practice');
    await playTo('plan', 'tired-', ['rest', 'rest', 'rest']);
    await shot('plan-practiced');
    await playTo('ticket-', 'tired-', ['work', 'rest', 'rest']);
    await settled(page);
    if (await page.locator('[data-tier="normal"]').isEnabled()) await tier();
    else await tap('Tap for Tess (costs you nothing)');
    await pressCountdown(page, 'early');
    await page.getByRole('heading', { name: 'Sold out before your turn' }).waitFor({ timeout: 30_000 });
    await shot('ticket-sold-out');

    await page.reload();
    await shot('title-continue');
    await tap('New game');
    await shot('confirm');

    // A save from a newer version: a notice and nothing to start.
    await page.evaluate((key) => localStorage.setItem(key, '{"v":99}'), SAVE_KEY);
    await page.reload();
    await shot('blocked-newer');
    if (size.width < 600) {
      await page.setViewportSize({ width: size.height, height: size.width });
      if (size.width < 500) await page.screenshot({ path: `${out}${tag}-sideways.png` });
      await page.setViewportSize(size);
    }

    errors.forEach((e) => problems.push(`${tag}: ${e}`));
    console.log(`${tag}: ${taken.size} screenshots`);
    await page.context().close();
  }));
} finally {
  await browser.close();
  server.close();
}

if (scrolls.length) console.log(`needs a scroll (not a failure):\n  ${scrolls.join('\n  ')}`);
console.log(`violations: ${problems.length}`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
