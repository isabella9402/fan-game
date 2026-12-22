import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { content } from '../src/content/load';
import { newSave, resume, rushReport, rushView, step } from '../src/engine/step';
import * as T from '../src/engine/ticket';
import { earlierWin, happened, tryNext } from '../src/minigames/ticket/explain';
import type { SaveV2, TicketAction } from '../src/engine/types';
import {
  BACKUP_KEY,
  CORRUPT_KEY,
  loadSave,
  MIGRATIONS,
  SAVE_KEY,
  writeSave,
  type Migrations,
  type Store,
} from '../src/save/save';
import { createGameStore } from '../src/store';
import { memoryStore, playUntil, still, winRush } from './helpers';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/saves/${name}.json`, import.meta.url), 'utf8');

const fakeV0: Migrations = {
  ...MIGRATIONS,
  0: ({ coins, ...old }) => ({ ...old, v: 1, money: coins, ticket: 'pending', rush: null, queue: [] }),
};

const gameOn = (store: Store, start = 2000) => {
  let clock = start;
  return createGameStore({ storage: store, content, seed: () => 1, now: () => ++clock, build: 'test' });
};

const load = (raw: string) => {
  const { store, data } = memoryStore({ [SAVE_KEY]: raw });
  const result = loadSave(store);
  if (result.status !== 'ok') throw new Error(result.status);
  return { ...result, store, data };
};

describe('old saves load and continue one week', () => {
  it.each(['v1-start', 'v1-midweek', 'v1-rush', 'v2-rush'])('%s', (name) => {
    let save = resume(load(fixture(name)).save, content);
    expect(save.v).toBe(3);
    const week = save.at.week;
    // Version 2 was saved on the seat map: it keeps that session, with the new fields empty.
    if (name === 'v2-rush') {
      expect(save.rush).toMatchObject({ stage: 'map', section: 'B', seenAt: 0, shiftMs: 0, tabMisses: 0 });
      save = step(save, { type: 'ticket/fakeLose', at: 0 }, content);
    }
    // The rush fixture was saved while typing: that ticket session starts again, and can be won.
    if (name === 'v1-rush') {
      expect(save.rush).toMatchObject({ stage: 'sit' });
      save = winRush(save, content);
      expect(save.ticket).toBe('won');
    }
    expect(playUntil(save, content, (s) => s.at.week === week + 1).at.week).toBe(week + 1);
  });
});

describe('version 1 to now', () => {
  const v1 = () => JSON.parse(fixture('v1-rush'));

  it('keeps everything but the old rush, and backs the old save up first', () => {
    const old = v1();
    old.flags = { ...old.flags, 'rush.offset': -20, 'rush.why': 1 };
    const raw = JSON.stringify(old);
    const { save, migratedFrom, data } = load(raw);
    expect(migratedFrom).toBe(1);
    expect(data[BACKUP_KEY]).toBe(raw);
    const { rush, v, flags, ...rest } = save;
    const { rush: _rush, v: _v, flags: oldFlags, ...oldRest } = old;
    expect(rest).toEqual(oldRest);
    const { 'rush.offset': _offset, 'rush.why': _why, ...kept } = oldFlags;
    expect(flags).toEqual(kept);
    expect(rush).toEqual({ ...T.startRush('first', true, 5) });
  });

  const finished = (stage: 'won' | 'lost', over: object = {}) => {
    const old = v1();
    const flags = stage === 'won' ? { ...old.flags, 'ticket.near': 1 } : { ...old.flags, 'rush.why': 1 };
    const rush = { ...old.rush, stage, ...over };
    return load(JSON.stringify({ ...old, flags, ticket: stage, money: 10, rush })).save;
  };

  it('keeps a finished rush finished', () => {
    for (const stage of ['won', 'lost'] as const) {
      const save = finished(stage);
      expect(save.rush).toMatchObject({ stage });
      expect(step(save, { type: 'ticket/sit', at: 1 }, content)).toBe(save);
      expect(playUntil(save, content, (s) => s.at.week === 6).at.week).toBe(6);
    }
  });

  const UNKNOWN = {
    number: null,
    pressedAfterS: null,
    joinedAfterS: null,
    phoneSkewS: null,
    crowd: null,
    captchaS: null,
    firstTapS: null,
    seatsAtEntry: null,
    night: null,
    win: null,
  };

  it('says only what is known about an old win: tier and coins', () => {
    // The room was shared when the coins were paid, whatever the bond says now.
    const report = rushReport(finished('won', { close: true }))!;
    expect(report).toMatchObject({ ...UNKNOWN, reason: null, legacy: { tier: 'near', paid: 210 } });
    expect(earlierWin(report)).toBe('A floor seat, bought in an earlier version of the game. 210 coins paid, ticket and travel.');
  });

  it('says only that an old miss was a miss', () => {
    const save = finished('lost');
    const report = rushReport(save)!;
    expect(report).toMatchObject({ ...UNKNOWN, reason: 'earlier-version', legacy: { tier: null, paid: 0 } });
    expect(rushView(save, 0)!.lost).toBe('earlier-version');
    const text = happened('earlier-version', report);
    expect(text).toContain('earlier version');
    expect(text).not.toMatch(/\d|null/);
    expect(tryNext('earlier-version', report)).toBeNull();
  });

  it('cleans up an old miss that version 2 had already carried over', () => {
    const { rush, ...save } = finished('lost');
    const { seenAt: _a, shiftMs: _b, tabMisses: _c, tabFirstTapMs: _d, ...v2 } = rush!;
    const raw = JSON.stringify({ ...save, v: 2, rush: { ...v2, lost: 'seats-gone' } });
    expect(load(raw).save.rush).toMatchObject({ stage: 'lost', lost: 'earlier-version' });
  });

  it('still plays the friend seat for someone who is short of money', () => {
    const old = v1();
    expect(load(JSON.stringify({ ...old, money: 20 })).save.rush).toMatchObject({ stage: 'sit', proxy: true });
  });

  it('reports a version 2 rush with a missing field as broken, keeping a copy', () => {
    const { save } = load(fixture('v1-rush'));
    const { seenAt: _seenAt, ...rush } = save.rush!;
    const raw = JSON.stringify({ ...save, rush });
    const { store, data } = memoryStore({ [SAVE_KEY]: raw });
    expect(loadSave(store)).toMatchObject({ status: 'corrupt', preserved: true });
    expect(data[CORRUPT_KEY]).toBe(raw);
  });
});

describe('save layer', () => {
  it('migrates a fake v0 and backs it up first', () => {
    const raw = fixture('v0-fake');
    const { store, data } = memoryStore({ [SAVE_KEY]: raw });
    const result = loadSave(store, fakeV0);
    expect(result).toMatchObject({ status: 'ok', migratedFrom: 0, save: { v: 3, money: 130 } });
    expect(data[BACKUP_KEY]).toBe(raw);
    expect(JSON.parse(data[SAVE_KEY]!).v).toBe(3);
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
    expect(loadSave(store)).toMatchObject({ status: 'corrupt', preserved: true, backup: { v: 3 } });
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
    gameOn(miss.store).getState().dispatch({ type: 'ticket/fakeLose', at: 1 });
    const lost = miss.data[SAVE_KEY];
    stale.getState().dispatch({ type: 'ticket/fakeLose', at: 1 });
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

  it('cannot re-roll anything by reloading after sitting down', () => {
    const { store } = memoryStore({ [SAVE_KEY]: fixture('v1-rush') });
    gameOn(store).getState().dispatch({ type: 'ticket/sit', at: 5000 });
    const game = gameOn(store);
    const rush = game.getState().save.rush!;
    game.getState().dispatch({ type: 'ticket/sit', at: 90_000 });
    expect(still(game.getState().save.rush!)).toEqual(still(rush));
  });
});

// docs/studio/ticketing.md, "Luật tải lại và thoát". Every `gameOn` below is a new page load.
describe('leaving during a ticket session', () => {
  const START = 1_000_000;

  function table(bond = 3) {
    const base = load(fixture('v1-rush')).save;
    const unsat = T.startRush('first', false, bond);
    const { store, data } = memoryStore({
      [SAVE_KEY]: JSON.stringify({ ...base, bond: { c: bond }, money: 500, rush: unsat }),
    });
    const saved = () => JSON.parse(data[SAVE_KEY]!) as SaveV2;
    let game = gameOn(store, START);
    const send = (action: TicketAction) => game.getState().dispatch(action);
    const rush = () => game.getState().save.rush!;
    /** Close the page and open it again at `at`. */
    const reload = (at: number) => {
      game = gameOn(store, at);
      return game;
    };
    return { store, data, saved, send, rush, reload, game: () => game };
  }

  function queued(bond = 3) {
    const t = table(bond);
    t.send({ type: 'ticket/sit', at: START });
    t.send({ type: 'ticket/login', at: START });
    t.send({ type: 'ticket/method', at: START, method: 'card' });
    t.send({ type: 'ticket/book', at: t.rush().openAt });
    return t;
  }

  function onMap(bond = 3) {
    const t = queued(bond);
    const at = t.rush().entryAt;
    t.send({ type: 'ticket/captcha', at, text: T.securityCode(t.rush()).code });
    t.send({ type: 'ticket/section', at, section: 'B' });
    return t;
  }

  it('keeps the opening time and the phone clock before the booking press', () => {
    const t = table();
    t.send({ type: 'ticket/sit', at: START });
    const before = t.rush();
    t.reload(before.openAt + 9000);
    expect(still(t.rush())).toEqual(still(before));
    expect(T.skewMs(t.rush())).toBe(T.skewMs(before));
  });

  it('keeps the place when the app is only switched', () => {
    const t = queued();
    const before = t.rush();
    t.send({ type: 'ticket/tick', at: before.entryAt - 1 });
    expect(still(t.rush())).toEqual(still(before));
    t.send({ type: 'ticket/tick', at: before.entryAt + 500 });
    expect(t.rush()).toMatchObject({ stage: 'captcha', number: before.number });
  });

  it('gives a new number, as if pressed just then, after a reload in the queue', () => {
    const t = queued();
    const before = t.rush();
    t.reload(before.openAt + 2000);
    expect(t.rush()).toMatchObject({ stage: 'queue', reloaded: true });
    expect(t.rush().number).toBe(T.queueNumber(before, t.rush().joinAt));
    expect(t.rush().number).toBeGreaterThan(before.number);
    expect(t.saved().rush).toEqual(t.rush());
  });

  it.each(['captcha', 'map'] as const)('loses the place after a reload on the %s screen', (stage) => {
    const t = stage === 'map' ? onMap() : queued();
    if (stage === 'captcha') t.send({ type: 'ticket/tick', at: t.rush().entryAt });
    expect(t.rush().stage).toBe(stage);
    t.reload(t.rush().openAt + 60_000);
    // A minute late: past 10000, so the door says sold out.
    t.send({ type: 'ticket/tick', at: t.rush().entryAt });
    expect(t.saved()).toMatchObject({ ticket: 'lost', rush: { stage: 'lost', lost: 'reloaded' } });
  });

  it('counts a page brought back from history as a new load', () => {
    const t = queued();
    const before = t.rush();
    t.game().getState().newPage(before.openAt + 2000);
    expect(t.rush()).toMatchObject({ reloaded: true });
    expect(t.rush().number).toBeGreaterThan(before.number);
  });

  it('cannot be talked into another page id', () => {
    const t = queued();
    const before = t.rush();
    t.send({ type: 'ticket/tick', at: before.openAt + 2000, page: 'forged' });
    expect(still(t.rush())).toEqual(still(before));
  });

  it('gives the place to nobody when a second tab opens', () => {
    const t = onMap();
    const first = t.game();
    const seat = T.freeCells(t.rush(), 'B', t.rush().snapAt)[0]!;
    const at = t.rush().snapAt;
    gameOn(t.store, at + 50);
    const theirs = t.data[SAVE_KEY];
    expect(t.saved().rush).toMatchObject({ stage: 'queue', reloaded: true });
    first.getState().dispatch({ type: 'ticket/pick', at: at + 100, seat });
    expect(first.getState()).toMatchObject({ notice: 'stale', locked: true });
    expect(t.data[SAVE_KEY]).toBe(theirs);
  });

  it('holds the seat through a reload at payment, but not the deadline', () => {
    const t = onMap();
    t.send({ type: 'ticket/pick', at: t.rush().snapAt, seat: T.freeCells(t.rush(), 'B', t.rush().snapAt)[0]! });
    const held = t.rush();
    t.reload(held.payUntil - 5000);
    expect(t.rush()).toMatchObject({ stage: 'pay', seat: held.seat, payUntil: held.payUntil });
    t.send({ type: 'ticket/agree', at: held.payUntil - 4000 });
    t.send({ type: 'ticket/pay', at: held.payUntil - 3000 });
    expect(t.saved()).toMatchObject({ ticket: 'won', money: 330 });
    t.reload(held.payUntil + 60_000);
    expect(t.saved()).toMatchObject({ ticket: 'won', money: 330 });
  });

  it('lets the seat go when the deadline passed while the page was closed', () => {
    const t = onMap();
    t.send({ type: 'ticket/pick', at: t.rush().snapAt, seat: T.freeCells(t.rush(), 'B', t.rush().snapAt)[0]! });
    t.reload(t.rush().payUntil + 1);
    expect(t.saved()).toMatchObject({ ticket: 'lost', money: 500, rush: { lost: 'payment-timeout' } });
  });

  it("ends Jo's tab on a reload", () => {
    const t = onMap(6);
    const at = t.rush().snapAt + 200_000;
    t.send({ type: 'ticket/tick', at });
    expect(t.rush().stage).toBe('jo-offer');
    // Her message is still there after a reload; the tab itself is not.
    t.reload(at + 1000);
    expect(t.rush().stage).toBe('jo-offer');
    t.send({ type: 'ticket/jo-tab', at: at + 2000 });
    expect(t.rush()).toMatchObject({ stage: 'map', onTab: true });
    t.reload(at + 3000);
    expect(t.saved()).toMatchObject({ ticket: 'lost', rush: { stage: 'lost', lost: 'tab-reloaded' } });
    const report = rushReport(t.saved())!;
    expect(happened('tab-reloaded', report)).toBe("The page reloaded, so Jo's tab was lost.");
  });

  it('asks for the characters again after a reload at night, on the same timetable', () => {
    const base = load(fixture('v1-rush')).save;
    const night = { ...base, at: { ...base.at, week: 6 }, ticket: 'lost' as const, rush: T.startRush('returns', false, 3) };
    const { store, data } = memoryStore({ [SAVE_KEY]: JSON.stringify(night) });
    const first = gameOn(store, START);
    first.getState().dispatch({ type: 'ticket/sit', at: START });
    const rush = first.getState().save.rush!;
    first.getState().dispatch({ type: 'ticket/captcha', at: START + 3000, text: T.securityCode(rush).code });
    gameOn(store, START + 10_000);
    const back = (JSON.parse(data[SAVE_KEY]!) as SaveV2).rush!;
    expect(back).toMatchObject({ stage: 'captcha', openAt: rush.openAt, codeTries: 1 });
    expect(T.nightTickets(back)).toEqual(T.nightTickets(rush));
    gameOn(store, START + 41_000);
    expect(JSON.parse(data[SAVE_KEY]!)).toMatchObject({ rush: { stage: 'lost' } });
  });

  // Turning the device clock back must neither buy time nor stop it.
  describe('a device clock turned back', () => {
    const BACK = 60_000;
    const view = (t: ReturnType<typeof table>, clock: number) => rushView(t.game().getState().save, clock)!;
    /** With `again`, the player also reloads after turning the clock back. */
    const turnBack = (t: ReturnType<typeof table>, clock: number, again: boolean) =>
      again ? void t.reload(clock) : t.send({ type: 'ticket/tick', at: clock });

    it.each([false, true])('does not give back a missed opening (reload %s)', (again) => {
      const t = table();
      t.send({ type: 'ticket/sit', at: START });
      t.send({ type: 'ticket/login', at: START });
      const open = t.rush().openAt;
      t.send({ type: 'ticket/tick', at: open + 5000 });
      turnBack(t, open - BACK, again);
      t.send({ type: 'ticket/book', at: open - BACK + 100 });
      expect(t.rush()).toMatchObject({ notOpen: false, earlyCount: 0, stage: 'queue' });
      expect(t.rush().joinAt).toBeGreaterThanOrEqual(open + 5000);
      expect(t.rush().number).toBeGreaterThan(10_000);
    });

    it.each([false, true])('gives no better place in the queue (reload %s)', (again) => {
      const t = queued();
      const before = t.rush();
      turnBack(t, before.joinAt - BACK, again);
      expect(t.rush().number).toBeGreaterThanOrEqual(before.number);
      expect(t.rush().joinAt).toBeGreaterThanOrEqual(before.joinAt);
      // And the queue still moves: the wait passes on the turned-back clock.
      t.send({ type: 'ticket/tick', at: before.joinAt - BACK + (t.rush().entryAt - t.rush().joinAt) + 100 });
      expect(t.rush().stage).toBe('captcha');
    });

    it('does not leave the map stuck loading, nor give seats back', () => {
      const t = onMap();
      const at = t.rush().snapAt + 1000;
      t.send({ type: 'ticket/refresh', at });
      const before = t.rush();
      const free = T.freeCells(before, 'B', before.snapAt).length;
      turnBack(t, at - BACK, false);
      expect(view(t, at - BACK + 700)).toMatchObject({ loading: false });
      expect(view(t, at - BACK + 700).grid).not.toBeNull();
      t.send({ type: 'ticket/refresh', at: at - BACK + 700 });
      t.send({ type: 'ticket/tick', at: at - BACK + 1400 });
      const after = t.rush();
      expect(after.snapAt).toBeGreaterThan(before.snapAt);
      expect(T.freeCells(after, 'B', after.snapAt).length).toBeLessThanOrEqual(free);
    });

    it('loses the place on the map as usual after a reload', () => {
      const t = onMap();
      const seen = t.rush().seenAt;
      t.reload(seen - BACK);
      expect(t.rush()).toMatchObject({ stage: 'queue', reloaded: true });
      expect(t.rush().joinAt).toBeGreaterThanOrEqual(seen);
    });

    it.each([false, true])('does not stretch the payment deadline (reload %s)', (again) => {
      const t = onMap();
      t.send({ type: 'ticket/pick', at: t.rush().snapAt, seat: T.freeCells(t.rush(), 'B', t.rush().snapAt)[0]! });
      const { payUntil } = t.rush();
      t.send({ type: 'ticket/tick', at: payUntil - 10_000 });
      const clock = payUntil - 10_000 - 600_000;
      turnBack(t, clock, again);
      expect(view(t, clock).pay!.secondsLeft).toBeLessThanOrEqual(10);
      expect(view(t, clock + 4000).pay!.secondsLeft).toBeCloseTo(6, 0);
      t.send({ type: 'ticket/tick', at: clock + 10_100 });
      expect(t.saved()).toMatchObject({ ticket: 'lost', rush: { lost: 'payment-timeout' } });
    });

    it.each([false, true])('does not replay the night (reload %s)', (again) => {
      const base = load(fixture('v1-rush')).save;
      const night = { ...base, at: { ...base.at, week: 6 }, ticket: 'lost' as const, rush: T.startRush('returns', false, 3) };
      const { store } = memoryStore({ [SAVE_KEY]: JSON.stringify(night) });
      let game = gameOn(store, START);
      const rush = () => game.getState().save.rush!;
      const send = (action: TicketAction) => game.getState().dispatch(action);
      send({ type: 'ticket/sit', at: START });
      send({ type: 'ticket/captcha', at: START + 2000, text: T.securityCode(rush()).code });
      const first = T.nightTickets(rush())[0]!;
      const watched = Math.ceil(first.to) + 100;
      send({ type: 'ticket/section', at: watched, section: first.section });
      const left = rushView(game.getState().save, watched)!.nightSecondsLeft!;
      const clock = START - BACK;
      if (again) {
        game = gameOn(store, clock);
        send({ type: 'ticket/captcha', at: clock + 500, text: T.securityCode(rush()).code });
        send({ type: 'ticket/section', at: clock + 2000, section: first.section });
      } else {
        send({ type: 'ticket/tick', at: clock });
      }
      const now = rushView(game.getState().save, clock + 2000)!;
      expect(now.nightSecondsLeft).toBeLessThanOrEqual(left);
      expect(T.freeCells(rush(), first.section, T.rushTime(rush(), clock + 2000))).not.toContain(first.cell);
      // The refresh is not locked for the rewound minute: it frees up 1.5 s later.
      send({ type: 'ticket/refresh', at: clock + 4000 });
      expect(rush().notice).toBeNull();
      send({ type: 'ticket/tick', at: clock + 50_000 });
      expect(rush().stage).toBe('lost');
    });
  });
});
