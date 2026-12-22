// What the rush screens draw and what the result screen explains. Pure: no rule is left to the UI.
import * as B from './balance';
import * as T from './ticket';
import type { Save, Section } from './types';

/** The sale opens at 20:00:00 server time. */
const OPEN_CLOCK_MS = 20 * 3600 * 1000;

function clock(sinceOpenMs: number, tenths: boolean): string {
  const day = 24 * 3600 * 1000;
  const ms = (((OPEN_CLOCK_MS + sinceOpenMs) % day) + day) % day;
  const two = (n: number) => String(n).padStart(2, '0');
  const s = Math.floor(ms / 1000);
  const text = `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  return tenths ? `${text}.${Math.floor(ms / 100) % 10}` : text;
}

const secondsLeft = (until: number, now: number) => Math.max(0, (until - now) / 1000);

/** A cell of the 6 x 5 map as a person reads it. */
export const seatLabel = (cell: number) => ({ row: T.rowOf(cell), seat: (cell % B.SEAT_COLUMNS) + 1 });

export function rushView(save: Save, deviceNow: number) {
  if (!save.rush || save.at.phase !== 'milestone') return null;
  // Session time, which a clock turned back cannot rewind.
  const now = T.rushTime(save.rush, deviceNow);
  const rush = T.advance(save.rush, now, { money: save.money });
  const { stage } = rush;
  const sale = rush.round === 'first';
  const prep = stage === 'prep';
  const onMap = stage === 'map' || stage === 'night';
  const loading = onMap && now < rush.snapAt;
  const skew = stage === 'sit' ? 0 : T.skewMs(rush);
  const untilOpen = rush.openAt - now;
  const wait = rush.entryAt - rush.joinAt;
  const waiting = stage === 'queue' ? Math.min(1, Math.max(0, (rush.entryAt - now) / wait)) : 0;

  const sections = T.SECTIONS.map((section) => ({
    section,
    tier: T.tierOf(section),
    /** Ticket only, and ticket plus travel. */
    price: B.TICKET_PRICE[T.tierOf(section)],
    cost: T.tripCost(T.tierOf(section), rush.close),
    canBuy: T.canBuy(rush, section, save.money),
    /** As of the snapshot. Never shown at night. */
    seatsLeft: stage === 'map' ? T.saleSeats(rush, section, rush.snapAt).length : null,
  }));

  let grid: ('free' | 'taken')[] | null = null;
  if (onMap && rush.section && !loading) {
    const free = new Set(T.freeCells(rush, rush.section, rush.snapAt));
    grid = Array.from({ length: B.SEAT_GRID }, (_, cell) => (free.has(cell) ? 'free' : 'taken'));
  }

  return {
    stage,
    round: rush.round,
    proxy: rush.proxy,
    relaxed: rush.relaxed,
    notice: rush.notice,

    // ---------- clocks and the booking button ----------
    openClock: '20:00',
    /** Null before sitting down and at night. */
    phoneClock: sale && stage !== 'sit' ? clock(-untilOpen + skew, false) : null,
    /** Only once 서버시간 has been opened. */
    serverClock: prep && rush.clockOpen ? clock(-untilOpen, true) : null,
    /** Positive: the phone runs fast. Only with the server clock open. */
    phoneSkewS: prep && rush.clockOpen ? skew / 1000 : null,
    /** 1 to 0 over the last seconds before open, only with the server clock open. */
    ring: prep && rush.clockOpen && untilOpen > 0 && untilOpen <= B.RING_S * 1000 ? untilOpen / (B.RING_S * 1000) : null,
    loggedIn: rush.loggedIn,
    method: rush.method,
    clockOpen: rush.clockOpen,
    /** The "not open yet" page: only refresh works. */
    notOpen: prep && rush.notOpen,
    refreshing: prep && now < rush.refreshUntil,
    /** Pressed without being logged in: log in now. */
    needsLogin: prep && rush.pressAt > 0 && !rush.loggedIn,
    canBook: prep && !rush.pressAt && !rush.notOpen && now >= rush.refreshUntil,

    // ---------- queue ----------
    queueNumber: stage === 'queue' ? Math.ceil(rush.number * (now < rush.joinAt ? 1 : waiting)) : null,
    queueProgress: stage === 'queue' ? 1 - (now < rush.joinAt ? 1 : waiting) : null,

    // ---------- security characters ----------
    captcha: stage === 'captcha' ? { ...T.securityCode(rush), distorted: !rush.relaxed } : null,

    // ---------- sections, map, night ----------
    sections,
    section: onMap ? rush.section : null,
    loading,
    grid,
    firstHit: rush.misses === 1 && rush.notice === 'taken',
    onJoTab: rush.onTab,
    nightSecondsLeft: !sale && !T.isOver(rush) && stage !== 'sit' ? secondsLeft(T.nightEndsAt(rush), now) : null,
    cooldownS: stage === 'night' ? secondsLeft(rush.cooldownUntil, now) : 0,
    /** Jo's banner: the section she sees a seat in. */
    joSection: T.joAlert(rush, now),

    // ---------- payment ----------
    pay:
      stage === 'pay' && rush.section && rush.seat !== null
        ? {
            section: rush.section,
            ...seatLabel(rush.seat),
            secondsLeft: secondsLeft(rush.payUntil, now),
            cost: rush.proxy ? 0 : T.tripCost(T.tierOf(rush.section), rush.close),
            saved: rush.savedCard,
            method: rush.method,
            agreed: rush.agreed,
            verifying: rush.verifyUntil > 0,
            canPay: rush.agreed && rush.method === 'card' && !rush.verifyUntil,
          }
        : null,

    /** Why your own machine failed (Jo's offer) or why it is over. */
    lost: stage === 'jo-offer' || stage === 'lost' ? rush.lost : null,
  };
}

export type RushView = NonNullable<ReturnType<typeof rushView>>;

/** The facts behind the current rush, to explain the result truthfully. Wording is the UI's. */
export function rushReport(save: Save) {
  const rush = save.rush;
  if (!rush || rush.stage === 'sit') return null;
  const sale = rush.round === 'first';
  // A session that never sat down (an older version's, or faked at once) has nothing to draw from.
  const sat = rush.seed !== 0;
  const legacy = rush.lost === 'earlier-version' || (rush.stage === 'won' && !sat);
  const crowd = sat ? T.crowdOf(rush) : 1;
  const after = (at: number) => (sale && at ? (at - rush.openAt) / 1000 : null);
  const seconds = (ms: number) => (ms ? ms / 1000 : null);
  const seatsNow = (seats: (s: Section) => number) =>
    T.SECTIONS.reduce((sum, s) => sum + (T.canBuy(rush, s, save.money) ? seats(s) : 0), 0);
  const paid = rush.section && !rush.proxy ? T.tripCost(T.tierOf(rush.section), rush.close) : 0;
  return {
    round: rush.round,
    proxy: rush.proxy,
    relaxed: rush.relaxed,
    practiced: rush.practiced,
    /** Null while running and on a win. */
    reason: rush.stage === 'lost' ? rush.lost : null,
    /** Why your own machine failed, if Jo's tab was offered. */
    ownReason: rush.firstLost,
    number: sale && rush.number ? rush.number : null,
    /** Booking pressed this long after open, and the queue joined this long after open. */
    pressedAfterS: after(rush.pressAt),
    joinedAfterS: after(rush.joinAt),
    /** Positive: the phone runs fast. */
    phoneSkewS: sale && sat ? T.skewMs(rush) / 1000 : null,
    openedServerClock: rush.clockOpen,
    earlyByS: rush.earlyCount ? rush.earlyMs / 1000 : null,
    earlyCount: rush.earlyCount,
    reloaded: rush.reloaded,
    captchaS: seconds(rush.captchaMs),
    /** firstTapS, seatsAtEntry and hitTaken are your own machine only; Jo's tab is under `tab`. */
    firstTapS: seconds(rush.firstTapMs),
    seatsAtEntry: sale && rush.number ? seatsNow((s) => Math.round(B.SEATS[s] * T.shareLeft(rush.number))) : null,
    hitTaken: rush.misses - rush.tabMisses,
    tab: rush.onTab
      ? {
          seatsAtEntry: seatsNow((s) => B.TAB_SEATS[s]),
          firstTapS: seconds(rush.tabFirstTapMs),
          hitTaken: rush.tabMisses,
        }
      : null,
    crowd: !sale ? null : crowd > B.CROWD_BUSY ? ('busy' as const) : crowd < B.CROWD_QUIET ? ('quiet' as const) : null,
    joTabUsed: rush.tabUsed,
    night:
      sale || !sat
        ? null
        : {
            tickets: B.NIGHT_TICKETS,
            unwatched: T.nightSeats(rush).unwatched,
            slowByS: seconds(rush.slowByMs),
            /** Came up in a section you had open, but no snapshot of yours showed it. */
            stale: T.nightSeats(rush).stale,
            joWatching: rush.close,
          },
    win:
      rush.stage === 'won' && !legacy && rush.section && rush.seat !== null
        ? {
            section: rush.section,
            ...seatLabel(rush.seat),
            queueNumber: sale && !rush.onTab ? rush.number : null,
            paid,
          }
        : null,
    /** A result carried over from an older version: the tier and coins are all that is known. */
    legacy: legacy
      ? { tier: rush.stage === 'won' && rush.section ? T.tierOf(rush.section) : null, paid: rush.stage === 'won' ? paid : 0 }
      : null,
  };
}
