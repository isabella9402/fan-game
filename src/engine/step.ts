// The weekly loop. Pure: step(save, action, content) returns a new save, or the same object
// when the action is not legal right now.
import * as B from './balance';
import { nextRandom, sample } from './rng';
import * as T from './ticket';
import {
  ACTION_IDS,
  type Action,
  type ActionId,
  type Chat,
  type Choice,
  type ConfirmReason,
  type Content,
  type Effect,
  type GameEvent,
  type LockReason,
  type Post,
  type RushState,
  type SaveV2,
  type TicketAction,
  type When,
} from './types';

export { rushReport, rushView, seatLabel, type RushView } from './view';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function newSave(seed: number): SaveV2 {
  const save: SaveV2 = {
    v: 2,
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

function startWeek(save: SaveV2, week: number): SaveV2 {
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

function nextWeek(save: SaveV2): SaveV2 {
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

/** The path is settled once the returns round can no longer change it. */
export function pathOf(save: SaveV2) {
  const { week } = save.at;
  const settled =
    week > B.RETURNS_WEEK ||
    (week === B.RETURNS_WEEK &&
      (save.ticket === 'won' || (save.rush !== null && T.isOver(save.rush)) || nothingToBuy(save)));
  if (!settled) return null;
  return save.ticket === 'won' ? 'concert' : 'home';
}

/** Week 6 after a friend-seat win with too little money: there is no rush to play. */
export const nothingToBuy = (save: SaveV2) =>
  save.at.week === B.RETURNS_WEEK && save.flags['ticket.skip'] === 1;

const tierHeld = (save: SaveV2) =>
  save.ticket !== 'won' ? null : save.flags['ticket.near'] === 1 ? 'near' : 'normal';

export function matches(save: SaveV2, when: When | undefined): boolean {
  if (!when) return true;
  if (when.did !== undefined && !save.plan.includes(when.did)) return false;
  if (when['bond.c'] !== undefined && !compare(save.bond.c ?? 0, when['bond.c'])) return false;
  if (when.ticket !== undefined && save.ticket !== when.ticket) return false;
  if (when.path !== undefined && pathOf(save) !== when.path) return false;
  if (when.tier !== undefined && tierHeld(save) !== when.tier) return false;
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
export function preview(save: SaveV2, plan: readonly ActionId[] = save.plan) {
  return plan.reduce(applyAction, { energy: save.energy, money: save.money, bond: save.bond.c ?? 0 });
}

function blocked(save: SaveV2, plan: readonly ActionId[], id: ActionId): LockReason | null {
  if (id === 'practice' && (save.flags.practiced === 1 || plan.includes('practice'))) return 'already-practiced';
  if (plan.length >= B.SLOTS) return 'week-full';
  if (id === 'msg' && plan.filter((p) => p === 'msg').length >= B.MSG_PER_WEEK) return 'once-a-week';
  // Judged on the energy left after the slots already filled, so three shifts cannot be stacked.
  if (id === 'work' && preview(save, plan).energy <= B.LOW_ENERGY) return 'too-tired';
  return null;
}

export const lockReason = (save: SaveV2, id: ActionId): LockReason | null =>
  save.at.phase === 'plan' ? blocked(save, save.plan, id) : 'not-planning';

export const canPlan = (save: SaveV2, id: ActionId) => lockReason(save, id) === null;

/** Slots run in order, so removing a rest can leave a later shift without the energy for it. */
export function confirmReason(save: SaveV2): ConfirmReason | null {
  if (save.at.phase !== 'plan') return 'not-planning';
  if (save.plan.length !== B.SLOTS) return 'week-not-full';
  const tooTired = save.plan.some(
    (id, i) => id === 'work' && preview(save, save.plan.slice(0, i)).energy <= B.LOW_ENERGY,
  );
  return tooTired ? 'plan-too-tiring' : null;
}

// ---------- story queue ----------

const eventsOfWeek = (save: SaveV2, content: Content) =>
  content.events.filter(
    (e) =>
      save.at.week >= e.weeks[0] &&
      save.at.week <= e.weeks[1] &&
      !save.seen.includes(e.id) &&
      matches(save, e.when),
  );

function pickEvents(save: SaveV2, content: Content, withRandom: boolean): [string[], number] {
  const eligible = eventsOfWeek(save, content);
  const fixed = eligible.filter((e) => e.fixed).map((e) => e.id);
  if (!withRandom) return [fixed, save.rng];
  // One side story on top of the fixed ones; what this week's plan unlocked comes first.
  const side = eligible.filter((e) => !e.fixed);
  const unlocked = side.filter((e) => e.when?.did);
  const pool = (unlocked.length ? unlocked : side).map((e) => e.id);
  const [picked, rng] = sample(pool, B.RANDOM_EVENTS, save.rng);
  return [[...fixed, ...picked], rng];
}

function chatsOfWeek(save: SaveV2, content: Content): { play: string[]; replaced: string[] } {
  const list = content.chats.filter(
    (c) => c.week === save.at.week && !save.seen.includes(c.id) && matches(save, c.when),
  );
  // Messaging the friend swaps the group chat for the private one (GDD "Core loop").
  const swap = list.some((c) => c.room === 'dm.c' && c.when?.did === 'msg');
  const rank = (c: Chat) => (c.room === 'group' ? 0 : 1);
  const ids = (chats: Chat[]) => chats.map((c) => c.id);
  return {
    play: ids(list.filter((c) => !swap || c.room !== 'group').sort((a, b) => rank(a) - rank(b))),
    replaced: swap ? ids(list.filter((c) => c.room === 'group')) : [],
  };
}

/** Starts the first playable item of the queue, or moves past the phase when there is none. */
function playNext(save: SaveV2, content: Content, phase: 'live' | 'chat', queue: string[]): SaveV2 {
  const [id, ...rest] = queue;
  if (id === undefined) {
    const done: SaveV2 = { ...save, queue: [], at: { ...save.at, phase, ref: undefined, step: undefined } };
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

function startLive(save: SaveV2, content: Content, withRandom: boolean): SaveV2 {
  const [queue, rng] = pickEvents(save, content, withRandom);
  return playNext({ ...save, rng }, content, 'live', queue);
}

function startChat(save: SaveV2, content: Content): SaveV2 {
  const { play, replaced } = chatsOfWeek(save, content);
  // Marked seen so they do not come back after the ticket rush.
  return playNext({ ...save, seen: [...save.seen, ...replaced] }, content, 'chat', play);
}

const toPhase = (save: SaveV2, phase: SaveV2['at']['phase'], ref?: string): SaveV2 => ({
  ...save,
  at: { ...save.at, phase, ref, step: undefined },
});

// Concert week runs chat then live: the messages from the venue come before the show.
const afterLive = (save: SaveV2, content: Content): SaveV2 =>
  save.at.week === B.CONCERT_WEEK ? toPhase(save, 'recap') : startChat(save, content);

function afterChat(save: SaveV2, content: Content): SaveV2 {
  if (save.at.week === B.CONCERT_WEEK) return startLive(save, content, false);
  const rushDue =
    save.rush === null &&
    !nothingToBuy(save) &&
    (save.at.week === B.SALE_WEEK || (save.at.week === B.RETURNS_WEEK && save.ticket !== 'won'));
  if (!rushDue) return toPhase(save, 'recap');
  const round = save.at.week === B.SALE_WEEK ? 'first' : 'returns';
  const rush = T.startRush(round, save.flags.practiced === 1, save.bond.c ?? 0);
  // Out of reach: the friend's card and the friend's seat.
  const proxy = save.money < T.tripCost('normal', rush.close);
  // The friend already has a seat and yours is out of reach: play what that settles, no rush.
  if (round === 'returns' && save.flags['ticket.friend'] === 1 && proxy) {
    return startLive({ ...save, flags: { ...save.flags, 'ticket.skip': 1 } }, content, false);
  }
  return { ...toPhase(save, 'milestone'), rush: { ...rush, proxy } };
}

// ---------- what is on screen ----------

export function currentEvent(save: SaveV2, content: Content) {
  if (save.at.phase !== 'live') return null;
  const event: GameEvent | undefined = content.events.find((e) => e.id === save.at.ref);
  const index = event?.steps.findIndex((s) => s.id === save.at.step) ?? -1;
  if (!event || index < 0) return null;
  const step = event.steps[index]!;
  return { event, step, index, picked: save.choices[`${event.id}.${step.id}`] };
}

export function currentChat(save: SaveV2, content: Content) {
  if (save.at.phase !== 'chat') return null;
  const chat = content.chats.find((c) => c.id === save.at.ref);
  const index = Number(save.at.step);
  const message = chat?.messages[index];
  if (!chat || !message) return null;
  return { chat, message, index, picked: save.choices[`${chat.id}.${index}`] };
}

const visibleNow = (save: SaveV2, content: Content) =>
  content.posts.filter((p) => p.week === save.at.week && matches(save, p.when));

/** Posts of this week that have not been marked read yet. */
export const unreadPosts = (save: SaveV2, content: Content): Post[] =>
  visibleNow(save, content).filter((p) => !save.seen.includes(p.id));

/** The timeline: everything read so far plus what is new, in content order. */
export function feed(save: SaveV2, content: Content): Post[] {
  const unread = new Set(unreadPosts(save, content).map((p) => p.id));
  return content.posts.filter((p) => save.seen.includes(p.id) || unread.has(p.id));
}

const readPosts = (save: SaveV2, content: Content): SaveV2 => ({
  ...save,
  seen: [...save.seen, ...unreadPosts(save, content).map((p) => p.id)],
});

// ---------- choices ----------

export const canAfford = (save: SaveV2, choice: Choice) => save.money + (choice.effect?.money ?? 0) >= 0;

function applyEffect(save: SaveV2, effect: Effect = {}): SaveV2 {
  return {
    ...save,
    energy: clamp(save.energy + (effect.energy ?? 0), 0, B.ENERGY_MAX),
    money: Math.max(0, save.money + (effect.money ?? 0)),
    // Bond never goes down.
    bond: { ...save.bond, c: Math.min(B.BOND_MAX, (save.bond.c ?? 0) + Math.max(0, effect['bond.c'] ?? 0)) },
  };
}

function choose(save: SaveV2, id: string, content: Content): SaveV2 {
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

function proceed(save: SaveV2, content: Content): SaveV2 {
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

// Flags hold numbers: the payment method saved at a sale.
const METHODS = [null, 'card', 'bank'] as const;

function ticket(save: SaveV2, action: TicketAction): SaveV2 {
  const rush = save.rush;
  if (save.at.phase !== 'milestone' || !rush || T.isOver(rush)) return save;
  let sit: T.SitDown | undefined;
  let rng = save.rng;
  if (action.type === 'ticket/sit' && rush.stage === 'sit') {
    const [value, next] = nextRandom(rng);
    rng = next;
    sit = { seed: Math.floor(value * 0x100000000), saved: METHODS[save.flags['pay.saved'] ?? 0] ?? null };
  }
  const next: RushState = T.act(rush, action, { money: save.money }, sit);
  if (next === rush) return save;
  const flags = { ...save.flags };
  if (action.type === 'ticket/method' && next.stage === 'prep' && next.method) {
    flags['pay.saved'] = METHODS.indexOf(next.method);
  }
  const out: SaveV2 = { ...save, rush: next, rng, flags };
  if (!T.isOver(next)) return out;
  // The stats panel reads these after the rush is gone.
  if (next.captchaMs) flags[`log.${save.at.week}.captchaMs`] = next.captchaMs;
  if (next.firstTapMs) flags[`log.${save.at.week}.firstTapMs`] = next.firstTapMs;
  if (next.stage === 'lost') return { ...out, ticket: 'lost' };
  // Proxy win is the friend's seat: nothing is charged and you still have no ticket.
  if (next.proxy) return { ...out, ticket: 'lost', flags: { ...flags, 'ticket.friend': 1 } };
  const tier = T.tierOf(next.section!);
  return {
    ...out,
    ticket: 'won',
    money: out.money - T.tripCost(tier, next.close),
    flags: { ...flags, 'ticket.near': tier === 'near' ? 1 : 0 },
  };
}

// ---------- entry points ----------

export function step(save: SaveV2, action: Action, content: Content): SaveV2 {
  switch (action.type) {
    case 'continue':
      return proceed(save, content);
    case 'plan':
      return canPlan(save, action.id) ? { ...save, plan: [...save.plan, action.id] } : save;
    case 'unplan':
      // Only the tapped slot goes; confirmReason says if what is left no longer works.
      if (save.at.phase !== 'plan' || save.plan[action.slot] === undefined) return save;
      return { ...save, plan: save.plan.filter((_, i) => i !== action.slot) };
    case 'confirmPlan': {
      if (confirmReason(save) !== null) return save;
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

/** Call once after loading: skips story that no longer exists. The store then ticks the rush. */
export function resume(save: SaveV2, content: Content): SaveV2 {
  const phase = save.at.phase;
  if (phase === 'live' && !currentEvent(save, content)) return playNext(save, content, 'live', save.queue);
  if (phase === 'chat' && !currentChat(save, content)) return playNext(save, content, 'chat', save.queue);
  return save;
}

/** Every action that needs no timestamp and is legal now (debug view and bot). */
export function legalActions(save: SaveV2, content: Content): Action[] {
  const candidates: Action[] = [
    { type: 'continue' },
    ...ACTION_IDS.map((id): Action => ({ type: 'plan', id })),
    ...save.plan.map((_, slot): Action => ({ type: 'unplan', slot })),
    { type: 'confirmPlan' },
    ...(currentEvent(save, content)?.step.choices ?? currentChat(save, content)?.message.choices ?? []).map(
      (c): Action => ({ type: 'choose', choice: c.id }),
    ),
  ];
  return candidates.filter((action) => step(save, action, content) !== save);
}
