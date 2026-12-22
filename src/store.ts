// The only mutable state: the current save. Rules live in the engine.
import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { content } from './content/load';
import { newSave, resume, step } from './engine/step';
import type { Action, Content, SaveV2 } from './engine/types';
import { loadSave, storedText, writeSave, type Store } from './save/save';

/** `stale`: the game is open in another tab and has moved on there; the player has to reload. */
export type Notice = 'corrupt' | 'newer' | 'stale' | 'write-failed' | null;

export interface GameState {
  save: SaveV2;
  notice: Notice;
  /** Set when writing could destroy a better save: the player has to reload. */
  locked: boolean;
  dispatch: (action: Action) => void;
  newGame: () => void;
  /** The browser brought this page back from its history: it counts as a new page load. */
  newPage: (at: number) => void;
}

export interface Deps {
  storage: Store;
  content: Content;
  seed: () => number;
  now: () => number;
  build: string;
  /** A different value on every call. One is drawn per page load. */
  page?: () => string;
}

const randomPage = () => `${Date.now().toString(36)}.${Math.random().toString(36).slice(2)}`;

export function createGameStore({ storage, content, seed, now, build, page = randomPage }: Deps) {
  // Kept in memory only, so a reload or a second tab cannot have the same one.
  let pageId = page();
  const fresh = () => ({ ...newSave(seed()), build });
  const loaded = loadSave(storage);
  const initial = loaded.status === 'ok' ? resume(loaded.save, content) : fresh();
  // The stored text this tab started from (after any migration or corrupt copy).
  let seen = storedText(storage);

  const store = createStore<GameState>()((set, get) => {
    const persist = (next: SaveV2) => {
      const result = writeSave(storage, { ...next, build }, seen, now());
      if (result.ok) {
        seen = result.raw;
        set({ save: result.save, notice: null });
      } else if (result.reason === 'write-failed') {
        // Play on in memory, but say so.
        set({ save: next, notice: 'write-failed' });
      } else {
        set({ notice: result.reason, locked: true });
      }
    };

    return {
      save: initial,
      notice:
        loaded.status === 'newer' || loaded.status === 'corrupt'
          ? loaded.status
          : loaded.status === 'ok' && loaded.writeFailed
            ? 'write-failed'
            : null,
      locked: loaded.status === 'newer',
      dispatch: (action) => {
        const { save, locked } = get();
        if (locked) return;
        // The id is stamped here, whatever the caller sent: a screen cannot keep a lost place.
        const stamped = action.type.startsWith('ticket/') ? { ...action, page: pageId } : action;
        const next = step(save, stamped, content);
        if (next !== save) persist(next);
      },
      newGame: () => {
        if (!get().locked) persist(fresh());
      },
      newPage: (at) => {
        pageId = page();
        get().dispatch({ type: 'ticket/tick', at });
      },
    };
  });
  // A new page load: a place in the queue is lost, and time kept running. Record both at once.
  store.getState().dispatch({ type: 'ticket/tick', at: now() });
  return store;
}

function browserStorage(): Store {
  try {
    return window.localStorage;
  } catch {
    // Blocked storage: every write fails and the warning shows.
    return {
      getItem: () => null,
      setItem: () => {
        throw new Error('storage blocked');
      },
    };
  }
}

let game: ReturnType<typeof createGameStore> | undefined;

export function gameStore() {
  game ??= createGameStore({
    storage: browserStorage(),
    content,
    seed: () => Math.floor(Math.random() * 0x100000000),
    now: () => Date.now(),
    build: import.meta.env.VITE_BUILD || 'dev',
  });
  return game;
}

export const useGame = <T>(select: (state: GameState) => T): T => useStore(gameStore(), select);
