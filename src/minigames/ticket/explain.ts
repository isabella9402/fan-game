// The result wording: one line of what happened, with the engine's numbers, and one thing to try.
// Placeholder English from ticketing.md table f; plain, no blame.
import * as B from '../../engine/balance';
import type { rushReport } from '../../engine/step';
import type { LostReason } from '../../engine/types';

export type Report = NonNullable<ReturnType<typeof rushReport>>;

const s = (seconds: number | null) => `${Math.abs(seconds ?? 0).toFixed(1)} s`;
const n = (value: number | null) => (value ?? 0).toLocaleString('en-US');
const times = (count: number) => (count === 1 ? 'once' : `${count} times`);

/**
 * With Jo's tab in play, says which machine a line is about. Own facts and the tab's reason come
 * through here as two calls; a reason that ended both needs no label.
 */
function machine(reason: LostReason, r: Report): string {
  if (!r.joTabUsed || r.ownReason === r.reason) return '';
  if (reason === r.ownReason) return 'On your own screen: ';
  // These two name the tab or have nothing to do with it.
  return reason === 'tab-reloaded' || reason === 'faked' ? '' : "On Jo's tab: ";
}

export function happened(reason: LostReason, r: Report): string {
  return machine(reason, r) + line(reason, r);
}

/** Won, but by an older version of the game: all that can honestly be said. */
export function earlierWin(r: Report): string | null {
  if (!r.legacy?.tier) return null;
  const seat = r.legacy.tier === 'near' ? 'A floor seat' : 'A seat upstairs';
  const paid = r.legacy.paid ? `${r.legacy.paid} coins paid, ticket and travel.` : 'Your coins stayed with you.';
  return `${seat}, bought in an earlier version of the game. ${paid}`;
}

function line(reason: LostReason, r: Report): string {
  switch (reason) {
    case 'slow-clock':
      return `Your phone is ${s(r.phoneSkewS)} slow. You pressed ${s(r.pressedAfterS)} after opening and got number ${n(r.number)}.`;
    case 'early-press':
      return `You pressed ${s(r.earlyByS)} early. After refreshing you pressed ${s(r.pressedAfterS)} after opening and got number ${n(r.number)}.`;
    case 'late-login':
      return `Logging in put you in line ${s(r.joinedAfterS)} after opening, at number ${n(r.number)}.`;
    case 'late-press':
      return `You pressed ${s(r.pressedAfterS)} after opening and got number ${n(r.number)}. Seats are gone by about ${n(B.NUMBER_SOLD_OUT)}.`;
    case 'reloaded':
      return `The page reloaded, so you went to the back of the line (number ${n(r.number)}).`;
    case 'captcha-slow':
      return `The security characters took ${s(r.captchaS)}. The seats went before that.`;
    case 'seats-gone': {
      const first = r.firstTapS === null ? 'You did not get to a seat in time' : `Your first seat tap came ${s(r.firstTapS)} in`;
      const hits = r.hitTaken ? `, and you hit a taken seat ${times(r.hitTaken)}` : '';
      return `You got in with ${r.seatsAtEntry} seats left. ${first}${hits}.`;
    }
    case 'payment-timeout': {
      const limit = r.relaxed ? B.PAY_S.relaxed : B.PAY_S.normal;
      return `The payment was not finished within ${limit} seconds.`;
    }
    case 'tab-reloaded':
      return "The page reloaded, so Jo's tab was lost.";
    case 'earlier-version':
      return 'No ticket. This result is from an earlier version of the game, which kept no details.';
    case 'night-elsewhere':
      return `${r.night?.tickets} seats came back tonight, ${r.night?.unwatched} of them in a section you did not have open.`;
    case 'night-stale': {
      const elsewhere = r.night?.unwatched ? ` ${r.night.unwatched} came up in a section you did not have open.` : '';
      return `${r.night?.tickets} seats came back tonight. ${r.night?.stale} came up in your section while your screen still showed the old picture.${elsewhere}`;
    }
    case 'night-slow':
      return r.night?.slowByS
        ? `You tapped ${s(r.night.slowByS)} after the seat was gone.`
        : 'A seat showed on your screen, and it went before you got it.';
    case 'faked':
      return 'You used the prototype "fake a miss" button.';
  }
}

export function tryNext(reason: LostReason, r: Report): string | null {
  switch (reason) {
    case 'slow-clock':
      return 'Open 서버시간 (server time) before the opening.';
    case 'early-press':
      return 'Wait for the server clock to reach 20:00:00.';
    case 'late-login':
      return 'Log in before the opening.';
    case 'late-press': {
      const base = 'Rest your thumb on the button and press as the ring closes.';
      return r.practiced ? base : `${base} Practicing first forgives ${B.GRACE_S.practiced} s.`;
    }
    case 'reloaded':
    case 'tab-reloaded':
      return 'Stay on the page until it is done.';
    case 'captcha-slow':
      return 'Read all four letters first, then tap.';
    case 'seats-gone':
      return 'Pick back rows, and switch sections early.';
    case 'payment-timeout':
      return 'Save your card before the opening.';
    case 'night-elsewhere':
      // Jo was already watching: the tip is to use her, not to find someone.
      return r.night?.joWatching
        ? "Change sections now and then, and tap Jo's banner at once."
        : 'Next tour, have someone watch with you.';
    case 'night-stale':
      return 'Keep tapping 새로고침: the picture only changes when you do.';
    case 'night-slow':
      return 'Tap at once and read the price afterwards.';
    case 'faked':
    case 'earlier-version':
      return null;
  }
}
