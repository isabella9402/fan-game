// A player that only does what the screen offers: it follows the guide, talks, trades and goes
// through doors. `walk` moves it through the real world; without it, it jumps after checking that
// the way exists.
import { expect } from 'vitest';
import { STAGE3 } from '../src/content/stage';
import type { MemberId } from '../src/engine/content';
import type { WorldSave } from '../src/engine/model';
import { castIn, newStageSave, stageStep, thingsIn, type StageAction } from '../src/engine/stage';
import { arrival, doorTile, guideOf, screenOf, worldOf } from '../src/engine/stage-view';
import { solve } from '../src/engine/swap';
import { collisionGrid } from '../src/world/grid';
import { findPath } from '../src/world/path';
import type { Tile, World } from '../src/world/types';
import { createWorld, free, tap, tick } from '../src/world/world';

export const game = STAGE3;
export const stageId = game.pack.stage.id;
export const fresh = (seed: number) => newStageSave(game, { seed, build: 'test', now: 0 });

export interface Plan {
  bias: MemberId;
  /** How the swap meet goes: the right chain, walking away, or trading off the chain. */
  swap: 'win' | 'stop' | 'wrong';
  /** Takes the side job. */
  job: boolean;
  /** Uses every person and thing once before moving on; in the swap meet also tries the door. */
  curious?: boolean;
  /** Leaves the side job until the swap meet is on. */
  lateJob?: boolean;
  walk?: boolean;
  /** Called after every action; what it returns is played on from. */
  after?: (save: WorldSave, action: StageAction) => WorldSave;
}

/** Path tiles from where she stands to somewhere next to the target, or null if there is no way. */
function way(save: WorldSave, target: string): number | null {
  const { area, cast } = worldOf(save, game);
  const grid = collisionGrid(area);
  const from: Tile = [save.at.x, save.at.y];
  const person = cast.people.find((p) => p.id === target);
  const thing = area.props.find((p) => p.id === target);
  const [x, y] = person ? area.spots[person.from ?? person.spot]! : thing!.at;
  const [w, h] = thing?.solid ?? [1, 1];
  // Somebody with their own place is stood at; anyone and anything else is stood beside.
  const goals: Tile[] = person?.from
    ? [[x, y]]
    : Array.from({ length: w * h }, (_, i): Tile => [x + (i % w), y + Math.floor(i / w)]).flatMap(
        ([tx, ty]): Tile[] => [[tx - 1, ty], [tx + 1, ty], [tx, ty + 1], [tx, ty - 1]],
      );
  const lengths = goals.flatMap((goal) => {
    const found = findPath(grid, from, goal, new Set());
    return found ? [found.path.length] : [];
  });
  return lengths.length ? Math.min(...lengths) : null;
}

export function play(start: WorldSave, plan: Plan) {
  let save = start;
  const actions: StageAction[] = [];
  const used = new Set<string>();
  /** Tiles walked since the last finished main step, at the longest. */
  let tiles = 0;
  let longest = 0;
  let world: World | null = null;

  const send = (action: StageAction) => {
    const next = stageStep(save, action, game);
    expect(next, `${JSON.stringify(action)} at ${JSON.stringify(save.queue[0])}`).not.toBe(save);
    actions.push(action);
    const done = (s: WorldSave) => Object.values(s.quests).filter((q) => q.done).length;
    if (done(next) > done(save)) tiles = 0;
    save = plan.after ? plan.after(next, action) : next;
  };

  /** Walks the world until she arrives, then hands the engine what the arrival means. */
  const walkTo = (what: { kind: 'person' | 'prop'; id: string } | { kind: 'walk'; tile: Tile }) => {
    const { area, cast } = worldOf(save, game);
    world = createWorld(area, cast, [], 5);
    if (what.kind === 'walk') expect(free(world, ...what.tile), `door ${what.tile}`).toBe(true);
    tap(world, what);
    for (let i = 0; i < 60 * 60; i++) {
      const before = `${world.player.tile}`;
      const events = tick(world, 1000 / 60);
      if (`${world.player.tile}` !== before) longest = Math.max(longest, ++tiles);
      const event = events.find((e) => e.type === 'arrived');
      if (!event) continue;
      const [x, y] = event.tile;
      const action = arrival(save, game, event);
      const next = stageStep(save, { type: 'at', area: save.at.area, x, y, dir: world.player.dir }, game);
      save = next;
      expect(action, `arrived ${event.tile} ${event.target}`).not.toBeNull();
      send(action!);
      return;
    }
    throw new Error(`never arrived: ${JSON.stringify(what)}`);
  };

  const use = (id: string) => {
    const person = castIn(save, game, save.at.area).some((c) => c.who === id);
    if (plan.walk) return walkTo({ kind: person ? 'person' : 'prop', id });
    const length = way(save, id);
    expect(length, `no way to ${id} in ${save.at.area}`).not.toBeNull();
    send({ type: 'use', target: id });
  };
  const leave = (to: string) => {
    const tile = doorTile(save, game, to)!;
    if (plan.walk) return walkTo({ kind: 'walk', tile });
    const grid = collisionGrid(game.areas[save.at.area]!);
    expect(findPath(grid, [save.at.x, save.at.y], tile, new Set()), `no way to the door to ${to}`).not.toBeNull();
    send({ type: 'exit', to });
  };

  for (let turn = 0; turn < 600; turn++) {
    const screen = screenOf(save, game);
    switch (screen.kind) {
      case 'name':
        send({ type: 'name', name: '하루' });
        break;
      case 'bias':
        send({ type: 'bias', bias: plan.bias });
        break;
      case 'dialogue':
        if (!screen.choices) send({ type: 'next' });
        else send({ type: 'choose', choice: screen.choices[plan.job ? 0 : screen.choices.length - 1]!.id });
        break;
      case 'album':
        send(screen.flipped < 3 ? { type: 'album/flip' } : { type: 'album/close' });
        break;
      case 'swap': {
        if (!screen.at) {
          // Things to do besides trading: chat, the side job, a try at the door.
          const wanted = [...(plan.curious ? ['tess', 'keeper', 'door'] : []), ...(plan.lateJob ? ['keeper', 'shop.shelf'] : [])];
          const shelving = save.quests[`${stageId}.side`];
          const extra = wanted.find((id) => !used.has(`swap ${id}`) && (id !== 'shop.shelf' || (shelving && !shelving.done)));
          if (extra) {
            used.add(`swap ${extra}`);
            const action: StageAction = extra === 'door' ? { type: 'exit', to: 'town.street' } : { type: 'use', target: extra };
            const before = save.challenge;
            if (stageStep(save, action, game) !== save) {
              send(action);
              expect(save.challenge, `${extra} during the swap`).toEqual(before);
              expect(save.at.area).toBe('town.shop');
            }
            break;
          }
        }
        if (screen.at) {
          const path = solve(save.challenge!, save.cards);
          const good = path?.[0] === screen.at.who;
          if (screen.at.canTrade && (plan.swap === 'win' ? good : !good)) send({ type: 'swap/trade' });
          else send({ type: 'swap/leave' });
          break;
        }
        const { challenge, cards } = save;
        const open = challenge!.traders.filter((t) => !t.done && cards[t.want]);
        const path = solve(challenge!, cards);
        const pick = plan.swap === 'win' ? path![0] : plan.swap === 'wrong' ? open.find((t) => t.who !== path?.[0])?.who : undefined;
        if (pick) use(pick);
        else send({ type: 'swap/stop' });
        break;
      }
      case 'clear':
        send({ type: 'clear/close' });
        return { save, actions, longest };
      case 'roam': {
        const guide = guideOf(save, game);
        const around = [...castIn(save, game, save.at.area).map((c) => c.who as string), ...thingsIn(save, game, save.at.area).map((t) => t.id)];
        const unseen = plan.curious ? around.find((id) => !used.has(id) && !guide.here.includes(id)) : undefined;
        const offer = plan.job && !plan.lateJob ? guide.offers.find((id) => !guide.here.includes(id)) : undefined;
        if (unseen) {
          used.add(unseen);
          // Somebody with nothing to say answers nothing.
          if (stageStep(save, { type: 'use', target: unseen }, game) !== save) use(unseen);
        } else if (offer) use(offer);
        else if (guide.post) send({ type: 'phone/post', id: guide.post });
        else if (guide.here.length) use(guide.here.at(-1)!);
        else if (guide.door) leave(guide.door);
        else throw new Error(`nothing to do in ${save.at.area}: ${JSON.stringify(save.quests)}`);
        break;
      }
    }
  }
  throw new Error('the stage never ended');
}
