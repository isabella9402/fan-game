// Stage 3 played through, with the real files.
import { describe, expect, it } from 'vitest';
import { MEMBERS, type CardId } from '../src/engine/content';
import type { WorldSave } from '../src/engine/model';
import { mainQuest, pullOf, resumeStage, stageStep, stepOf } from '../src/engine/stage';
import { cardName, guideOf, questsOf, say, screenOf, worldKey } from '../src/engine/stage-view';
import { isWorldSave } from '../src/save/world';
import { fresh, game, play, stageId, type Plan } from './stage-bot';

const sum = (bag: Record<string, number | undefined>) => Object.values(bag).reduce<number>((a, b) => a + (b ?? 0), 0);

function finished(save: WorldSave, plan: Plan) {
  const result = plan.swap === 'win' ? 'won' : 'missed';
  expect(save.done[stageId]).toEqual({ result, side: plan.job ? [`${stageId}.side`] : [] });
  expect([save.stage.phase, save.queue, mainQuest(save, game), save.at.area]).toEqual(['play', [], undefined, 'home.room']);
  expect(save.money).toBe(game.pack.stage.coins - 5 + (plan.job ? 40 : 0));
  expect(save.items).toEqual({ album: 3, sleeves: 1, toploader: 1, sticker: 1, note: 1 });
  // Trades are one for one: three album cards and the preorder card, whatever happens.
  expect(sum(save.cards)).toBe(4);
  expect((save.cards[save.challenge!.target] ?? 0) > 0).toBe(result === 'won');
  expect(save.challenge!.left).toBeGreaterThanOrEqual(0);
}

describe('the bot clears stage 3', () => {
  it('with every bias and every draw, won and missed', () => {
    const seen = new Set<string>();
    for (const bias of MEMBERS) {
      for (let seed = 1; seed <= 40; seed++) {
        for (const swap of ['win', 'stop', 'wrong'] as const) {
          const plan: Plan = { bias, swap, job: seed % 2 === 0 };
          const { save } = play(fresh(seed), plan);
          finished(save, plan);
          seen.add(`${bias} ${save.draw!.album} ${swap}`);
          expect(save.draw!.pob).not.toBe(bias);
        }
      }
    }
    expect(seen.size).toBe(MEMBERS.length * MEMBERS.length * 3);
  }, 120_000);

  it.each([
    { bias: 'seoju', swap: 'win', job: true },
    { bias: 'raon', swap: 'wrong', job: true },
    { bias: 'yeoun', swap: 'stop', job: false },
    { bias: 'dodam', swap: 'win', job: false },
  ] as Plan[])('on foot through the real world: $bias, $swap', (plan) => {
    for (const seed of [3, 4]) {
      const { save, longest } = play(fresh(seed), { ...plan, walk: true, curious: seed === 4 });
      finished(save, plan);
      console.log(`${plan.bias} ${plan.swap}: at most ${longest} tiles walked between two finished steps`);
    }
  }, 120_000);

  it('with the side job left for the middle of the swap meet', () => {
    for (const bias of MEMBERS) {
      for (const swap of ['win', 'stop', 'wrong'] as const) {
        const plan: Plan = { bias, swap, job: true, lateJob: true };
        let inSwap = false;
        const { save } = play(fresh(3), {
          ...plan,
          after: (s) => {
            if (s.queue.some((t) => t.t === 'swap') && s.quests[`${stageId}.side`]?.done) inSwap = true;
            return s;
          },
        });
        expect(inSwap).toBe(true);
        finished(save, plan);
      }
    }
  }, 120_000);

  it('can play every scene but the ones that are only shown in a panel', () => {
    const played = new Set<string>();
    for (const bias of MEMBERS) {
      for (let seed = 1; seed <= 16; seed++) {
        const { save } = play(fresh(seed), { bias, swap: seed % 2 ? 'win' : 'stop', job: seed % 4 < 2, curious: true });
        save.seen.forEach((id) => played.add(id));
      }
    }
    // The card lines, the confirm box and the six signs are read by a panel, not played as dialogue.
    const panels = new Set([
      ...game.pack.stage.members.flatMap((m) => [m.pull, m.hit]),
      game.pack.stage.challenge.confirm,
      ...game.pack.stage.challenge.traders.map((t) => t.talk),
    ]);
    const never = game.pack.scenes.map((s) => s.id).filter((id) => !played.has(id) && !panels.has(id));
    // `sleeves.short` cannot happen: she starts with 60 coins and sleeves cost 5.
    expect(never).toEqual(['sleeves.short']);
  }, 120_000);

  it('gives the album panel the lines of the card that was pulled', () => {
    const lines = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      play(fresh(seed), {
        bias: 'raon',
        swap: 'stop',
        job: false,
        after: (save) => {
          const screen = screenOf(save, game);
          if (screen.kind === 'album') {
            const { album, pob } = save.draw!;
            const member = game.pack.stage.members.find((m) => m.id === album)!;
            const scene = album === 'raon' ? member.hit : member.pull;
            expect(screen.lines).toEqual(game.scenes.get(scene)!.lines.map((l) => (l as { text: unknown }).text));
            expect([screen.cards, screen.preorder]).toEqual([Array(3).fill(`card.${album}.std`), `card.${pob}.pob`]);
            lines.add(scene);
          }
          return save;
        },
      });
    }
    expect(lines.size).toBe(MEMBERS.length);
  }, 120_000);
});

describe('closing the game', () => {
  it.each([
    { bias: 'hwimo', swap: 'win', job: true, curious: true },
    { bias: 'raon', swap: 'wrong', job: false },
  ] as Plan[])('after any action and reopening changes nothing ($swap)', (plan) => {
    for (const seed of [2, 9, 11]) {
      const modes = new Set<string>();
      const straight = play(fresh(seed), plan);
      const reopened = play(fresh(seed), {
        ...plan,
        after: (save) => {
          const stored: unknown = JSON.parse(JSON.stringify(save));
          expect(isWorldSave(stored)).toBe(true);
          const back = resumeStage(stored as WorldSave, game);
          expect(back).toEqual(save);
          modes.add(screenOf(back, game).kind);
          return back;
        },
      });
      expect(reopened.save).toEqual(straight.save);
      expect([...modes].sort()).toEqual(['album', 'bias', 'clear', 'dialogue', 'name', 'roam', 'swap']);
    }
  }, 60_000);

  const until = (kind: string, seed = 5) => {
    let found: WorldSave | undefined;
    play(fresh(seed), { bias: 'raon', swap: 'win', job: true, after: (save) => ((screenOf(save, game).kind === kind ? (found ??= save) : null), save) });
    return found!;
  };

  it('mends a line, a scene and a place that an update took away', () => {
    const talking = until('dialogue');
    const lost = structuredClone(talking);
    Object.assign(lost.queue[0]!, { line: 'gone' });
    expect(resumeStage(lost, game).queue[0]).toMatchObject({ t: 'scene', line: '1' });

    const noScene = structuredClone(talking);
    noScene.queue.unshift({ t: 'scene', id: 'gone', line: '1' });
    expect(resumeStage(noScene, game).queue).toEqual(talking.queue);

    const inWall = structuredClone(talking);
    inWall.at = { area: 'home.room', x: 0, y: 0, dir: 'up' };
    const { at } = resumeStage(inWall, game);
    expect([at.area, at.x, at.y]).toEqual(['home.room', 1, 2]);

    const noArea = structuredClone(talking);
    noArea.at.area = 'town.gone';
    expect(resumeStage(noArea, game).at).toEqual({ area: 'home.room', x: 3, y: 4, dir: 'down' });
  });

  it('keeps the draw that was made when the albums were opened', () => {
    const open = until('album');
    expect(open.draw).not.toBeNull();
    expect(sum(open.cards)).toBe(4);
    const back = resumeStage(JSON.parse(JSON.stringify(open)) as WorldSave, game);
    expect([back.draw, back.cards, back.rng]).toEqual([open.draw, open.cards, open.rng]);
  });
});

describe('the rules', () => {
  const after = (n: (save: WorldSave) => boolean, plan: Plan = { bias: 'raon', swap: 'win', job: false }, seed = 5) => {
    let found: WorldSave | undefined;
    play(fresh(seed), { ...plan, after: (save) => ((n(save) ? (found ??= save) : null), save) });
    return found!;
  };
  const same = (save: WorldSave, action: Parameters<typeof stageStep>[1]) => expect(stageStep(save, action, game)).toBe(save);

  it('gives back the very same save for anything not allowed', () => {
    const start = fresh(1);
    same(start, { type: 'name', name: '하루' });
    same(start, { type: 'use', target: 'room.desk' });
    same(start, { type: 'exit', to: 'town.street' });
    same(start, { type: 'choose', choice: 'yes' });
    same(start, { type: 'album/flip' });
    same(start, { type: 'swap/trade' });
    same(start, { type: 'swap/stop' });
    same(start, { type: 'phone/post', id: 'kpop.y1.s3.p.trade' });
    same(start, { type: 'clear/close' });
    same(start, { type: 'at', area: 'home.room', x: 0, y: 0, dir: 'up' });
    same(start, { type: 'at', area: 'town.shop', x: 5, y: 12, dir: 'up' });
    const roaming = after((s) => screenOf(s, game).kind === 'roam');
    same(roaming, { type: 'use', target: 'keeper' });
    same(roaming, { type: 'exit', to: 'town.shop' });
  });

  it('takes a name that is trimmed, cleaned and not too long, and never an empty one', () => {
    const asked = after((s) => s.queue[0]?.t === 'name');
    same(asked, { type: 'name', name: '  \n\u200b ' });
    expect(stageStep(asked, { type: 'name', name: ' moon\nrice_and_more ' }, game).player.name).toBe('moonrice_and');
  });

  it('does not sell what the wallet cannot pay for', () => {
    const atShop = after((s) => mainQuest(s, game)?.id.endsWith('q3') === true && s.at.area === 'town.shop' && !s.queue.length);
    const poor = { ...atShop, money: 4 };
    const refused = stageStep(poor, { type: 'use', target: 'keeper' }, game);
    expect(refused.queue[0]).toMatchObject({ t: 'scene', id: 'sleeves.short' });
    expect(refused.queue).toHaveLength(1);
    expect([refused.money, refused.items.sleeves]).toEqual([4, undefined]);
  });

  it('shows the preorder wording only when the albums gave the bias', () => {
    const titles = new Set<string>();
    for (let seed = 1; titles.size < 2 && seed < 60; seed++) {
      const swapping = after((s) => screenOf(s, game).kind === 'swap', undefined, seed);
      const title = questsOf(swapping, game)[0]!.title.en;
      titles.add(`${pullOf(swapping)}: ${title}`);
    }
    expect([...titles].sort()).toEqual(['bias: Trade for the {bias} preorder card', "other: Trade up to {bias}'s album card"]);
  });

  it('names the two versions of a card apart, and fills the variables', () => {
    expect(cardName(game, 'card.yeoun.std' as CardId, 'ko')).toBe('여운');
    expect(cardName(game, 'card.yeoun.pob' as CardId, 'en')).toBe('YEOUN (Preorder card)');
    const roaming = after((s) => screenOf(s, game).kind === 'roam');
    const text = say(roaming, game, { en: '{bias}', ko: '{name:은/는} {bias:이/}네 [[bias]]' }, 'ko');
    expect(text.map((p) => p.text).join('')).toBe('하루는 라온이네 최애');
  });

  it('points the way from the bed to the shop, then at the keeper', () => {
    const roaming = after((s) => screenOf(s, game).kind === 'roam');
    expect(guideOf(roaming, game)).toMatchObject({ here: [], door: 'town.street' });
    const inShop = after((s) => s.at.area === 'town.shop' && screenOf(s, game).kind === 'roam');
    expect(stepOf(inShop, mainQuest(inShop, game)!).id).toBe('pickup');
    expect(guideOf(inShop, game)).toMatchObject({ here: ['keeper'], offers: ['keeper'], door: null });
  });

  it('builds the world again only when somebody or something in it changes', () => {
    const roaming = after((s) => screenOf(s, game).kind === 'roam');
    const moved = stageStep(roaming, { type: 'at', area: 'home.room', x: 4, y: 6, dir: 'up' }, game);
    expect(moved).not.toBe(roaming);
    expect(worldKey(moved, game)).toBe(worldKey(roaming, game));
    expect(worldKey(stageStep(roaming, { type: 'exit', to: 'town.street' }, game), game)).not.toBe(worldKey(roaming, game));
  });
});
