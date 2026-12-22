import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import * as B from '../src/engine/balance';
import { canPlan, currentChat, currentEvent, feed, newSave, pathOf, step, unreadPosts } from '../src/engine/step';
import { ACTION_IDS, type Action, type Chat, type Content, type GameEvent, type When } from '../src/engine/types';
import { atWeek, EMPTY, playUntil, run, t, winRush } from './helpers';

const next: Action = { type: 'continue' };
const planning = () => step(newSave(1), next, EMPTY);
const plan = (...ids: (typeof ACTION_IDS)[number][]): Action[] => ids.map((id) => ({ type: 'plan', id }));

const event = (id: string, weeks: [number, number], extra: Partial<GameEvent> = {}): GameEvent => ({
  id,
  weeks,
  fixed: true,
  tone: 'plain',
  source: 'test',
  steps: [{ id: 's1', text: t(id) }],
  ...extra,
});
const chat = (id: string, week: number, room: Chat['room'], when?: When): Chat => ({
  id,
  week,
  room,
  when,
  messages: [{ from: 'jo', text: t(id) }],
});

/** Ids of the events and chats played while going from `save` to the next week or the end. */
function played(content: Content, week: number, options?: Parameters<typeof playUntil>[3]) {
  const order: string[] = [];
  let rushAt = -1;
  playUntil(
    atWeek(week, content, options),
    content,
    (s) => {
      if (s.at.phase === 'milestone' && s.rush && rushAt < 0) rushAt = order.length;
      if ((s.at.phase === 'live' || s.at.phase === 'chat') && s.at.ref && !order.includes(s.at.ref)) {
        order.push(s.at.ref);
      }
      return s.at.week !== week || s.at.ref === 'end';
    },
    options,
  );
  if (rushAt >= 0) order.splice(rushAt, 0, 'RUSH');
  return order;
}

describe('week loop', () => {
  it('starts with 90 coins plus the first allowance', () => {
    expect(newSave(1)).toMatchObject({ energy: 10, money: 100, bond: { c: 3 }, at: { week: 1, phase: 'news' } });
  });

  it('applies the three slots and then recovers for the next week', () => {
    const week1 = run(planning(), EMPTY, ...plan('work', 'work', 'msg'), { type: 'confirmPlan' });
    expect(week1).toMatchObject({ energy: 4, money: 140, bond: { c: 4 }, at: { phase: 'recap' } });
    expect(step(week1, next, EMPTY)).toMatchObject({ energy: 7, money: 150, plan: [], at: { week: 2, phase: 'news' } });
  });

  it('needs three filled slots and returns the same object for an illegal action', () => {
    const two = run(planning(), EMPTY, ...plan('rest', 'rest'));
    expect(step(two, { type: 'confirmPlan' }, EMPTY)).toBe(two);
    expect(run(two, EMPTY, ...plan('rest', 'rest')).plan).toHaveLength(3);
  });

  it('allows one message a week', () => {
    expect(canPlan(run(planning(), EMPTY, ...plan('msg')), 'msg')).toBe(false);
  });

  it('locks shifts at 2 energy or less, counting the slots already filled', () => {
    const tired = { ...planning(), energy: B.LOW_ENERGY };
    expect(canPlan(tired, 'work')).toBe(false);
    expect(canPlan({ ...tired, energy: 3 }, 'work')).toBe(true);
    expect(canPlan(run({ ...planning(), energy: 5 }, EMPTY, ...plan('work')), 'work')).toBe(false);
  });

  it('drops a shift that is no longer legal after removing a rest', () => {
    const s = run({ ...planning(), energy: 2 }, EMPTY, ...plan('rest', 'work'));
    expect(step(s, { type: 'unplan', slot: 0 }, EMPTY).plan).toEqual([]);
  });

  it('never lets energy or money leave their bounds', () => {
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...ACTION_IDS), { maxLength: 8 }), fc.integer({ min: 0, max: 10 }), (ids, energy) => {
        const s = run({ ...planning(), energy }, EMPTY, ...plan(...ids), { type: 'confirmPlan' });
        expect(s.energy).toBeGreaterThanOrEqual(0);
        expect(s.energy).toBeLessThanOrEqual(B.ENERGY_MAX);
        expect(s.money).toBeGreaterThanOrEqual(100);
      }),
    );
  });

  it('remembers practice for the sale', () => {
    const s = atWeek(B.SALE_WEEK, EMPTY, { plan: ['practice', 'rest', 'rest'] });
    const rush = playUntil(s, EMPTY, (x) => x.rush !== null).rush!;
    expect(rush).toMatchObject({ round: 'first', practiced: true });
  });
});

describe('story', () => {
  const content: Content = {
    events: [
      event('fixed', [1, 1], {
        steps: [
          { id: 's1', text: t('a') },
          {
            id: 's2',
            choices: [
              { id: 'a', text: t('a'), effect: { money: -500 } },
              { id: 'b', text: t('b'), effect: { 'bond.c': 2, energy: -1 }, reply: t('ok') },
            ],
          },
        ],
      }),
      event('shift', [1, 1], { when: { did: 'work' } }),
    ],
    posts: [],
    chats: [],
  };
  const live = (...ids: (typeof ACTION_IDS)[number][]) =>
    run(step(newSave(1), next, content), content, ...plan(...ids), { type: 'confirmPlan' });

  it('plays fixed events whenever their condition holds', () => {
    expect(live('rest', 'rest', 'rest').at.ref).toBe('fixed');
    expect(live('work', 'rest', 'rest').queue[0]).toBe('shift');
  });

  it('waits for a choice, applies it once, then moves on', () => {
    const asked = step(live('rest', 'rest', 'rest'), next, content);
    expect(step(asked, next, content)).toBe(asked);
    expect(step(asked, { type: 'choose', choice: 'a' }, content)).toBe(asked); // cannot afford
    const picked = step(asked, { type: 'choose', choice: 'b' }, content);
    expect(picked).toMatchObject({ bond: { c: 5 }, energy: 9, choices: { 'fixed.s2': 'b' } });
    expect(currentEvent(picked, content)?.picked).toBe('b');
    expect(step(picked, { type: 'choose', choice: 'b' }, content)).toBe(picked);
    expect(step(picked, next, content)).toMatchObject({ seen: ['fixed'], at: { phase: 'recap' } });
  });

  it('shows posts that depend on the plan after planning', () => {
    const posts: Content = {
      ...EMPTY,
      posts: [{ id: 'p', week: 1, account: '@a', kind: 'fan', text: t('x'), when: { did: 'browse' } }],
    };
    const before = step(newSave(1), next, posts);
    expect(unreadPosts(before, posts)).toEqual([]);
    const after = run(before, posts, ...plan('browse', 'rest', 'rest'), { type: 'confirmPlan' });
    expect(unreadPosts(after, posts).map((p) => p.id)).toEqual(['p']);
    expect(feed(step(after, next, posts), posts).map((p) => p.id)).toEqual(['p']);
  });
});

describe('side stories', () => {
  const side = (id: string, when?: When) => event(id, [1, 7], { fixed: false, when });
  const content: Content = {
    ...EMPTY,
    events: [
      event('fixed', [1, 1]),
      side('any'),
      side('on.browse', { did: 'browse' }),
      side('on.work', { did: 'work' }),
      side('on.rest', { did: 'rest' }),
    ],
  };
  const drawn = (seed: number, ...ids: (typeof ACTION_IDS)[number][]) => {
    const s = run(step(newSave(seed), next, content), content, ...plan(...ids), { type: 'confirmPlan' });
    expect(s.at.ref).toBe('fixed');
    return s.queue;
  };

  it.each(['browse', 'work', 'rest'] as const)('draws the story unlocked by %s, on top of the fixed one', (id) => {
    expect(drawn(1, id, 'practice', 'practice')).toEqual([`on.${id}`]);
  });

  it('draws exactly one a week, and only one the plan allows', () => {
    fc.assert(
      fc.property(fc.nat(), (seed) => {
        const queue = drawn(seed, 'browse', 'work', 'practice');
        expect(queue).toHaveLength(1);
        expect(['on.browse', 'on.work']).toContain(queue[0]);
      }),
    );
  });

  it('falls back to a story with no condition', () => {
    expect(drawn(1, 'practice', 'practice', 'practice')).toEqual(['any']);
  });
});

// What the writer's content relies on.
describe('chats around the ticket rush', () => {
  const content: Content = {
    events: [
      event('e.won5', [5, 5], { when: { ticket: 'won' } }),
      event('e.lost5', [5, 5], { when: { ticket: 'lost' } }),
      event('e.lost6', [6, 6], { when: { ticket: 'lost' } }),
      event('e.won6', [6, 6], { when: { ticket: 'won' } }),
      event('e.concert', [7, 7], { when: { path: 'concert' } }),
      event('e.home', [7, 7], { when: { path: 'home' } }),
    ],
    posts: [],
    chats: [
      chat('dm.msg', 2, 'dm.c', { did: 'msg' }),
      chat('group2', 2, 'group'),
      chat('pending', 5, 'group', { ticket: 'pending' }),
      chat('dm.lost', 5, 'dm.c', { ticket: 'lost' }),
      chat('c.won6', 6, 'group', { ticket: 'won' }),
      chat('c.lost6', 6, 'group', { ticket: 'lost' }),
      chat('dm.home', 7, 'dm.c', { path: 'home' }),
      chat('both', 7, 'group'),
    ],
  };

  it('shows a dm with no "did" condition even without msg', () => {
    expect(played(content, 5)).toEqual(['pending', 'RUSH', 'e.lost5', 'dm.lost']);
    expect(played(content, 7)).toEqual(['both', 'dm.home', 'e.home']);
  });

  it('swaps the group chat for the private one only when msg was scheduled', () => {
    expect(played(content, 2)).toEqual(['group2']);
    expect(played(content, 2, { plan: ['msg', 'rest', 'rest'] })).toEqual(['dm.msg']);
  });

  it('shows the "lost" story before the returns round', () => {
    expect(played(content, 6)).toEqual(['e.lost6', 'c.lost6', 'RUSH']);
  });

  it('shows the "won" story after a returns-round win', () => {
    let s = atWeek(6, content, { plan: ['work', 'work', 'rest'] });
    s = playUntil(s, content, (x) => x.rush !== null, { plan: ['rest', 'rest', 'rest'] });
    s = step(winRush(s, content), next, content);
    expect(s.at.ref).toBe('e.won6');
    expect(step(s, next, content).at.ref).toBe('c.won6');
  });

  it('shows the "won" story to a week-5 winner, with no second rush', () => {
    const options = { plan: ['work', 'work', 'rest'] as const, win: true };
    expect(played(content, 5, { ...options, plan: [...options.plan] })).toEqual(['pending', 'RUSH', 'e.won5']);
    expect(played(content, 6, { ...options, plan: [...options.plan] })).toEqual(['e.won6', 'c.won6']);
    expect(played(content, 7, { ...options, plan: [...options.plan] })).toEqual(['both', 'e.concert']);
  });

  it('has no path until concert week, then settles it from the ticket', () => {
    expect(pathOf({ ...atWeek(6, content), ticket: 'won' })).toBeNull();
    expect(pathOf(atWeek(7, content))).toBe('home');
    expect(pathOf(atWeek(7, content, { plan: ['work', 'work', 'rest'], win: true }))).toBe('concert');
  });
});

describe('ticket money and ending', () => {
  const toRush = (ids: ('work' | 'rest')[]) =>
    playUntil(newSave(1), EMPTY, (s) => s.rush !== null, { plan: ids });

  it('charges ticket and travel only on a win', () => {
    const s = toRush(['work', 'work', 'rest']);
    const won = winRush(s, EMPTY);
    expect(won).toMatchObject({ ticket: 'won', money: s.money - 170 });
    expect(step(s, { type: 'ticket/fakeLose' }, EMPTY)).toMatchObject({ ticket: 'lost', money: s.money });
  });

  it('gives a friend-seat win nothing to pay and still no ticket', () => {
    const s = { ...toRush(['rest', 'rest', 'rest']), money: 100 };
    let x = run(s, EMPTY, { type: 'ticket/proxy' }, { type: 'ticket/press', at: 0, zeroAt: 0 }, { type: 'ticket/openMap', at: 0 });
    x = step(x, { type: 'ticket/pick', at: 0, seat: x.rush!.seats.at(-1)! }, EMPTY);
    x = step(x, { type: 'ticket/enter', at: 0, code: x.rush!.code! }, EMPTY);
    expect(x).toMatchObject({ ticket: 'lost', money: 100, rush: { stage: 'won', proxy: true } });
  });

  it('ends after week 7 with nothing left to do', () => {
    const end = playUntil(newSave(1), EMPTY, (s) => s.at.ref === 'end');
    expect(end.at).toMatchObject({ week: 7, phase: 'milestone' });
    expect(step(end, next, EMPTY)).toBe(end);
    expect(currentChat(end, EMPTY)).toBeNull();
  });
});
