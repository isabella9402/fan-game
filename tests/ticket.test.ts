import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import * as B from '../src/engine/balance';
import * as T from '../src/engine/ticket';
import type { RushState } from '../src/engine/types';

const rush = (over: Partial<RushState> = {}): RushState => ({ ...T.startRush('first', false, 3), ...over });

/** A rush with the seat map just opened at time 0. */
function onMap(over: Partial<RushState> = {}, relaxed = false) {
  return T.openMap(rush({ stage: 'queue', tier: 'normal', group: 'middle', ...over }), 0, relaxed, 7)[0];
}

describe('tier choice', () => {
  it('needs ticket plus travel money', () => {
    expect(T.chooseTier(rush(), 'normal', 169).stage).toBe('choose');
    expect(T.chooseTier(rush(), 'normal', 170).stage).toBe('countdown');
    expect(T.chooseTier(rush(), 'near', 229).stage).toBe('choose');
    expect(T.chooseTier(rush(), 'near', 230).stage).toBe('countdown');
  });

  it('is cheaper with a shared room at bond 6', () => {
    const close = T.startRush('first', false, B.BOND_CLOSE);
    expect(T.tripCost('normal', close.close)).toBe(150);
    expect(T.chooseTier(close, 'normal', 150).stage).toBe('countdown');
  });

  it('offers playing for the friend only when no tier is affordable', () => {
    expect(T.playForFriend(rush(), 170)).toEqual(rush());
    expect(T.playForFriend(rush(), 169)).toMatchObject({ proxy: true, stage: 'countdown' });
  });

  it('has no queue in the returned-tickets round', () => {
    const returns = T.startRush('returns', false, 3);
    const chosen = T.chooseTier(returns, 'normal', 500);
    expect(chosen.stage).toBe('queue');
    expect(T.openMap(chosen, 0, false, 1)[0]).toMatchObject({ perSec: B.RETURN_LOSS_PER_SEC });
    expect(T.openMap(chosen, 0, false, 1)[0].seats).toHaveLength(B.RETURN_SEATS);
  });
});

describe('press timing', () => {
  it.each([
    [0, false, 'front'],
    [400, false, 'front'],
    [-400, false, 'front'],
    [401, false, 'middle'],
    [1200, false, 'middle'],
    [1201, false, 'back'],
    [600, true, 'front'],
    [1500, true, 'middle'],
    [1501, true, 'back'],
  ] as const)('%i ms off (practiced %s) is %s', (off, practiced, group) => {
    expect(T.queueGroup(5000 + off, 5000, practiced)).toBe(group);
  });

  it('keeps the first press', () => {
    const first = T.press(rush({ stage: 'countdown', tier: 'normal' }), 9000, 5000);
    expect(first.group).toBe('back');
    expect(T.press(first, 5000, 5000)).toBe(first);
  });
});

describe('seat map', () => {
  it.each([
    ['front', 11],
    ['middle', 7],
  ] as const)('%s opens with %i free seats losing 2 a second', (group, count) => {
    const map = onMap({ group });
    expect(new Set(map.seats).size).toBe(count);
    expect(map.seats.every((s) => s >= 0 && s < B.SEAT_GRID)).toBe(true);
    expect(T.freeSeats(map, 1000)).toHaveLength(count - 2);
  });

  it.each([false, true])('shows no map at the back of the queue: sold out (relaxed %s)', (relaxed) => {
    expect(onMap({ group: 'back' }, relaxed)).toMatchObject({ stage: 'lost', seats: [] });
    // The friend's tab is in the same place in line, so it cannot help either.
    expect(onMap({ group: 'back', close: true }, relaxed)).toMatchObject({ stage: 'lost', tabUsed: false });
  });

  it('loses seats half as fast in relaxed mode', () => {
    expect(T.freeSeats(onMap({}, true), 1000)).toHaveLength(6);
  });

  it('never gives seats back as time passes', () => {
    fc.assert(
      fc.property(fc.nat(20000), fc.nat(20000), (a, b) => {
        const map = onMap();
        const [early, late] = a < b ? [a, b] : [b, a];
        expect(T.freeSeats(map, early)).toEqual(expect.arrayContaining(T.freeSeats(map, late)));
      }),
    );
  });

  it('wins with the right code while the seat is still free', () => {
    const map = onMap();
    const [typing] = T.pickSeat(map, 100, map.seats.at(-1)!, 3);
    expect(typing.code).toMatch(/^\d{4}$/);
    expect(T.enterCode(typing, 200, 'nope')).toBe(typing);
    expect(T.enterCode(typing, 1500, typing.code!).stage).toBe('won');
  });

  it('goes back to the map when the seat is taken while typing', () => {
    const map = onMap();
    const [typing] = T.pickSeat(map, 100, map.seats[2]!, 3);
    const late = T.enterCode(typing, 1600, typing.code!);
    expect(late).toMatchObject({ stage: 'map', seat: null, code: null, misses: 1 });
  });

  it('refuses a seat that is already gone', () => {
    const map = onMap();
    expect(T.pickSeat(map, 1000, map.seats[0]!, 3)[0].stage).toBe('map');
  });

  it('is lost when every seat is gone', () => {
    expect(T.tick(onMap(), 6000).stage).toBe('lost');
  });

  it('gives exactly one more try with the friend tab', () => {
    const again = T.tick(onMap({ close: true }), 6000);
    expect(again).toMatchObject({ stage: 'queue', tabUsed: true, group: 'middle' });
    const second = T.openMap(again, 10000, false, 9)[0];
    expect(second.seats).toHaveLength(7);
    expect(T.tick(second, 16000).stage).toBe('lost');
  });

  it('counts the time away: the same map, with the seats taken meanwhile', () => {
    const map = onMap();
    expect(T.tick(map, 1600)).toBe(map);
    expect(T.freeSeats(map, 1600)).toEqual(map.seats.slice(3));
  });
});
