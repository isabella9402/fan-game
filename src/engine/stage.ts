// The rules of a stage: intro, quests, dialogue, choices, bag, albums, swap meet, phone.
// `stageStep(save, action, game)` returns a new save, or the very same object when the action is not
// allowed. No DOM, clock or Math.random.
import { nextRandom } from './rng';
import { canTrade, makeSwap, traded } from './swap';
import {
  CARD_IDS, MEMBERS,
  type CardId, type Choice, type ChoiceLine, type Line, type MemberId, type Pack,
  type Quest, type Scene, type Step, type When,
} from './content';
import { newWorldSave, type Dir, type Todo, type WorldSave } from './model';
import { BOND_MAX } from './balance';
import { cleanName } from './name';
import { collisionGrid, walkable, type Grid } from '../world/grid';
import type { AreaData, Tile } from '../world/types';

export interface Game {
  pack: Pack;
  areas: Record<string, AreaData>;
  scenes: ReadonlyMap<string, Scene>;
}

export function gameOf(pack: Pack, areas: readonly AreaData[]): Game {
  return {
    pack,
    areas: Object.fromEntries(areas.map((a) => [a.id, a])),
    scenes: new Map(pack.scenes.map((s) => [s.id, s])),
  };
}

export type StageAction =
  | { type: 'name'; name: string }
  | { type: 'bias'; bias: MemberId }
  /** The dialogue box was tapped. */
  | { type: 'next' }
  | { type: 'choose'; choice: string }
  /** The player walked up to a person or a thing and used it. */
  | { type: 'use'; target: string }
  /** The player walked onto a door of the current area. */
  | { type: 'exit'; to: string }
  | { type: 'at'; area: string; x: number; y: number; dir: Dir }
  | { type: 'album/flip' }
  | { type: 'album/close' }
  | { type: 'swap/trade' }
  | { type: 'swap/leave' }
  | { type: 'swap/stop' }
  | { type: 'phone/post'; id: string }
  | { type: 'phone/choose'; chat: string; line: string; choice: string }
  | { type: 'phone/seen'; id: string }
  | { type: 'term'; id: string }
  | { type: 'clear/close' };

// ---------- reading the state ----------

const questId = (game: Game, key: string) => `${game.pack.stage.id}.${key.slice('quest.'.length)}`;

export const mainQuest = (save: WorldSave, game: Game): Quest | undefined =>
  game.pack.stage.quests.find((q) => q.kind === 'main' && !save.quests[q.id]?.done);

export const sideQuests = (save: WorldSave, game: Game): Quest[] =>
  game.pack.stage.quests.filter((q) => q.kind === 'side' && save.quests[q.id] && !save.quests[q.id]!.done);

export const stepOf = (save: WorldSave, quest: Quest): Step =>
  quest.steps.find((s) => s.id === save.quests[quest.id]?.step) ?? quest.steps[0]!;

/** Main first, then the side jobs taken. */
export const activeQuests = (save: WorldSave, game: Game): Quest[] => {
  const main = mainQuest(save, game);
  return [...(main ? [main] : []), ...sideQuests(save, game)];
};

export const countOf = (save: WorldSave, item: string): number =>
  (item.startsWith('card.') ? save.cards[item as CardId] : save.items[item as keyof WorldSave['items']]) ?? 0;

/** `bias` when the albums gave the bias; null before they are opened. */
export const pullOf = (save: WorldSave) => (save.draw ? (save.draw.album === save.bias ? 'bias' : 'other') : null);

function compare(value: number, rule: string): boolean {
  const match = /^(>=|<)(\d+)$/.exec(rule);
  return match !== null && (match[1] === '<' ? value < Number(match[2]) : value >= Number(match[2]));
}

/** Whether every condition holds. */
export function holds(save: WorldSave, game: Game, when: When | undefined): boolean {
  return Object.entries(when ?? {}).every(([key, value]) => {
    if (key.startsWith('quest.')) {
      const id = questId(game, key);
      const state = save.quests[id]?.done ? 'done' : activeQuests(save, game).some((q) => q.id === id) ? 'active' : 'todo';
      return state === value;
    }
    if (key.startsWith('item.')) return compare(countOf(save, key.slice(5)), value);
    if (key.startsWith('flag.')) return compare(save.flags[key.slice(5)] ?? 0, value);
    if (key === 'money') return compare(save.money, value);
    if (key === 'bias') return save.bias === value;
    if (key === 'pull') return pullOf(save) === value;
    if (key === 'result') return save.challenge?.result === value;
    return false;
  });
}

const isChoice = (line: Line | ChoiceLine): line is ChoiceLine => 'choices' in line;

/** A line with nothing to show is passed over, a choice with no option too. */
const shown = (save: WorldSave, game: Game, line: Line | ChoiceLine) =>
  isChoice(line) ? choicesOf(save, game, line).length > 0 : holds(save, game, line.when);

export const choicesOf = (save: WorldSave, game: Game, line: ChoiceLine): Choice[] =>
  line.choices.filter((c) => holds(save, game, c.when));

export const affordable = (save: WorldSave, choice: Choice) =>
  save.money + Math.min(0, Number(choice.effect?.money ?? 0)) >= 0;

export const repliesOf = (save: WorldSave, game: Game, choice: Choice): Line[] =>
  (choice.reply ?? []).filter((l) => holds(save, game, l.when));

/** Who stands in an area now, as the stage file says. */
export const castIn = (save: WorldSave, game: Game, area: string) =>
  game.pack.stage.cast.filter((c) => c.area === area && holds(save, game, c.when));

/** The usable things of an area now. */
export const thingsIn = (save: WorldSave, game: Game, area: string) => {
  const props = new Set(game.areas[area]!.props.filter((p) => holds(save, game, p.when)).map((p) => p.id));
  return game.pack.stage.things.filter((t) => props.has(t.id) && holds(save, game, t.when));
};

/** The swap meet is on and she is where it is: the door stays shut until it ends. */
export function keptIn(save: WorldSave, game: Game): boolean {
  const { traders } = game.pack.stage.challenge;
  return (
    save.queue.some((t) => t.t === 'swap') &&
    game.pack.stage.cast.some((c) => c.area === save.at.area && traders.some((t) => t.who === c.who))
  );
}

/** A side job this person has to offer, not yet taken. */
export const offerOf = (save: WorldSave, game: Game, who: string): Quest | undefined =>
  game.pack.stage.quests.find((q) => {
    if (q.kind !== 'side' || save.quests[q.id] || !q.offer) return false;
    const first = game.scenes.get(q.offer)?.lines[0];
    return first !== undefined && !isChoice(first) && first.who === who;
  });

export const postVisible = (save: WorldSave, game: Game, id: string) => {
  const post = game.pack.phone.posts.find((p) => p.id === id);
  return post !== undefined && (save.seen.includes(id) || holds(save, game, post.when));
};

/** The open chat line waiting for an answer, or null. Messages after it are not shown yet. */
export function chatState(save: WorldSave, game: Game, chatId: string) {
  const chat = game.pack.phone.chats.find((c) => c.id === chatId);
  if (!chat || !holds(save, game, chat.when)) return null;
  const messages: Line[] = [];
  for (const message of chat.messages) {
    if (!isChoice(message)) {
      if (holds(save, game, message.when)) messages.push(message);
      continue;
    }
    const picked = message.choices.find((c) => c.id === save.choices[`${chat.id}.${message.id}`]);
    if (!picked) return { chat, messages, waiting: message };
    messages.push({ id: message.id, who: 'you', text: picked.text }, ...repliesOf(save, game, picked));
  }
  return { chat, messages, waiting: null };
}

// ---------- changing it (all on a private copy) ----------

const grids = new WeakMap<AreaData, Grid>();
export function walkableIn(game: Game, area: string, tile: Tile): boolean {
  const data = game.areas[area];
  if (!data) return false;
  let grid = grids.get(data);
  if (!grid) grids.set(data, (grid = collisionGrid(data)));
  return walkable(grid, tile);
}

const sceneTodo = (id: string): Todo => ({ t: 'scene', id, line: '' });

function addCount(save: WorldSave, item: string, n: number) {
  const bag = (item.startsWith('card.') ? save.cards : save.items) as Record<string, number>;
  const next = Math.max(0, (bag[item] ?? 0) + n);
  if (next) bag[item] = next;
  else delete bag[item];
}

function startQuest(save: WorldSave, game: Game, id: string) {
  const quest = game.pack.stage.quests.find((q) => q.id === id);
  if (quest && !save.quests[id]) save.quests[id] = { step: quest.steps[0]!.id };
}

function applyEffect(save: WorldSave, game: Game, effect: Choice['effect']) {
  for (const [key, value] of Object.entries(effect ?? {})) {
    if (key === 'money') save.money = Math.max(0, save.money + Number(value));
    else if (key === 'memory') {
      if (!save.memories.includes(String(value))) save.memories.push(String(value));
    } else if (key.startsWith('bond.')) {
      const who = key.slice(5) as keyof WorldSave['bond'];
      // An answer a friend likes counts once per friend per stage (gdd 5).
      const once = `bonded.${save.stage.id}.${who}`;
      if (Number(value) <= 0 || save.flags[once]) continue;
      save.flags[once] = 1;
      save.bond[who] = Math.min(BOND_MAX, save.bond[who] + Number(value));
    } else if (key.startsWith('item.')) addCount(save, key.slice(5), Number(value));
    else if (key.startsWith('flag.')) save.flags[key.slice(5)] = Number(value);
    else if (key.startsWith('quest.')) startQuest(save, game, questId(game, key));
  }
}

function roll(save: WorldSave, n: number) {
  const [value, rng] = nextRandom(save.rng);
  save.rng = rng;
  return Math.floor(value * n);
}

/** One draw decides all three albums; the preorder card is always someone other than the bias. */
function openAlbums(save: WorldSave) {
  const bias = save.bias!;
  const album = MEMBERS[roll(save, MEMBERS.length)]!;
  const others = MEMBERS.filter((m) => m !== bias);
  const pob = others[roll(save, others.length)]!;
  save.draw = { album, pob };
  addCount(save, `card.${album}.std`, 3);
  addCount(save, `card.${pob}.pob`, 1);
}

/**
 * Does the current step of `quest`: what it shows first, then what finishes it. It goes in front of
 * whatever is waiting, so a side job can be done in the middle of the swap meet.
 */
function perform(save: WorldSave, game: Game, quest: Quest) {
  const step = stepOf(save, quest);
  if (step.cost !== undefined && save.money < step.cost) {
    if (step.short) save.queue.unshift(sceneTodo(step.short));
    return;
  }
  const todo: Todo[] = [];
  if (step.scene) todo.push(sceneTodo(step.scene));
  if (step.open === 'album') {
    if (!save.draw) openAlbums(save);
    const { album } = game.pack.stage;
    todo.push({ t: 'album', flipped: 0 }, sceneTodo(pullOf(save) === 'bias' ? album.hit : album.same));
  }
  if (step.open === 'swap') {
    const { challenge } = game.pack.stage;
    const [swap, rng] = makeSwap(save.bias!, save.draw!, challenge.swaps, save.rng);
    save.challenge = swap;
    save.rng = rng;
    save.stage.phase = 'challenge';
    todo.push(sceneTodo(pullOf(save) === 'bias' ? challenge.introPob : challenge.intro), { t: 'swap' }, { t: 'result' });
  }
  save.queue.unshift(...todo, { t: 'done', quest: quest.id });
}

function finishStep(save: WorldSave, game: Game, id: string) {
  const quest = game.pack.stage.quests.find((q) => q.id === id);
  if (!quest || save.quests[id]?.done) return;
  const step = stepOf(save, quest);
  if (step.cost !== undefined) save.money = Math.max(0, save.money - step.cost);
  for (const [item, n] of Object.entries(step.give ?? {})) addCount(save, item, n);
  const next = quest.steps[quest.steps.indexOf(step) + 1];
  save.quests[id] = next ? { step: next.id } : { step: step.id, done: true };
  if (!next && quest.reward) save.money += quest.reward.money;
  if (step.after) save.queue.unshift(sceneTodo(step.after));
}

/** The swap is over: won if the card is in hand. */
function endSwap(save: WorldSave) {
  const swap = save.challenge!;
  swap.at = null;
  swap.result = countOf(save, swap.target) ? 'won' : 'missed';
}

/** Runs everything that needs no tap, until something waits for the player or nothing is left. */
function settle(save: WorldSave, game: Game) {
  const { stage } = game.pack;
  // The bound only stops a broken content file from hanging the page.
  for (let guard = 0; guard < 200; guard++) {
    const head = save.queue[0];
    if (!head) {
      const arrived = activeQuests(save, game).find((q) => {
        const step = stepOf(save, q);
        return step.do === 'go' && step.target === save.at.area;
      });
      if (arrived) {
        perform(save, game, arrived);
        continue;
      }
      const enter = stage.enter.find((e) => e.area === save.at.area && !save.seen.includes(e.scene) && holds(save, game, e.when));
      if (enter) {
        save.seen.push(enter.scene);
        save.queue.push(sceneTodo(enter.scene));
        continue;
      }
      if (!mainQuest(save, game) && !save.done[stage.id]) {
        const side = stage.quests.filter((q) => q.kind === 'side' && save.quests[q.id]?.done).map((q) => q.id);
        save.done[stage.id] = { result: save.challenge?.result ?? 'none', side };
        save.stage.phase = 'clear';
        save.queue.push({ t: 'clear' });
        continue;
      }
      return;
    }
    if (head.t === 'scene') {
      if (head.line) return;
      const scene = game.scenes.get(head.id);
      const first = scene?.lines.find((l) => shown(save, game, l));
      if (first) {
        head.line = first.id;
        if (!save.seen.includes(head.id)) save.seen.push(head.id);
        return;
      }
      save.queue.shift();
    } else if (head.t === 'done') {
      save.queue.shift();
      finishStep(save, game, head.quest);
    } else if (head.t === 'result') {
      save.queue.shift();
      save.stage.phase = 'play';
      const { won, missed } = stage.challenge;
      save.queue.unshift(sceneTodo(save.challenge!.result === 'won' ? won : missed));
    } else if (head.t === 'swap' && save.challenge!.result) save.queue.shift();
    else return;
  }
}

/** The next box of the open scene, or past its end. */
function advance(save: WorldSave, game: Game, todo: Extract<Todo, { t: 'scene' }>) {
  const scene = game.scenes.get(todo.id)!;
  // Look for the line after the current one in the whole scene: conditions may have changed.
  const at = scene.lines.findIndex((l) => l.id === todo.line);
  const next = scene.lines.slice(at + 1).find((l) => shown(save, game, l));
  delete todo.reply;
  if (next) todo.line = next.id;
  else save.queue.shift();
}

/** The line on screen: a plain one, or a choice not yet made. */
export function currentLine(save: WorldSave, game: Game): Line | ChoiceLine | null {
  const head = save.queue[0];
  if (head?.t !== 'scene') return null;
  const line = game.scenes.get(head.id)?.lines.find((l) => l.id === head.line);
  if (!line || !head.reply || !isChoice(line)) return line ?? null;
  const choice = line.choices.find((c) => c.id === head.reply!.choice);
  return (choice && repliesOf(save, game, choice)[head.reply.at]) ?? null;
}

/** Applies one action to a private copy. False: not allowed, the copy is to be thrown away. */
function act(save: WorldSave, game: Game, action: StageAction): boolean {
  const head = save.queue[0];
  const free = head === undefined;
  /** Walking about, between scenes or in the middle of the swap meet. */
  const roaming = free || head.t === 'swap';

  switch (action.type) {
    case 'name': {
      const name = cleanName(action.name);
      if (head?.t !== 'name' || !name) return false;
      save.player.name = name;
      save.queue.shift();
      return true;
    }
    case 'bias': {
      if (head?.t !== 'bias') return false;
      const member = game.pack.stage.members.find((m) => m.id === action.bias);
      if (!member) return false;
      save.bias = member.id;
      save.queue.shift();
      save.queue.unshift(sceneTodo(member.pick));
      return true;
    }
    case 'next': {
      if (head?.t !== 'scene') return false;
      const line = game.scenes.get(head.id)?.lines.find((l) => l.id === head.line);
      if (!line) return false;
      if (isChoice(line)) {
        const choice = line.choices.find((c) => c.id === head.reply?.choice);
        if (!choice) return false;
        if (head.reply!.at + 1 < repliesOf(save, game, choice).length) head.reply!.at++;
        else advance(save, game, head);
      } else advance(save, game, head);
      return true;
    }
    case 'choose': {
      if (head?.t !== 'scene' || head.reply) return false;
      const line = currentLine(save, game);
      if (!line || !isChoice(line)) return false;
      const choice = choicesOf(save, game, line).find((c) => c.id === action.choice);
      if (!choice || !affordable(save, choice)) return false;
      save.choices[`${head.id}.${line.id}`] = choice.id;
      applyEffect(save, game, choice.effect);
      if (repliesOf(save, game, choice).length) head.reply = { choice: choice.id, at: 0 };
      else advance(save, game, head);
      return true;
    }
    case 'use': {
      if (!roaming) return false;
      const person = castIn(save, game, save.at.area).find((c) => c.who === action.target);
      const thing = thingsIn(save, game, save.at.area).find((t) => t.id === action.target);
      if (!person && !thing) return false;
      if (head?.t === 'swap') {
        const trader = save.challenge!.traders.find((t) => t.who === action.target);
        if (trader) {
          save.challenge!.at = trader.who;
          return true;
        }
      }
      const quest = activeQuests(save, game).find((q) => {
        // In the swap meet the main step is already being done; a side job can still be.
        if (!free && q.kind !== 'side') return false;
        const step = stepOf(save, q);
        if (step.do === 'carry' && step.item && !countOf(save, step.item)) return false;
        return (step.do === 'talk' || step.do === 'use' || step.do === 'carry') && step.target === action.target;
      });
      if (quest) {
        perform(save, game, quest);
        return true;
      }
      const offer = person && offerOf(save, game, person.who);
      const scene = offer?.offer ?? person?.talk ?? thing?.scene;
      // Somebody with nothing to say just now says nothing.
      if (!scene || !game.scenes.get(scene)?.lines.some((l) => shown(save, game, l))) return false;
      save.queue.unshift(sceneTodo(scene));
      return true;
    }
    case 'exit': {
      if (!roaming) return false;
      const exit = game.areas[save.at.area]?.exits.find((e) => e.to === action.to);
      const to = exit && game.areas[exit.to];
      const spot = exit && to?.spots[exit.spot];
      if (!to || !spot) return false;
      if (keptIn(save, game)) {
        // She stays; somebody says why.
        const { leave } = game.pack.stage.challenge;
        if (!leave || !game.scenes.has(leave)) return false;
        save.queue.unshift(sceneTodo(leave));
        return true;
      }
      // Coming into a room one faces into it; coming out, the street.
      save.at = { area: to.id, x: spot[0], y: spot[1], dir: to.surround ? 'up' : 'down' };
      if (save.challenge) save.challenge.at = null;
      return true;
    }
    case 'at': {
      const { area, x, y, dir } = action;
      const at = save.at;
      if (area !== at.area || !walkableIn(game, area, [x, y])) return false;
      if (at.x === x && at.y === y && at.dir === dir) return false;
      save.at = { area, x, y, dir };
      return true;
    }
    case 'album/flip':
      if (head?.t !== 'album' || head.flipped >= 3) return false;
      head.flipped++;
      return true;
    case 'album/close':
      if (head?.t !== 'album' || head.flipped < 3) return false;
      save.queue.shift();
      return true;
    case 'swap/trade': {
      const swap = save.challenge;
      const trader = head?.t === 'swap' ? swap!.traders.find((t) => t.who === swap!.at) : undefined;
      if (!swap || !trader || trader.done || swap.left < 1 || !countOf(save, trader.want)) return false;
      save.cards = traded(save.cards, trader);
      trader.done = true;
      swap.left--;
      return true;
    }
    case 'swap/leave': {
      if (head?.t !== 'swap' || !save.challenge!.at) return false;
      save.challenge!.at = null;
      if (countOf(save, save.challenge!.target) || !canTrade(save.challenge!, save.cards)) endSwap(save);
      return true;
    }
    case 'swap/stop':
      if (head?.t !== 'swap') return false;
      endSwap(save);
      return true;
    case 'phone/post': {
      if (!free || save.seen.includes(action.id) || !postVisible(save, game, action.id)) return false;
      const quest = activeQuests(save, game).find((q) => {
        const step = stepOf(save, q);
        return step.do === 'phone' && step.target === action.id;
      });
      if (!quest) return false;
      save.seen.push(action.id);
      perform(save, game, quest);
      return true;
    }
    case 'phone/choose': {
      const state = free ? chatState(save, game, action.chat) : null;
      const line = state?.waiting;
      if (!line || line.id !== action.line) return false;
      const choice = choicesOf(save, game, line).find((c) => c.id === action.choice);
      if (!choice || !affordable(save, choice)) return false;
      save.choices[`${action.chat}.${line.id}`] = choice.id;
      applyEffect(save, game, choice.effect);
      return true;
    }
    case 'phone/seen': {
      const known = game.pack.phone.chats.some((c) => c.id === action.id) || game.pack.phone.posts.some((p) => p.id === action.id && p.account !== 'me');
      if (!known || save.seen.includes(action.id)) return false;
      save.seen.push(action.id);
      return true;
    }
    case 'term':
      if (!game.pack.terms[action.id] || save.terms.includes(action.id)) return false;
      save.terms.push(action.id);
      return true;
    case 'clear/close':
      if (head?.t !== 'clear') return false;
      save.queue.shift();
      save.stage.phase = 'play';
      return true;
  }
}

export function stageStep(save: WorldSave, action: StageAction, game: Game): WorldSave {
  const next = structuredClone(save);
  if (!act(next, game, action)) return save;
  // A step taken or a word looked up starts nothing.
  if (action.type !== 'at' && action.type !== 'term') settle(next, game);
  return next;
}

function startAt(game: Game): WorldSave['at'] {
  const [area, spot] = game.pack.stage.start;
  const [x, y] = game.areas[area]!.spots[spot]!;
  return { area, x, y, dir: 'down' };
}

export function newStageSave(game: Game, options: { seed: number; build: string; now: number }): WorldSave {
  const save = newWorldSave(game.pack.stage, startAt(game), options);
  const { askName, named, askBias, wake } = game.pack.stage.intro;
  save.queue = [sceneTodo(askName), { t: 'name' }, sceneTodo(named), sceneTodo(askBias), { t: 'bias' }, sceneTodo(wake)];
  settle(save, game);
  return save;
}

/** The free tile nearest to a saved place that is now a wall. */
function nearby(game: Game, area: string, x: number, y: number): Tile | null {
  for (let r = 0; r < 64; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r && walkableIn(game, area, [x + dx, y + dy])) return [x + dx, y + dy];
      }
    }
  }
  return null;
}

/**
 * A stored save against today's files: a scene, a line or a place that is gone is mended, so an
 * update never strands anyone. A save that fits comes back unchanged.
 */
export function resumeStage(save: WorldSave, game: Game): WorldSave {
  const next = structuredClone(save);
  const { at } = next;
  if (!walkableIn(game, at.area, [at.x, at.y])) {
    const tile = game.areas[at.area] && nearby(game, at.area, at.x, at.y);
    next.at = tile ? { ...at, x: tile[0], y: tile[1] } : startAt(game);
  }
  next.queue = next.queue.filter((t) => t.t !== 'scene' || game.scenes.has(t.id));
  for (const todo of next.queue) {
    if (todo.t !== 'scene') continue;
    const line = game.scenes.get(todo.id)!.lines.find((l) => l.id === todo.line);
    if (!line) todo.line = '';
    if (!line || (todo.reply && !(isChoice(line) && line.choices.some((c) => c.id === todo.reply!.choice)))) delete todo.reply;
  }
  settle(next, game);
  return JSON.stringify(next) === JSON.stringify(save) ? save : next;
}

/** The card ids in the binder, in a fixed order. */
export const cardsOf = (save: WorldSave): [CardId, number][] =>
  CARD_IDS.flatMap((id): [CardId, number][] => (save.cards[id] ? [[id, save.cards[id]]] : []));
