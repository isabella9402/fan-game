// What the screens are told, and the facts behind each result row of docs/studio/ticketing.md (f).
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { newSave, rushReport, rushView } from '../src/engine/step';
import * as T from '../src/engine/ticket';
import { happened, tryNext } from '../src/minigames/ticket/explain';
import type { RushState, SaveV2, Section, TicketAction } from '../src/engine/types';

type Act = TicketAction extends infer A ? (A extends TicketAction ? Omit<A, 'at'> : never) : never;
const act = (r: RushState, action: Act, at: number, seed = 7) =>
  T.act(r, { ...action, at } as TicketAction, { money: 500 }, { seed, saved: null });

const save = (rush: RushState, money = 500): SaveV2 => ({
  ...newSave(1),
  money,
  at: { year: 1, chapter: 1, week: rush.round === 'first' ? 5 : 6, phase: 'milestone' },
  rush,
});
const view = (rush: RushState, now: number) => rushView(save(rush), now)!;

const fresh = (round: RushState['round'] = 'first', close = false) => ({ ...T.startRush(round, false, 3), close });
const sat = (round: RushState['round'] = 'first', close = false, seed = 7) =>
  act(fresh(round, close), { type: 'ticket/sit' }, 1000, seed);

function ready(seed = 7, close = false) {
  let r = sat('first', close, seed);
  r = act(r, { type: 'ticket/login' }, 2000);
  return act(r, { type: 'ticket/method', method: 'card' }, 2000);
}

function inRoom(late: number, seed = 7, close = false) {
  let r = ready(seed, close);
  r = act(r, { type: 'ticket/book' }, r.openAt + late);
  return act(r, { type: 'ticket/tick' }, r.entryAt);
}

function onMap(section: Section = 'B', close = false) {
  let r = inRoom(0, 7, close);
  r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, r.entryAt + 3000);
  return act(r, { type: 'ticket/section', section }, r.solvedAt + 500);
}

/** A seed whose phone runs slow (or fast). */
const seedWithSkew = (sign: number) => {
  for (let seed = 1; ; seed++) if (Math.sign(T.skewMs({ ...fresh(), seed })) === sign) return seed;
};

describe('rushView', () => {
  it('keeps the server time to itself until the server clock is opened', () => {
    const r = ready();
    const before = view(r, r.openAt - 3000);
    expect(before).toMatchObject({ serverClock: null, ring: null, phoneSkewS: null, openClock: '20:00', canBook: true });
    const skew = T.skewMs(r);
    expect(before.phoneClock).toBe(view(r, r.openAt - 3000).phoneClock);

    const open = view(act(r, { type: 'ticket/clock' }, 3000), r.openAt - 3000);
    expect(open).toMatchObject({ serverClock: '19:59:57.0', ring: 0.6, phoneSkewS: skew / 1000 });
    const phone = 20 * 3600 * 1000 - 3000 + skew;
    expect(open.phoneClock).toBe(new Date(phone).toISOString().slice(11, 19));
  });

  it('counts the queue number down to zero', () => {
    let r = ready();
    r = act(r, { type: 'ticket/book' }, r.openAt);
    expect(view(r, r.joinAt).queueNumber).toBe(r.number);
    expect(view(r, (r.joinAt + r.entryAt) / 2).queueNumber).toBeCloseTo(r.number / 2, -1);
    expect(view(r, r.entryAt - 1).queueNumber).toBeLessThanOrEqual(1);
    // Past the entry time the screen already shows the next one.
    expect(view(r, r.entryAt).stage).toBe('captcha');
    expect(view(r, r.entryAt).captcha).toMatchObject({ distorted: true, ...T.securityCode(r) });
  });

  it('lists seats left as of the snapshot and draws the same snapshot', () => {
    const r = onMap('A');
    const now = r.snapAt + 4000;
    const v = view(r, now);
    const free = T.freeCells(r, 'A', r.snapAt);
    expect(v.sections.find((s) => s.section === 'A')!.seatsLeft).toBe(free.length);
    expect(v.grid).toHaveLength(30);
    expect(v.grid!.flatMap((cell, i) => (cell === 'free' ? [i] : [])).sort()).toEqual([...free].sort());
    expect(view(r, r.snapAt).grid).toEqual(v.grid);
    expect(rushView(save(r, 170), now)!.sections.map((s) => s.canBuy)).toEqual([false, true, true]);
    const loading = act(r, { type: 'ticket/refresh' }, now);
    expect(view(loading, now + 100)).toMatchObject({ loading: true, grid: null });
  });

  it('shows the payment countdown and the seat', () => {
    let r = onMap('B');
    const cell = T.freeCells(r, 'B', r.snapAt)[0]!;
    r = act(r, { type: 'ticket/pick', seat: cell }, r.snapAt);
    expect(view(r, r.payUntil - 4000).pay).toMatchObject({
      section: 'B',
      row: T.rowOf(cell),
      seat: (cell % 6) + 1,
      secondsLeft: 4,
      cost: 170,
      saved: true,
      canPay: false,
    });
  });

  it('shows the night: no seat counts, cooldown and time left', () => {
    let r = sat('returns');
    r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, 3000);
    r = act(r, { type: 'ticket/section', section: 'C' }, 5000);
    const v = view(r, 6000);
    expect(v).toMatchObject({ stage: 'night', nightSecondsLeft: 35, cooldownS: 0.5, phoneClock: null });
    expect(v.sections.map((s) => s.seatsLeft)).toEqual([null, null, null]);
  });

  it('is nothing outside a rush', () => {
    expect(rushView(newSave(1), 0)).toBeNull();
    expect(rushReport(newSave(1))).toBeNull();
  });
});

describe('rushReport', () => {
  const report = (r: RushState) => rushReport(save(r))!;

  it('says when a slow phone clock made the press late', () => {
    const r = inRoom(3500, seedWithSkew(-1));
    expect(report(r)).toMatchObject({ reason: 'slow-clock', pressedAfterS: 3.5, openedServerClock: false });
    expect(report(r).phoneSkewS).toBeLessThan(0);
    expect(report(r).number).toBeGreaterThan(10_000);
    // With a fast phone, the same lateness is just a late press.
    expect(report(inRoom(3500, seedWithSkew(1))).reason).toBe('late-press');
  });

  it('says how early the early press was', () => {
    let r = ready();
    r = act(r, { type: 'ticket/book' }, r.openAt - 400);
    r = act(r, { type: 'ticket/refresh' }, r.openAt);
    r = act(r, { type: 'ticket/book' }, r.openAt + 3600);
    r = act(r, { type: 'ticket/tick' }, r.entryAt);
    expect(report(r)).toMatchObject({ reason: 'early-press', earlyByS: 0.4, earlyCount: 1, pressedAfterS: 3.6 });
  });

  it('says what logging in late cost', () => {
    let r = sat();
    r = act(r, { type: 'ticket/book' }, r.openAt);
    r = act(r, { type: 'ticket/login' }, r.openAt + 2500);
    r = act(r, { type: 'ticket/tick' }, r.entryAt);
    expect(report(r)).toMatchObject({ reason: 'late-login', joinedAfterS: 3.5 });
  });

  it('says that the place was lost to a refresh', () => {
    let r = ready();
    r = act(r, { type: 'ticket/book' }, r.openAt);
    r = act(r, { type: 'ticket/refresh' }, r.entryAt - 10);
    r = act(r, { type: 'ticket/tick' }, r.entryAt);
    expect(report(r)).toMatchObject({ reason: 'reloaded', reloaded: true });
  });

  it('gives the typing time when everything went during it', () => {
    let r = inRoom(0);
    r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, r.entryAt + 200_000);
    expect(report(r)).toMatchObject({ reason: 'captcha-slow', captchaS: 200 });
    expect(report(r).seatsAtEntry).toBe(18);
  });

  it('gives the first tap time and the hits when seats went on the map', () => {
    let r = onMap('B');
    // Two B seats sell in this time, the tapped one first.
    const tapAt = r.snapAt + 2000 / T.crowdOf(r);
    r = act(r, { type: 'ticket/pick', seat: T.freeCells(r, 'B', r.snapAt)[0]! }, tapAt);
    r = act(r, { type: 'ticket/tick' }, r.entryAt + 200_000);
    expect(report(r)).toMatchObject({ reason: 'seats-gone', captchaS: 3, hitTaken: 1, seatsAtEntry: 18 });
    expect(report(r).firstTapS).toBeCloseTo((tapAt - r.solvedAt) / 1000, 2);
  });

  it('keeps your own failure apart from the end of Jo\'s tab', () => {
    let r = onMap('B', true);
    r = act(r, { type: 'ticket/tick' }, r.entryAt + 200_000);
    r = act(r, { type: 'ticket/jo-tab' }, r.entryAt + 201_000);
    r = act(r, { type: 'ticket/section', section: 'C' }, r.entryAt + 201_500);
    const cell = T.freeCells(r, 'C', r.snapAt)[0]!;
    r = act(r, { type: 'ticket/pick', seat: cell }, r.entryAt + 202_000);
    r = act(r, { type: 'ticket/tick' }, r.entryAt + 900_000);
    const facts = report(r);
    // Never tapped a seat on their own map: the tap on Jo's tab is not theirs to report there.
    expect(facts).toMatchObject({
      reason: 'payment-timeout',
      ownReason: 'seats-gone',
      joTabUsed: true,
      firstTapS: null,
      hitTaken: 0,
      seatsAtEntry: 18,
      tab: { seatsAtEntry: 7, firstTapS: 1, hitTaken: 0 },
    });
    expect(happened('seats-gone', facts)).toBe('On your own screen: You got in with 18 seats left. You did not get to a seat in time.');
    expect(happened('payment-timeout', facts)).toBe("On Jo's tab: The payment was not finished within 15 seconds.");
  });

  it('labels nothing when Jo\'s tab never came into it', () => {
    let r = onMap('B');
    r = act(r, { type: 'ticket/tick' }, r.entryAt + 200_000);
    expect(report(r).tab).toBeNull();
    expect(happened('seats-gone', report(r))).toMatch(/^You got in with/);
  });

  /** A night whose three seats all come up in B, watched from a picture taken before the first. */
  function stale(close: boolean) {
    for (let seed = 1; ; seed++) {
      let r = sat('returns', close, seed);
      if (!T.nightTickets(r).every((t) => t.section === 'B')) continue;
      r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, 2000);
      r = act(r, { type: 'ticket/section', section: 'B' }, 2000);
      return act(r, { type: 'ticket/tick' }, 100_000);
    }
  }

  it('says the picture was old when the seats came up in the section you had open', () => {
    const facts = report(stale(false));
    expect(facts).toMatchObject({ reason: 'night-stale', night: { unwatched: 0, stale: 3, joWatching: false } });
    expect(happened('night-stale', facts)).toBe(
      '3 seats came back tonight. 3 came up in your section while your screen still showed the old picture.',
    );
    expect(tryNext('night-stale', facts)).toContain('새로고침');
  });

  it('does not tell a player with Jo to find someone to watch with', () => {
    const withJo = report(stale(true));
    expect(withJo.night!.joWatching).toBe(true);
    for (const reason of ['night-stale', 'night-elsewhere'] as const) {
      expect(tryNext(reason, withJo)).not.toContain('someone');
    }
    expect(tryNext('night-elsewhere', report(stale(false)))).toContain('someone');
  });

  it('does not count a section as open while the characters are asked again', () => {
    let r = sat('returns');
    r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, 2000);
    const first = T.nightTickets(r)[0]!;
    r = act({ ...r, page: 'a' }, { type: 'ticket/section', section: first.section, page: 'a' }, 2000);
    r = act(r, { type: 'ticket/tick', page: 'b' }, 2500);
    r = act(r, { type: 'ticket/tick', page: 'b' }, 100_000);
    expect(report(r)).toMatchObject({ reason: 'night-elsewhere', night: { unwatched: 3, stale: 0 } });
  });

  it('counts the night seats that came up where you were not looking', () => {
    let r = sat('returns');
    r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, 3000);
    const idle = act(r, { type: 'ticket/tick' }, 100_000);
    expect(report(idle)).toMatchObject({ reason: 'night-elsewhere', night: { tickets: 3, unwatched: 3, slowByS: null } });
    const sections = T.nightTickets(r).map((t) => t.section);
    r = act(r, { type: 'ticket/section', section: sections[0]! }, 3000);
    r = act(r, { type: 'ticket/tick' }, 100_000);
    expect(report(r).night!.unwatched).toBe(sections.filter((s) => s !== sections[0]).length);
  });

  it('says how late a night tap was', () => {
    let r = sat('returns');
    r = act(r, { type: 'ticket/captcha', text: T.securityCode(r).code }, 3000);
    const t = T.nightTickets(r)[0]!;
    r = act(r, { type: 'ticket/section', section: t.section }, Math.round(t.from) - 1000);
    r = act(r, { type: 'ticket/refresh' }, Math.round(t.from) + 600);
    r = act(r, { type: 'ticket/pick', seat: t.cell }, Math.ceil(t.to) + 1000);
    r = act(r, { type: 'ticket/tick' }, 100_000);
    expect(report(r)).toMatchObject({ reason: 'night-slow' });
    expect(report(r).night!.slowByS).toBeCloseTo(1, 1);
  });

  it('marks a faked miss and a busy or quiet night', () => {
    expect(report(act(ready(), { type: 'ticket/fakeLose' }, 3000)).reason).toBe('faked');
    const seen = new Set<string | null>();
    for (let seed = 1; seed < 100; seed++) {
      const r = ready(seed);
      const crowd = T.crowdOf(r);
      expect(report(r).crowd).toBe(crowd > 1.25 ? 'busy' : crowd < 0.75 ? 'quiet' : null);
      seen.add(report(r).crowd);
    }
    expect(seen.size).toBe(3);
  });

  it('gives section, row, queue number and what was paid on a win', () => {
    let r = onMap('A');
    const cell = T.freeCells(r, 'A', r.snapAt)[0]!;
    r = act(r, { type: 'ticket/pick', seat: cell }, r.snapAt);
    r = act(r, { type: 'ticket/agree' }, r.snapAt);
    r = act(r, { type: 'ticket/pay' }, r.snapAt);
    expect(report(r)).toMatchObject({
      reason: null,
      win: { section: 'A', row: T.rowOf(cell), seat: (cell % 6) + 1, queueNumber: r.number, paid: 230 },
    });
  });
});

describe('session time', () => {
  it('never goes back, whatever the device clock reads', () => {
    fc.assert(
      fc.property(
        fc.nat(),
        fc.constantFrom('first', 'returns'),
        fc.array(fc.tuple(fc.integer({ min: -100_000, max: 100_000 }), fc.constantFrom('tick', 'book', 'refresh', 'login')), {
          maxLength: 40,
        }),
        (seed, round, script) => {
          let r = sat(round as RushState['round'], false, seed);
          let clock = 1000;
          for (const [jump, type] of script) {
            clock += jump;
            const before = r;
            r = act(r, { type: `ticket/${type}` as 'ticket/tick' }, clock, seed);
            expect(r.seenAt).toBeGreaterThanOrEqual(before.seenAt);
            expect(r.shiftMs).toBeGreaterThanOrEqual(before.shiftMs);
            expect(T.rushTime(r, clock)).toBeGreaterThanOrEqual(r.seenAt);
            const left = view(r, clock).nightSecondsLeft;
            const had = view(before, clock).nightSecondsLeft;
            if (left !== null && had !== null) expect(left).toBeLessThanOrEqual(had);
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});
