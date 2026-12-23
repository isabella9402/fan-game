// Plays stage 3 in the built game with real taps, for clear_stage.mjs and shots-stage.mjs. It only
// reads the page and the save; every move is a tap, a click or typing.
import { readFileSync } from 'node:fs';
import { BASE } from './walk-lib.mjs';

export const SAVE_KEY = 'fangame.world';
const LONG = 90_000;

const areaFile = (id) => JSON.parse(readFileSync(new URL(`../content/areas/${id}.json`, import.meta.url), 'utf8'));
const AREAS = Object.fromEntries(['home.room', 'town.shop', 'town.street'].map((id) => [id, areaFile(id)]));

export const readSave = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY);
const game = (page) => page.evaluate(() => window.__game.state());

export async function openGame(browser, size, errors, { insets } = {}) {
  const touch = size.width < 600;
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
  if (insets) {
    // The notch and the home bar of an iPhone, so that env(safe-area-inset-*) is not zero.
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
  }
  await page.goto(`${BASE}?test=1`);
  await ready(page);
  return page;
}

export async function ready(page) {
  await page.waitForFunction(() => window.__game && window.__game.state().artPending === 0 && window.__game.state().room);
  await page.evaluate(() => document.fonts.ready);
}

export async function tapAt(page, x, y) {
  if (page.viewportSize().width < 600) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

/** A real tap in the middle of an element, after scrolling it into its list. */
export async function tap(page, selector) {
  const el = page.locator(selector).first();
  await el.waitFor();
  await el.scrollIntoViewIfNeeded();
  const box = await el.boundingBox();
  await tapAt(page, box.x + box.width / 2, box.y + box.height / 2);
}

/** What is on the screen, the topmost panel first. */
export const look = (page) =>
  page.evaluate(() => {
    const has = (s) => !!document.querySelector(s);
    const panel = ['language', 'term', 'confirm', 'settings', 'phone', 'bag', 'signs', 'trader', 'name', 'bias', 'album', 'clear', 'dialogue'].find((n) =>
      has(`[data-screen="${n}"]`),
    );
    return panel ?? 'roam';
  });

const until = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: LONG });

/** Shortest way over the floor, as the rules see it (people are walked around by the game). */
function route(areaId, from, goals) {
  const area = AREAS[areaId];
  const blocked = new Set();
  area.rows.forEach((row, y) => [...row].forEach((c, x) => area.solid.includes(area.legend[c]) && blocked.add(`${x},${y}`)));
  for (const p of area.props) {
    const [w, h] = p.solid ?? [0, 0];
    for (let dx = 0; dx < w; dx++) for (let dy = 0; dy < h; dy++) blocked.add(`${p.at[0] + dx},${p.at[1] + dy}`);
  }
  const ends = new Set(goals.map(String));
  const came = new Map([[String(from), null]]);
  const queue = [from];
  for (const at of queue) {
    if (ends.has(String(at))) {
      const path = [];
      for (let k = at; k; k = came.get(String(k))) path.unshift(k);
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = [at[0] + dx, at[1] + dy];
      const key = String(next);
      if (came.has(key) || blocked.has(key) || next[0] < 0 || next[1] < 0 || next[1] >= area.rows.length || next[0] >= area.rows[0].length) continue;
      came.set(key, at);
      queue.push(next);
    }
  }
  throw new Error(`${areaId}: no way from ${from} to ${goals.join(' ')}`);
}

/** Null when a finger at this point would not reach the map. */
const onMap = (page, p) =>
  page.evaluate(({ x, y }) => {
    const r = document.querySelector('.frame').getBoundingClientRect();
    if (x < r.left + 6 || x > r.right - 6 || y < r.top + 6 || y > r.bottom - 6) return false;
    return document.elementFromPoint(x, y)?.tagName === 'CANVAS';
  }, p);

const still = (page) => until(page, () => !window.__game.state().moving);

/** Taps along the way until she stands on the tile (the next area, for a door). */
export async function walk(page, tile) {
  const start = (await game(page)).area;
  for (let tries = 0; tries < 40; tries++) {
    await still(page);
    const s = await game(page);
    if (s.area !== start || (await look(page)) !== 'roam' || String(s.tile) === String(tile)) return;
    const path = route(s.area, s.tile, [tile]);
    let chosen = null;
    for (let i = path.length - 1; i > 0 && !chosen; i--) {
      const p = await page.evaluate((t) => window.__game.tilePoint(...t), path[i]);
      if (await onMap(page, p)) chosen = p;
    }
    if (!chosen) throw new Error(`no tile of the way to ${tile} is on the screen at ${s.tile}`);
    await tapAt(page, chosen.x, chosen.y);
    await page.waitForTimeout(150);
    await still(page);
    await page.waitForTimeout(250);
  }
  const s = await game(page);
  throw new Error(`never reached ${tile} from ${s.area} ${s.tile}`);
}

export async function through(page, to) {
  const door = await page.evaluate((id) => window.__game.exits().find((e) => e.to === id).at, to);
  await walk(page, door);
  // Someone in the doorway may have taken the first tap: tap the door again, as a player would.
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(500);
    if ((await game(page)).area === to || (await look(page)) !== 'roam') break;
    const p = await page.evaluate((t) => window.__game.tilePoint(...t), door);
    await tapAt(page, p.x, p.y);
    await still(page);
  }
  await until(page, (id) => window.__game.state().area === id && window.__game.state().artPending === 0, to);
  await page.waitForTimeout(300);
}

/** Gets to the area, door by door. */
export async function goArea(page, to) {
  for (let i = 0; i < 3; i++) {
    const { area } = await game(page);
    if (area === to || (await look(page)) !== 'roam') return;
    await through(page, area === 'town.street' ? to : 'town.street');
  }
}

/** A tap on the person or the thing, walking nearer first when it is off the screen. */
export async function use(page, id, kind = 'person') {
  const before = await page.evaluate(() => document.querySelector('.frame').dataset.kind);
  for (let tries = 0; tries < 8; tries++) {
    await still(page);
    const p = await page.evaluate(({ id, kind }) => (kind === 'person' ? window.__game.personPoint(id) : window.__game.thingPoint(id)), { id, kind });
    if (!p) throw new Error(`${id} is not here`);
    if (await onMap(page, p)) {
      await tapAt(page, p.x, p.y);
      await page.waitForTimeout(200);
      await still(page);
      await page.waitForTimeout(250);
      if ((await look(page)) !== 'roam' || before !== 'roam') return;
    } else {
      // Off the screen: halfway there, by the floor.
      const s = await game(page);
      const area = AREAS[s.area];
      const at = area.spots[id] ?? area.props.find((x) => x.id === id)?.at;
      const free = [[0, 1], [0, 2], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => [at[0] + dx, at[1] + dy]);
      const path = route(s.area, s.tile, free);
      await walk(page, path[Math.min(path.length - 1, 8)]);
    }
  }
  throw new Error(`a tap on ${id} did nothing`);
}

/** The fewest trades that put the wanted card in hand, or null. */
export function solve(swap, cards) {
  if (cards[swap.target]) return [];
  if (swap.left <= 0) return null;
  let best = null;
  for (const t of swap.traders) {
    if (t.done || !cards[t.want]) continue;
    const after = { ...cards, [t.want]: cards[t.want] - 1, [t.have]: (cards[t.have] ?? 0) + 1 };
    const rest = solve({ ...swap, left: swap.left - 1, traders: swap.traders.map((o) => (o === t ? { ...o, done: true } : o)) }, after);
    if (rest && (!best || rest.length + 1 < best.length)) best = [t.who, ...rest];
  }
  return best;
}

/** Taps a box through to its end. `shown` sees every new box; a choice takes `pick` or the first. */
export async function talkThrough(page, pick = {}, shown = async () => {}) {
  for (let i = 0; i < 60; i++) {
    if ((await look(page)) !== 'dialogue') return;
    const choices = page.locator('[data-choice]');
    if (await choices.count()) {
      await shown('choices');
      const wanted = await page.evaluate((want) => [...document.querySelectorAll('[data-choice]')].map((b) => b.dataset.choice).find((c) => want.includes(c)), Object.values(pick));
      await tap(page, wanted ? `[data-choice="${wanted}"]` : '[data-choice]:not([disabled])');
    } else {
      await shown('dialogue');
      const size = page.viewportSize();
      await tapAt(page, size.width / 2, size.height * 0.3);
    }
    await page.waitForTimeout(60);
  }
  throw new Error('the dialogue never ends');
}

/**
 * The stage from the first screen to STAGE CLEAR and the room after it.
 * `won` false: one trade, then stop. `reload(label)` is called where a reload must change nothing;
 * `shot(name)` at every screen worth a picture.
 */
export async function play(page, { lang, won, reload = async () => {}, shot = async () => {} }) {
  const once = new Set();
  const snap = async (name) => {
    if (once.has(name)) return;
    once.add(name);
    await shot(name);
  };
  const talk = (pick, extra) =>
    talkThrough(page, pick, async (kind) => {
      if (!extra || !(await extra(kind))) {
        const line = await page.locator('[data-screen="dialogue"]').getAttribute('data-line');
        // Typing is over before the picture.
        if (kind === 'dialogue') await page.locator('.box .line[data-whole]').waitFor().catch(() => {});
        if (kind === 'choices') await snap('choices');
        else await snap(`talk-${line.split('.')[0]}`);
      }
    });
  const lookFor = (name) => until(page, (n) => !!document.querySelector(`[data-screen="${n}"]`), name);
  const tick = () => page.waitForTimeout(250);

  // ----- first run -----
  await lookFor('language');
  await snap('language');
  await tap(page, `[data-lang="${lang}"]`);
  await lookFor('dialogue');
  await talk();
  await lookFor('name');
  await page.locator('input').fill(lang === 'ko' ? '달빛고양이' : 'moonrice');
  await snap('name');
  await tap(page, '[data-screen="name"] button');
  await talk();
  await lookFor('bias');
  await snap('bias');
  await tap(page, '[data-member="yeoun"]');
  await snap('bias-chosen');
  await tap(page, '[data-screen="bias"] > button');
  await lookFor('dialogue');
  await reload('a line of dialogue');
  await lookFor('dialogue');
  await talk();

  // ----- the room, then the street -----
  await tick();
  await snap('room');
  await tap(page, '[data-do="settings"]');
  await snap('settings');
  await tap(page, '[data-screen="settings"] [data-do="close"]');
  await tap(page, '[data-do="guide"]');
  await tick();
  await snap('arrow');
  await goArea(page, 'town.street');
  await talk();
  await tick();
  await snap('street');
  await reload('on the street');

  // ----- q1: the albums -----
  await goArea(page, 'town.shop');
  await talk();
  await snap('shop');
  await use(page, 'keeper');
  await talk({}, async () => {
    // The first marked word opens its definition; nothing else explains it.
    if (once.has('term') || !(await page.locator('.box .term').count())) return false;
    await page.locator('.box .line[data-whole]').waitFor();
    // By its first line box: a term broken over two lines has a hole in the middle of its bounds.
    const word = await page.locator('.box .term').first().evaluate((el) => {
      const r = el.getClientRects()[0];
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await tapAt(page, word.x, word.y);
    await snap('term');
    await tap(page, '[data-screen="term"] [data-do="close"]');
    return false;
  });

  // ----- q2: open them -----
  await goArea(page, 'home.room');
  await talk();
  await use(page, 'room.desk', 'thing');
  await talk();
  await lookFor('album');
  await snap('album-sealed');
  await tap(page, '[data-screen="album"] > button');
  await page.waitForTimeout(700);
  await snap('album-tearing');
  await page.locator('.pulls').waitFor();
  await snap('album-back');
  for (let i = 1; i <= 3; i++) {
    await tap(page, '[data-screen="album"] > button:not([disabled])');
    await until(page, (n) => document.querySelector('[data-screen="album"]')?.dataset.flipped === String(n) && !document.querySelector('.stagecard.wait'), i);
    await page.waitForTimeout(600);
    await snap(`album-card${i}`);
    if (i === 2) {
      await reload('two cards turned');
      await lookFor('album');
    }
  }
  await tap(page, '[data-screen="album"] > button:not([disabled])');
  await snap('album-preorder-down');
  await tap(page, '[data-screen="album"] > button:not([disabled])');
  await until(page, () => document.querySelector('[data-screen="album"]')?.dataset.preorder === 'up');
  await page.waitForTimeout(600);
  await snap('album-preorder');
  await tap(page, '[data-screen="album"] > button:not([disabled])');
  await talk();

  // ----- q3: sleeves, and a shift when it is offered -----
  await goArea(page, 'town.shop');
  await talk();
  await use(page, 'keeper');
  await talk();
  if (won) {
    await use(page, 'keeper');
    await talk({ job: 'yes' });
    if ((await readSave(page)).quests['kpop.y1.s3.side']) {
      await use(page, 'shop.shelf', 'thing');
      await talk();
    }
  }

  // ----- q4: the phone -----
  await tap(page, '[data-do="phone"]');
  await lookFor('phone');
  await snap('phone-feed');
  await tap(page, '[data-do="post"]');
  await tick();
  await snap('phone-sent');
  await tap(page, '[data-screen="phone"] [data-do="close"]');
  await talk();
  await reload('the post is sent');
  await tap(page, '[data-do="phone"]');
  await tap(page, '[data-tab-button="chat"]');
  await snap('phone-chat');
  await tap(page, '[data-screen="phone"] [data-do="close"]');

  // ----- q5, q6: Tess and the swap meet -----
  await use(page, 'tess');
  await talk();
  await tick();
  await use(page, 'tess');
  await talk();
  await until(page, () => document.querySelector('.frame').dataset.kind === 'swap');
  await page.waitForTimeout(400);
  await snap('swap');
  await tap(page, '[data-do="signs"]');
  await snap('swap-signs');
  await tap(page, '[data-screen="signs"] [data-do="close"]');

  const openTrader = async (who) => {
    // By the list: it walks her there, wherever the sign is.
    await tap(page, '[data-do="signs"]');
    await tap(page, `[data-offer="${who}"]`);
    await lookFor('trader');
  };
  const trade = async (who, pictures) => {
    await openTrader(who);
    if (pictures) await snap('trader');
    await tap(page, '[data-do="trade"]');
    if (pictures) await snap('trader-confirm');
    await tap(page, '[data-do="confirm"]');
    await tick();
    if (pictures) await snap('trader-bye');
    await tap(page, '[data-do="leave"]');
    await tick();
  };

  const save = await readSave(page);
  // The first trader is tapped on the map itself.
  const path = solve(save.challenge, save.cards);
  if (!path) throw new Error('the swap has no solution');
  const unable = save.challenge.traders.find((t) => !save.cards[t.want]);
  if (unable) {
    await use(page, unable.who);
    await lookFor('trader');
    await snap('trader-no');
    await tap(page, '[data-do="leave"]');
  }
  await trade(path[0], true);
  if ((await readSave(page)).challenge.result === undefined) {
    await reload('one trade made');
    await until(page, () => document.querySelector('.frame').dataset.kind === 'swap');
    await page.waitForTimeout(300);
    await snap('swap-after');
  }
  if (won) {
    for (const who of path.slice(1)) await trade(who, false);
  } else {
    await tap(page, '[data-do="stop"]');
    await snap('stop-ask');
    await tap(page, '[data-screen="confirm"] [data-do="yes"]');
  }
  await talk();

  // ----- q7: home, STAGE CLEAR -----
  await goArea(page, 'home.room');
  await talk();
  await lookFor('clear');
  await page.waitForTimeout(300);
  await snap('clear');
  await reload('on STAGE CLEAR');
  await lookFor('clear');
  await tap(page, '[data-screen="clear"] > button');
  await talk();
  await page.waitForTimeout(400);
  await snap('room-after');
  await tap(page, '[data-do="bag"]');
  await snap('bag');
  await tap(page, '[data-screen="bag"] [data-do="close"]');
  return readSave(page);
}
