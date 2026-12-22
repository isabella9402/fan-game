// What the rush screens draw and what the result screen explains. Pure: no rule is left to the UI.
import * as B from './balance';
import * as T from './ticket';
import type { RushState, SaveV2 } from './types';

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

export function rushView(save: SaveV2, now: number) {
  if (!save.rush || save.at.phase !== 'milestone') return null;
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

/** Night seats that came back in a section you never had on screen while they were up. */
function unwatched(rush: RushState): number {
  return T.nightTickets(rush).filter((ticket) => {
    const watched = rush.views.some((view, i) => {
      const until = rush.views[i + 1]?.at ?? Infinity;
      return view.section === ticket.section && view.at < ticket.to && until > ticket.from;
    });
    return !watched;
  }).length;
}

/** The facts behind the current rush, to explain the result truthfully. Wording is the UI's. */
export function rushReport(save: SaveV2) {
  const rush = save.rush;
  if (!rush || rush.stage === 'sit') return null;
  const sale = rush.round === 'first';
  const crowd = T.crowdOf(rush);
  const after = (at: number) => (sale && at ? (at - rush.openAt) / 1000 : null);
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
    phoneSkewS: sale ? T.skewMs(rush) / 1000 : null,
    openedServerClock: rush.clockOpen,
    earlyByS: rush.earlyCount ? rush.earlyMs / 1000 : null,
    earlyCount: rush.earlyCount,
    reloaded: rush.reloaded,
    captchaS: rush.captchaMs ? rush.captchaMs / 1000 : null,
    firstTapS: rush.firstTapMs ? rush.firstTapMs / 1000 : null,
    /** Seats you could have bought when your own machine got in. */
    seatsAtEntry:
      sale && rush.number
        ? T.SECTIONS.reduce(
            (sum, s) => sum + (T.canBuy(rush, s, save.money) ? Math.round(B.SEATS[s] * T.shareLeft(rush.number)) : 0),
            0,
          )
        : null,
    hitTaken: rush.misses,
    crowd: !sale ? null : crowd > B.CROWD_BUSY ? ('busy' as const) : crowd < B.CROWD_QUIET ? ('quiet' as const) : null,
    joTabUsed: rush.tabUsed,
    night: sale
      ? null
      : { tickets: B.NIGHT_TICKETS, unwatched: unwatched(rush), slowByS: rush.slowByMs ? rush.slowByMs / 1000 : null },
    win:
      rush.stage === 'won' && rush.section && rush.seat !== null
        ? {
            section: rush.section,
            ...seatLabel(rush.seat),
            queueNumber: sale && !rush.onTab ? rush.number : null,
            paid: rush.proxy ? 0 : T.tripCost(T.tierOf(rush.section), rush.close),
          }
        : null,
  };
}
