// Shapes of the stage files (content/kpop/...), content/ui.json and content/terms.json, and the ids
// shared by the writer, the artist and the rules. The guide is content/README.md.
import type { Text } from './text';

export const MEMBERS = ['seoju', 'yeoun', 'hwimo', 'dodam', 'raon'] as const;
export type MemberId = (typeof MEMBERS)[number];

/** `std` comes in the album, `pob` with the preorder. */
export const CARD_VERSIONS = ['std', 'pob'] as const;
export type CardId = `card.${MemberId}.${(typeof CARD_VERSIONS)[number]}`;
export const CARD_IDS = MEMBERS.flatMap((m) => CARD_VERSIONS.map((v): CardId => `card.${m}.${v}`));

export const ITEMS = ['album', 'sleeves', 'toploader', 'sticker', 'note'] as const;
export type ItemId = (typeof ITEMS)[number] | CardId;

export const TRADERS = ['trader.1', 'trader.2', 'trader.3', 'trader.4', 'trader.5', 'trader.6'] as const;
/** People who can stand in an area. */
export const PEOPLE = ['keeper', 'tess', 'jo', 'leti', ...TRADERS, 'stranger.1', 'stranger.2', 'stranger.3'] as const;
export type PersonId = (typeof PEOPLE)[number];
/** `narr` is the narrator, `you` the player. */
export const SPEAKERS = ['narr', 'you', ...PEOPLE] as const;
export type SpeakerId = (typeof SPEAKERS)[number];

/** Sheet rows the artist adds to chars/street.png, after `passer.f`, in this order. */
export const NEW_SPRITES = ['keeper', ...TRADERS, 'passer.g', 'passer.h', 'passer.i', 'passer.j'] as const;
export const SPRITE_OF: Record<PersonId, string> = {
  keeper: 'keeper', tess: 'tess', jo: 'jo', leti: 'leti',
  'trader.1': 'trader.1', 'trader.2': 'trader.2', 'trader.3': 'trader.3',
  'trader.4': 'trader.4', 'trader.5': 'trader.5', 'trader.6': 'trader.6',
  'stranger.1': 'passer.g', 'stranger.2': 'passer.h', 'stranger.3': 'passer.i',
};

/** Keys: see content/README.md. Used both to test (`when`) and to change (`effect`) the save. */
export type When = Record<string, string>;
export type Effect = Record<string, number | string>;

export interface Line {
  id: string;
  who: SpeakerId;
  text: Text;
  when?: When;
}
export interface Choice {
  id: string;
  text: Text;
  when?: When;
  effect?: Effect;
  reply?: Line[];
}
export interface ChoiceLine {
  id: string;
  choices: Choice[];
}
export interface Scene {
  id: string;
  tone: 'touching' | 'funny' | 'plain';
  source: string;
  lines: (Line | ChoiceLine)[];
}

export interface Step {
  id: string;
  do: 'go' | 'talk' | 'use' | 'carry' | 'phone';
  /** go: area id. talk: person. use: thing. carry: person or thing. phone: post id. */
  target: string;
  item?: ItemId;
  scene?: string;
  /** Played when the step is finished. */
  after?: string;
  /** Coins the step costs; `short` is played instead when the wallet is smaller. */
  cost?: number;
  short?: string;
  give?: Partial<Record<ItemId, number>>;
  open?: 'album' | 'swap';
}
export interface Quest {
  id: string;
  kind: 'main' | 'side';
  title: Text;
  /** Used instead of `title` when `pull` is `bias`: the target is the preorder card. */
  titlePob?: Text;
  source: string;
  /** Side quests: the scene that offers it, and the coins it pays. */
  offer?: string;
  reward?: { money: number };
  steps: Step[];
}

export interface Stage {
  id: string;
  status: 'draft' | 'released';
  title: Text;
  coins: number;
  /** Area id and spot where the stage begins. */
  start: [string, string];
  members: { id: MemberId; name: Text; pick: string; pull: string; hit: string }[];
  items: { id: (typeof ITEMS)[number]; name: Text }[];
  intro: { askName: string; named: string; askBias: string; wake: string };
  cast: {
    who: PersonId;
    area: string;
    /** Exactly one of `spot` and `route`. */
    spot?: string;
    route?: string;
    /** Where the player stands to talk, when it is not next to them (a counter). */
    from?: string;
    facing?: 'up' | 'down' | 'left' | 'right';
    when?: When;
    /** Said when no quest step is waiting for this person. */
    talk?: string;
  }[];
  crowd: { area: string; route: string; count: number }[];
  things: { id: string; name: Text; scene: string; when?: When }[];
  /** Scenes that play once on entering an area. */
  enter: { area: string; scene: string; when?: When }[];
  quests: Quest[];
  /** Played after the three cards are flipped: all the same stranger, or all the bias. */
  album: { same: string; hit: string };
  challenge: {
    id: string;
    kind: 'swap';
    swaps: number;
    intro: string;
    /** The intro when the albums already gave the bias and the target is the preorder card. */
    introPob: string;
    confirm: string;
    won: string;
    missed: string;
    /** Played when she makes for the door while the swap is on; she stays. */
    leave?: string;
    /** `talk` is a scene with the lines `sign`, `yes`, `no`, `bye`. */
    traders: { who: (typeof TRADERS)[number]; talk: string }[];
  };
  /** `wonPob` replaces `won` when `pull` is `bias`. */
  clear: { won: Text; wonPob?: Text; missed: Text; next: Text };
  opens: string[];
}

export interface Post {
  id: string;
  kind: 'trade' | 'feed';
  /** `me` is the player. */
  account: string;
  text: Text;
  /** Used instead of `text` when `pull` is `bias`. */
  textPob?: Text;
  /** A `me` post: the label of the button that sends it. */
  button?: Text;
  replies?: { account: string; text: Text }[];
  when?: When;
}
export interface Chat {
  id: string;
  with: PersonId;
  when?: When;
  messages: (Line | ChoiceLine)[];
}
export interface Phone {
  posts: Post[];
  chats: Chat[];
}

export type Ui = Record<string, Text>;
export type Terms = Record<string, { word: Text; def: Text }>;

/** One stage's files. */
export interface Pack {
  stage: Stage;
  scenes: Scene[];
  phone: Phone;
  ui: Ui;
  terms: Terms;
}
