// Hand-written save layer (tech.md "Save format"). The one rule: never destroy stored data.
import { BOND_CLOSE } from '../engine/balance';
import { startRush, tripCost } from '../engine/ticket';
import { ACTION_IDS, type SaveV2 } from '../engine/types';

export const SAVE_VERSION = 2;
export const SAVE_KEY = 'fangame.proto';
export const BACKUP_KEY = `${SAVE_KEY}.backup`;
export const CORRUPT_KEY = `${SAVE_KEY}.corrupt`;

export type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** migrations[n] turns a version n save into version n + 1. */
export type Migrations = Record<number, (old: Record<string, unknown>) => Record<string, unknown>>;

// Version 1 kept the old rush; its place in LostReason terms, as the old 'rush.why' flag numbered it.
const V1_LOST = ['late-press', 'seats-gone', 'faked'] as const;

/** v1 → v2: the rush changed shape. A rush cut off half way starts again at "sit down". */
function toV2(old: Obj): Obj {
  const rush = old.rush as Obj | null | undefined;
  if (!rush) return { ...old, v: 2 };
  const flags = { ...(old.flags as Record<string, number>) };
  const bond = (old.bond as Record<string, number>).c ?? 0;
  const fresh = startRush(rush.round as 'first' | 'returns', rush.practiced === true, bond);
  const close = bond >= BOND_CLOSE;
  const proxy = rush.proxy === true || (old.money as number) < tripCost('normal', close);
  const over = rush.stage === 'won' || rush.stage === 'lost';
  // A finished one stays finished, so the week carries on from its result.
  const next = over
    ? {
        ...fresh,
        proxy: rush.proxy === true,
        stage: rush.stage,
        lost: rush.stage === 'lost' ? (V1_LOST[flags['rush.why'] ?? -1] ?? null) : null,
        section: rush.stage === 'won' ? (flags['ticket.near'] === 1 ? 'A' : 'B') : null,
        seat: rush.stage === 'won' ? 0 : null,
      }
    : { ...fresh, proxy };
  delete flags['rush.offset'];
  delete flags['rush.why'];
  return { ...old, v: 2, flags, rush: next };
}

export const MIGRATIONS: Migrations = { 1: toV2 };

export type LoadResult =
  | { status: 'empty' }
  | { status: 'ok'; save: SaveV2; migratedFrom?: number; writeFailed?: boolean }
  | { status: 'newer'; version: number }
  | { status: 'corrupt'; preserved: boolean; backup: SaveV2 | null };

export type WriteResult =
  | { ok: true; save: SaveV2; raw: string }
  | { ok: false; reason: 'write-failed' | 'newer' | 'stale' };

type Obj = Record<string, unknown>;

const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown) => typeof x === 'string';
const isStrList = (x: unknown) => Array.isArray(x) && x.every(isStr);
const isNumMap = (x: unknown) => isObj(x) && Object.values(x).every(isNum);

const STAGES = ['sit', 'prep', 'queue', 'captcha', 'map', 'night', 'pay', 'jo-offer', 'won', 'lost'];
const RUSH_NUMBERS = (
  'seed openAt earlyMs earlyCount refreshUntil pressAt joinAt number entryAt solvedAt codeTries snapAt ' +
  'misses captchaMs firstTapMs tabAt payUntil verifyUntil cooldownUntil seenTickets slowByMs'
).split(' ');
const RUSH_BOOLEANS = 'proxy practiced close relaxed loggedIn savedCard clockOpen notOpen reloaded tabUsed onTab agreed'.split(' ');
const isSection = (x: unknown) => ['A', 'B', 'C'].includes(x as string);

function isRush(x: unknown): boolean {
  return (
    isObj(x) &&
    ['first', 'returns'].includes(x.round as string) &&
    STAGES.includes(x.stage as string) &&
    isStr(x.page) &&
    RUSH_NUMBERS.every((key) => isNum(x[key])) &&
    RUSH_BOOLEANS.every((key) => typeof x[key] === 'boolean') &&
    (x.method === null || x.method === 'card' || x.method === 'bank') &&
    (x.section === null || isSection(x.section)) &&
    (x.seat === null || isNum(x.seat)) &&
    Array.isArray(x.views) &&
    x.views.every((v) => isObj(v) && isNum(v.at) && isSection(v.section)) &&
    [x.notice, x.lost, x.firstLost].every((t) => t === null || isStr(t))
  );
}

export function isSave(x: unknown): x is SaveV2 {
  if (!isObj(x) || x.v !== SAVE_VERSION || !isObj(x.at) || !isObj(x.player)) return false;
  const at = x.at;
  return (
    ['kpop', 'bl'].includes(x.route as string) &&
    [x.savedAt, x.energy, x.money, x.rng, at.year, at.chapter, at.week].every(isNum) &&
    ['news', 'plan', 'live', 'chat', 'recap', 'milestone'].includes(at.phase as string) &&
    [x.build, x.player.name, x.player.look].every(isStr) &&
    (x.bias === null || isStr(x.bias)) &&
    isNumMap(x.bond) &&
    isNumMap(x.flags) &&
    isNumMap(x.cards) &&
    isObj(x.choices) &&
    isObj(x.games) &&
    [x.seen, x.memories, x.terms, x.queue].every(isStrList) &&
    Array.isArray(x.plan) &&
    x.plan.every((id) => (ACTION_IDS as readonly unknown[]).includes(id)) &&
    ['pending', 'won', 'lost'].includes(x.ticket as string) &&
    (x.rush === null || isRush(x.rush))
  );
}

function read(store: Store, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function put(store: Store, key: string, value: string): boolean {
  try {
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function parse(raw: string): Obj | null {
  try {
    const data: unknown = JSON.parse(raw);
    return isObj(data) && isNum(data.v) ? data : null;
  } catch {
    return null;
  }
}

function migrate(data: Obj, migrations: Migrations): SaveV2 | null {
  let current = data;
  try {
    while ((current.v as number) < SAVE_VERSION) {
      const from = current.v as number;
      const next = migrations[from]?.(current);
      if (!next || next.v !== from + 1) return null;
      current = next;
    }
  } catch {
    return null;
  }
  return isSave(current) ? current : null;
}

export function loadSave(store: Store, migrations: Migrations = MIGRATIONS): LoadResult {
  const raw = read(store, SAVE_KEY);
  if (raw === null) return { status: 'empty' };
  const data = parse(raw);
  if (data && (data.v as number) > SAVE_VERSION) return { status: 'newer', version: data.v as number };
  const save = data && migrate(data, migrations);
  if (!data || !save) {
    const backup = parse(read(store, BACKUP_KEY) ?? '');
    return {
      status: 'corrupt',
      preserved: put(store, CORRUPT_KEY, raw),
      backup: backup ? migrate(backup, migrations) : null,
    };
  }
  if (data.v === SAVE_VERSION) return { status: 'ok', save };
  // Keep the old version before anything is written over it.
  const stored = put(store, BACKUP_KEY, raw) && put(store, SAVE_KEY, JSON.stringify(save));
  return { status: 'ok', save, migratedFrom: data.v as number, writeFailed: !stored };
}

/** What is stored right now, as text. The baseline for the next write. */
export const storedText = (store: Store) => read(store, SAVE_KEY);

/**
 * `seen` is the stored text this tab last read or wrote (null: there was none). Anything else in
 * storage is another tab's progress and is never overwritten.
 */
export function writeSave(store: Store, save: SaveV2, seen: string | null, now: number): WriteResult {
  const raw = read(store, SAVE_KEY);
  if (raw !== null) {
    const old = parse(raw);
    if (old && (old.v as number) > SAVE_VERSION) return { ok: false, reason: 'newer' };
    if (raw !== seen) return { ok: false, reason: 'stale' };
    if (!old || (old.v === SAVE_VERSION && !isSave(old))) {
      // Unreadable: overwrite only once a copy is safe.
      if (!put(store, CORRUPT_KEY, raw)) return { ok: false, reason: 'write-failed' };
    } else if ((old.v as number) < SAVE_VERSION && !put(store, BACKUP_KEY, raw)) {
      return { ok: false, reason: 'write-failed' };
    }
  }
  const stamped = { ...save, savedAt: now };
  const text = JSON.stringify(stamped);
  if (!put(store, SAVE_KEY, text)) return { ok: false, reason: 'write-failed' };
  return { ok: true, save: stamped, raw: text };
}
