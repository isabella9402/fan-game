// The walkable world: map data (content/areas/*.json), who is in it, and the state `tick` advances.
// Plain data only: no DOM, canvas, React, clock or random here or anywhere in src/world.

/** Side of a map tile in art pixels. */
export const TILE = 16;

/** Sprite sheet rows, top to bottom. A person's `sprite` is one of these. */
export const SPRITES = [
  'you',
  'jo',
  'tess',
  'leti',
  'passer.a',
  'passer.b',
  'passer.c',
  'passer.d',
  'passer.e',
  'passer.f',
  // Stage 3: the shopkeeper, the six traders and four more passers.
  'keeper',
  'trader.1',
  'trader.2',
  'trader.3',
  'trader.4',
  'trader.5',
  'trader.6',
  'passer.g',
  'passer.h',
  'passer.i',
  'passer.j',
] as const;
export type SpriteId = (typeof SPRITES)[number];

/** One frame of the sheet, in art pixels. */
export const SPRITE = {
  w: 26,
  h: 40,
  /** Row of the frame the shoe soles stand on, and the column of its middle axis. */
  feet: 37,
  axis: 13,
  /** How far below the top of the tile the soles are drawn. */
  footInTile: 13,
  /** Columns left to right. "side" faces right; left is the same frame mirrored. */
  columns: [
    'down.stand', 'down.step1', 'down.step2',
    'side.stand', 'side.step1', 'side.step2',
    'up.stand', 'up.step1', 'up.step2',
  ],
} as const;

export type Dir = 'up' | 'down' | 'left' | 'right';
/** [column, row] on the map, from the top left. */
export type Tile = [x: number, y: number];

/** Story condition on a prop or a person. The walk test has none. */
export type When = Record<string, string>;

// ---------- map data ----------

export interface PropData {
  id: string;
  /** Top left tile of the footprint. The art's bottom edge sits on the footprint's bottom row. */
  at: Tile;
  /** Name of the picture. */
  art: string;
  /** Tiles that cannot be walked on, [width, height] from `at`. Absent: decoration. */
  solid?: [w: number, h: number];
  when?: When;
}

export interface ExitData {
  at: Tile;
  to: string;
  spot: string;
}

export interface RoutePoint {
  spot: string;
  /** Seconds to stand there before walking on. */
  waitS: number;
}

export interface AreaData {
  id: string;
  /** Colour around an area smaller than the screen. */
  surround?: string;
  /** One string per row, one character per tile. */
  rows: string[];
  /** Character to tile art name. */
  legend: Record<string, string>;
  /** The legend characters that cannot be walked on. */
  solid: string[];
  props: PropData[];
  spots: Record<string, Tile>;
  exits: ExitData[];
  /** A route is a loop: after its last point a walker goes back to the first. */
  routes: Record<string, RoutePoint[]>;
}

// ---------- who is there ----------

/** Someone who stands at a spot. */
export interface Standing {
  id: string;
  sprite: SpriteId;
  /** Where they stand, or where their route begins. */
  spot: string;
  facing: Dir;
  /** The loop they walk instead of standing. */
  route?: string;
  /** Where the player stands to talk to them, when not beside them (a counter is between). */
  from?: string;
  /** No speech bubble: what they say is the game's dialogue. */
  mute?: boolean;
}

/** Passers-by are a number of people on a route; their ids follow on from the named ones. */
export interface Crowd {
  route: string;
  count: number;
}

export interface CastData {
  area: string;
  /** Where the player starts, a spot name. */
  start: string;
  /** The exact place, when a saved game puts her there instead. */
  at?: { tile: Tile; dir: Dir };
  /** Ids of the props a finger can use. The walk test has none. */
  things?: string[];
  people: Standing[];
  crowd: Crowd[];
}

export type Speaker = 'jo' | 'tess' | 'leti' | 'passer';

/** One line a tapped person can say (content/walk/bubbles.json). */
export interface BubbleLine {
  id: string;
  who: Speaker;
  en: string;
  ko: string;
}

// ---------- state ----------

/** One person on the move or standing. Changed in place by `tick`. */
export interface Walker {
  id: string;
  sprite: SpriteId;
  /** The tile the feet are on; while moving, the tile being left. */
  tile: Tile;
  /** The tile being walked into, null while standing. */
  next: Tile | null;
  /** 0 to 1, how far from `tile` to `next`. */
  progress: number;
  dir: Dir;
  /** Tiles still to walk after `next`. */
  path: Tile[];
  /** The loop this person walks, null for those who stand and for the player. */
  route: string | null;
  /** Index of the route point being walked to. */
  leg: number;
  /** Time left standing at a route point. */
  waitMs: number;
  /** Time spent waiting for someone in the way. */
  blockedMs: number;
  /** Time walked, for the step frames. */
  walkMs: number;
  /** See `Standing.from`. */
  from?: Tile;
  /** Line ids this person says in turn. */
  lines: string[];
  said: number;
}

export type Side = 'left' | 'right' | 'below' | 'above';

export interface Bubble {
  who: string;
  line: string;
  msLeft: number;
  /** Where the player stood, seen from the speaker, when the line began. */
  side: Side;
}

/** Everything that moves. It lives beside the store, never in it, and is rebuilt on entry. */
export interface World {
  area: AreaData;
  /** See `CastData.things`. */
  things: string[];
  player: Walker;
  people: Walker[];
  /** The person or thing the player is walking to. */
  target: string | null;
  bubble: Bubble | null;
  /** Time simulated so far, and what is left below one fixed step. */
  ms: number;
  carryMs: number;
  /** Seeded stream for the passers-by. */
  rng: number;
}

/** What a tap hit: someone or something to walk up to, or a place to walk to. */
export type Tap = { kind: 'person'; id: string } | { kind: 'prop'; id: string } | { kind: 'walk'; tile: Tile };

/** What happened during a tick. */
export type WorldEvent = { type: 'arrived'; tile: Tile; target: string | null };
