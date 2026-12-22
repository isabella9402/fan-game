export const ACTION_IDS = ['browse', 'msg', 'content', 'rest', 'work', 'practice'] as const;
export type ActionId = (typeof ACTION_IDS)[number];

export type Phase = 'news' | 'plan' | 'live' | 'chat' | 'recap' | 'milestone';
export type TicketStatus = 'pending' | 'won' | 'lost';
export type Path = 'concert' | 'home';
export type Tier = 'normal' | 'near';
export type LostReason = 'sold-out-before-turn' | 'seats-gone' | 'faked';
/** Why an action card is greyed out. */
export type LockReason = 'not-planning' | 'already-practiced' | 'week-full' | 'once-a-week' | 'too-tired';
/** Why confirmPlan would be refused. */
export type ConfirmReason = 'not-planning' | 'week-not-full' | 'plan-too-tiring';
export type QueueGroup = 'front' | 'middle' | 'back';
export type RushStage = 'choose' | 'countdown' | 'queue' | 'map' | 'code' | 'won' | 'lost';

export interface RushState {
  round: 'first' | 'returns';
  stage: RushStage;
  tier: Tier | null;
  /** Playing for the friend: no money of your own is at stake. */
  proxy: boolean;
  practiced: boolean;
  /** Bond was high enough when the rush began: extra tab and shared room. */
  close: boolean;
  tabUsed: boolean;
  group: QueueGroup | null;
  /** Free seats at the moment the map opened, in the order other people take them. */
  seats: number[];
  /** When the map opened, wall-clock ms: a reload or a call does not stop it. */
  mapAt: number;
  perSec: number;
  seat: number | null;
  code: string | null;
  /** How many times the picked seat was taken while typing. */
  misses: number;
}

export interface SaveV1 {
  v: 1;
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
  | { type: 'ticket/choose'; tier: Tier }
  | { type: 'ticket/proxy' }
  | { type: 'ticket/press'; at: number; zeroAt: number }
  | { type: 'ticket/openMap'; at: number; relaxed?: boolean }
  | { type: 'ticket/pick'; at: number; seat: number }
  | { type: 'ticket/enter'; at: number; code: string }
  | { type: 'ticket/tick'; at: number }
  | { type: 'ticket/fakeLose' };
