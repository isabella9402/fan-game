import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { content } from '../src/content/load';
import { newSave, resume, step } from '../src/engine/step';
import type { SaveV1 } from '../src/engine/types';
import { BACKUP_KEY, CORRUPT_KEY, loadSave, SAVE_KEY, writeSave, type Migrations, type Store } from '../src/save/save';
import { createGameStore } from '../src/store';
import { memoryStore, playUntil } from './helpers';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/saves/${name}.json`, import.meta.url), 'utf8');

const fakeV0: Migrations = {
  0: ({ coins, ...old }) => ({ ...old, v: 1, money: coins, ticket: 'pending', rush: null, queue: [] }),
};

const gameOn = (store: Store) => {
  let clock = 2000;
  return createGameStore({ storage: store, content, seed: () => 1, now: () => ++clock, build: 'test' });
};

describe('old saves load and continue one week', () => {
  it.each(['v1-start', 'v1-midweek', 'v1-rush'])('%s', (name) => {
    const { store } = memoryStore({ [SAVE_KEY]: fixture(name) });
    const result = loadSave(store);
    expect(result.status).toBe('ok');
    let save = resume((result as { save: SaveV1 }).save, content);
    const week = save.at.week;
    // The rush fixture was saved while typing: it comes back in the queue with its group.
    if (name === 'v1-rush') {
      expect(save.rush).toMatchObject({ stage: 'queue', group: 'front' });
      save = step(save, { type: 'ticket/openMap', at: 0 }, content);
      save = step(save, { type: 'ticket/pick', at: 0, seat: save.rush!.seats.at(-1)! }, content);
      save = step(save, { type: 'ticket/enter', at: 0, code: save.rush!.code! }, content);
      expect(save.ticket).toBe('won');
    }
    expect(playUntil(save, content, (s) => s.at.week === week + 1).at.week).toBe(week + 1);
  });
});

describe('save layer', () => {
  it('migrates a fake v0 and backs it up first', () => {
    const raw = fixture('v0-fake');
    const { store, data } = memoryStore({ [SAVE_KEY]: raw });
    const result = loadSave(store, fakeV0);
    expect(result).toMatchObject({ status: 'ok', migratedFrom: 0, save: { v: 1, money: 130 } });
    expect(data[BACKUP_KEY]).toBe(raw);
    expect(JSON.parse(data[SAVE_KEY]!).v).toBe(1);
  });

  it('keeps the old version in place when the backup cannot be written', () => {
    const raw = fixture('v0-fake');
    const data: Record<string, string> = { [SAVE_KEY]: raw };
    const store: Store = {
      getItem: (k) => data[k] ?? null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(loadSave(store, fakeV0)).toMatchObject({ status: 'ok', writeFailed: true });
    expect(data[SAVE_KEY]).toBe(raw);
  });

  it('refuses a v99 save and writes nothing', () => {
    const raw = JSON.stringify({ ...JSON.parse(fixture('v1-start')), v: 99 });
    const { store, data } = memoryStore({ [SAVE_KEY]: raw });
    expect(loadSave(store)).toEqual({ status: 'newer', version: 99 });
    expect(writeSave(store, newSave(1), null, 1)).toEqual({ ok: false, reason: 'newer' });
    const game = gameOn(store);
    expect(game.getState()).toMatchObject({ notice: 'newer', locked: true });
    game.getState().dispatch({ type: 'continue' });
    game.getState().newGame();
    expect(data).toEqual({ [SAVE_KEY]: raw });
  });

  it.each(['{ not json', '{"v":1}', 'null'])('keeps and reports a broken save: %s', (raw) => {
    const { store, data } = memoryStore({ [SAVE_KEY]: raw, [BACKUP_KEY]: fixture('v1-start') });
    expect(loadSave(store)).toMatchObject({ status: 'corrupt', preserved: true, backup: { v: 1 } });
    expect(data[CORRUPT_KEY]).toBe(raw);
    const game = gameOn(store);
    expect(game.getState().notice).toBe('corrupt');
    game.getState().dispatch({ type: 'continue' });
    expect(data[CORRUPT_KEY]).toBe(raw);
  });

  it('autosaves after every step and resumes where it was', () => {
    const { store, data } = memoryStore();
    const game = gameOn(store);
    game.getState().dispatch({ type: 'continue' });
    expect(JSON.parse(data[SAVE_KEY]!)).toMatchObject({ at: { phase: 'plan' }, build: 'test' });
    expect(gameOn(store).getState().save).toEqual(game.getState().save);
  });

  it('warns when writing fails and lets the player go on', () => {
    const game = gameOn({
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    });
    game.getState().dispatch({ type: 'continue' });
    expect(game.getState()).toMatchObject({ notice: 'write-failed', locked: false, save: { at: { phase: 'plan' } } });
  });

  it('stops writing when another tab has saved since', () => {
    const { store, data } = memoryStore();
    const old = gameOn(store);
    old.getState().dispatch({ type: 'continue' });
    const other = createGameStore({ storage: store, content, seed: () => 2, now: () => 9000, build: 'test' });
    other.getState().dispatch({ type: 'plan', id: 'rest' });
    const theirs = data[SAVE_KEY];
    old.getState().dispatch({ type: 'plan', id: 'work' });
    expect(old.getState()).toMatchObject({ notice: 'stale', locked: true });
    expect(data[SAVE_KEY]).toBe(theirs);
  });

  it('cannot re-roll the queue group by reloading', () => {
    const { store } = memoryStore({ [SAVE_KEY]: fixture('v1-rush') });
    const game = gameOn(store);
    game.getState().dispatch({ type: 'ticket/press', at: 0, zeroAt: 90000 });
    expect(game.getState().save.rush).toMatchObject({ stage: 'queue', group: 'front' });
  });

  it('never overwrites a broken save it could not copy', () => {
    const data: Record<string, string> = { [SAVE_KEY]: '{"v":1,"savedAt":1}' };
    const store: Store = {
      getItem: (k) => data[k] ?? null,
      setItem: (k, v) => {
        if (k === CORRUPT_KEY) throw new Error('quota');
        data[k] = v;
      },
    };
    gameOn(store).getState().dispatch({ type: 'continue' });
    expect(data[SAVE_KEY]).toBe('{"v":1,"savedAt":1}');
  });

  it('keeps a finished result across a reload', () => {
    const { store } = memoryStore({ [SAVE_KEY]: fixture('v1-rush') });
    const { dispatch } = gameOn(store).getState();
    const rush = () => gameOn(store).getState().save.rush!;
    dispatch({ type: 'ticket/openMap', at: 0 });
    dispatch({ type: 'ticket/pick', at: 0, seat: JSON.parse(store.getItem(SAVE_KEY)!).rush.seats.at(-1) });
    dispatch({ type: 'ticket/enter', at: 0, code: JSON.parse(store.getItem(SAVE_KEY)!).rush.code });
    expect(rush().stage).toBe('won');
    expect(gameOn(store).getState().save.ticket).toBe('won');
  });
});
