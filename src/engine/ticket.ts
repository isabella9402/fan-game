// Ticket rush rules (GDD "Săn vé"). Pure: the caller passes every time in milliseconds.
import * as B from './balance';
import { nextRandom, sample } from './rng';
import type { QueueGroup, RushState, Tier } from './types';

export function startRush(round: RushState['round'], practiced: boolean, bond: number): RushState {
  return {
    round,
    stage: 'choose',
    tier: null,
    proxy: false,
    practiced,
    close: bond >= B.BOND_CLOSE,
    tabUsed: false,
    group: null,
    seats: [],
    mapAt: 0,
    perSec: 0,
    seat: null,
    code: null,
    misses: 0,
  };
}

export const isOver = (rush: RushState) => rush.stage === 'won' || rush.stage === 'lost';

export const travelCost = (close: boolean) => (close ? B.TRAVEL_SHARED : B.TRAVEL);

/** Ticket plus travel: what must be in the wallet, and what a win takes. */
export const tripCost = (tier: Tier, close: boolean) => B.TICKET_PRICE[tier] + travelCost(close);

/** The returned-tickets round has no queue: fewer people are watching. */
const afterChoice = (round: RushState['round']) => (round === 'first' ? 'countdown' : 'queue');

export function chooseTier(rush: RushState, tier: Tier, money: number): RushState {
  if (rush.stage !== 'choose' || money < tripCost(tier, rush.close)) return rush;
  return { ...rush, tier, stage: afterChoice(rush.round) };
}

/** Only when even the cheapest trip is out of reach: hunt a seat for the friend. */
export function playForFriend(rush: RushState, money: number): RushState {
  if (rush.stage !== 'choose' || money >= tripCost('normal', rush.close)) return rush;
  return { ...rush, tier: 'normal', proxy: true, stage: afterChoice(rush.round) };
}

export function queueGroup(pressAt: number, zeroAt: number, practiced: boolean): QueueGroup {
  const window = B.PRESS_WINDOWS[practiced ? 'practiced' : 'normal'];
  // Early and late count the same; the first press is final, so tapping ahead does not help.
  const off = Math.abs(pressAt - zeroAt);
  if (off <= window.front) return 'front';
  if (off <= window.middle) return 'middle';
  return 'back';
}

export function press(rush: RushState, pressAt: number, zeroAt: number): RushState {
  if (rush.stage !== 'countdown') return rush;
  return { ...rush, group: queueGroup(pressAt, zeroAt, rush.practiced), stage: 'queue' };
}

export function openMap(rush: RushState, at: number, relaxed: boolean, rng: number): [RushState, number] {
  if (rush.stage !== 'queue') return [rush, rng];
  const first = rush.round === 'first';
  const count = first ? B.QUEUE_SEATS[rush.group ?? 'back'] : B.RETURN_SEATS;
  const rate = first ? B.FIRST_LOSS_PER_SEC : B.RETURN_LOSS_PER_SEC;
  const grid = Array.from({ length: B.SEAT_GRID }, (_, i) => i);
  const [seats, next] = sample(grid, count, rng);
  const perSec = relaxed ? rate * B.RELAXED_LOSS_FACTOR : rate;
  return [{ ...rush, stage: 'map', seats, mapAt: at, perSec, seat: null, code: null }, next];
}

export function takenCount(rush: RushState, at: number): number {
  const elapsed = Math.max(0, at - rush.mapAt);
  return Math.min(rush.seats.length, Math.floor((elapsed * rush.perSec) / 1000));
}

export const freeSeats = (rush: RushState, at: number): number[] => rush.seats.slice(takenCount(rush, at));

/** Applies the time that has passed: a seat lost while typing, or no seats left at all. */
export function tick(rush: RushState, at: number): RushState {
  if (rush.stage !== 'map' && rush.stage !== 'code') return rush;
  let next = rush;
  if (next.stage === 'code' && !freeSeats(next, at).includes(next.seat!)) {
    next = { ...next, stage: 'map', seat: null, code: null, misses: next.misses + 1 };
  }
  if (takenCount(next, at) < next.seats.length) return next;
  // The friend's tab gives one more go from the same place in the queue.
  if (next.close && !next.tabUsed) {
    return { ...next, stage: 'queue', tabUsed: true, seats: [], seat: null, code: null };
  }
  return { ...next, stage: 'lost', seat: null, code: null };
}

export function pickSeat(rush: RushState, at: number, seat: number, rng: number): [RushState, number] {
  const now = tick(rush, at);
  if (now.stage !== 'map' || !freeSeats(now, at).includes(seat)) return [now, rng];
  let code = '';
  let state = rng;
  for (let i = 0; i < B.CODE_LENGTH; i++) {
    const [r, next] = nextRandom(state);
    state = next;
    code += Math.floor(r * 10);
  }
  return [{ ...now, stage: 'code', seat, code }, state];
}

export function enterCode(rush: RushState, at: number, code: string): RushState {
  const now = tick(rush, at);
  if (now.stage !== 'code' || code !== now.code) return now;
  return { ...now, stage: 'won' };
}

/** Phone call, hidden tab or reload: the queue place stays, the seat map is played again. */
export function interrupt(rush: RushState, at: number): RushState {
  // Seats that already ran out stay gone: leaving cannot undo a miss.
  const now = tick(rush, at);
  if (now.stage !== 'map' && now.stage !== 'code') return now;
  return { ...now, stage: 'queue', seats: [], mapAt: 0, seat: null, code: null };
}
