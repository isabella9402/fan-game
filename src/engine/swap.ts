// The swap meet: who holds what, and whether the card can still be reached. Pure.
import { CARD_IDS, TRADERS, type CardId, type MemberId } from './content';
import type { Swap, TraderId } from './model';
import { nextRandom } from './rng';

type Cards = Partial<Record<CardId, number>>;

const memberOf = (card: CardId) => card.split('.')[1] as MemberId;

/** The bias card still missing: the album one, or the preorder one if the albums gave the bias. */
export const targetOf = (bias: MemberId, album: MemberId): CardId => `card.${bias}.${album === bias ? 'pob' : 'std'}`;

/**
 * Six traders for a player holding three `album` cards and one `pob` card. One chain of exactly
 * three trades leads from one of those to the target. The other three traders are traps: two swap
 * a card the player holds for one nobody wants, and one shows the target but wants a card that
 * cannot be had. With three trades allowed, a single trap taken loses the target.
 */
export function makeSwap(
  bias: MemberId,
  draw: { album: MemberId; pob: MemberId },
  swaps: number,
  seed: number,
): [Swap, number] {
  let rng = seed;
  const roll = (n: number) => {
    const [value, next] = nextRandom(rng);
    rng = next;
    return Math.floor(value * n);
  };
  const shuffle = <T>(list: readonly T[]) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = roll(i + 1);
      [out[i], out[j]] = [out[j]!, out[i]!];
    }
    return out;
  };

  const target = targetOf(bias, draw.album);
  const held: CardId[] = [`card.${draw.album}.std`, `card.${draw.pob}.pob`];
  const [start, other] = shuffle(held) as [CardId, CardId];
  const [x1, x2, y, z, w] = shuffle(CARD_IDS.filter((c) => memberOf(c) !== bias && !held.includes(c))) as [CardId, CardId, CardId, CardId, CardId];
  // The other version of the bias card, when she does not hold it, makes the most tempting trap.
  const wrong: CardId = `card.${bias}.pob`;
  const offers: [want: CardId, have: CardId][] = [
    [start, x1],
    [x1, x2],
    [x2, target],
    [start, y],
    [other, target === wrong ? z : wrong],
    [w, target],
  ];
  const seats = shuffle(offers);
  const traders = TRADERS.map((who, i) => ({ who: who as TraderId, want: seats[i]![0], have: seats[i]![1], done: false }));
  return [{ kind: 'swap', target, left: swaps, traders, at: null, result: null }, rng];
}

const holds = (cards: Cards, card: CardId) => (cards[card] ?? 0) > 0;

/** Whether the player can trade with somebody at all. */
export const canTrade = (swap: Swap, cards: Cards) =>
  swap.left > 0 && swap.traders.some((t) => !t.done && holds(cards, t.want));

/** The shortest list of traders that gets the target from here, or null if none does. */
export function solve(swap: Swap, cards: Cards): TraderId[] | null {
  if (holds(cards, swap.target)) return [];
  if (swap.left <= 0) return null;
  let best: TraderId[] | null = null;
  for (const t of swap.traders) {
    if (t.done || !holds(cards, t.want)) continue;
    const next = { ...swap, left: swap.left - 1, traders: swap.traders.map((o) => (o === t ? { ...o, done: true } : o)) };
    const rest = solve(next, traded(cards, t));
    if (rest && (!best || rest.length + 1 < best.length)) best = [t.who, ...rest];
  }
  return best;
}

/** One card out, one card in. */
export const traded = (cards: Cards, { want, have }: { want: CardId; have: CardId }): Cards => {
  const out = { ...cards, [want]: cards[want]! - 1, [have]: (cards[have] ?? 0) + 1 };
  if (!out[want]) delete out[want];
  return out;
};
