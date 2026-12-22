// How often a modeled human gets a ticket with the real rush rules (docs/studio/ticketing.md, h).
// The player model is an assumption, to be checked against real play on a phone. Seconds,
// LN(m, s) = m * e^(sZ):
//  - does all three preparation taps (log in, save a card, open the server clock) before 20:00
//  - press: 85% attentive, Normal(+0.25, 0.25) after open; 15% distracted, uniform 0.8-3.0.
//    Too early: LN(0.5, 0.3) to find refresh, the page loads, LN(0.3, 0.3) to press again
//  - security characters LN(3.5, 0.3); 8% mistype and add LN(3.0, 0.3)
//  - section LN(1.2, 0.35), later LN(0.8, 0.3): the one of B and C with most seats, either on a tie
//    (Jo's tab starts B 2, C 2: a player who always takes B there does clearly worse, printed below)
//  - seat LN(1.2, 0.35), later LN(0.8, 0.35), +0.5 after a taken one; any visible dot
//  - payment LN(2.5, 0.4), card already saved
//  - night: watches B or C, refreshes every max(cooldown, LN(1.2, 0.25)), taps LN(0.9, 0.35) after
//    seeing a dot; without Jo changes section every 8 s, with Jo LN(0.6, 0.3) after her banner
// "Prepared" means only practice and Jo (bond 6).
import { describe, expect, it } from 'vitest';
import * as B from '../src/engine/balance';
import { nextRandom } from '../src/engine/rng';
import * as T from '../src/engine/ticket';
import type { RushState, Section, TicketAction } from '../src/engine/types';

const RUNS = 20_000;
const SMALL = 5000;

interface Player {
  practiced: boolean;
  bond: number;
  relaxed?: boolean;
  /** Multiplies every human delay. */
  slow?: number;
  aim?: Section;
  backRows?: boolean;
  /** Takes B whenever B and C show the same number. */
  leansB?: boolean;
}

let state = 12345;
const rand = () => {
  const [r, next] = nextRandom(state);
  state = next;
  return r;
};
const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());

function playRush(round: RushState['round'], player: Player) {
  const slow = player.slow ?? 1;
  const ln = (median: number, sigma: number) => 1000 * slow * median * Math.exp(sigma * normal());
  const money = T.tripCost(player.aim === 'A' ? 'near' : 'normal', player.bond >= B.BOND_CLOSE);
  const aims: Section[] = player.aim ? [player.aim] : ['B', 'C'];
  const sit = { seed: Math.floor(rand() * 0x100000000), saved: round === 'returns' ? ('card' as const) : null };
  let rush = T.startRush(round, player.practiced, player.bond);
  let now = 0;
  let usedTab = false;
  const send = (action: TicketAction) => {
    rush = T.act(rush, action, { money }, sit);
    usedTab ||= rush.onTab;
  };
  const relaxed = player.relaxed ?? false;
  send({ type: 'ticket/sit', at: now, relaxed });

  const typeCode = () => {
    now += ln(3.5, 0.3);
    if (rand() < 0.08) {
      send({ type: 'ticket/captcha', at: now, text: '' });
      now += ln(3.0, 0.3);
    }
    send({ type: 'ticket/captcha', at: now, text: T.securityCode(rush).code });
  };

  const tapSeat = (section: Section) => {
    const free = T.freeCells(rush, section, rush.snapAt);
    const pool = player.backRows ? free.filter((c) => T.rowOf(c) === Math.max(...free.map(T.rowOf))) : free;
    send({ type: 'ticket/pick', at: now, seat: pool[Math.floor(rand() * pool.length)]! });
  };

  const pay = () => {
    now += ln(2.5, 0.4);
    send({ type: 'ticket/agree', at: now });
    send({ type: 'ticket/pay', at: now });
  };

  if (round === 'first') {
    send({ type: 'ticket/login', at: now });
    send({ type: 'ticket/method', at: now, method: 'card' });
    send({ type: 'ticket/clock', at: now });
    let d = slow * 1000 * (rand() < 0.85 ? 0.25 + 0.25 * normal() : 0.8 + 2.2 * rand());
    while (d < 0) {
      send({ type: 'ticket/book', at: rush.openAt + d });
      const refresh = rush.openAt + d + ln(0.5, 0.3);
      send({ type: 'ticket/refresh', at: refresh });
      d = rush.refreshUntil + ln(0.3, 0.3) - rush.openAt;
    }
    send({ type: 'ticket/book', at: rush.openAt + d });
    now = rush.entryAt;
    send({ type: 'ticket/tick', at: now });
  }

  let chose = false;
  let tapped = false;
  let extra = 0;
  let watching: Section = rand() < 0.5 ? 'B' : 'C';
  let switchAt = 0;
  // Every turn moves time forward; the cap only guards against a model that stops doing so.
  for (let turns = 0; !T.isOver(rush); turns++) {
    if (turns > 500) throw new Error(`stuck in ${rush.stage}`);
    if (rush.stage === 'captcha') typeCode();
    else if (rush.stage === 'pay') pay();
    else if (rush.stage === 'jo-offer') {
      now += ln(1.0, 0.3);
      send({ type: 'ticket/jo-tab', at: now });
      chose = false;
      tapped = false;
      extra = 0;
    } else if (rush.stage === 'map') {
      const section = rush.section;
      if (!section) {
        now += chose ? ln(0.8, 0.3) : ln(1.2, 0.35);
        chose = true;
        const left = (s: Section) => T.saleSeats(rush, s, rush.snapAt).length;
        const order = !player.leansB && rand() < 0.5 ? [...aims].reverse() : [...aims];
        const best = order.sort((a, b) => left(b) - left(a))[0]!;
        send({ type: 'ticket/section', at: now, section: best });
        // Aiming at one section that is empty: wait, the others sell out and Jo's tab follows.
        if (rush.stage === 'map' && !rush.section && aims.every((s) => left(s) === 0)) {
          now += 1000;
          send({ type: 'ticket/tick', at: now });
        }
      } else {
        now += (tapped ? ln(0.8, 0.35) : ln(1.2, 0.35)) + extra;
        tapped = true;
        const before = rush.misses;
        tapSeat(section);
        extra = rush.misses > before ? 500 * slow : 0;
      }
    } else if (rush.stage === 'night') {
      if (!rush.section) {
        send({ type: 'ticket/section', at: now, section: watching });
        switchAt = now + 8000;
        continue;
      }
      now = Math.max(now, rush.snapAt);
      if (T.freeCells(rush, rush.section, rush.snapAt).length) {
        now += ln(0.9, 0.35);
        tapSeat(rush.section);
        continue;
      }
      let next = Math.max(rush.cooldownUntil, now + ln(1.2, 0.25));
      let jo: Section | null = null;
      if (rush.close) {
        const hers = T.joWatches(rush);
        for (const ticket of T.nightTickets(rush)) {
          const banner = ticket.from + B.JO_ALERT_S * 1000;
          if (ticket.section !== hers || ticket.to <= now || banner >= ticket.to) continue;
          const react = Math.max(now, banner) + ln(0.6, 0.3);
          if (react < next && react < ticket.to) [next, jo] = [react, hers];
        }
      } else if (next >= switchAt) {
        switchAt += 8000;
        watching = rush.section === 'B' ? 'C' : 'B';
        now = next;
        send({ type: 'ticket/section', at: now, section: watching });
        continue;
      }
      now = next;
      send(jo ? { type: 'ticket/jo-alert', at: now } : { type: 'ticket/refresh', at: now });
    } else {
      throw new Error(`unexpected stage ${rush.stage}`);
    }
  }
  return {
    won: rush.stage === 'won',
    lost: rush.lost,
    ownLost: rush.firstLost ?? rush.lost,
    seconds: now / 1000,
    taken: rush.misses,
    section: rush.section,
    usedTab,
  };
}

function rates(player: Player, runs = RUNS) {
  const sales: ReturnType<typeof playRush>[] = [];
  const nights: ReturnType<typeof playRush>[] = [];
  let first = 0;
  let after = 0;
  for (let i = 0; i < runs; i++) {
    const sale = playRush('first', player);
    sales.push(sale);
    if (sale.won) {
      first++;
      after++;
    } else {
      const night = playRush('returns', player);
      nights.push(night);
      if (night.won) after++;
    }
  }
  return { first: first / runs, after: after / runs, sales, nights };
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const pair = (r: { first: number; after: number }) => `${pct(r.first)} / ${pct(r.after)}`;
const share = <X>(list: X[], test: (x: X) => boolean) => (list.length ? list.filter(test).length / list.length : 0);
const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!;

const PLAYERS = {
  unprepared: { practiced: false, bond: B.BOND_START },
  'practice only': { practiced: true, bond: B.BOND_START },
  'Jo only': { practiced: false, bond: B.BOND_CLOSE },
  prepared: { practiced: true, bond: B.BOND_CLOSE },
} satisfies Record<string, Player>;

// Owner targets: first sale, and after the night round.
const TARGETS = {
  unprepared: { first: 0.4, after: 0.6 },
  prepared: { first: 0.6, after: 0.8 },
} as const;
const DRIFT = 0.08;

describe('ticket success rates', { timeout: 300_000 }, () => {
  let rows: Record<keyof typeof PLAYERS, ReturnType<typeof rates>>;

  it('prints the four players', () => {
    rows = Object.fromEntries(
      Object.entries(PLAYERS).map(([name, p]) => [name, rates(p)]),
    ) as typeof rows;
    for (const [name, r] of Object.entries(rows)) console.log(`${name}: first sale / after night ${pair(r)}`);
  });

  it.each(['unprepared', 'prepared'] as const)('keeps %s players within 8 points of the targets', (name) => {
    for (const round of ['first', 'after'] as const) {
      expect(Math.abs(rows[name][round] - TARGETS[name][round]), `${name}, ${round}`).toBeLessThanOrEqual(DRIFT);
    }
  });

  it('keeps a normal session under two minutes, Jo\'s tab included', () => {
    const all = Object.values(rows).flatMap((r) => [...r.sales, ...r.nights]);
    for (const [name, list] of [
      ['sale', Object.values(rows).flatMap((r) => r.sales)],
      ['night', Object.values(rows).flatMap((r) => r.nights)],
      ['sale with Jo\'s tab', all.filter((s) => s.usedTab)],
    ] as const) {
      const seconds = list.map((s) => s.seconds);
      const max = seconds.reduce((a, b) => Math.max(a, b));
      console.log(`${name}: median ${median(seconds).toFixed(1)} s, longest ${max.toFixed(1)} s`);
      expect(max).toBeLessThan(120);
    }
  });

  it('prints why sessions fail, how often a seat is already taken, and the sections', () => {
    for (const name of ['unprepared', 'prepared'] as const) {
      const { sales, nights } = rows[name];
      for (const [round, list] of [['sale', sales], ['night', nights]] as const) {
        const missed = list.filter((s) => !s.won);
        // The reason on the player's own machine; Jo's tab comes after it.
        const why = [...new Set(missed.map((s) => s.ownLost))]
          .map((w) => [w, share(missed, (s) => s.ownLost === w)] as const)
          .sort((a, b) => b[1] - a[1])
          .map(([w, x]) => `${w} ${pct(x)}`);
        console.log(`${name} ${round} misses: ${why.join(', ')}`);
      }
      const taken = sales.reduce((n, s) => n + s.taken, 0) / sales.length;
      const wins = sales.filter((s) => s.won);
      console.log(
        `${name}: 이미 선택된 좌석 in ${pct(share(sales, (s) => s.taken > 0))} of sale sessions (${taken.toFixed(2)} per session), ` +
          `${pct(share(nights, (s) => s.taken > 0))} of nights; wins in B ${pct(share(wins, (s) => s.section === 'B'))}, C ${pct(share(wins, (s) => s.section === 'C'))}`,
      );
    }
  });

  it('prints aiming at one section, back rows, slower hands and relaxed mode', () => {
    for (const aim of ['A', 'B', 'C'] as const) {
      const low = rates({ ...PLAYERS.unprepared, aim }, SMALL);
      const high = rates({ ...PLAYERS.prepared, aim }, SMALL);
      console.log(`only section ${aim}: unprepared ${pair(low)}, prepared ${pair(high)}`);
    }
    const variants: [string, Partial<Player>][] = [
      ['back rows', { backRows: true }],
      ['takes B on a tie', { leansB: true }],
      ['25% slower hands', { slow: 1.25 }],
      ['50% slower hands', { slow: 1.5 }],
      ['relaxed', { relaxed: true }],
      ['relaxed, 2x slower', { relaxed: true, slow: 2 }],
    ];
    for (const [name, change] of variants) {
      console.log(
        `${name}: unprepared ${pair(rates({ ...PLAYERS.unprepared, ...change }, SMALL))}, ` +
          `prepared ${pair(rates({ ...PLAYERS.prepared, ...change }, SMALL))}`,
      );
    }
  });
});
