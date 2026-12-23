import { describe, expect, it } from 'vitest';
import { WORLD_SAVE_KEY } from '../src/engine/model';
import { stageStep } from '../src/engine/stage';
import { SAVE_KEY } from '../src/save/save';
import { loadWorld, WORLD_CORRUPT_KEY, writeWorld } from '../src/save/world';
import { createStageStore } from '../src/stage-store';
import { fresh, game } from './stage-bot';

function memory(start: Record<string, string> = {}, full = false) {
  const data = new Map(Object.entries(start));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (full) throw new Error('full');
      data.set(key, value);
    },
  };
}

const open = (storage: ReturnType<typeof memory>) =>
  createStageStore({ storage, game, seed: () => 4, now: () => 100, build: 'b2' });

describe('the save of the new game', () => {
  it('starts one, stores it at once, and leaves the old prototype save alone', () => {
    const storage = memory({ [SAVE_KEY]: '{"v":3,"kept":true}' });
    const store = open(storage);
    expect(store.getState().notice).toBeNull();
    expect(loadWorld(storage)).toEqual({ status: 'ok', save: store.getState().save });
    store.getState().dispatch({ type: 'next' });
    store.getState().restart();
    expect(storage.data.get(SAVE_KEY)).toBe('{"v":3,"kept":true}');
  });

  it('stores each action before anyone is told of it, and picks up where it was', () => {
    const storage = memory();
    const store = open(storage);
    const stored: string[] = [];
    store.subscribe(() => stored.push(storage.data.get(WORLD_SAVE_KEY)!));
    store.getState().dispatch({ type: 'next' });
    expect(JSON.parse(stored[0]!)).toEqual(store.getState().save);
    expect(store.getState().save.queue[0]).toEqual({ t: 'name' });
    expect(open(storage).getState().save).toEqual(store.getState().save);
  });

  it('writes nothing for an action that is not allowed', () => {
    const storage = memory();
    const store = open(storage);
    const before = storage.data.get(WORLD_SAVE_KEY);
    store.getState().dispatch({ type: 'clear/close' });
    expect(storage.data.get(WORLD_SAVE_KEY)).toBe(before);
  });

  it('refuses a save from a newer version and never writes over it', () => {
    const newer = JSON.stringify({ v: 2, anything: 1 });
    const storage = memory({ [WORLD_SAVE_KEY]: newer });
    const store = open(storage);
    expect([store.getState().notice, store.getState().locked]).toEqual(['newer', true]);
    store.getState().dispatch({ type: 'next' });
    store.getState().restart();
    expect(storage.data.get(WORLD_SAVE_KEY)).toBe(newer);
  });

  it.each(['{', '[]', '{"v":1}', JSON.stringify({ ...fresh(1), queue: [{ t: 'nonsense' }] })])(
    'sets a broken save aside and starts again: %s',
    (raw) => {
      const storage = memory({ [WORLD_SAVE_KEY]: raw });
      const store = open(storage);
      expect([store.getState().notice, store.getState().locked]).toEqual(['corrupt', false]);
      expect(storage.data.get(WORLD_CORRUPT_KEY)).toBe(raw);
      expect(loadWorld(storage).status).toBe('ok');
    },
  );

  it('does not write over another tab that moved on', () => {
    const storage = memory();
    const first = open(storage);
    const second = open(storage);
    first.getState().dispatch({ type: 'next' });
    const theirs = storage.data.get(WORLD_SAVE_KEY);
    second.getState().dispatch({ type: 'next' });
    expect([second.getState().notice, second.getState().locked]).toEqual(['stale', true]);
    expect(storage.data.get(WORLD_SAVE_KEY)).toBe(theirs);
  });

  it('plays on in memory when storage is full, and says so', () => {
    const store = open(memory({}, true));
    expect(store.getState().notice).toBe('write-failed');
    const before = store.getState().save;
    store.getState().dispatch({ type: 'next' });
    expect(store.getState().save).toEqual({ ...stageStep(before, { type: 'next' }, game), build: 'b2' });
    expect(store.getState().notice).toBe('write-failed');
  });

  it('keeps the unreadable text when it cannot be copied aside', () => {
    const storage = memory({ [WORLD_SAVE_KEY]: '{' }, true);
    expect(loadWorld(storage)).toEqual({ status: 'corrupt', preserved: false });
    expect(writeWorld(storage, fresh(1), '{', 0)).toEqual({ ok: false, reason: 'write-failed' });
  });
});
