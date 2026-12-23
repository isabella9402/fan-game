// The state of the pixel-world game: its own save, under its own key. The old prototype's
// `fangame.proto` (src/save/save.ts) is never read or written by it.
import type { CardId, ItemId, MemberId, PersonId } from './content';

export const WORLD_SAVE_KEY = 'fangame.world';
export const WORLD_SAVE_VERSION = 1;

export type Dir = 'up' | 'down' | 'left' | 'right';
export type TraderId = Extract<PersonId, `trader.${number}`>;

/**
 * What is happening and what comes after it; the first entry is now. `name`, `bias`, `album`,
 * `swap`, `clear` and a `scene` wait for the player; `done` and `result` run by themselves.
 */
export type Todo =
  /** `line` is '' until the scene begins. `reply`: the answer to a choice is being said. */
  | { t: 'scene'; id: string; line: string; reply?: { choice: string; at: number } }
  | { t: 'name' }
  | { t: 'bias' }
  | { t: 'album'; flipped: number }
  | { t: 'swap' }
  | { t: 'result' }
  /** Finishes the current step of a quest. */
  | { t: 'done'; quest: string }
  | { t: 'clear' };

export interface Swap {
  kind: 'swap';
  target: CardId;
  /** Trades left. */
  left: number;
  /** Their cards, fixed when the swap starts. Each trades once. */
  traders: { who: TraderId; have: CardId; want: CardId; done: boolean }[];
  /** Whose sign the player is reading. */
  at: TraderId | null;
  result: 'won' | 'missed' | null;
}

export interface WorldSave {
  v: typeof WORLD_SAVE_VERSION;
  route: 'kpop' | 'bl';
  savedAt: number;
  /** Id of the build that wrote it. */
  build: string;
  /** Empty name until the player types one. */
  player: { name: string; look: string };
  bias: MemberId | null;
  /** What the albums and the preorder card hold, decided once, when the albums are opened. */
  draw: { album: MemberId; pob: MemberId } | null;
  stage: { id: string; phase: 'play' | 'challenge' | 'clear' };
  done: Record<string, { result: 'won' | 'missed' | 'none'; side: string[] }>;
  quests: Record<string, { step: string; done?: true }>;
  at: { area: string; x: number; y: number; dir: Dir };
  queue: Todo[];
  challenge: Swap | null;
  items: Partial<Record<Exclude<ItemId, CardId>, number>>;
  cards: Partial<Record<CardId, number>>;
  money: number;
  bond: { jo: number; tess: number; leti: number };
  flags: Record<string, number>;
  choices: Record<string, string>;
  /** Scenes that have played (or are playing) and phone items read or sent. */
  seen: string[];
  memories: string[];
  terms: string[];
  /** Random state (engine/rng.ts). */
  rng: number;
}

export function newWorldSave(
  stage: { id: string; coins: number },
  at: WorldSave['at'],
  { seed, build, now }: { seed: number; build: string; now: number },
): WorldSave {
  return {
    v: WORLD_SAVE_VERSION,
    route: 'kpop',
    savedAt: now,
    build,
    player: { name: '', look: 'you' },
    bias: null,
    draw: null,
    stage: { id: stage.id, phase: 'play' },
    done: {},
    quests: {},
    at,
    queue: [],
    challenge: null,
    items: {},
    cards: {},
    money: stage.coins,
    bond: { jo: 0, tess: 0, leti: 0 },
    flags: {},
    choices: {},
    seen: [],
    memories: [],
    terms: [],
    rng: seed >>> 0,
  };
}
