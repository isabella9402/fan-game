// What the screen and the world need, read from the save. Nothing here changes it.
import { SPRITE_OF, type CardId, type ChoiceLine, type Line, type Post, type Quest, type Step } from './content';
import type { TraderId, WorldSave } from './model';
import {
  activeQuests, affordable, castIn, choicesOf, currentLine, holds, offerOf, postVisible, pullOf, stepOf,
  thingsIn, type Game, type StageAction,
} from './stage';
import { parts, type Lang, type Part, type Text } from './text';
import type { CastData, Tile, WorldEvent } from '../world/types';

/** What `createWorld(area, cast, …)` needs for the area the player is in, at her saved place. */
export function worldOf(save: WorldSave, game: Game) {
  const data = game.areas[save.at.area]!;
  const area = { ...data, props: data.props.filter((p) => holds(save, game, p.when)) };
  const cast: CastData = {
    area: area.id,
    start: game.pack.stage.start[1],
    at: { tile: [save.at.x, save.at.y], dir: save.at.dir },
    things: thingsIn(save, game, area.id).map((t) => t.id),
    people: castIn(save, game, area.id).map((c) => ({
      id: c.who,
      sprite: SPRITE_OF[c.who] as CastData['people'][number]['sprite'],
      spot: c.spot ?? area.routes[c.route!]![0]!.spot,
      route: c.route,
      from: c.from,
      facing: c.facing ?? 'down',
      mute: true,
    })),
    crowd: game.pack.stage.crowd.filter((c) => c.area === area.id),
  };
  return { area, cast };
}

/** When this changes, build the world again; while it does not, the world carries on. */
export function worldKey(save: WorldSave, game: Game): string {
  const { area, cast } = worldOf(save, game);
  return JSON.stringify([area.id, cast.people, cast.things, area.props.map((p) => p.id)]);
}

/** The action for where the player has just arrived: use what she walked up to, or go through a door. */
export function arrival(save: WorldSave, game: Game, event: WorldEvent): StageAction | null {
  if (event.target) return { type: 'use', target: event.target };
  const door = game.areas[save.at.area]!.exits.find((e) => e.at[0] === event.tile[0] && e.at[1] === event.tile[1]);
  return door ? { type: 'exit', to: door.to } : null;
}

/** The values of `{name}` and the others, in one language. */
export function varsOf(save: WorldSave, game: Game, lang: Lang, more: Record<string, string> = {}) {
  const bias = game.pack.stage.members.find((m) => m.id === save.bias);
  const cost = activeQuests(save, game).map((q) => stepOf(save, q).cost).find((c) => c !== undefined);
  return {
    name: save.player.name,
    bias: bias?.name[lang] ?? '',
    price: String(cost ?? ''),
    n: String(save.challenge?.left ?? ''),
    ...more,
  };
}

/** A line ready to draw: variables filled in, particles chosen, glossary words marked. */
export function say(save: WorldSave, game: Game, text: Text, lang: Lang, more?: Record<string, string>): Part[] {
  return parts(text[lang], varsOf(save, game, lang, more), (term) => game.pack.terms[term]?.word[lang] ?? term);
}

/** "YEOUN", or "YEOUN (Preorder card)" for the other version. */
export function cardName(game: Game, card: CardId, lang: Lang): string {
  const [, member, version] = card.split('.');
  const name = game.pack.stage.members.find((m) => m.id === member)!.name[lang];
  return version === 'pob' ? `${name} (${game.pack.ui['ui.pob']![lang]})` : name;
}

export const speakerName = (save: WorldSave, game: Game, who: string): Text | null =>
  who === 'narr' ? null : who === 'you' ? { en: save.player.name, ko: save.player.name } : (game.pack.ui[`name.${who}`] ?? null);

const lineOf = (game: Game, scene: string, id?: string) => {
  const lines = game.scenes.get(scene)?.lines ?? [];
  return (id === undefined ? lines[0] : lines.find((l) => l.id === id)) as Line | undefined;
};

/** What is on top of the world right now. Text still carries its markup: draw it with `say`. */
export function screenOf(save: WorldSave, game: Game) {
  const head = save.queue[0];
  if (!head || head.t === 'done' || head.t === 'result') return { kind: 'roam' as const };
  const { stage } = game.pack;
  switch (head.t) {
    case 'name':
      return { kind: 'name' as const };
    case 'bias':
      return { kind: 'bias' as const, members: stage.members };
    case 'scene': {
      const line = currentLine(save, game) as Line | ChoiceLine;
      const scene = game.scenes.get(head.id)!;
      const base = { kind: 'dialogue' as const, scene: scene.id, line: line.id, tone: scene.tone };
      return 'choices' in line
        ? {
            ...base,
            who: 'you' as const,
            text: null,
            choices: choicesOf(save, game, line).map((c) => ({ id: c.id, text: c.text, enabled: affordable(save, c) })),
          }
        : { ...base, who: line.who, text: line.text, choices: null };
    }
    case 'album': {
      const { album, pob } = save.draw!;
      const member = stage.members.find((m) => m.id === album)!;
      const lines = game.scenes.get(pullOf(save) === 'bias' ? member.hit : member.pull)!.lines as Line[];
      const card: CardId = `card.${album}.std`;
      return {
        kind: 'album' as const,
        cards: [card, card, card],
        preorder: `card.${pob}.pob` as CardId,
        flipped: head.flipped,
        lines: lines.map((l) => l.text),
      };
    }
    case 'swap': {
      const swap = save.challenge!;
      const trader = swap.traders.find((t) => t.who === swap.at);
      return {
        kind: 'swap' as const,
        target: swap.target,
        left: swap.left,
        at: trader ? traderPanel(save, game, trader.who) : null,
      };
    }
    case 'clear': {
      const result = save.challenge?.result ?? 'none';
      const { won, wonPob, missed, next } = stage.clear;
      return {
        kind: 'clear' as const,
        title: stage.title,
        result,
        text: result === 'missed' ? missed : pullOf(save) === 'bias' && wonPob ? wonPob : won,
        next,
        target: save.challenge?.target ?? null,
        side: save.done[stage.id]?.side ?? [],
      };
    }
  }
}

function traderPanel(save: WorldSave, game: Game, who: TraderId) {
  const trader = save.challenge!.traders.find((t) => t.who === who)!;
  const talk = game.pack.stage.challenge.traders.find((t) => t.who === who)!.talk;
  const holding = (save.cards[trader.want] ?? 0) > 0;
  const vars = (lang: Lang) => ({
    have: cardName(game, trader.have, lang),
    want: cardName(game, trader.want, lang),
    give: cardName(game, trader.want, lang),
    get: cardName(game, trader.have, lang),
  });
  return {
    who,
    have: trader.have,
    want: trader.want,
    done: trader.done,
    canTrade: !trader.done && save.challenge!.left > 0 && holding,
    sign: lineOf(game, talk, 'sign')!.text,
    /** `bye` after the trade; else what they say to the card she could, or could not, give. */
    reply: lineOf(game, talk, trader.done ? 'bye' : holding ? 'yes' : 'no')!.text,
    confirm: lineOf(game, game.pack.stage.challenge.confirm)!.text,
    /** For `say(..., vars.en)`. */
    vars: { en: vars('en'), ko: vars('ko') },
  };
}

/**
 * The timeline, in order: her own post while it waits to be sent, then what only appeared once the
 * swap was decided, then the rest. Nothing moves when a post is read.
 */
export function feedOf(save: WorldSave, game: Game) {
  const rank = (p: Post) => (p.account === 'me' && !save.seen.includes(p.id) ? 0 : p.when?.result ? 1 : p.account === 'me' ? 2 : 3);
  return game.pack.phone.posts.filter((p) => postVisible(save, game, p.id)).sort((a, b) => rank(a) - rank(b));
}

/** The quest strip: main first. */
export function questsOf(save: WorldSave, game: Game): { id: string; kind: Quest['kind']; title: Text; step: Step }[] {
  return activeQuests(save, game).map((q) => ({
    id: q.id,
    kind: q.kind,
    title: pullOf(save) === 'bias' && q.titlePob ? q.titlePob : q.title,
    step: stepOf(save, q),
  }));
}

/** The first area to go to from `from` on the way to `to`. */
function doorTowards(game: Game, from: string, to: string): string | null {
  const first = new Map<string, string>();
  const queue = [from];
  for (const area of queue) {
    for (const exit of game.areas[area]!.exits) {
      if (exit.to === from || first.has(exit.to)) continue;
      first.set(exit.to, area === from ? exit.to : first.get(area)!);
      queue.push(exit.to);
    }
  }
  return first.get(to) ?? null;
}

/**
 * Where to point her: `here` are people and things of this area with something waiting, `offers`
 * people with a side job, `door` the area to leave for, `post` the post to answer on the phone.
 */
export function guideOf(save: WorldSave, game: Game) {
  const out = { here: [] as string[], offers: [] as string[], door: null as string | null, post: null as string | null };
  // In the swap meet only a side job is pointed at.
  const swapping = save.queue[0]?.t === 'swap';
  if (save.queue.length && !swapping) return out;
  const area = save.at.area;
  out.offers = castIn(save, game, area).filter((c) => offerOf(save, game, c.who)).map((c) => c.who);
  const areaOf = (step: Step) =>
    step.do === 'go'
      ? step.target
      : Object.keys(game.areas).find(
          (id) => castIn(save, game, id).some((c) => c.who === step.target) || game.areas[id]!.props.some((p) => p.id === step.target),
        );
  // Side jobs first, so the main quest has the last word on the door.
  for (const quest of activeQuests(save, game).reverse()) {
    if (swapping && quest.kind === 'main') continue;
    const step = stepOf(save, quest);
    if (step.do === 'phone') {
      out.post = step.target;
      continue;
    }
    const where = areaOf(step);
    if (where === area) out.here.push(step.target);
    else if (where && !swapping) out.door = doorTowards(game, area, where) ?? out.door;
  }
  return out;
}

/** The tile of the door leading to `to`, in the area she is in. */
export const doorTile = (save: WorldSave, game: Game, to: string): Tile | null =>
  game.areas[save.at.area]!.exits.find((e) => e.to === to)?.at ?? null;
