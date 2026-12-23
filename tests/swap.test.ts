import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CARD_IDS, MEMBERS, type CardId, type MemberId } from '../src/engine/content';
import type { Swap } from '../src/engine/model';
import { canTrade, makeSwap, solve, targetOf, traded } from '../src/engine/swap';

/** Any bias, any draw the albums can make, any random state. */
const deals = fc
  .tuple(fc.constantFrom(...MEMBERS), fc.constantFrom(...MEMBERS), fc.integer({ min: 0, max: 3 }), fc.integer({ min: 0, max: 0xffffffff }))
  .map(([bias, album, other, seed]) => {
    const pob = MEMBERS.filter((m) => m !== bias)[other]!;
    const cards: Partial<Record<CardId, number>> = { [`card.${album}.std`]: 3, [`card.${pob}.pob`]: 1 };
    const [swap] = makeSwap(bias as MemberId, { album, pob }, 3, seed);
    return { bias, album, swap, cards };
  });

/** Every order of trades that ends with the target in hand, each stopped as soon as it is. */
function wins(swap: Swap, cards: Partial<Record<CardId, number>>, path: string[] = []): string[][] {
  if (cards[swap.target]) return [path];
  if (!swap.left) return [];
  return swap.traders
    .filter((t) => !t.done && cards[t.want])
    .flatMap((t) => {
      const next = { ...swap, left: swap.left - 1, traders: swap.traders.map((o) => (o === t ? { ...o, done: true } : o)) };
      return wins(next, traded(cards, t), [...path, t.who]);
    });
}

describe('the swap meet', () => {
  it('for all five biases and both targets: one chain of exactly three, the bias offered only as the target', () => {
    const targets = new Set<string>();
    for (const bias of MEMBERS) {
      for (const album of MEMBERS) {
        for (const pob of MEMBERS.filter((m) => m !== bias)) {
          for (let seed = 0; seed < 40; seed++) {
            const cards: Partial<Record<CardId, number>> = { [`card.${album}.std`]: 3, [`card.${pob}.pob`]: 1 };
            const [swap] = makeSwap(bias, { album, pob }, 3, seed);
            targets.add(swap.target);
            const found = wins(swap, cards);
            expect(found).toHaveLength(1);
            expect(found[0]).toHaveLength(3);
            for (const { have } of swap.traders) {
              if (have !== swap.target) expect(have).not.toContain(`.${bias}.`);
            }
          }
        }
      }
    }
    // The album card for a bias not pulled, the preorder card for one who was.
    expect(targets.size).toBe(MEMBERS.length * 2);
  });

  it('can always be won, in three trades and no fewer', () => {
    fc.assert(
      fc.property(deals, ({ bias, album, swap, cards }) => {
        expect(swap.target).toBe(targetOf(bias, album));
        expect(cards[swap.target]).toBeUndefined();
        expect(solve(swap, cards)).toHaveLength(3);
        expect(solve({ ...swap, left: 2 }, cards)).toBeNull();
      }),
      { numRuns: 1000 },
    );
  });

  it('always has a first trade that loses the target', () => {
    fc.assert(
      fc.property(deals, ({ swap, cards }) => {
        const first = swap.traders.filter((t) => cards[t.want]);
        const after = first.map((t) =>
          solve({ ...swap, left: 2, traders: swap.traders.map((o) => (o === t ? { ...o, done: true } : o)) }, traded(cards, t)),
        );
        expect(after.filter((path) => path === null).length).toBeGreaterThanOrEqual(1);
        expect(after.filter((path) => path !== null)).toHaveLength(1);
      }),
      { numRuns: 500 },
    );
  });

  it('is six people with six real, different cards to give and take', () => {
    fc.assert(
      fc.property(deals, ({ swap }) => {
        expect(new Set(swap.traders.map((t) => t.who)).size).toBe(6);
        for (const { want, have } of swap.traders) {
          expect(CARD_IDS).toContain(want);
          expect(CARD_IDS).toContain(have);
          expect(want).not.toBe(have);
        }
        // The target is on two signs; one of them asks for what nobody has.
        const sellers = swap.traders.filter((t) => t.have === swap.target);
        expect(sellers).toHaveLength(2);
        expect(sellers.filter((s) => swap.traders.some((t) => t.have === s.want))).toHaveLength(1);
      }),
    );
  });

  it('never loses or makes a card, and always ends within three trades, however it is played', () => {
    fc.assert(
      fc.property(deals, fc.array(fc.nat(5), { maxLength: 12 }), ({ swap, cards }, picks) => {
        let held = cards;
        let state = swap;
        for (const pick of picks) {
          const open = state.traders.filter((t) => !t.done && held[t.want]);
          if (!canTrade(state, held)) break;
          const t = open[pick % open.length]!;
          held = traded(held, t);
          state = { ...state, left: state.left - 1, traders: state.traders.map((o) => (o === t ? { ...o, done: true } : o)) };
          expect(Object.values(held).reduce<number>((a, b) => a + b!, 0)).toBe(4);
          expect(Object.values(held).every((n) => n! > 0)).toBe(true);
        }
        expect(state.left).toBeGreaterThanOrEqual(0);
      }),
    );
  });

  it('is the same for the same random state', () => {
    const draw = { album: 'seoju', pob: 'yeoun' } as const;
    expect(makeSwap('raon', draw, 3, 77)).toEqual(makeSwap('raon', draw, 3, 77));
    const seats = new Set(Array.from({ length: 40 }, (_, seed) => makeSwap('raon', draw, 3, seed)[0].traders.findIndex((t) => t.have === 'card.raon.std')));
    expect(seats.size).toBeGreaterThan(3);
  });
});
