// The ticket rush (docs/studio/ticketing.md). Pure: every time is passed in as wall-clock ms, and
// everything random is derived from the seed fixed when the player sat down.
import * as B from './balance';
import { stream } from './rng';
import type { LostReason, RushState, Section, Tier, TicketAction } from './types';

export const SECTIONS: readonly Section[] = ['A', 'B', 'C'];
export const tierOf = (section: Section): Tier => (section === 'A' ? 'near' : 'normal');

export const travelCost = (close: boolean) => (close ? B.TRAVEL_SHARED : B.TRAVEL);

/** Ticket plus travel: what must be in the wallet, and what a win takes. */
export const tripCost = (tier: Tier, close: boolean) => B.TICKET_PRICE[tier] + travelCost(close);

export const isOver = (rush: RushState) => rush.stage === 'won' || rush.stage === 'lost';

export function startRush(round: RushState['round'], practiced: boolean, bond: number): RushState {
  return {
    round,
    stage: 'sit',
    proxy: false,
    practiced,
    close: bond >= B.BOND_CLOSE,
    relaxed: false,
    seed: 0,
    openAt: 0,
    page: '',
    seenAt: 0,
    shiftMs: 0,
    loggedIn: false,
    method: null,
    savedCard: false,
    clockOpen: false,
    earlyMs: 0,
    earlyCount: 0,
    notOpen: false,
    refreshUntil: 0,
    pressAt: 0,
    joinAt: 0,
    number: 0,
    entryAt: 0,
    reloaded: false,
    solvedAt: 0,
    codeTries: 0,
    section: null,
    snapAt: 0,
    seat: null,
    misses: 0,
    captchaMs: 0,
    firstTapMs: 0,
    tabMisses: 0,
    tabFirstTapMs: 0,
    views: [],
    tabUsed: false,
    onTab: false,
    tabAt: 0,
    payUntil: 0,
    agreed: false,
    verifyUntil: 0,
    cooldownUntil: 0,
    seenTickets: 0,
    slowByMs: 0,
    notice: null,
    lost: null,
    firstLost: null,
  };
}

const lerp = (range: { min: number; max: number }, r: number) => range.min + (range.max - range.min) * r;

/** Phone clock minus server clock. Positive: the phone runs fast. */
export function skewMs(rush: RushState): number {
  const rand = stream(rush.seed, 'skew');
  const size = lerp(B.SKEW_S, rand()) * 1000;
  return Math.round(rand() < 0.5 ? -size : size);
}

/** How fast everyone else buys tonight. */
export const crowdOf = (rush: RushState) => lerp(B.CROWD, stream(rush.seed, 'crowd')());

export const rowOf = (cell: number) => Math.floor(cell / B.SEAT_COLUMNS) + 1;

function cells(count: number, rand: () => number): number[] {
  const pool = Array.from({ length: B.SEAT_GRID }, (_, i) => i);
  const out: number[] = [];
  while (out.length < count) out.push(...pool.splice(Math.floor(rand() * pool.length), 1));
  return out;
}

/** The seats of a section in the order other people take them: rows near the stage tend to go first. */
export function takeOrder(rush: RushState, section: Section, tab: boolean): number[] {
  const rand = stream(rush.seed, `${tab ? 'tab' : 'seats'}.${section}`);
  return cells(tab ? B.TAB_SEATS[section] : B.SEATS[section], rand)
    .map((cell) => [rowOf(cell) + rand() * B.ROW_NOISE, cell] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, cell]) => cell);
}

// ---------- the queue ----------

export function graceS(rush: RushState): number {
  const base = rush.practiced ? B.GRACE_S.practiced : B.GRACE_S.normal;
  return base + (rush.relaxed ? B.GRACE_S.relaxedBonus : 0);
}

export function queueNumber(rush: RushState, joinAt: number): number {
  const late = Math.max(0, (joinAt - rush.openAt) / 1000 - graceS(rush));
  const luck = 1 + B.QUEUE_JITTER * (2 * stream(rush.seed, 'queue')() - 1);
  return Math.round((B.QUEUE_BASE + B.QUEUE_PER_S * late) * luck);
}

/** Share of the seats still there when this number gets in. */
export const shareLeft = (number: number) =>
  Math.min(1, Math.max(0, 1 - (number - B.NUMBER_ALL_SEATS) / (B.NUMBER_SOLD_OUT - B.NUMBER_ALL_SEATS)));

export const waitMs = (number: number) =>
  Math.min(B.WAIT_MAX_S, B.WAIT_BASE_S + number / B.WAIT_PER_NUMBER) * 1000;

function join(rush: RushState, at: number): RushState {
  const number = queueNumber(rush, at);
  return {
    ...rush,
    stage: 'queue',
    joinAt: at,
    number,
    entryAt: at + waitMs(number),
    solvedAt: 0,
    section: null,
    notice: null,
  };
}

/** Seats of a section when this machine got into the room. */
export const seatsAtEntry = (rush: RushState, section: Section) =>
  rush.onTab ? B.TAB_SEATS[section] : Math.round(B.SEATS[section] * shareLeft(rush.number));

// ---------- seats on sale ----------

/** Selling time that has passed: a practiced player's security characters count for less. */
function soldMs(rush: RushState, at: number): number {
  if (rush.onTab) return Math.max(0, at - rush.tabAt);
  const inside = Math.max(0, at - rush.entryAt);
  if (!rush.practiced) return inside;
  const typing = rush.solvedAt ? Math.min(inside, rush.solvedAt - rush.entryAt) : inside;
  return inside - (1 - B.PRACTICE_CAPTCHA_SHARE) * typing;
}

export function saleSeats(rush: RushState, section: Section, at: number): number[] {
  const order = takeOrder(rush, section, rush.onTab);
  const rate = B.SELL_PER_S[section] * crowdOf(rush) * (rush.relaxed ? B.RELAXED_SALE_FACTOR : 1);
  const left = Math.max(0, seatsAtEntry(rush, section) - Math.floor((soldMs(rush, at) / 1000) * rate));
  return order.slice(order.length - left);
}

// ---------- the night ----------

const nightScale = (rush: RushState) => (rush.relaxed ? B.RELAXED_NIGHT_FACTOR : 1);

export const nightEndsAt = (rush: RushState) => rush.openAt + B.NIGHT_S * 1000 * nightScale(rush);

export function nightTickets(rush: RushState) {
  const rand = stream(rush.seed, 'night');
  const scale = nightScale(rush) * 1000;
  return Array.from({ length: B.NIGHT_TICKETS }, (_, i) => {
    const from = rush.openAt + (B.NIGHT_FIRST_S + i * B.NIGHT_SPACING_S + rand() * B.NIGHT_SPREAD * B.NIGHT_SPACING_S) * scale;
    const to = from + lerp(B.NIGHT_LIFE_S, rand()) * scale;
    const roll = rand();
    const section: Section = roll < B.NIGHT_ODDS.A ? 'A' : roll < B.NIGHT_ODDS.A + B.NIGHT_ODDS.B ? 'B' : 'C';
    return { from, to, section, cell: Math.floor(rand() * B.SEAT_GRID) };
  });
}

/** Cells of a section that are free at `at`, in the current session. */
export function freeCells(rush: RushState, section: Section, at: number): number[] {
  if (rush.round === 'first') return saleSeats(rush, section, at);
  return nightTickets(rush)
    .filter((t) => t.section === section && at >= t.from && at < t.to)
    .map((t) => t.cell);
}

export const cooldownMs = (rush: RushState) =>
  (rush.practiced ? B.NIGHT_COOLDOWN_S.practiced : B.NIGHT_COOLDOWN_S.normal) * 1000;

/** The section Jo watches: one of the two upper ones you are not looking at. */
export const joWatches = (rush: RushState): Section => (rush.section === 'C' ? 'B' : 'C');

/** Jo's banner: a seat has been up in her section long enough for her to tell you. */
export function joAlert(rush: RushState, at: number): Section | null {
  if (rush.stage !== 'night' || !rush.close) return null;
  const section = joWatches(rush);
  const up = nightTickets(rush).some(
    (t) => t.section === section && at >= t.from + B.JO_ALERT_S * 1000 && at < t.to,
  );
  return up ? section : null;
}

/** Takes a new snapshot of a night section. Switching sections has to load. */
function capture(rush: RushState, section: Section, at: number, load: boolean): RushState {
  const snapAt = at + (load ? B.SNAPSHOT_S * 1000 : 0);
  const seen = nightTickets(rush).reduce(
    (mask, t, i) => (t.section === section && snapAt >= t.from && snapAt < t.to ? mask | (1 << i) : mask),
    rush.seenTickets,
  );
  const views = section === rush.section ? rush.views : [...rush.views, { at: snapAt, section }];
  return { ...rush, section, snapAt, views, seenTickets: seen, cooldownUntil: at + cooldownMs(rush), notice: null };
}

// ---------- what you can buy, and how it ends ----------

export interface Wallet {
  money: number;
}

export function canBuy(rush: RushState, section: Section, money: number): boolean {
  return rush.proxy ? section !== 'A' : money >= tripCost(tierOf(section), rush.close);
}

const anySeat = (rush: RushState, money: number, at: number) =>
  SECTIONS.some((s) => canBuy(rush, s, money) && saleSeats(rush, s, at).length > 0);

/** Your own machine ran out of road: Jo offers her tab once, on sale day. */
function deadEnd(rush: RushState, why: LostReason): RushState {
  const cleared = { ...rush, section: null, seat: null, payUntil: 0, verifyUntil: 0, agreed: false, notice: null };
  if (rush.round === 'first' && rush.close && !rush.tabUsed) {
    return { ...cleared, stage: 'jo-offer', lost: why, firstLost: why };
  }
  return { ...cleared, stage: 'lost', lost: why };
}

/** Why the queue number was too far back. */
function pressCause(rush: RushState): LostReason {
  if (rush.reloaded) return 'reloaded';
  if (rush.earlyCount > 0) return 'early-press';
  if (rush.joinAt > rush.pressAt) return 'late-login';
  if (!rush.clockOpen && skewMs(rush) < 0) return 'slow-clock';
  return 'late-press';
}

/** Night seats by what you could have known about each: on a snapshot, under an old one, elsewhere. */
export function nightSeats(rush: RushState) {
  let seen = 0;
  let stale = 0;
  let unwatched = 0;
  nightTickets(rush).forEach((ticket, i) => {
    const open = rush.views.some((view, v) => {
      const until = rush.views[v + 1]?.at ?? Infinity;
      return view.section === ticket.section && view.at < ticket.to && until > ticket.from;
    });
    if (rush.seenTickets & (1 << i)) seen++;
    else if (open) stale++;
    else unwatched++;
  });
  return { seen, stale, unwatched };
}

function nightCause(rush: RushState): LostReason {
  const { seen, stale } = nightSeats(rush);
  return seen ? 'night-slow' : stale ? 'night-stale' : 'night-elsewhere';
}

/** Applies the time that has passed. Returns the same object when nothing changed. */
export function advance(rush: RushState, at: number, wallet: Wallet): RushState {
  const sale = rush.round === 'first';
  switch (rush.stage) {
    case 'queue': {
      if (at < rush.entryAt) return rush;
      const inside: RushState = { ...rush, stage: 'captcha', notice: null };
      // Nothing left to buy: told at the door, without typing anything.
      if (!anySeat(inside, wallet.money, rush.entryAt)) return deadEnd(inside, pressCause(rush));
      return inside;
    }
    case 'captcha':
      return !sale && at >= nightEndsAt(rush) ? deadEnd(rush, nightCause(rush)) : rush;
    case 'map': {
      if (!anySeat(rush, wallet.money, at)) return deadEnd(rush, 'seats-gone');
      // A snapshot with nothing on it goes back to the section list.
      if (rush.section && at >= rush.snapAt && saleSeats(rush, rush.section, rush.snapAt).length === 0) {
        return { ...rush, section: null, snapAt: at, notice: 'no-seats' };
      }
      return rush;
    }
    case 'night':
      return at >= nightEndsAt(rush) ? deadEnd(rush, nightCause(rush)) : rush;
    case 'pay': {
      // A card check that ended in time counts, however late the screen hears about it.
      if (rush.verifyUntil && rush.verifyUntil <= rush.payUntil && at >= rush.verifyUntil) {
        return { ...rush, stage: 'won' };
      }
      if (at < rush.payUntil) return rush;
      if (!sale && at < nightEndsAt(rush)) {
        return { ...rush, stage: 'night', seat: null, payUntil: 0, verifyUntil: 0, agreed: false, notice: 'pay-timeout' };
      }
      return deadEnd(rush, 'payment-timeout');
    }
    default:
      return rush;
  }
}

/** A different page load than the one holding the place: a reload, a second tab or coming back. */
function arrive(rush: RushState, page: string, at: number): RushState {
  if (!rush.page || rush.page === page) return rush;
  const holdsPlace =
    rush.stage === 'queue' || rush.stage === 'captcha' || rush.stage === 'map' || rush.stage === 'night';
  if (!holdsPlace) return rush;
  if (!B.RELOAD_LOSES_PLACE) return { ...rush, page };
  if (rush.round === 'returns') {
    // Type the characters again; the night keeps its own timetable.
    const views = rush.section ? [...rush.views, { at, section: null }] : rush.views;
    return { ...rush, page, views, stage: 'captcha', codeTries: rush.codeTries + 1, section: null, solvedAt: 0, notice: null };
  }
  // Jo's tab is one go only.
  if (rush.onTab) return { ...deadEnd(rush, 'tab-reloaded'), page };
  return join({ ...rush, page, reloaded: true, codeTries: rush.codeTries + 1 }, at);
}

export function securityCode(rush: RushState): { code: string; keys: string[] } {
  const rand = stream(rush.seed, `code.${rush.codeTries}`);
  const pool = B.CODE_ALPHABET.split('');
  const drawn: string[] = [];
  while (drawn.length < B.KEYPAD_SIZE) drawn.push(...pool.splice(Math.floor(rand() * pool.length), 1));
  const code = drawn.slice(0, B.CODE_LENGTH).join('');
  const keys: string[] = [];
  while (drawn.length) keys.push(...drawn.splice(Math.floor(rand() * drawn.length), 1));
  return { code, keys };
}

export interface SitDown {
  seed: number;
  /** The payment method saved at an earlier sale. */
  saved: 'card' | 'bank' | null;
}

function apply(rush: RushState, action: TicketAction, wallet: Wallet, sit?: SitDown): RushState {
  const at = action.at;
  const page = action.page ?? '';
  const sale = rush.round === 'first';
  switch (action.type) {
    case 'ticket/sit': {
      if (rush.stage !== 'sit' || !sit) return rush;
      const relaxed = action.relaxed ?? false;
      // The friend's card is already on the friend's account.
      const method = rush.proxy ? 'card' : sit.saved;
      const base = { ...rush, seed: sit.seed, relaxed, method, savedCard: method === 'card' };
      if (!sale) return { ...base, stage: 'captcha', openAt: at, page, loggedIn: true };
      const wait = relaxed ? B.OPEN_WAIT_S.relaxed : B.OPEN_WAIT_S.normal;
      return { ...base, stage: 'prep', openAt: at + wait * 1000 };
    }
    case 'ticket/login':
      if (rush.stage !== 'prep' || rush.loggedIn) return rush;
      // Pressed first and logged in after: the number counts from when the login has loaded.
      if (rush.pressAt) return join({ ...rush, loggedIn: true, page }, at + B.LOGIN_S * 1000);
      return { ...rush, loggedIn: true };
    case 'ticket/method':
      if (rush.proxy) return rush;
      if (rush.stage === 'prep') {
        if (rush.method === action.method) return rush;
        return { ...rush, method: action.method, savedCard: action.method === 'card' };
      }
      if (rush.stage !== 'pay' || rush.savedCard || rush.verifyUntil) return rush;
      if (action.method === 'bank') return { ...rush, method: null, notice: 'bank-refused' };
      return rush.method === 'card' ? rush : { ...rush, method: 'card', notice: null };
    case 'ticket/clock':
      return rush.stage === 'prep' && !rush.clockOpen ? { ...rush, clockOpen: true } : rush;
    case 'ticket/book': {
      if (rush.stage !== 'prep' || rush.pressAt || rush.notOpen || at < rush.refreshUntil) return rush;
      if (at < rush.openAt) {
        const earlyMs = rush.earlyMs || Math.round(rush.openAt - at);
        return { ...rush, notOpen: true, earlyCount: rush.earlyCount + 1, earlyMs, notice: 'not-open' };
      }
      const pressed = { ...rush, pressAt: at, page, notice: null };
      return rush.loggedIn ? join(pressed, at) : pressed;
    }
    case 'ticket/refresh':
      if (rush.stage === 'prep' && rush.notOpen) {
        const load = rush.relaxed ? B.EARLY_REFRESH_S.relaxed : B.EARLY_REFRESH_S.normal;
        return { ...rush, notOpen: false, notice: null, refreshUntil: at + load * 1000 };
      }
      // The trap (the screen has asked "are you sure?"): back of the line.
      if (rush.stage === 'queue') return join({ ...rush, reloaded: true }, at);
      if (rush.stage === 'map' && at >= rush.snapAt) return { ...rush, snapAt: at + B.SNAPSHOT_S * 1000, notice: null };
      if (rush.stage === 'night' && rush.section) {
        return at < rush.cooldownUntil ? { ...rush, notice: 'too-soon' } : capture(rush, rush.section, at, false);
      }
      return rush;
    case 'ticket/captcha': {
      if (rush.stage !== 'captcha') return rush;
      if (action.text !== securityCode(rush).code) {
        return { ...rush, codeTries: rush.codeTries + 1, notice: 'captcha-wrong' };
      }
      const captchaMs = Math.round(at - (sale ? rush.entryAt : rush.openAt));
      const solved = { ...rush, solvedAt: at, captchaMs, snapAt: at, section: null, notice: null };
      if (!sale) return { ...solved, stage: 'night' };
      const map: RushState = { ...solved, stage: 'map' };
      return anySeat(map, wallet.money, at) ? map : deadEnd(map, 'captcha-slow');
    }
    case 'ticket/section': {
      const section = action.section;
      // Greyed out: the one check that keeps a win from costing more than the wallet holds.
      if (section && !canBuy(rush, section, wallet.money)) return rush;
      if (rush.stage === 'night') {
        if (!section) return rush;
        if (at < rush.cooldownUntil) return { ...rush, notice: 'too-soon' };
        return capture(rush, section, at, section !== rush.section);
      }
      // Tapping the section already open is not a free reload: that is what 새로고침 is for.
      if (rush.stage !== 'map' || section === rush.section) return rush;
      if (section && saleSeats(rush, section, at).length === 0) {
        return { ...rush, section: null, snapAt: at, notice: 'no-seats' };
      }
      return { ...rush, section, snapAt: at, notice: null };
    }
    case 'ticket/pick': {
      const { section } = rush;
      if ((rush.stage !== 'map' && rush.stage !== 'night') || !section || at < rush.snapAt) return rush;
      // Only a dot on the snapshot can be tapped.
      if (!freeCells(rush, section, rush.snapAt).includes(action.seat)) return rush;
      const tapMs = Math.round(at - rush.solvedAt);
      const tap = rush.onTab
        ? { tabFirstTapMs: rush.tabFirstTapMs || tapMs }
        : { firstTapMs: rush.firstTapMs || tapMs };
      if (freeCells(rush, section, at).includes(action.seat)) {
        const limit = (rush.relaxed ? B.PAY_S.relaxed : B.PAY_S.normal) * 1000;
        const held: RushState = { ...rush, stage: 'pay', seat: action.seat, payUntil: at + limit, ...tap, notice: null };
        // A saved bank transfer only turns out to be refused here.
        return held.method === 'bank' ? { ...held, method: null, notice: 'bank-refused' } : held;
      }
      // Already taken: a fresh snapshot.
      const tabMisses = rush.tabMisses + (rush.onTab ? 1 : 0);
      const hit: RushState = { ...rush, ...tap, tabMisses, misses: rush.misses + 1, snapAt: at, notice: 'taken' };
      if (rush.stage === 'night') {
        const gone = nightTickets(rush).find((t) => t.section === section && t.cell === action.seat && t.to <= at);
        return { ...hit, slowByMs: gone ? Math.round(at - gone.to) : rush.slowByMs };
      }
      return saleSeats(rush, section, at).length ? hit : { ...hit, section: null, notice: 'no-seats' };
    }
    case 'ticket/agree':
      return rush.stage === 'pay' && !rush.agreed ? { ...rush, agreed: true } : rush;
    case 'ticket/pay':
      if (rush.stage !== 'pay' || !rush.agreed || rush.method !== 'card' || rush.verifyUntil) return rush;
      return rush.savedCard ? { ...rush, stage: 'won' } : { ...rush, verifyUntil: at + B.VERIFY_S * 1000, notice: null };
    case 'ticket/jo-tab': {
      if (rush.stage !== 'jo-offer') return rush;
      const presold = B.TAB_PRESOLD_S * 1000 * (rush.relaxed ? B.RELAXED_TAB_PRESOLD_FACTOR : 1);
      return {
        ...rush,
        stage: 'map',
        page,
        tabUsed: true,
        onTab: true,
        tabAt: at - presold,
        solvedAt: at,
        section: null,
        snapAt: at,
        lost: null,
        notice: null,
      };
    }
    case 'ticket/jo-alert': {
      const section = joAlert(rush, at);
      return section ? capture(rush, section, at, false) : rush;
    }
    case 'ticket/fakeLose':
      // Prototype only: lets the owner reach the night-at-home path on purpose.
      return { ...rush, stage: 'lost', lost: 'faked', section: null, seat: null, notice: null };
    default:
      return rush;
  }
}

/**
 * Session time for a device clock reading. It never goes back: a clock turned back resumes from
 * the latest moment seen (nothing gained, nothing frozen), a clock turned forward is time passed.
 */
export const rushTime = (rush: RushState, clock: number) => Math.max(clock + rush.shiftMs, rush.seenAt);

/** Keeps the latest time in the save. Written a few times a second at most while nothing happens. */
function remember(before: RushState, next: RushState, at: number, shiftMs: number): RushState {
  if (next.stage === 'sit') return next;
  const due = shiftMs !== before.shiftMs || at - before.seenAt >= B.SEEN_STEP_MS;
  return next === before && !due ? before : { ...next, seenAt: at, shiftMs };
}

/** One ticket action: the page check, the time that has passed, the tap, then its consequences. */
export function act(rush: RushState, action: TicketAction, wallet: Wallet, sit?: SitDown): RushState {
  if (isOver(rush)) return rush;
  const at = rushTime(rush, action.at);
  const here = action.page === undefined ? rush : arrive(rush, action.page, at);
  const now = advance(here, at, wallet);
  const applied = apply(now, { ...action, at }, wallet, sit);
  const next = applied === now ? now : advance(applied, at, wallet);
  return remember(rush, next, at, at - action.at);
}
