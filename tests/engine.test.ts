import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import * as B from '../src/engine/balance';
import {
  canPlan,
  confirmReason,
  currentChat,
  currentEvent,
  feed,
  lockReason,
  newSave,
  nothingToBuy,
  pathOf,
  rushReport,
  step,
  unreadPosts,
} from '../src/engine/step';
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
    expect(step(week1, next, EMPTY)).toMatchObject({ energy: 5, money: 150, plan: [], at: { week: 2, phase: 'news' } });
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

  it('says why a card is greyed out', () => {
    const s = planning();
    expect(lockReason(s, 'work')).toBeNull();
    expect(lockReason({ ...s, energy: 2 }, 'work')).toBe('too-tired');
    expect(lockReason(run(s, EMPTY, ...plan('msg')), 'msg')).toBe('once-a-week');
    expect(lockReason(run(s, EMPTY, ...plan('rest', 'rest', 'rest')), 'rest')).toBe('week-full');
    expect(lockReason(newSave(1), 'rest')).toBe('not-planning');
    expect(confirmReason(s)).toBe('week-not-full');
    expect(confirmReason(newSave(1))).toBe('not-planning');
  });

  it('removes only the tapped slot and refuses a plan that no longer works', () => {
    const s = run({ ...planning(), energy: 2 }, EMPTY, ...plan('rest', 'work', 'content'));
    const without = step(s, { type: 'unplan', slot: 0 }, EMPTY);
    expect(without.plan).toEqual(['work', 'content']);
    const full = step(without, { type: 'plan', id: 'rest' }, EMPTY);
    expect(confirmReason(full)).toBe('plan-too-tiring');
    expect(step(full, { type: 'confirmPlan' }, EMPTY)).toBe(full);
  });

  it('allows practice once, in a week and for the whole game', () => {
    const once = run(planning(), EMPTY, ...plan('practice'));
    expect(lockReason(once, 'practice')).toBe('already-practiced');
    const later = atWeek(3, EMPTY, { plan: ['practice', 'rest', 'rest'] });
    expect(lockReason(step(later, next, EMPTY), 'practice')).toBe('already-practiced');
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
    expect(drawn(1, id, 'msg', 'practice')).toEqual([`on.${id}`]);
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
    expect(drawn(1, 'msg', 'practice', 'content')).toEqual(['any']);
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

  it('settles the path only when the returns round can no longer change it', () => {
    expect(pathOf({ ...atWeek(5, content), ticket: 'won' })).toBeNull();
    expect(pathOf(atWeek(6, content))).toBeNull();
    expect(pathOf(atWeek(6, content, { plan: ['work', 'work', 'rest'], win: true }))).toBe('concert');
    expect(pathOf(atWeek(7, content))).toBe('home');
  });
});

describe('week 6 after the second miss', () => {
  const content: Content = {
    ...EMPTY,
    chats: [chat('group.lost', 6, 'group', { ticket: 'lost' }), chat('dm.home', 6, 'dm.c', { path: 'home' })],
  };

  it('plays the "home" message after the lost returns round, not before', () => {
    expect(played(content, 6)).toEqual(['group.lost', 'RUSH', 'dm.home']);
  });
});

describe('messaging the friend, weeks 1 to 6', () => {
  const weeks = [1, 2, 3, 4, 5, 6];
  const content: Content = {
    ...EMPTY,
    chats: weeks.flatMap((w) => [chat(`group${w}`, w, 'group'), chat(`dm${w}`, w, 'dm.c', { did: 'msg' })]),
  };
  const msg = { plan: ['msg', 'rest', 'rest'] as ('msg' | 'rest')[] };

  it.each(weeks)('week %i: private chat with msg, group chat without, also around the rush', (week) => {
    const rush = week >= 5 ? ['RUSH'] : [];
    // A replaced group chat must not come back after the ticket rush.
    expect(played(content, week, msg)).toEqual([`dm${week}`, ...rush]);
    expect(played(content, week)).toEqual([`group${week}`, ...rush]);
  });
});

describe('ticket tier', () => {
  const content: Content = {
    ...EMPTY,
    events: [
      event('near', [7, 7], { when: { path: 'concert', tier: 'near' } }),
      event('normal', [7, 7], { when: { path: 'concert', tier: 'normal' } }),
    ],
  };

  it.each(['near', 'normal'] as const)('plays only the %s concert variant', (tier) => {
    let s = playUntil(newSave(1), content, (x) => x.rush !== null, { plan: ['work', 'work', 'rest'] });
    s = run({ ...s, money: 500 }, content, { type: 'ticket/choose', tier }, { type: 'ticket/press', at: 0, zeroAt: 0 }, { type: 'ticket/openMap', at: 0 });
    s = step(s, { type: 'ticket/pick', at: 0, seat: s.rush!.seats.at(-1)! }, content);
    s = step(s, { type: 'ticket/enter', at: 0, code: s.rush!.code! }, content);
    const end = playUntil(s, content, (x) => x.at.ref === 'end');
    expect(end.seen).toEqual([tier]);
  });

  it('shows no tier variant without a ticket', () => {
    expect(playUntil(newSave(1), content, (x) => x.at.ref === 'end').seen).toEqual([]);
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

  it('wins the friend seat once: no second hunt, and no rush while still short', () => {
    let s = { ...toRush(['rest', 'rest', 'rest']), money: 100 };
    s = run(s, EMPTY, { type: 'ticket/proxy' }, { type: 'ticket/press', at: 0, zeroAt: 0 }, { type: 'ticket/openMap', at: 0 });
    s = step(s, { type: 'ticket/pick', at: 0, seat: s.rush!.seats.at(-1)! }, EMPTY);
    s = step(s, { type: 'ticket/enter', at: 0, code: s.rush!.code! }, EMPTY);
    const short = playUntil(s, EMPTY, (x) => x.at.week === 6 && x.at.phase === 'recap');
    expect(short).toMatchObject({ rush: null, ticket: 'lost', money: 110 });
    expect(nothingToBuy(short)).toBe(true);
    expect(pathOf(short)).toBe('home');
    expect(nothingToBuy(step(short, next, EMPTY))).toBe(false);

    // With enough money by then the round is for your own seat, never the friend's again.
    const rich = playUntil({ ...s, money: 500 }, EMPTY, (x) => x.at.week === 6 && x.rush !== null);
    expect(rich.rush).toMatchObject({ round: 'returns', stage: 'choose' });
    const broke = { ...rich, money: 0 };
    expect(step(broke, { type: 'ticket/proxy' }, EMPTY)).toBe(broke);
  });

  it('keeps what is needed to explain a result', () => {
    const s = toRush(['work', 'work', 'rest']);
    const queued = run(s, EMPTY, { type: 'ticket/choose', tier: 'normal' }, { type: 'ticket/press', at: 3000, zeroAt: 5000 });
    expect(rushReport(queued)).toEqual({
      group: 'back',
      offsetMs: -2000,
      windows: { front: 400, middle: 1200 },
      seatsAtStart: 0,
      lossPerSec: 2,
      reason: null,
    });
    const soldOut = step(queued, { type: 'ticket/openMap', at: 0 }, EMPTY);
    expect(soldOut.ticket).toBe('lost');
    expect(rushReport(soldOut)?.reason).toBe('sold-out-before-turn');
    expect(rushReport(step(queued, { type: 'ticket/fakeLose' }, EMPTY))?.reason).toBe('faked');

    const map = run(s, EMPTY, { type: 'ticket/choose', tier: 'normal' }, { type: 'ticket/press', at: 0, zeroAt: 0 }, { type: 'ticket/openMap', at: 0, relaxed: true });
    const gone = step(map, { type: 'ticket/tick', at: 60_000 }, EMPTY);
    expect(rushReport(gone)).toMatchObject({ reason: 'seats-gone', seatsAtStart: 11, lossPerSec: 1 });
    // The next round starts clean.
    const again = playUntil(step(gone, next, EMPTY), EMPTY, (x) => x.at.week === 6 && x.rush !== null);
    expect(rushReport(again)).toMatchObject({ offsetMs: null, reason: null, group: null, seatsAtStart: 4 });
  });

  it('ends after week 7 with nothing left to do', () => {
    const end = playUntil(newSave(1), EMPTY, (s) => s.at.ref === 'end');
    expect(end.at).toMatchObject({ week: 7, phase: 'milestone' });
    expect(step(end, next, EMPTY)).toBe(end);
    expect(currentChat(end, EMPTY)).toBeNull();
  });
});
