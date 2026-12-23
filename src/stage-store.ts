// The only mutable state of the pixel-world game: its save. Rules live in engine/stage.ts.
import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { STAGE3 } from './content/stage';
import type { WorldSave } from './engine/model';
import { newStageSave, resumeStage, stageStep, type Game, type StageAction } from './engine/stage';
import type { Store } from './save/save';
import { loadWorld, storedWorld, writeWorld } from './save/world';

/** `stale`: the game is open in another tab and has moved on there; the player has to reload. */
export type StageNotice = 'corrupt' | 'newer' | 'stale' | 'write-failed' | null;

export interface StageState {
  save: WorldSave;
  notice: StageNotice;
  /** Set when writing could destroy a better save: the player has to reload. */
  locked: boolean;
  dispatch: (action: StageAction) => void;
  /** Play the stage again from the start. */
  restart: () => void;
}

export interface StageDeps {
  storage: Store;
  game: Game;
  seed: () => number;
  now: () => number;
  build: string;
}

export function createStageStore({ storage, game, seed, now, build }: StageDeps) {
  const fresh = () => newStageSave(game, { seed: seed(), build, now: now() });
  const loaded = loadWorld(storage);
  const initial = loaded.status === 'ok' ? resumeStage(loaded.save, game) : fresh();
  // The stored text this tab started from.
  let seen = storedWorld(storage);

  const store = createStore<StageState>()((set, get) => {
    // Written first, then shown: nothing on screen is ahead of what is stored.
    const persist = (next: WorldSave) => {
      const result = writeWorld(storage, { ...next, build }, seen, now());
      if (result.ok) {
        seen = result.raw;
        set({ save: result.save, notice: null });
      } else if (result.reason === 'write-failed') {
        // Play on in memory, but say so.
        set({ save: next, notice: 'write-failed' });
      } else set({ notice: result.reason, locked: true });
    };
    return {
      save: initial,
      notice: loaded.status === 'newer' || loaded.status === 'corrupt' ? loaded.status : null,
      locked: loaded.status === 'newer',
      dispatch: (action) => {
        const { save, locked } = get();
        if (locked) return;
        const next = stageStep(save, action, game);
        if (next !== save) persist(next);
      },
      restart: () => {
        if (!get().locked) persist(fresh());
      },
    };
  });
  // A new game, or a save mended on the way in, is stored at once.
  const { save, locked } = store.getState();
  if (!locked && (loaded.status !== 'ok' || initial !== loaded.save)) {
    const result = writeWorld(storage, save, seen, now());
    if (result.ok) {
      seen = result.raw;
      store.setState({ save: result.save });
    } else if (result.reason === 'write-failed') store.setState({ notice: 'write-failed' });
  }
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

let shared: ReturnType<typeof createStageStore> | undefined;

export function stageStore() {
  shared ??= createStageStore({
    storage: browserStorage(),
    game: STAGE3,
    seed: () => Math.floor(Math.random() * 0x100000000),
    now: () => Date.now(),
    build: import.meta.env.VITE_BUILD || 'dev',
  });
  return shared;
}

export const useStage = <T>(select: (state: StageState) => T): T => useStore(stageStore(), select);
