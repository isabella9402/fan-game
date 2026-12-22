// The weekly loop. Pure: step(save, action, content) returns a new save, or the same object
// when the action is not legal right now.
import * as B from './balance';
import { sample } from './rng';
import * as T from './ticket';
import {
  ACTION_IDS,
  type Action,
  type ActionId,
  type Chat,
  type Choice,
  type Content,
  type Effect,
  type GameEvent,
  type Post,
  type RushState,
  type SaveV1,
  type When,
} from './types';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function newSave(seed: number): SaveV1 {
  const save: SaveV1 = {
    v: 1,
    route: 'kpop',
    savedAt: 0,
    build: 'dev',
    player: { name: '', look: '' },
    at: { year: 1, chapter: 1, week: 1, phase: 'news' },
    energy: B.ENERGY_START,
    money: B.MONEY_START,
    bond: { c: B.BOND_START },
    bias: null,
    plan: [],
    flags: {},
    choices: {},
    seen: [],
    cards: {},
    memories: [],
    terms: [],
    games: {},
    ticket: 'pending',
    rush: null,
    queue: [],
    rng: seed >>> 0,
  };
  // Week 1 gets the allowance like every other week.
  return startWeek({ ...save, money: save.money + B.ALLOWANCE }, 1);
}

function startWeek(save: SaveV1, week: number): SaveV1 {
  return {
    ...save,
    at: { year: save.at.year, chapter: save.at.chapter, week, phase: 'news' },
    plan: [],
    queue: [],
    rush: null,
    // Snapshot for the recap screen.
    flags: { ...save.flags, 'week.energy': save.energy, 'week.money': save.money, 'week.bond': save.bond.c ?? 0 },
  };
}

function nextWeek(save: SaveV1): SaveV1 {
  return startWeek(
    { ...save, energy: Math.min(B.ENERGY_MAX, save.energy + B.ENERGY_WEEKLY), money: save.money + B.ALLOWANCE },
    save.at.week + 1,
  );
}

// ---------- conditions ----------

function compare(value: number, rule: string): boolean {
  const match = /^(>=|<=|==|=|>|<)\s*(\d+)$/.exec(rule);
  if (!match) return false;
  const n = Number(match[2]);
  switch (match[1]) {
    case '>=':
      return value >= n;
    case '<=':
      return value <= n;
    case '>':
      return value > n;
    case '<':
      return value < n;
    default:
      return value === n;
  }
}

/** The path exists only on concert week, when the returns round can no longer change it. */
export function pathOf(save: SaveV1) {
  if (save.at.week < B.CONCERT_WEEK) return null;
  return save.ticket === 'won' ? 'concert' : 'home';
}

export function matches(save: SaveV1, when: When | undefined): boolean {
  if (!when) return true;
  if (when.did !== undefined && !save.plan.includes(when.did)) return false;
  if (when['bond.c'] !== undefined && !compare(save.bond.c ?? 0, when['bond.c'])) return false;
  if (when.ticket !== undefined && save.ticket !== when.ticket) return false;
  if (when.path !== undefined && pathOf(save) !== when.path) return false;
  return true;
}

// ---------- planning ----------

function applyAction(stats: { energy: number; money: number; bond: number }, id: ActionId) {
  const effect = B.ACTION_EFFECTS[id];
  return {
    energy: clamp(stats.energy + effect.energy, 0, B.ENERGY_MAX),
    money: Math.max(0, stats.money + effect.money),
    bond: Math.min(B.BOND_MAX, stats.bond + effect.bond),
  };
}

/** What the planned week will leave you with, before any story choice. */
export function preview(save: SaveV1, plan: readonly ActionId[] = save.plan) {
  return plan.reduce(applyAction, { energy: save.energy, money: save.money, bond: save.bond.c ?? 0 });
}

function allowed(save: SaveV1, plan: readonly ActionId[], id: ActionId): boolean {
  if (plan.length >= B.SLOTS) return false;
  if (id === 'msg' && plan.filter((p) => p === 'msg').length >= B.MSG_PER_WEEK) return false;
  // Judged on the energy left after the slots already filled, so three shifts cannot be stacked.
  if (id === 'work' && preview(save, plan).energy <= B.LOW_ENERGY) return false;
  return true;
}

export const canPlan = (save: SaveV1, id: ActionId) =>
  save.at.phase === 'plan' && allowed(save, save.plan, id);

// ---------- story queue ----------

const eventsOfWeek = (save: SaveV1, content: Content) =>
  content.events.filter(
    (e) =>
      save.at.week >= e.weeks[0] &&
      save.at.week <= e.weeks[1] &&
      !save.seen.includes(e.id) &&
      matches(save, e.when),
  );

function pickEvents(save: SaveV1, content: Content, withRandom: boolean): [string[], number] {
  const eligible = eventsOfWeek(save, content);
  const fixed = eligible.filter((e) => e.fixed).map((e) => e.id);
  if (!withRandom) return [fixed, save.rng];
  const target = B.RANDOM_EVENTS + (save.plan.includes('browse') ? B.BROWSE_EXTRA_EVENTS : 0);
  const pool = eligible.filter((e) => !e.fixed).map((e) => e.id);
  const [picked, rng] = sample(pool, Math.max(0, target - fixed.length), save.rng);
  return [[...fixed, ...picked], rng];
}

function chatsOfWeek(save: SaveV1, content: Content): string[] {
  let list = content.chats.filter(
    (c) => c.week === save.at.week && !save.seen.includes(c.id) && matches(save, c.when),
  );
  // Messaging the friend swaps the group chat for the private one (GDD "Core loop").
  if (list.some((c) => c.room === 'dm.c' && c.when?.did === 'msg')) {
    list = list.filter((c) => c.room !== 'group');
  }
  const rank = (c: Chat) => (c.room === 'group' ? 0 : 1);
  return [...list].sort((a, b) => rank(a) - rank(b)).map((c) => c.id);
}

/** Starts the first playable item of the queue, or moves past the phase when there is none. */
function playNext(save: SaveV1, content: Content, phase: 'live' | 'chat', queue: string[]): SaveV1 {
  const [id, ...rest] = queue;
  if (id === undefined) {
    const done: SaveV1 = { ...save, queue: [], at: { ...save.at, phase, ref: undefined, step: undefined } };
    return phase === 'live' ? afterLive(done, content) : afterChat(done, content);
  }
  const step =
    phase === 'live'
      ? content.events.find((e) => e.id === id)?.steps[0]?.id
      : content.chats.find((c) => c.id === id)?.messages.length
        ? '0'
        : undefined;
  if (step === undefined) return playNext(save, content, phase, rest);
  return { ...save, queue: rest, at: { ...save.at, phase, ref: id, step } };
}

function startLive(save: SaveV1, content: Content, withRandom: boolean): SaveV1 {
  const [queue, rng] = pickEvents(save, content, withRandom);
  return playNext({ ...save, rng }, content, 'live', queue);
}

const startChat = (save: SaveV1, content: Content) =>
  playNext(save, content, 'chat', chatsOfWeek(save, content));

const toPhase = (save: SaveV1, phase: SaveV1['at']['phase'], ref?: string): SaveV1 => ({
  ...save,
  at: { ...save.at, phase, ref, step: undefined },
});

// Concert week runs chat then live: the messages from the venue come before the show.
const afterLive = (save: SaveV1, content: Content): SaveV1 =>
  save.at.week === B.CONCERT_WEEK ? toPhase(save, 'recap') : startChat(save, content);

function afterChat(save: SaveV1, content: Content): SaveV1 {
  if (save.at.week === B.CONCERT_WEEK) return startLive(save, content, false);
  const rushDue =
    save.rush === null &&
    (save.at.week === B.SALE_WEEK || (save.at.week === B.RETURNS_WEEK && save.ticket !== 'won'));
  if (!rushDue) return toPhase(save, 'recap');
  const round = save.at.week === B.SALE_WEEK ? 'first' : 'returns';
  const rush = T.startRush(round, save.flags.practiced === 1, save.bond.c ?? 0);
  return { ...toPhase(save, 'milestone'), rush };
}

// ---------- what is on screen ----------

export function currentEvent(save: SaveV1, content: Content) {
  if (save.at.phase !== 'live') return null;
  const event: GameEvent | undefined = content.events.find((e) => e.id === save.at.ref);
  const index = event?.steps.findIndex((s) => s.id === save.at.step) ?? -1;
  if (!event || index < 0) return null;
  const step = event.steps[index]!;
  return { event, step, index, picked: save.choices[`${event.id}.${step.id}`] };
}

export function currentChat(save: SaveV1, content: Content) {
  if (save.at.phase !== 'chat') return null;
  const chat = content.chats.find((c) => c.id === save.at.ref);
  const index = Number(save.at.step);
  const message = chat?.messages[index];
  if (!chat || !message) return null;
  return { chat, message, index, picked: save.choices[`${chat.id}.${index}`] };
}

const visibleNow = (save: SaveV1, content: Content) =>
  content.posts.filter((p) => p.week === save.at.week && matches(save, p.when));

/** Posts of this week that have not been marked read yet. */
export const unreadPosts = (save: SaveV1, content: Content): Post[] =>
  visibleNow(save, content).filter((p) => !save.seen.includes(p.id));

/** The timeline: everything read so far plus what is new, in content order. */
export function feed(save: SaveV1, content: Content): Post[] {
  const unread = new Set(unreadPosts(save, content).map((p) => p.id));
  return content.posts.filter((p) => save.seen.includes(p.id) || unread.has(p.id));
}

const readPosts = (save: SaveV1, content: Content): SaveV1 => ({
  ...save,
  seen: [...save.seen, ...unreadPosts(save, content).map((p) => p.id)],
});

// ---------- choices ----------

export const canAfford = (save: SaveV1, choice: Choice) => save.money + (choice.effect?.money ?? 0) >= 0;

function applyEffect(save: SaveV1, effect: Effect = {}): SaveV1 {
  return {
    ...save,
    energy: clamp(save.energy + (effect.energy ?? 0), 0, B.ENERGY_MAX),
    money: Math.max(0, save.money + (effect.money ?? 0)),
    // Bond never goes down.
    bond: { ...save.bond, c: Math.min(B.BOND_MAX, (save.bond.c ?? 0) + Math.max(0, effect['bond.c'] ?? 0)) },
  };
}

function choose(save: SaveV1, id: string, content: Content): SaveV1 {
  const event = currentEvent(save, content);
  const chat = currentChat(save, content);
  const options = event?.step.choices ?? chat?.message.choices;
  if (!options || (event ?? chat)?.picked !== undefined) return save;
  const choice = options.find((c) => c.id === id);
  if (!choice || !canAfford(save, choice)) return save;
  const key = `${save.at.ref}.${save.at.step}`;
  return applyEffect({ ...save, choices: { ...save.choices, [key]: id } }, choice.effect);
}

// ---------- continue ----------

function proceed(save: SaveV1, content: Content): SaveV1 {
  switch (save.at.phase) {
    case 'news': {
      const read = readPosts(save, content);
      return save.at.week === B.CONCERT_WEEK ? startChat(read, content) : toPhase(read, 'plan');
    }
    case 'live': {
      const now = currentEvent(save, content);
      if (!now || (now.step.choices && now.picked === undefined)) return save;
      const next = now.event.steps[now.index + 1];
      if (next) return { ...save, at: { ...save.at, step: next.id } };
      return playNext({ ...save, seen: [...save.seen, now.event.id] }, content, 'live', save.queue);
    }
    case 'chat': {
      const now = currentChat(save, content);
      if (!now || (now.message.choices && now.picked === undefined)) return save;
      if (now.index + 1 < now.chat.messages.length) {
        return { ...save, at: { ...save.at, step: String(now.index + 1) } };
      }
      return playNext({ ...save, seen: [...save.seen, now.chat.id] }, content, 'chat', save.queue);
    }
    case 'recap': {
      const read = readPosts(save, content);
      return save.at.week >= B.WEEKS ? toPhase(read, 'milestone', 'end') : nextWeek(read);
    }
    case 'milestone':
      // After the rush, play whatever the result unlocked this week.
      return save.rush && T.isOver(save.rush) ? startLive(save, content, false) : save;
    default:
      return save;
  }
}

// ---------- ticket rush ----------

function rushStep(save: SaveV1, rush: RushState, action: Action): [RushState, number] {
  switch (action.type) {
    case 'ticket/choose':
      return [T.chooseTier(rush, action.tier, save.money), save.rng];
    case 'ticket/proxy':
      return [T.playForFriend(rush, save.money), save.rng];
    case 'ticket/press':
      return [T.press(rush, action.at, action.zeroAt), save.rng];
    case 'ticket/openMap':
      return T.openMap(rush, action.at, action.relaxed ?? false, save.rng);
    case 'ticket/pick':
      return T.pickSeat(rush, action.at, action.seat, save.rng);
    case 'ticket/enter':
      return [T.enterCode(rush, action.at, action.code), save.rng];
    case 'ticket/tick':
      return [T.tick(rush, action.at), save.rng];
    case 'ticket/interrupt':
      return [T.interrupt(rush, action.at), save.rng];
    case 'ticket/fakeLose':
      // Prototype only: lets the owner reach the night-at-home path on purpose.
      return [{ ...rush, stage: 'lost', seats: [], seat: null, code: null }, save.rng];
    default:
      return [rush, save.rng];
  }
}

function ticket(save: SaveV1, action: Action): SaveV1 {
  const rush = save.rush;
  if (save.at.phase !== 'milestone' || !rush || T.isOver(rush)) return save;
  const [next, rng] = rushStep(save, rush, action);
  if (next === rush) return save;
  const out: SaveV1 = { ...save, rush: next, rng };
  if (next.stage === 'lost') return { ...out, ticket: 'lost' };
  if (next.stage !== 'won') return out;
  // Proxy win is the friend's seat: nothing is charged and you still have no ticket.
  if (next.proxy) return { ...out, ticket: 'lost', flags: { ...out.flags, 'ticket.friend': 1 } };
  return {
    ...out,
    ticket: 'won',
    money: out.money - T.tripCost(next.tier!, next.close),
    flags: { ...out.flags, 'ticket.near': next.tier === 'near' ? 1 : 0 },
  };
}

// ---------- entry points ----------

export function step(save: SaveV1, action: Action, content: Content): SaveV1 {
  switch (action.type) {
    case 'continue':
      return proceed(save, content);
    case 'plan':
      return canPlan(save, action.id) ? { ...save, plan: [...save.plan, action.id] } : save;
    case 'unplan': {
      if (save.at.phase !== 'plan' || save.plan[action.slot] === undefined) return save;
      // Re-check what is left: removing a rest can make a later shift illegal.
      const plan: ActionId[] = [];
      save.plan.forEach((id, i) => {
        if (i !== action.slot && allowed(save, plan, id)) plan.push(id);
      });
      return { ...save, plan };
    }
    case 'confirmPlan': {
      if (save.at.phase !== 'plan' || save.plan.length !== B.SLOTS) return save;
      const after = preview(save);
      const flags = save.plan.includes('practice') ? { ...save.flags, practiced: 1 } : save.flags;
      return startLive(
        { ...save, energy: after.energy, money: after.money, bond: { ...save.bond, c: after.bond }, flags },
        content,
        true,
      );
    }
    case 'choose':
      return choose(save, action.choice, content);
    default:
      return ticket(save, action);
  }
}

/** Call once after loading: replays an unfinished seat map and skips story that no longer exists. */
export function resume(save: SaveV1, content: Content): SaveV1 {
  if (save.rush && (save.rush.stage === 'map' || save.rush.stage === 'code')) {
    // The old clock is gone after a reload, so no time counts as passed.
    return { ...save, rush: T.interrupt(save.rush, save.rush.mapAt) };
  }
  const phase = save.at.phase;
  if (phase === 'live' && !currentEvent(save, content)) return playNext(save, content, 'live', save.queue);
  if (phase === 'chat' && !currentChat(save, content)) return playNext(save, content, 'chat', save.queue);
  return save;
}

/** Every action that needs no timestamp and is legal now (debug view and bot). */
export function legalActions(save: SaveV1, content: Content): Action[] {
  const candidates: Action[] = [
    { type: 'continue' },
    ...ACTION_IDS.map((id): Action => ({ type: 'plan', id })),
    ...save.plan.map((_, slot): Action => ({ type: 'unplan', slot })),
    { type: 'confirmPlan' },
    ...(currentEvent(save, content)?.step.choices ?? currentChat(save, content)?.message.choices ?? []).map(
      (c): Action => ({ type: 'choose', choice: c.id }),
    ),
    { type: 'ticket/choose', tier: 'normal' },
    { type: 'ticket/choose', tier: 'near' },
    { type: 'ticket/proxy' },
  ];
  return candidates.filter((action) => step(save, action, content) !== save);
}
