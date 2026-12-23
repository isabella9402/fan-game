// The state of the pixel-world game: its own save, under its own key. The old prototype's
// `fangame.proto` (src/save/save.ts) is never read or written by it.
import type { CardId, ItemId, MemberId } from './content';

export const WORLD_SAVE_KEY = 'fangame.world';
export const WORLD_SAVE_VERSION = 1;

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface WorldSave {
  v: typeof WORLD_SAVE_VERSION;
  route: 'kpop' | 'bl';
  savedAt: number;
  /** Id of the build that wrote it. */
  build: string;
  /** Empty name until the player types one. */
  player: { name: string; look: string };
  bias: MemberId | null;
  /** What the albums and the preorder card hold, decided once, when the bias is chosen. */
  draw: { album: MemberId; pob: MemberId } | null;
  stage: { id: string; phase: 'play' | 'challenge' | 'clear' };
  done: Record<string, { result: 'won' | 'missed' | 'none'; side: string[] }>;
  quests: Record<string, { step: string; count?: number; done?: true }>;
  at: { area: string; x: number; y: number; dir: Dir };
  scene: { id: string; line: string } | null;
  challenge: { kind: 'swap'; data: Record<string, unknown> } | null;
  items: Partial<Record<Exclude<ItemId, CardId>, number>>;
  cards: Partial<Record<CardId, number>>;
  money: number;
  bond: { jo: number; tess: number; leti: number };
  flags: Record<string, number>;
  choices: Record<string, string>;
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
    scene: null,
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
    rng: seed,
  };
}
