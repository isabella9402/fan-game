import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { content } from '../src/content/load';
import { newSave, resume, step } from '../src/engine/step';
import { freeSeats } from '../src/engine/ticket';
import type { SaveV1 } from '../src/engine/types';
import { BACKUP_KEY, CORRUPT_KEY, loadSave, SAVE_KEY, writeSave, type Migrations, type Store } from '../src/save/save';
import { createGameStore } from '../src/store';
import { memoryStore, playUntil } from './helpers';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/saves/${name}.json`, import.meta.url), 'utf8');

const fakeV0: Migrations = {
  0: ({ coins, ...old }) => ({ ...old, v: 1, money: coins, ticket: 'pending', rush: null, queue: [] }),
};

const gameOn = (store: Store, start = 2000) => {
  let clock = start;
  return createGameStore({ storage: store, content, seed: () => 1, now: () => ++clock, build: 'test' });
};

describe('old saves load and continue one week', () => {
  it.each(['v1-start', 'v1-midweek', 'v1-rush'])('%s', (name) => {
    const { store } = memoryStore({ [SAVE_KEY]: fixture(name) });
    const result = loadSave(store);
    expect(result.status).toBe('ok');
    let save = resume((result as { save: SaveV1 }).save, content);
    const week = save.at.week;
    // The rush fixture was saved while typing: it comes back exactly there.
    if (name === 'v1-rush') {
      expect(save.rush).toMatchObject({ stage: 'code', group: 'front' });
      save = step(save, { type: 'ticket/enter', at: save.rush!.mapAt + 1000, code: save.rush!.code! }, content);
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

  it('does not let a tab opened before the first save overwrite progress or a miss', () => {
    const { store, data } = memoryStore();
    const first = gameOn(store);
    const second = gameOn(store, 9000);
    first.getState().dispatch({ type: 'continue' });
    const theirs = data[SAVE_KEY];
    second.getState().dispatch({ type: 'continue' });
    second.getState().newGame();
    expect(second.getState()).toMatchObject({ notice: 'stale', locked: true });
    expect(data[SAVE_KEY]).toBe(theirs);

    const miss = memoryStore({ [SAVE_KEY]: fixture('v1-rush') });
    const stale = gameOn(miss.store);
    gameOn(miss.store).getState().dispatch({ type: 'ticket/fakeLose' });
    const lost = miss.data[SAVE_KEY];
    stale.getState().dispatch({ type: 'ticket/fakeLose' });
    stale.getState().newGame();
    expect(stale.getState().notice).toBe('stale');
    expect(miss.data[SAVE_KEY]).toBe(lost);
  });

  it('applies the same rule after a broken save', () => {
    const { store, data } = memoryStore({ [SAVE_KEY]: '{ not json' });
    const first = gameOn(store);
    const second = gameOn(store, 9000);
    first.getState().dispatch({ type: 'continue' });
    const theirs = data[SAVE_KEY];
    second.getState().dispatch({ type: 'continue' });
    expect(second.getState().notice).toBe('stale');
    expect(data[SAVE_KEY]).toBe(theirs);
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
    expect(game.getState().save.rush).toMatchObject({ stage: 'code', group: 'front' });
  });
});

describe('leaving during the seat map', () => {
  /** A game saved at time `start` with the middle group's map just opened (7 seats, 2 a second). */
  function onMap(bond = 3) {
    const base = JSON.parse(fixture('v1-rush')) as SaveV1;
    const rush = { ...base.rush!, stage: 'queue' as const, group: 'middle' as const, close: bond >= 6, code: null, seat: null };
    const { store, data } = memoryStore({ [SAVE_KEY]: JSON.stringify({ ...base, rush }) });
    const start = 1_000_000;
    gameOn(store, start).getState().dispatch({ type: 'ticket/openMap', at: start });
    const saved = () => JSON.parse(data[SAVE_KEY]!) as SaveV1;
    return { store, start, saved, map: saved().rush! };
  }

  it('resumes the same map 3 seconds later with those seats gone', () => {
    const { store, start, map } = onMap();
    const back = gameOn(store, start + 1500).getState();
    expect(back.save.rush).toEqual(map);
    expect(freeSeats(back.save.rush!, start + 1500)).toEqual(map.seats.slice(3));
    // Three seconds away: six of the seven seats are gone.
    expect(freeSeats(gameOn(store, start + 3000).getState().save.rush!, start + 3000)).toEqual(map.seats.slice(6));
    expect(gameOn(store, start + 4000).getState().save.ticket).toBe('lost');
  });

  it('loses a picked seat that went while the player was away', () => {
    const { store, start, map } = onMap();
    gameOn(store, start).getState().dispatch({ type: 'ticket/pick', at: start + 100, seat: map.seats[0]! });
    expect(gameOn(store, start + 1000).getState().save.rush).toMatchObject({ stage: 'map', misses: 1 });
  });

  it('keeps a recorded miss after another reload', () => {
    const { store, start, saved } = onMap();
    gameOn(store, start + 4000);
    expect(saved()).toMatchObject({ ticket: 'lost', rush: { stage: 'lost' } });
    // Even a clock set back does not bring the map back.
    const again = gameOn(store, 0).getState();
    again.dispatch({ type: 'ticket/openMap', at: 0 });
    expect(again.save.ticket).toBe('lost');
    expect(saved().rush!.stage).toBe('lost');
  });

  it('spends the friend tab on a map lost while away, only once', () => {
    const { store, start, saved } = onMap(6);
    expect(gameOn(store, start + 60_000).getState().save.rush).toMatchObject({ stage: 'queue', tabUsed: true });
    gameOn(store, start + 60_000).getState().dispatch({ type: 'ticket/openMap', at: start + 70_000 });
    gameOn(store, start + 200_000);
    expect(saved().ticket).toBe('lost');
  });

  it('keeps a finished result across a reload', () => {
    const { store, start, saved } = onMap();
    const { dispatch } = gameOn(store, start).getState();
    dispatch({ type: 'ticket/pick', at: start, seat: saved().rush!.seats.at(-1)! });
    dispatch({ type: 'ticket/enter', at: start, code: saved().rush!.code! });
    expect(gameOn(store, start + 60_000).getState().save).toMatchObject({ ticket: 'won', rush: { stage: 'won' } });
  });
});
