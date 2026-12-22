// Hand-written save layer (tech.md "Save format"). The one rule: never destroy stored data.
import { ACTION_IDS, type SaveV1 } from '../engine/types';

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'fangame.proto';
export const BACKUP_KEY = `${SAVE_KEY}.backup`;
export const CORRUPT_KEY = `${SAVE_KEY}.corrupt`;

export type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** migrations[n] turns a version n save into version n + 1. */
export type Migrations = Record<number, (old: Record<string, unknown>) => Record<string, unknown>>;
export const MIGRATIONS: Migrations = {};

export type LoadResult =
  | { status: 'empty' }
  | { status: 'ok'; save: SaveV1; migratedFrom?: number; writeFailed?: boolean }
  | { status: 'newer'; version: number }
  | { status: 'corrupt'; preserved: boolean; backup: SaveV1 | null };

export type WriteResult =
  | { ok: true; save: SaveV1; raw: string }
  | { ok: false; reason: 'write-failed' | 'newer' | 'stale' };

type Obj = Record<string, unknown>;

const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown) => typeof x === 'string';
const isStrList = (x: unknown) => Array.isArray(x) && x.every(isStr);
const isNumMap = (x: unknown) => isObj(x) && Object.values(x).every(isNum);

function isRush(x: unknown): boolean {
  return (
    isObj(x) &&
    ['first', 'returns'].includes(x.round as string) &&
    ['choose', 'countdown', 'queue', 'map', 'code', 'won', 'lost'].includes(x.stage as string) &&
    Array.isArray(x.seats) &&
    x.seats.every(isNum) &&
    [x.mapAt, x.perSec, x.misses].every(isNum) &&
    [x.proxy, x.practiced, x.close, x.tabUsed].every((b) => typeof b === 'boolean')
  );
}

export function isSaveV1(x: unknown): x is SaveV1 {
  if (!isObj(x) || x.v !== 1 || !isObj(x.at) || !isObj(x.player)) return false;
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

function migrate(data: Obj, migrations: Migrations): SaveV1 | null {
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
  return isSaveV1(current) ? current : null;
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
export function writeSave(store: Store, save: SaveV1, seen: string | null, now: number): WriteResult {
  const raw = read(store, SAVE_KEY);
  if (raw !== null) {
    const old = parse(raw);
    if (old && (old.v as number) > SAVE_VERSION) return { ok: false, reason: 'newer' };
    if (raw !== seen) return { ok: false, reason: 'stale' };
    if (!old || (old.v === SAVE_VERSION && !isSaveV1(old))) {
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
