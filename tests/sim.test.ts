// How often a modeled human gets a ticket with the real rush rules, against the GDD targets.
//
// Player model (an assumption, to be checked against real play on a phone):
//  - press: 85% attentive, error Normal(+150 ms, sd 300); 15% distracted, 800-3000 ms late
//  - first tap on a free seat (any of them, at random): lognormal, median 1.2 s, sigma 0.35
//  - tap again after losing a seat: median 0.8 s
//  - read and type the 4 digits: median 2.2 s, sigma 0.25
import { describe, expect, it } from 'vitest';
import * as B from '../src/engine/balance';
import { nextRandom } from '../src/engine/rng';
import * as T from '../src/engine/ticket';
import type { QueueGroup, RushState } from '../src/engine/types';

const RUNS = 20_000;

let state = 12345;
const rand = () => {
  const [r, next] = nextRandom(state);
  state = next;
  return r;
};
const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
const around = (median: number, sigma: number) => median * Math.exp(sigma * normal());
const pressError = () => (rand() < 0.85 ? 150 + 300 * normal() : 800 + 2200 * rand());

function playRush(round: RushState['round'], practiced: boolean, bond: number) {
  let rush = T.chooseTier(T.startRush(round, practiced, bond), 'normal', 1000);
  if (rush.stage === 'countdown') rush = T.press(rush, 10_000 + pressError(), 10_000);
  let now = 0;
  while (!T.isOver(rush)) {
    if (rush.stage === 'queue') {
      [rush, state] = T.openMap(rush, now, false, state);
    } else if (rush.stage === 'map') {
      now += around(rush.misses ? 800 : 1200, 0.35);
      const free = T.freeSeats(rush, now);
      if (free.length) [rush, state] = T.pickSeat(rush, now, free[Math.floor(rand() * free.length)]!, state);
      else rush = T.tick(rush, now);
    } else {
      now += around(2200, 0.25);
      rush = T.enterCode(rush, now, rush.code!);
    }
  }
  return { won: rush.stage === 'won', group: rush.group };
}

function rates(practiced: boolean, bond: number) {
  let first = 0;
  let after = 0;
  const groups: Record<QueueGroup, [won: number, all: number]> = { front: [0, 0], middle: [0, 0], back: [0, 0] };
  for (let i = 0; i < RUNS; i++) {
    const sale = playRush('first', practiced, bond);
    groups[sale.group!][1]++;
    if (sale.won) {
      groups[sale.group!][0]++;
      first++;
      after++;
    } else if (playRush('returns', practiced, bond).won) after++;
  }
  return { first: first / RUNS, after: after / RUNS, groups };
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;

// GDD "Balance": first sale and after the returns round.
const TARGETS = {
  unprepared: { first: 0.4, after: 0.6 },
  prepared: { first: 0.6, after: 0.8 },
} as const;
const DRIFT = 0.08;

describe('ticket success rates', () => {
  const rows = {
    unprepared: rates(false, B.BOND_START),
    'practice only': rates(true, B.BOND_START),
    'friend tab only': rates(false, B.BOND_CLOSE),
    prepared: rates(true, B.BOND_CLOSE),
  };

  it('prints them', () => {
    for (const [name, r] of Object.entries(rows)) {
      const groups = Object.entries(r.groups)
        .map(([g, [won, all]]) => `${g} ${pct(all / RUNS)} of presses, wins ${pct(all ? won / all : 0)}`)
        .join('; ');
      console.log(`${name}: first sale ${pct(r.first)}, after returns ${pct(r.after)} [${groups}]`);
    }
  });

  // A queue place either shows no map, or a person can win from it.
  it('gives every group with a seat map at least a 10% chance, and the rest none', () => {
    for (const [name, r] of Object.entries(rows)) {
      for (const [group, [won, all]] of Object.entries(r.groups)) {
        if (B.QUEUE_SEATS[group as QueueGroup] > 0) expect(won / all, `${name}, ${group}`).toBeGreaterThanOrEqual(0.1);
        else expect(won, `${name}, ${group}`).toBe(0);
      }
    }
  });

  it.each(['unprepared', 'prepared'] as const)('keeps %s players within 8 points of the GDD targets', (name) => {
    for (const round of ['first', 'after'] as const) {
      expect(Math.abs(rows[name][round] - TARGETS[name][round]), `${name}, ${round}`).toBeLessThanOrEqual(DRIFT);
    }
  });
});
