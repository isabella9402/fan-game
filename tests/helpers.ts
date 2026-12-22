import { canPlan, legalActions, newSave, step } from '../src/engine/step';
import type { Action, ActionId, Content, SaveV1 } from '../src/engine/types';
import type { Store } from '../src/save/save';

export const t = (en: string) => ({ en, ko: '' });

export const run = (save: SaveV1, content: Content, ...actions: Action[]) =>
  actions.reduce((s, a) => step(s, a, content), save);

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
      s = win ? winRush(s, content) : step(s, { type: 'ticket/fakeLose' }, content);
    } else {
      const next = legalActions(s, content).find((a) => a.type === 'continue' || a.type === 'choose');
      if (!next) break;
      s = step(s, next, content);
    }
  }
  return s;
}

/** Perfect timing all the way. Needs enough money. */
export function winRush(save: SaveV1, content: Content): SaveV1 {
  let s = run(save, content, { type: 'ticket/choose', tier: 'normal' }, { type: 'ticket/press', at: 0, zeroAt: 0 });
  s = step(s, { type: 'ticket/openMap', at: 0 }, content);
  s = step(s, { type: 'ticket/pick', at: 0, seat: s.rush!.seats.at(-1)! }, content);
  return step(s, { type: 'ticket/enter', at: 0, code: s.rush!.code! }, content);
}

export const atWeek = (week: number, content: Content, options?: Parameters<typeof playUntil>[3]) =>
  playUntil(newSave(1), content, (s) => s.at.week === week, options);
