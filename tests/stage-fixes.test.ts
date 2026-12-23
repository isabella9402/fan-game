// Regressions from the stage 3 review. Where a scene matters, a fixture stands in for the writer's.
import { describe, expect, it } from 'vitest';
import type { CardId, Pack, Scene } from '../src/engine/content';
import type { WorldSave } from '../src/engine/model';
import { gameOf, keptIn, postVisible, resumeStage, stageStep, type StageAction } from '../src/engine/stage';
import { feedOf, guideOf, screenOf } from '../src/engine/stage-view';
import { isWorldSave } from '../src/save/world';
import { fresh, game, play, stageId, type Plan } from './stage-bot';

const line = (id: string, when?: Record<string, string>) => ({ id, who: 'tess' as const, text: { en: id, ko: '응' }, when });
const scene = (id: string, lines: Scene['lines']): Scene => ({ id, tone: 'plain', source: 'test', lines });
const TALK = ['tess.talk', 'keeper.talk', 'swap.leave'];

/** The real stage with these scenes in place of the talk ones. */
function fixture(change: (pack: Pack) => void = () => {}) {
  const pack = structuredClone(game.pack);
  pack.scenes = [
    ...pack.scenes.filter((s) => !TALK.includes(s.id)),
    ...['tess.talk', 'keeper.talk'].map((id) =>
      scene(id, [line('swapping', { 'quest.q6': 'active' }), line('won', { result: 'won' }), line('missed', { result: 'missed' })]),
    ),
    scene('swap.leave', [line('stay')]),
  ];
  change(pack);
  return gameOf(pack, Object.values(game.areas));
}
const talking = fixture();

/** The first save of a run that shows this kind of screen. */
function first(kind: string, plan: Plan = { bias: 'raon', swap: 'win', job: false }, seed = 5) {
  let found: WorldSave | undefined;
  play(fresh(seed), { ...plan, after: (s) => ((screenOf(s, game).kind === kind ? (found ??= s) : null), s) });
  return found!;
}
const run = (save: WorldSave, actions: StageAction[], with_ = talking) => actions.reduce((s, a) => stageStep(s, a, with_), save);
const said = (save: WorldSave) => (save.queue[0]?.t === 'scene' ? `${save.queue[0].id} ${save.queue[0].line}` : save.queue[0]?.t);

describe('Tess and the keeper answer', () => {
  const swapping = first('swap');

  it.each(['tess', 'keeper'])('%s during the swap, which stays as it was', (who) => {
    const asked = run(swapping, [{ type: 'use', target: who }]);
    // The keeper has his side job to offer before he chats.
    expect(said(asked)).toBe(who === 'tess' ? 'tess.talk swapping' : 'job.ask 1');
    let after = asked;
    while (after.queue[0]?.t === 'scene') {
      const screen = screenOf(after, talking);
      after = run(after, [screen.kind === 'dialogue' && screen.choices ? { type: 'choose', choice: 'no' } : { type: 'next' }]);
    }
    expect([after.queue, after.challenge, after.cards]).toEqual([swapping.queue, swapping.challenge, swapping.cards]);
  });

  it.each(['won', 'missed'] as const)('after a swap %s, and after STAGE CLEAR', (result) => {
    let done: WorldSave | undefined;
    const { save } = play(fresh(5), {
      bias: 'raon',
      swap: result === 'won' ? 'win' : 'stop',
      job: false,
      after: (s) => ((s.quests[`${stageId}.q6`]?.done && !s.queue.length ? (done ??= s) : null), s),
    });
    expect(said(run(done!, [{ type: 'use', target: 'tess' }]))).toBe(`tess.talk ${result}`);
    // After the clear she walks back to the shop.
    const back = run(save, [{ type: 'exit', to: 'town.street' }]);
    const shop = run({ ...back, queue: [] }, [{ type: 'exit', to: 'town.shop' }]);
    expect(said(run(shop, [{ type: 'use', target: 'tess' }]))).toBe(`tess.talk ${result}`);
    expect(said(run({ ...shop, quests: { ...shop.quests, [`${stageId}.side`]: { step: 'shelve', done: true } } }, [{ type: 'use', target: 'keeper' }]))).toBe(`keeper.talk ${result}`);
  });

  it('with nothing, and nothing breaks, when no line holds', () => {
    const quiet = fixture((pack) => {
      pack.scenes.find((s) => s.id === 'tess.talk')!.lines = [line('won', { result: 'won' })];
    });
    expect(stageStep(swapping, { type: 'use', target: 'tess' }, quiet)).toBe(swapping);
  });
});

describe('the door during the swap', () => {
  const swapping = first('swap');

  it('stays shut, and Tess says why', () => {
    expect(keptIn(swapping, talking)).toBe(true);
    const tried = run(swapping, [{ type: 'exit', to: 'town.street' }]);
    expect([said(tried), tried.at, tried.challenge]).toEqual(['swap.leave stay', swapping.at, swapping.challenge]);
    expect(run(tried, [{ type: 'next' }]).queue).toEqual(swapping.queue);
  });

  it('stays shut without the scene too', () => {
    const silent = fixture((pack) => delete pack.stage.challenge.leave);
    expect(stageStep(swapping, { type: 'exit', to: 'town.street' }, silent)).toBe(swapping);
  });

  it('lets someone who is already outside, from an older build, come back', () => {
    const outside: WorldSave = { ...swapping, at: { area: 'town.street', x: 33, y: 25, dir: 'down' } };
    expect(keptIn(outside, talking)).toBe(false);
    expect(run(outside, [{ type: 'exit', to: 'town.shop' }]).at.area).toBe('town.shop');
  });

  it('opens once the swap is over', () => {
    let after = run(swapping, [{ type: 'swap/stop' }]);
    while (after.queue[0]?.t === 'scene') after = run(after, [{ type: 'next' }]);
    expect(keptIn(after, talking)).toBe(false);
    expect(run(after, [{ type: 'exit', to: 'town.street' }]).at.area).toBe('town.street');
  });
});

describe('the side job during the swap', () => {
  const swapping = first('swap');

  it('is finished when it was taken before, and the swap is untouched', () => {
    const taken: WorldSave = { ...swapping, quests: { ...swapping.quests, [`${stageId}.side`]: { step: 'shelve' } } };
    expect(guideOf(taken, game)).toMatchObject({ here: ['shop.shelf'], door: null });
    let after = run(taken, [{ type: 'use', target: 'shop.shelf' }], game);
    expect(after.money).toBe(taken.money + 40);
    expect(said(after)).toBe('job.done 1');
    while (after.queue[0]?.t === 'scene') after = run(after, [{ type: 'next' }], game);
    expect([after.queue, after.challenge, after.quests[`${stageId}.side`]]).toEqual([swapping.queue, swapping.challenge, { step: 'shelve', done: true }]);
  });
});

describe('a save from the build with the old trap', () => {
  it('loads as it is and still trades', () => {
    const swapping = first('swap', { bias: 'raon', swap: 'win', job: false }, 3);
    const old = structuredClone(swapping);
    expect(old.challenge!.target).toBe('card.raon.std');
    // The old trap: a card she holds for the preorder card of her bias.
    const held = Object.keys(old.cards) as CardId[];
    const trap = old.challenge!.traders.find((t) => held.includes(t.want) && !old.challenge!.traders.some((o) => o.want === t.have))!;
    trap.have = 'card.raon.pob';
    expect(isWorldSave(JSON.parse(JSON.stringify(old)))).toBe(true);
    expect(resumeStage(old, game)).toBe(old);
    const got = run(old, [{ type: 'use', target: trap.who }, { type: 'swap/trade' }, { type: 'swap/leave' }], game);
    expect([got.cards['card.raon.pob'], got.challenge!.left]).toEqual([1, 2]);
    expect(run(got, [{ type: 'swap/stop' }], game).challenge!.result).toBe('missed');
  });
});

describe('a post that appears with the result', () => {
  const ids = (save: WorldSave) => feedOf(save, game).map((p) => p.id);
  const trade = `${stageId}.p.trade`;

  it.each(['won', 'missed'] as const)('is listed above everything read or sent, and counts as unread (%s)', (result) => {
    const late = `${stageId}.p.tess.${result === 'won' ? 'won' : 'miss'}`;
    const before = first('swap');
    expect(postVisible(before, game, late)).toBe(false);
    const after = first('clear', { bias: 'raon', swap: result === 'won' ? 'win' : 'stop', job: false });
    expect(after.challenge!.result).toBe(result);
    expect([ids(after)[0], ids(after)[1], after.seen.includes(late)]).toEqual([late, trade, false]);
    // Reading it moves nothing.
    const read = run(after, [{ type: 'phone/seen', id: late }], game);
    expect(read.seen).toContain(late);
    expect(ids(read)).toEqual(ids(after));
  });

  it('comes after her own post while that one still waits to be sent', () => {
    const done = first('clear');
    const unsent: WorldSave = { ...done, seen: done.seen.filter((id) => id !== trade) };
    expect(ids(unsent).slice(0, 2)).toEqual([trade, `${stageId}.p.tess.won`]);
  });
});
