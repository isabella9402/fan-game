// The rush rules of docs/studio/ticketing.md. Times are ms; a session sits down at 1000.
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import * as B from '../src/engine/balance';
import * as T from '../src/engine/ticket';
import type { RushState, Section, TicketAction } from '../src/engine/types';
import { still } from './helpers';

const RICH = { money: 500 };
const SIT = { seed: 7, saved: null };
type Act = TicketAction extends infer A ? (A extends TicketAction ? Omit<A, 'at'> : never) : never;

const act = (r: RushState, action: Act, at: number, money = RICH.money, sit: T.SitDown = SIT) =>
  T.act(r, { ...action, at } as TicketAction, { money }, sit);

function sat(over: Partial<RushState> = {}, sit: T.SitDown = SIT, round: RushState['round'] = 'first') {
  return act({ ...T.startRush(round, false, 3), ...over }, { type: 'ticket/sit' }, 1000, 500, sit);
}

/** Logged in, card saved, booked `late` ms after open. */
function queued(late = 0, over: Partial<RushState> = {}, sit: T.SitDown = SIT) {
  let r = sat(over, sit);
  r = act(r, { type: 'ticket/login' }, 2000);
  r = act(r, { type: 'ticket/method', method: 'card' }, 2000);
  return act(r, { type: 'ticket/book' }, r.openAt + late);
}

const inRoom = (late = 0, over: Partial<RushState> = {}, sit: T.SitDown = SIT) => {
  const r = queued(late, over, sit);
  return act(r, { type: 'ticket/tick' }, r.entryAt);
};

/** On the section list, the characters typed `typing` ms after getting in. */
function onList(typing = 100, over: Partial<RushState> = {}, late = 0) {
  const r = inRoom(late, over);
  return act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, r.entryAt + typing);
}

function onMap(section: Section = 'B', over: Partial<RushState> = {}) {
  const r = onList(100, over);
  return act(r, { type: 'ticket/section', section }, r.solvedAt);
}

function onPay(over: Partial<RushState> = {}) {
  const r = onMap('B', over);
  return act(r, { type: 'ticket/pick', seat: T.freeCells(r, 'B', r.snapAt)[0]! }, r.snapAt);
}

describe('sitting down', () => {
  it('fixes the session once: a second tap re-rolls nothing', () => {
    const r = sat();
    expect(r.openAt).toBe(1000 + B.OPEN_WAIT_S.normal * 1000);
    expect(still(act(r, { type: 'ticket/sit' }, 5000, 500, { seed: 99, saved: null }))).toEqual(still(r));
    expect(T.securityCode(r)).toEqual(T.securityCode(sat()));
    expect(T.takeOrder(r, 'A', false)).toEqual(T.takeOrder(sat(), 'A', false));
    expect(sat({}, { seed: 8, saved: null }).seed).not.toBe(r.seed);
  });

  it('gives a phone that is 1 to 3 seconds off, fast or slow, and a crowd in range', () => {
    let fast = 0;
    fc.assert(
      fc.property(fc.nat(), (seed) => {
        const r = { ...T.startRush('first', false, 3), seed };
        const skew = T.skewMs(r);
        fast += skew > 0 ? 1 : 0;
        expect(Math.abs(skew)).toBeGreaterThanOrEqual(1000);
        expect(Math.abs(skew)).toBeLessThanOrEqual(3000);
        expect(T.crowdOf(r)).toBeGreaterThanOrEqual(B.CROWD.min);
        expect(T.crowdOf(r)).toBeLessThanOrEqual(B.CROWD.max);
      }),
      { numRuns: 200 },
    );
    expect(fast).toBeGreaterThan(50);
    expect(fast).toBeLessThan(150);
  });

  it('gives a relaxed player 30 seconds', () => {
    const r = act(T.startRush('first', false, 3), { type: 'ticket/sit', relaxed: true }, 1000);
    expect(r).toMatchObject({ relaxed: true, openAt: 31_000 });
  });
});

describe('booking button', () => {
  it('says "not open" to an early press and wants a refresh before the next one', () => {
    let r = sat();
    r = act(r, { type: 'ticket/login' }, 2000);
    r = act(r, { type: 'ticket/book' }, r.openAt - 500);
    expect(r).toMatchObject({ stage: 'prep', notOpen: true, earlyCount: 1, earlyMs: 500, notice: 'not-open', pressAt: 0 });
    expect(still(act(r, { type: 'ticket/book' }, r.openAt + 10))).toEqual(still(r));
    r = act(r, { type: 'ticket/refresh' }, r.openAt);
    // The page is loading for 0.8 s.
    expect(still(act(r, { type: 'ticket/book' }, r.openAt + 700))).toEqual(still(r));
    expect(act(r, { type: 'ticket/book' }, r.openAt + 800).stage).toBe('queue');
  });

  it('counts a player who forgot to log in from 1 s after the login tap', () => {
    let r = sat();
    r = act(r, { type: 'ticket/book' }, r.openAt);
    expect(r).toMatchObject({ stage: 'prep', pressAt: r.openAt });
    r = act(r, { type: 'ticket/login' }, r.openAt + 2000);
    expect(r).toMatchObject({ stage: 'queue', joinAt: r.openAt + 3000 });
    expect(r.number).toBe(T.queueNumber(r, r.openAt + 3000));
  });
});

describe('queue number', () => {
  const r = sat();
  const number = (late: number, over: Partial<RushState> = {}) => T.queueNumber({ ...r, ...over }, r.openAt + late);
  const luck = number(0) / B.QUEUE_BASE;

  it('grows by about 4000 a second after a short grace', () => {
    expect(luck).toBeGreaterThan(1 - B.QUEUE_JITTER - 0.01);
    expect(luck).toBeLessThan(1 + B.QUEUE_JITTER + 0.01);
    expect(number(200)).toBe(number(0));
    expect(number(1200)).toBe(Math.round((300 + 4000) * ((number(1200) / 4300))));
    expect(number(1200) / number(0)).toBeCloseTo(4300 / 300, 1);
  });

  it('forgives 0.5 s with practice, and 0.2 s more when relaxed', () => {
    expect(number(500, { practiced: true })).toBe(number(0));
    expect(number(400, { relaxed: true })).toBe(number(0));
    expect(number(700, { practiced: true, relaxed: true })).toBe(number(0));
    expect(number(500)).toBeGreaterThan(number(0));
  });

  it('is never better for joining later', () => {
    fc.assert(
      fc.property(fc.nat(), fc.integer({ min: -100, max: 6000 }), fc.nat(6000), (seed, late, more) => {
        const s = { ...r, seed };
        expect(T.queueNumber(s, s.openAt + late + more)).toBeGreaterThanOrEqual(T.queueNumber(s, s.openAt + late));
      }),
    );
  });

  it('leaves all seats up to number 800 and none from 10000', () => {
    expect(T.shareLeft(800)).toBe(1);
    expect(T.shareLeft(10_000)).toBe(0);
    expect(T.seatsAtEntry({ ...r, number: 3500 }, 'A')).toBe(6);
    expect(T.seatsAtEntry({ ...r, number: 7500 }, 'C')).toBe(1);
  });

  it('waits 3 to 8 seconds, then asks for the characters', () => {
    const q = queued();
    expect(q.entryAt - q.joinAt).toBeCloseTo(3000 + q.number / 2, -1);
    expect(T.waitMs(50_000)).toBe(8000);
    expect(still(act(q, { type: 'ticket/tick' }, q.entryAt - 1))).toEqual(still(q));
    expect(act(q, { type: 'ticket/tick' }, q.entryAt).stage).toBe('captcha');
  });

  it('puts a refresh in the queue at the back of the line', () => {
    const q = queued();
    const again = act(q, { type: 'ticket/refresh' }, q.openAt + 1500);
    expect(again).toMatchObject({ stage: 'queue', reloaded: true, joinAt: q.openAt + 1500 });
    expect(again.number).toBeGreaterThan(q.number);
  });

  it('says sold out at the door when the number is past 10000', () => {
    const late = inRoom(3500, { clockOpen: true });
    expect(late.number).toBeGreaterThan(10_000);
    expect(late).toMatchObject({ stage: 'lost', lost: 'late-press' });
  });
});

describe('security characters', () => {
  it('shows 4 different letters on a pad of 9 that holds them all', () => {
    fc.assert(
      fc.property(fc.nat(), fc.nat(5), (seed, codeTries) => {
        const { code, keys } = T.securityCode({ ...T.startRush('first', false, 3), seed, codeTries });
        expect(new Set(code).size).toBe(B.CODE_LENGTH);
        expect(new Set(keys).size).toBe(B.KEYPAD_SIZE);
        expect([...code].every((c) => keys.includes(c))).toBe(true);
        expect(keys.join('')).not.toMatch(/[IOQWZ0-9]/);
      }),
    );
  });

  it('gives a new code after a mistake', () => {
    const r = inRoom();
    const wrong = act(r, { type: 'ticket/captcha', text: 'IIII' }, r.entryAt + 100);
    expect(wrong).toMatchObject({ stage: 'captcha', codeTries: 1, notice: 'captcha-wrong' });
    expect(T.securityCode(wrong).code).not.toBe(T.securityCode(r).code);
  });

  it('keeps selling while you type, 80% as fast for a practiced player', () => {
    const r = inRoom();
    const slowTyper = r.entryAt + 4000;
    const left = (over: Partial<RushState>) => T.saleSeats({ ...r, solvedAt: slowTyper, ...over }, 'A', slowTyper).length;
    expect(left({ practiced: true })).toBeGreaterThan(left({ practiced: false }));
    // After typing, time counts in full again.
    const after = { ...r, solvedAt: slowTyper, practiced: true };
    // 3.2 s counted for the typing plus 0.8 s after it: what 4 s is without practice.
    expect(T.saleSeats(after, 'A', slowTyper + 800)).toEqual(T.saleSeats({ ...after, practiced: false }, 'A', slowTyper));
  });

  it('loses a player so slow that everything went', () => {
    const r = inRoom();
    const slow = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, r.entryAt + 200_000);
    expect(slow).toMatchObject({ stage: 'lost', lost: 'captcha-slow' });
  });
});

describe('sections and the seat map', () => {
  it('takes seats in an order fixed at sit down, front rows tending to go first', () => {
    let front = 0;
    let back = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const order = T.takeOrder({ ...T.startRush('first', false, 3), seed }, 'A', false);
      expect(new Set(order).size).toBe(B.SEATS.A);
      front += T.rowOf(order[0]!);
      back += T.rowOf(order.at(-1)!);
    }
    expect(front / 300 + 1).toBeLessThan(back / 300);
  });

  it('only ever takes seats away, never gives one back', () => {
    const r = onList();
    fc.assert(
      fc.property(fc.nat(20_000), fc.nat(20_000), (a, more) => {
        const before = T.saleSeats(r, 'A', r.entryAt + a);
        const after = T.saleSeats(r, 'A', r.entryAt + a + more);
        expect(after.every((c) => before.includes(c))).toBe(true);
      }),
    );
  });

  it('shows a snapshot: the map does not move until asked', () => {
    const r = onMap('A');
    const later = act(r, { type: 'ticket/tick' }, r.snapAt + 1000);
    expect(still(later)).toEqual(still(r));
    // Tapping the open section again is not a free reload.
    expect(still(act(r, { type: 'ticket/section', section: 'A' }, r.snapAt + 1000))).toEqual(still(r));
    const fresh = act(r, { type: 'ticket/refresh' }, r.snapAt + 1000);
    expect(fresh.snapAt).toBe(r.snapAt + 1000 + B.SNAPSHOT_S * 1000);
    // Loading: nothing can be tapped yet.
    const seat = T.freeCells(fresh, 'A', fresh.snapAt)[0]!;
    expect(still(act(fresh, { type: 'ticket/pick', seat }, fresh.snapAt - 1))).toEqual(still(fresh));
  });

  it('says "already taken" only for a seat that went after the snapshot, with no dice at tap time', () => {
    const r = onMap('A');
    const [first, ...rest] = T.freeCells(r, 'A', r.snapAt);
    const at = r.snapAt + 2000 / T.crowdOf(r);
    expect(T.freeCells(r, 'A', at)).not.toContain(first);
    const hit = act(r, { type: 'ticket/pick', seat: first! }, at);
    expect(hit).toMatchObject({ stage: 'map', misses: 1, notice: 'taken', snapAt: at });
    expect(act(r, { type: 'ticket/pick', seat: rest.at(-1)! }, r.snapAt).stage).toBe('pay');
    // A dot the snapshot did not show cannot be tapped at all.
    const empty = [...Array(B.SEAT_GRID).keys()].find((c) => !T.freeCells(r, 'A', r.snapAt).includes(c))!;
    expect(still(act(r, { type: 'ticket/pick', seat: empty }, r.snapAt))).toEqual(still(r));
  });

  it('goes back to the list from an empty section, and ends when all are empty', () => {
    const r = onList();
    let at = r.solvedAt;
    while (T.saleSeats(r, 'A', at).length) at += 500;
    expect(T.saleSeats(r, 'C', at).length).toBeGreaterThan(0);
    expect(act(r, { type: 'ticket/section', section: 'A' }, at)).toMatchObject({ section: null, notice: 'no-seats' });
    expect(act(r, { type: 'ticket/tick' }, at + 200_000)).toMatchObject({ stage: 'lost', lost: 'seats-gone' });
  });

  it('greys out the floor for someone who can only pay for a normal seat', () => {
    const r = onList();
    expect(still(act(r, { type: 'ticket/section', section: 'A' }, r.solvedAt, 170))).toEqual(still(r));
    expect(act(r, { type: 'ticket/section', section: 'B' }, r.solvedAt, 170).section).toBe('B');
    expect(T.canBuy(r, 'A', 230)).toBe(true);
    expect(T.canBuy({ ...r, proxy: true }, 'A', 500)).toBe(false);
    expect(T.canBuy({ ...r, proxy: true }, 'C', 0)).toBe(true);
  });
});

describe('payment', () => {
  const agree = (r: RushState, at: number) => act(r, { type: 'ticket/agree' }, at);

  it('takes two taps with a saved card', () => {
    const r = onPay();
    const at = r.snapAt;
    expect(r.payUntil).toBe(at + B.PAY_S.normal * 1000);
    expect(still(act(r, { type: 'ticket/pay' }, at))).toEqual(still(r));
    expect(act(agree(r, at), { type: 'ticket/pay' }, at).stage).toBe('won');
  });

  it('makes an unsaved card choose, agree, pay and wait 4 seconds', () => {
    let r = inRoom(0);
    r = { ...r, method: null, savedCard: false };
    r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, r.entryAt);
    r = act(r, { type: 'ticket/section', section: 'B' }, r.entryAt);
    r = act(r, { type: 'ticket/pick', seat: T.freeCells(r, 'B', r.snapAt)[0]! }, r.snapAt);
    const at = r.snapAt;
    const bank = act(r, { type: 'ticket/method', method: 'bank' }, at);
    expect(bank).toMatchObject({ method: null, notice: 'bank-refused' });
    r = agree(act(bank, { type: 'ticket/method', method: 'card' }, at), at);
    const checking = act(r, { type: 'ticket/pay' }, at + 1000);
    expect(checking).toMatchObject({ stage: 'pay', verifyUntil: at + 5000 });
    expect(act(checking, { type: 'ticket/tick' }, at + 4999).stage).toBe('pay');
    expect(act(checking, { type: 'ticket/tick' }, at + 5000).stage).toBe('won');
    // Heard about long after the deadline: it still finished in time.
    expect(act(checking, { type: 'ticket/tick' }, at + 600_000).stage).toBe('won');
    // A check that would end after the deadline does not count.
    const late = act(r, { type: 'ticket/pay' }, at + 12_000);
    expect(act(late, { type: 'ticket/tick' }, r.payUntil)).toMatchObject({ stage: 'lost', lost: 'payment-timeout' });
  });

  it('refuses a saved bank transfer only here', () => {
    let r = sat();
    r = act(r, { type: 'ticket/login' }, 2000);
    r = act(r, { type: 'ticket/method', method: 'bank' }, 2000);
    r = act(r, { type: 'ticket/book' }, r.openAt);
    r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, r.entryAt);
    r = act(r, { type: 'ticket/section', section: 'B' }, r.entryAt);
    r = act(r, { type: 'ticket/pick', seat: T.freeCells(r, 'B', r.snapAt)[0]! }, r.snapAt);
    expect(r).toMatchObject({ stage: 'pay', method: null, savedCard: false, notice: 'bank-refused' });
  });

  it('holds the seat for 15 seconds, then lets it go', () => {
    const r = onPay();
    expect(still(act(r, { type: 'ticket/tick' }, r.payUntil - 1))).toEqual(still(r));
    expect(act(r, { type: 'ticket/tick' }, r.payUntil)).toMatchObject({ stage: 'lost', lost: 'payment-timeout' });
  });
});

describe("Jo's tab", () => {
  const close = { close: true };
  const offered = () => {
    const r = onMap('B', close);
    return act(r, { type: 'ticket/tick' }, r.snapAt + 200_000);
  };

  it('is offered when your own machine is out, and its clock starts with the tap', () => {
    const r = offered();
    expect(r).toMatchObject({ stage: 'jo-offer', lost: 'seats-gone', firstLost: 'seats-gone' });
    // Reading the message costs nothing.
    const tab = act(r, { type: 'ticket/jo-tab' }, 900_000);
    expect(tab).toMatchObject({ stage: 'map', onTab: true, tabAt: 899_400, lost: null });
    for (const s of T.SECTIONS) expect(T.saleSeats(tab, s, 900_000).length).toBeLessThanOrEqual(B.TAB_SEATS[s]);
    expect(T.saleSeats(tab, 'C', 900_000)).toHaveLength(B.TAB_SEATS.C);
  });

  it('comes once, and not without bond 6 or at night', () => {
    let r = act(offered(), { type: 'ticket/jo-tab' }, 900_000);
    r = act(r, { type: 'ticket/tick' }, 1_200_000);
    expect(r).toMatchObject({ stage: 'lost', tabUsed: true });
    const alone = onMap('B');
    expect(act(alone, { type: 'ticket/tick' }, alone.snapAt + 200_000).stage).toBe('lost');
    const night = sat(close, SIT, 'returns');
    expect(act(night, { type: 'ticket/tick' }, 200_000).stage).toBe('lost');
  });

  it('follows a number that is past 10000, and a payment that timed out', () => {
    expect(inRoom(3500, close).stage).toBe('jo-offer');
    const r = onPay(close);
    expect(act(r, { type: 'ticket/tick' }, r.payUntil)).toMatchObject({ stage: 'jo-offer', lost: 'payment-timeout', seat: null });
  });
});

describe('the night of cancellations', () => {
  const night = (over: Partial<RushState> = {}, sit: T.SitDown = { seed: 7, saved: 'card' }) =>
    sat(over, sit, 'returns');
  const watching = (over: Partial<RushState> = {}) => {
    const r = night(over);
    return act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, 4000);
  };

  it('starts at the characters, with the saved card and no queue', () => {
    expect(night()).toMatchObject({ stage: 'captcha', openAt: 1000, loggedIn: true, method: 'card', savedCard: true });
    expect(T.nightEndsAt(night())).toBe(41_000);
    expect(watching().stage).toBe('night');
  });

  it('brings back three seats, spread out, each gone within 1 to 2 seconds', () => {
    fc.assert(
      fc.property(fc.nat(), (seed) => {
        const r = { ...night(), seed };
        const tickets = T.nightTickets(r);
        expect(tickets).toHaveLength(3);
        tickets.forEach((t, i) => {
          expect(t.from).toBeGreaterThanOrEqual(r.openAt + 3000 + (i * 34_000) / 3);
          expect(t.to - t.from).toBeGreaterThanOrEqual(999);
          expect(t.to - t.from).toBeLessThanOrEqual(2000);
          expect(t.to).toBeLessThan(T.nightEndsAt(r));
        });
      }),
    );
  });

  /** Looking at the section of the first seat, refreshed `delay` ms after it showed up. */
  function onTicket(delay = 100, over: Partial<RushState> = {}) {
    let r = watching(over);
    const ticket = T.nightTickets(r)[0]!;
    const at = Math.round(ticket.from) + delay;
    r = act(r, { type: 'ticket/section', section: ticket.section }, at - 2000);
    return { r: act(r, { type: 'ticket/refresh' }, at), ticket, at };
  }

  it('lets you buy a seat you saw and reached in time', () => {
    const { r, ticket, at } = onTicket();
    const paying = act(r, { type: 'ticket/pick', seat: ticket.cell }, at + 100);
    expect(paying.stage).toBe('pay');
    expect(act(act(paying, { type: 'ticket/agree' }, at + 200), { type: 'ticket/pay' }, at + 300).stage).toBe('won');
    // Too slow to pay: back to watching, the night goes on.
    expect(act(paying, { type: 'ticket/tick' }, paying.payUntil)).toMatchObject(
      paying.payUntil < T.nightEndsAt(paying) ? { stage: 'night', notice: 'pay-timeout' } : { stage: 'lost' },
    );
  });

  it('says "already taken" for a seat tapped too late, and remembers how late', () => {
    const { r, ticket } = onTicket();
    const late = act(r, { type: 'ticket/pick', seat: ticket.cell }, Math.ceil(ticket.to) + 400);
    expect(late).toMatchObject({ stage: 'night', notice: 'taken', misses: 1 });
    expect(late.slowByMs).toBeGreaterThanOrEqual(400);
    expect(act(late, { type: 'ticket/tick' }, 41_000)).toMatchObject({ stage: 'lost', lost: 'night-slow' });
  });

  it('makes you wait between refreshes, less with practice', () => {
    const at = 6000;
    for (const [practiced, ms] of [[false, 1500], [true, 1000]] as const) {
      let r = act(watching({ practiced }), { type: 'ticket/section', section: 'B' }, at);
      expect(act(r, { type: 'ticket/refresh' }, at + ms - 1).notice).toBe('too-soon');
      r = act(r, { type: 'ticket/refresh' }, at + ms);
      expect(r).toMatchObject({ snapAt: at + ms, notice: null });
    }
  });

  it('lets Jo call out a seat in a section you are not watching, once it has been up 0.6 s', () => {
    let found = false;
    for (let seed = 1; seed < 200 && !found; seed++) {
      let r = night({ close: true }, { seed, saved: 'card' });
      r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, 2000);
      r = act(r, { type: 'ticket/section', section: 'B' }, 2000);
      const t = T.nightTickets(r)[0]!;
      if (t.section !== 'C') continue;
      found = true;
      expect(T.joAlert(r, t.from + 599)).toBeNull();
      expect(T.joAlert(r, t.from + 600)).toBe('C');
      expect(T.joAlert({ ...r, close: false }, t.from + 600)).toBeNull();
      const jumped = act(r, { type: 'ticket/jo-alert' }, t.from + 700);
      expect(jumped).toMatchObject({ section: 'C', snapAt: t.from + 700 });
      expect(T.freeCells(jumped, 'C', jumped.snapAt)).toContain(t.cell);
    }
    expect(found).toBe(true);
  });

  it('does not open the floor at night to someone who cannot pay for it', () => {
    const r = watching();
    expect(still(act(r, { type: 'ticket/section', section: 'A' }, 5000, 170))).toEqual(still(r));
    expect(act(r, { type: 'ticket/section', section: 'A' }, 5000, 230).section).toBe('A');
  });

  it('is sold out after 40 seconds, 80 when relaxed', () => {
    expect(act(watching(), { type: 'ticket/tick' }, 41_000)).toMatchObject({ stage: 'lost', lost: 'night-elsewhere' });
    const r = act(T.startRush('returns', false, 3), { type: 'ticket/sit', relaxed: true }, 1000);
    expect(T.nightEndsAt(r)).toBe(81_000);
  });
});

describe('any order of taps', () => {
  const taps: fc.Arbitrary<Act> = fc.oneof(
    fc.constantFrom<Act[]>(
      { type: 'ticket/login' },
      { type: 'ticket/method', method: 'card' },
      { type: 'ticket/method', method: 'bank' },
      { type: 'ticket/clock' },
      { type: 'ticket/book' },
      { type: 'ticket/refresh' },
      { type: 'ticket/agree' },
      { type: 'ticket/pay' },
      { type: 'ticket/jo-tab' },
      { type: 'ticket/jo-alert' },
      { type: 'ticket/tick' },
    ),
    fc.constantFrom<Section | null>('A', 'B', 'C', null).map((section): Act => ({ type: 'ticket/section', section })),
    fc.nat(B.SEAT_GRID - 1).map((seat): Act => ({ type: 'ticket/pick', seat })),
  );

  it('never changes a finished rush and never wins without paying in time', () => {
    fc.assert(
      fc.property(
        fc.nat(),
        fc.constantFrom('first', 'returns'),
        fc.array(fc.tuple(taps, fc.nat(3000), fc.boolean()), { maxLength: 60 }),
        (seed, round, script) => {
          let r = sat({ close: true }, { seed, saved: 'card' }, round as RushState['round']);
          let at = 1000;
          for (const [tap, wait, typeCode] of script) {
            at += wait;
            const before = r;
            // Now and then type the right characters, or take the first seat shown.
            r = typeCode && r.stage === 'captcha'
              ? act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, at)
              : typeCode && r.section && (r.stage === 'map' || r.stage === 'night') && T.freeCells(r, r.section, r.snapAt).length
                ? act(r, { type: 'ticket/pick', seat: T.freeCells(r, r.section, r.snapAt)[0]! }, at)
                : act(r, tap, at);
            if (T.isOver(before)) expect(r).toBe(before);
            if (r.stage === 'won' && before.stage !== 'won') {
              expect(before.stage).toBe('pay');
              expect(r.agreed).toBe(true);
              expect(r.method).toBe('card');
            }
          }
        },
      ),
      { numRuns: 300 },
    );
  });
});
