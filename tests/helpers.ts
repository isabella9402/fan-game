import { canPlan, legalActions, newSave, step } from '../src/engine/step';
import * as T from '../src/engine/ticket';
import type { Action, ActionId, Content, SaveV1, Section } from '../src/engine/types';
import type { Store } from '../src/save/save';

export const t = (en: string) => ({ en, ko: '' });

export const run = (save: SaveV1, content: Content, ...actions: Action[]) =>
  actions.reduce((s, a) => step(s, a, content), save);

/** A rush without the time it last saw: equal means the tap or tick changed nothing. */
export const still = <X extends { seenAt: number }>({ seenAt: _seenAt, ...rest }: X) => rest;

export const EMPTY: Content = { events: [], posts: [], chats: [] };

export function memoryStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  const store: Store = {
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
  return { store, data };
}

/** Takes the obvious action until `done`; in the rush it fakes a miss unless `win` is set. */
export function playUntil(
  save: SaveV1,
  content: Content,
  done: (s: SaveV1) => boolean,
  { plan = ['rest', 'rest', 'rest'] as ActionId[], win = false } = {},
): SaveV1 {
  let s = save;
  for (let i = 0; i < 2000 && !done(s); i++) {
    if (s.at.phase === 'plan') {
      // A locked action (a second practice, a shift when tired) becomes a rest.
      for (const id of plan) s = step(s, { type: 'plan', id: canPlan(s, id) ? id : 'rest' }, content);
      s = step(s, { type: 'confirmPlan' }, content);
    } else if (s.at.phase === 'milestone' && s.rush && s.rush.stage !== 'won' && s.rush.stage !== 'lost') {
      s = win ? winRush(s, content) : step(s, { type: 'ticket/fakeLose', at: 0 }, content);
    } else {
      const next = legalActions(s, content).find((a) => a.type === 'continue' || a.type === 'choose');
      if (!next) break;
      s = step(s, next, content);
    }
  }
  return s;
}

/** Sits down and gets to the section list (sale) or the night screen, pressing exactly on time. */
export function toRoom(save: SaveV1, content: Content, at = 1000): SaveV1 {
  let s = step(save, { type: 'ticket/sit', at }, content);
  if (s.rush!.stage === 'prep') {
    const open = s.rush!.openAt;
    s = run(s, content,
      { type: 'ticket/login', at },
      { type: 'ticket/method', at, method: 'card' },
      { type: 'ticket/book', at: open },
    );
    s = step(s, { type: 'ticket/tick', at: s.rush!.entryAt }, content);
  }
  const entry = s.rush!.round === 'first' ? s.rush!.entryAt : at;
  return step(s, { type: 'ticket/captcha', at: entry + 100, text: T.securityCode(s.rush!).code }, content);
}

/** Buys a seat of `section` with perfect timing: on the sale map, or the first night seat there. */
export function winRush(save: SaveV1, content: Content, section: Section = 'B'): SaveV1 {
  let s = toRoom(save, content);
  let at = s.rush!.solvedAt;
  if (s.rush!.round === 'first') {
    s = step(s, { type: 'ticket/section', at, section }, content);
    s = step(s, { type: 'ticket/pick', at, seat: T.freeCells(s.rush!, section, at)[0]! }, content);
  } else {
    // The night's seats are random: move one into `section` by trying seeds.
    let ticket = T.nightTickets(s.rush!).find((x) => x.section === section);
    for (let seed = 1; !ticket; seed++) {
      s = { ...s, rush: { ...s.rush!, seed } };
      ticket = T.nightTickets(s.rush!).find((x) => x.section === section);
    }
    at = Math.ceil(ticket.from);
    s = step(s, { type: 'ticket/section', at: at - 1000, section }, content);
    at += 1;
    s = step(s, { type: 'ticket/refresh', at: Math.max(at, s.rush!.cooldownUntil) }, content);
    at = s.rush!.snapAt;
    s = step(s, { type: 'ticket/pick', at, seat: ticket.cell }, content);
  }
  return run(s, content, { type: 'ticket/method', at, method: 'card' }, { type: 'ticket/agree', at }, { type: 'ticket/pay', at },
    // A card that was not saved needs its 4 s check.
    { type: 'ticket/tick', at: at + 5000 });
}

export const atWeek = (week: number, content: Content, options?: Parameters<typeof playUntil>[3]) =>
  playUntil(newSave(1), content, (s) => s.at.week === week, options);
