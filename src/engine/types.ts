export const ACTION_IDS = ['browse', 'msg', 'content', 'rest', 'work', 'practice'] as const;
export type ActionId = (typeof ACTION_IDS)[number];

export type Phase = 'news' | 'plan' | 'live' | 'chat' | 'recap' | 'milestone';
export type TicketStatus = 'pending' | 'won' | 'lost';
export type Path = 'concert' | 'home';
export type Tier = 'normal' | 'near';
export type Section = 'A' | 'B' | 'C';
export type PayMethod = 'card' | 'bank';
export type LostReason =
  | 'slow-clock'
  | 'early-press'
  | 'late-login'
  | 'late-press'
  | 'reloaded'
  | 'captcha-slow'
  | 'seats-gone'
  | 'payment-timeout'
  | 'tab-reloaded'
  | 'night-stale'
  /** A session finished by an older version: only its result is known. */
  | 'earlier-version'
  | 'night-elsewhere'
  | 'night-slow'
  | 'faked';
export type RushNotice =
  | 'not-open'
  | 'captcha-wrong'
  | 'taken'
  | 'no-seats'
  | 'too-soon'
  | 'bank-refused'
  | 'pay-timeout';
/** Why an action card is greyed out. */
export type LockReason = 'not-planning' | 'already-practiced' | 'week-full' | 'once-a-week' | 'too-tired';
/** Why confirmPlan would be refused. */
export type ConfirmReason = 'not-planning' | 'week-not-full' | 'plan-too-tiring';
export type RushStage =
  | 'sit'
  | 'prep'
  | 'queue'
  | 'captcha'
  | 'map'
  | 'night'
  | 'pay'
  | 'jo-offer'
  | 'won'
  | 'lost';

/**
 * One ticket session. Times are wall-clock ms, 0 = not yet. Everything random comes from `seed`,
 * fixed when the player sits down, so nothing can be re-rolled.
 */
export interface RushState {
  /** first: the sale (week 5). returns: the night-time cancellations (week 6). */
  round: 'first' | 'returns';
  stage: RushStage;
  /** Playing for the friend: no money of your own is at stake. */
  proxy: boolean;
  practiced: boolean;
  /** Bond was high enough when the rush began: Jo's tab, Jo's watch and a shared room. */
  close: boolean;
  relaxed: boolean;
  seed: number;
  /** Sale: when booking opens. Night: when the window starts. */
  openAt: number;
  /** Id of the page load that holds the place in the queue or room. */
  page: string;
  /** The latest session time seen. Session time never goes back, whatever the device clock does. */
  seenAt: number;
  /** Added to the device clock to get session time; grows when the clock is turned back. */
  shiftMs: number;

  loggedIn: boolean;
  /** Payment saved before the sale, or picked at payment. */
  method: PayMethod | null;
  savedCard: boolean;
  clockOpen: boolean;
  /** How early the first early press was. */
  earlyMs: number;
  earlyCount: number;
  notOpen: boolean;
  refreshUntil: number;
  pressAt: number;
  joinAt: number;
  number: number;
  entryAt: number;
  reloaded: boolean;

  solvedAt: number;
  codeTries: number;
  section: Section | null;
  /** When the snapshot on screen was (or will be) taken. */
  snapAt: number;
  seat: number | null;
  /** How many times a tapped seat was already taken. */
  misses: number;
  /** For the report and the stats panel: time on the security characters and to the first seat tap. */
  captchaMs: number;
  /** On your own machine. */
  firstTapMs: number;
  /** The part of `misses` that happened on Jo's tab, and the first tap there. */
  tabMisses: number;
  tabFirstTapMs: number;
  /** Night: which section was on screen from when; null while none was. */
  views: { at: number; section: Section | null }[];

  tabUsed: boolean;
  onTab: boolean;
  tabAt: number;

  payUntil: number;
  agreed: boolean;
  verifyUntil: number;

  cooldownUntil: number;
  /** Bit per night ticket that showed up on a snapshot. */
  seenTickets: number;
  slowByMs: number;

  notice: RushNotice | null;
  lost: LostReason | null;
  /** Why your own machine failed, when Jo's tab was offered. */
  firstLost: LostReason | null;
}

export interface Save {
  v: 3;
  route: 'kpop' | 'bl';
  savedAt: number;
  build: string;
  player: { name: string; look: string };
  at: {
    year: number;
    chapter: number;
    week: number;
    phase: Phase;
    /** Event or chat id being played; "end" after the last week. */
    ref?: string;
    /** Event step id, or chat message index. */
    step?: string;
  };
  energy: number;
  money: number;
  bond: Record<string, number>;
  bias: string | null;
  plan: ActionId[];
  flags: Record<string, number>;
  choices: Record<string, string>;
  seen: string[];
  cards: Record<string, number>;
  memories: string[];
  terms: string[];
  games: Record<string, { plays: number; best: number }>;
  ticket: TicketStatus;
  rush: RushState | null;
  /** Events or chats still to play in the current phase. */
  queue: string[];
  rng: number;
}

/** @deprecated The screens still import the old names. */
export type SaveV2 = Save;
/** @deprecated */
export type SaveV1 = Save;

export interface Text {
  en: string;
  ko: string;
}

export interface When {
  did?: ActionId;
  'bond.c'?: string;
  ticket?: TicketStatus;
  path?: Path;
  /** The tier of the ticket you hold. */
  tier?: Tier;
}

export interface Effect {
  energy?: number;
  money?: number;
  'bond.c'?: number;
}

export interface Choice {
  id: string;
  text: Text;
  effect?: Effect;
  reply?: Text;
}

export interface EventStep {
  id: string;
  text?: Text;
  choices?: Choice[];
}

export interface GameEvent {
  id: string;
  weeks: [number, number];
  fixed: boolean;
  when?: When;
  tone: 'touching' | 'funny' | 'plain';
  source: string;
  steps: EventStep[];
}

export interface Post {
  id: string;
  week: number;
  account: string;
  kind: 'official' | 'fan' | 'trans' | 'friend';
  text: Text;
  tags?: string[];
  likes?: number;
  when?: When;
}

export interface ChatMessage {
  from?: string;
  text?: Text;
  choices?: Choice[];
}

export interface Chat {
  id: string;
  week: number;
  room: 'group' | 'dm.c';
  when?: When;
  messages: ChatMessage[];
}

export interface Content {
  events: GameEvent[];
  posts: Post[];
  chats: Chat[];
}

export type Action =
  | { type: 'continue' }
  | { type: 'plan'; id: ActionId }
  | { type: 'unplan'; slot: number }
  | { type: 'confirmPlan' }
  | { type: 'choose'; choice: string }
  | TicketAction;

/** `at` is wall-clock ms. `page` is stamped by the store, screens never set it. */
export type TicketAction = { page?: string } & (
  | { type: 'ticket/sit'; at: number; relaxed?: boolean }
  | { type: 'ticket/login'; at: number }
  | { type: 'ticket/method'; at: number; method: PayMethod }
  | { type: 'ticket/clock'; at: number }
  | { type: 'ticket/book'; at: number }
  | { type: 'ticket/refresh'; at: number }
  | { type: 'ticket/captcha'; at: number; text: string }
  | { type: 'ticket/section'; at: number; section: Section | null }
  | { type: 'ticket/pick'; at: number; seat: number }
  | { type: 'ticket/agree'; at: number }
  | { type: 'ticket/pay'; at: number }
  | { type: 'ticket/jo-tab'; at: number }
  | { type: 'ticket/jo-alert'; at: number }
  | { type: 'ticket/tick'; at: number }
  | { type: 'ticket/fakeLose'; at: number }
);
