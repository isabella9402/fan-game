// The pixel-world save. Same one rule as save.ts: never destroy stored data.
import { CARD_IDS, MEMBERS, TRADERS } from '../engine/content';
import { WORLD_SAVE_KEY, WORLD_SAVE_VERSION, type WorldSave } from '../engine/model';
import type { Store } from './save';

export const WORLD_CORRUPT_KEY = `${WORLD_SAVE_KEY}.corrupt`;

export type WorldLoad =
  | { status: 'empty' }
  | { status: 'ok'; save: WorldSave }
  | { status: 'newer'; version: number }
  | { status: 'corrupt'; preserved: boolean };

export type WorldWrite = { ok: true; save: WorldSave; raw: string } | { ok: false; reason: 'write-failed' | 'newer' | 'stale' };

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown) => typeof x === 'string';
const isStrList = (x: unknown) => Array.isArray(x) && x.every(isStr);
const isNumMap = (x: unknown) => isObj(x) && Object.values(x).every(isNum);
const isMember = (x: unknown) => (MEMBERS as readonly unknown[]).includes(x);

function isTodo(x: unknown): boolean {
  if (!isObj(x)) return false;
  if (x.t === 'scene') {
    return isStr(x.id) && isStr(x.line) && (x.reply === undefined || (isObj(x.reply) && isStr(x.reply.choice) && isNum(x.reply.at)));
  }
  if (x.t === 'album') return isNum(x.flipped);
  if (x.t === 'done') return isStr(x.quest);
  return ['name', 'bias', 'swap', 'result', 'clear'].includes(x.t as string);
}

const isCard = (x: unknown) => (CARD_IDS as readonly unknown[]).includes(x);

function isSwap(x: unknown): boolean {
  if (!isObj(x) || !Array.isArray(x.traders)) return false;
  const who = x.traders.map((t) => (isObj(t) ? t.who : null));
  return (
    x.kind === 'swap' &&
    isCard(x.target) &&
    isNum(x.left) &&
    (x.at === null || who.includes(x.at)) &&
    [null, 'won', 'missed'].includes(x.result as string | null) &&
    x.traders.every(
      (t) => isObj(t) && (TRADERS as readonly unknown[]).includes(t.who) && isCard(t.have) && isCard(t.want) && typeof t.done === 'boolean',
    )
  );
}

/** What a screen reads must be there: the albums' draw, or the traders of the swap. */
function isWhole(save: Obj): boolean {
  const has = (...kinds: string[]) => (save.queue as Obj[]).some((t) => kinds.includes(t.t as string));
  if (has('album') && (save.draw === null || save.bias === null)) return false;
  return !has('swap', 'result') || (save.challenge !== null && save.bias !== null);
}

export function isWorldSave(x: unknown): x is WorldSave {
  if (!isObj(x) || x.v !== WORLD_SAVE_VERSION || !isObj(x.player) || !isObj(x.stage) || !isObj(x.at)) return false;
  const { player, stage, at, draw } = x;
  return (
    ['kpop', 'bl'].includes(x.route as string) &&
    [x.savedAt, x.money, x.rng, at.x, at.y].every(isNum) &&
    [x.build, player.name, player.look, stage.id, at.area].every(isStr) &&
    ['play', 'challenge', 'clear'].includes(stage.phase as string) &&
    ['up', 'down', 'left', 'right'].includes(at.dir as string) &&
    (x.bias === null || isMember(x.bias)) &&
    (draw === null || (isObj(draw) && isMember(draw.album) && isMember(draw.pob))) &&
    isObj(x.done) &&
    Object.values(x.done).every((d) => isObj(d) && isStr(d.result) && isStrList(d.side)) &&
    isObj(x.quests) &&
    Object.values(x.quests).every((q) => isObj(q) && isStr(q.step)) &&
    Array.isArray(x.queue) &&
    x.queue.every(isTodo) &&
    (x.challenge === null || isSwap(x.challenge)) &&
    isWhole(x) &&
    [x.items, x.cards, x.bond, x.flags].every(isNumMap) &&
    isObj(x.choices) &&
    Object.values(x.choices).every(isStr) &&
    [x.seen, x.memories, x.terms].every(isStrList)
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

export function loadWorld(store: Store): WorldLoad {
  const raw = read(store, WORLD_SAVE_KEY);
  if (raw === null) return { status: 'empty' };
  const data = parse(raw);
  if (data && (data.v as number) > WORLD_SAVE_VERSION) return { status: 'newer', version: data.v as number };
  // Version 1 is the first: anything else is broken. A later version adds its migration here.
  if (!isWorldSave(data)) return { status: 'corrupt', preserved: put(store, WORLD_CORRUPT_KEY, raw) };
  return { status: 'ok', save: data };
}

export const storedWorld = (store: Store) => read(store, WORLD_SAVE_KEY);

/** `seen` is the text this tab last read or wrote; anything else stored is another tab's progress. */
export function writeWorld(store: Store, save: WorldSave, seen: string | null, now: number): WorldWrite {
  const raw = read(store, WORLD_SAVE_KEY);
  if (raw !== null) {
    const old = parse(raw);
    if (old && (old.v as number) > WORLD_SAVE_VERSION) return { ok: false, reason: 'newer' };
    if (raw !== seen) return { ok: false, reason: 'stale' };
    // Unreadable: overwrite only once a copy is safe.
    if (!isWorldSave(old) && !put(store, WORLD_CORRUPT_KEY, raw)) return { ok: false, reason: 'write-failed' };
  }
  const stamped = { ...save, savedAt: now };
  const text = JSON.stringify(stamped);
  if (!put(store, WORLD_SAVE_KEY, text)) return { ok: false, reason: 'write-failed' };
  return { ok: true, save: stamped, raw: text };
}
