// The street in motion. `tick` changes the world in place in fixed steps; everything random comes
// from `world.rng`, so the same seed and the same taps give the same street.
import { nextRandom } from '../engine/rng';
import { collisionGrid, walkable, type Grid } from './grid';
import { findPath, nearestReachable } from './path';
import * as C from './tune';
import {
  SPRITE,
  SPRITES,
  TILE,
  type AreaData,
  type BubbleLine,
  type CastData,
  type Dir,
  type SpriteId,
  type Tap,
  type Tile,
  type Walker,
  type World,
  type WorldEvent,
} from './types';

const PLAYER = 'you';
const QUEUE_SPOT = /^queue-(\d+)$/;

const grids = new WeakMap<AreaData, Grid>();
function gridOf(area: AreaData): Grid {
  let grid = grids.get(area);
  if (!grid) grids.set(area, (grid = collisionGrid(area)));
  return grid;
}

function random(world: World): number {
  const [value, rng] = nextRandom(world.rng);
  world.rng = rng;
  return value;
}

const same = (a: Tile, b: Tile) => a[0] === b[0] && a[1] === b[1];
/** Where a walker is once the step under way is over. */
const resting = (w: Walker): Tile => w.next ?? w.tile;

function facing(from: Tile, to: Tile, now: Dir): Dir {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  if (!dx && !dy) return now;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

/** Tiles someone is standing on: dearer to walk through. */
function standingTiles(world: World, except: Walker): Set<number> {
  const width = gridOf(world.area).width;
  const tiles = new Set<number>();
  for (const w of world.people) {
    if (w !== except && !w.next) tiles.add(w.tile[1] * width + w.tile[0]);
  }
  return tiles;
}

function person(id: string, sprite: SpriteId, tile: Tile, dir: Dir, lines: string[], said: number): Walker {
  return {
    id,
    sprite,
    tile: [tile[0], tile[1]],
    next: null,
    progress: 0,
    dir,
    path: [],
    route: null,
    leg: 0,
    waitMs: 0,
    blockedMs: 0,
    walkMs: 0,
    lines,
    said,
  };
}

const spotOf = (area: AreaData, name: string): Tile => {
  const tile = area.spots[name];
  if (!tile) throw new Error(`no spot "${name}" in ${area.id}`);
  return tile;
};

/** The loop of a route as one list of tiles, each with the point it is heading for. */
function loopTiles(area: AreaData, name: string): { tile: Tile; leg: number; rest: Tile[] }[] {
  const points = area.routes[name]!.map((p) => spotOf(area, p.spot));
  return points.flatMap((to, leg) => {
    const from = points[(leg + points.length - 1) % points.length]!;
    const path = findPath(gridOf(area), from, to)?.path ?? [];
    return path.map((tile, i) => ({ tile, leg, rest: path.slice(i + 1) }));
  });
}

/** Shares `total` walkers among the routes in the proportions of the cast, to the last one. */
function share(cast: CastData, total: number): number[] {
  const sum = cast.crowd.reduce((n, c) => n + c.count, 0);
  let given = 0;
  let due = 0;
  return cast.crowd.map((c) => {
    due += (c.count * total) / sum;
    const count = Math.round(due) - given;
    given += count;
    return count;
  });
}

/**
 * `crowd` is how many people are on the street besides the player (default: the cast's own count).
 * The named ones stand where the cast says; the rest walk the routes.
 */
export function createWorld(area: AreaData, cast: CastData, lines: BubbleLine[], seed: number, crowd?: number): World {
  const linesOf = (who: string) => lines.filter((l) => l.who === who).map((l) => l.id);
  const passerLines = linesOf('passer');
  const world: World = {
    area,
    player: person(PLAYER, 'you', spotOf(area, cast.start), 'down', [], 0),
    people: [],
    target: null,
    bubble: null,
    ms: 0,
    carryMs: 0,
    rng: seed >>> 0,
  };

  // Passers start at different lines, so two side by side do not repeat each other.
  let passers = 0;
  for (const p of cast.people) {
    const own = linesOf(p.id);
    const walker = person(p.id, p.sprite, spotOf(area, p.spot), p.facing, own.length ? own : passerLines, own.length ? 0 : passers);
    if (p.id.startsWith('passer.')) passers++;
    world.people.push(walker);
    // Only the front of a queue keeps time.
    if (p.spot === 'queue-1') walker.waitMs = between(world, C.QUEUE_MS);
  }

  const own = cast.crowd.reduce((n, c) => n + c.count, 0);
  const counts = share(cast, crowd === undefined ? own : Math.max(0, Math.round(crowd) - cast.people.length));
  const looks = SPRITES.filter((s) => s.startsWith('passer.'));
  cast.crowd.forEach(({ route }, r) => {
    const loop = loopTiles(area, route);
    const offset = random(world);
    for (let i = 0; i < counts[r]!; i++) {
      // Spread evenly along the loop, so a route does not set off in a lump.
      const at = loop[Math.floor(((i + offset) / counts[r]!) * loop.length) % loop.length]!;
      const n = ++passers;
      const walker = person(`passer.${String(n).padStart(2, '0')}`, looks[(n - 1) % looks.length]!, at.tile, 'down', passerLines, n - 1);
      walker.route = route;
      walker.leg = at.leg;
      walker.path = at.rest.map(([x, y]): Tile => [x, y]);
      if (walker.path[0]) walker.dir = facing(walker.tile, walker.path[0], walker.dir);
      world.people.push(walker);
    }
  });
  return world;
}

const between = (world: World, range: { min: number; max: number }) => range.min + (range.max - range.min) * random(world);

// ---------- orders ----------

/** Sends the player to `goal`, keeping the step already being taken. */
function order(world: World, goal: Tile, target: string | null) {
  const player = world.player;
  const grid = gridOf(world.area);
  const crowded = standingTiles(world, player);
  if (player.next) {
    // Mid-step: turn back at once if that is the shorter way from where the feet are.
    const ahead = findPath(grid, player.next, goal, crowded);
    const back = findPath(grid, player.tile, goal, crowded);
    if (ahead && back && back.cost + player.progress * C.STEP_COST < ahead.cost + (1 - player.progress) * C.STEP_COST) {
      [player.tile, player.next] = [player.next, player.tile];
      player.progress = 1 - player.progress;
      player.dir = facing(player.tile, player.next, player.dir);
      player.path = back.path;
    } else player.path = ahead?.path ?? [];
  } else player.path = findPath(grid, player.tile, goal, crowded)?.path ?? [];
  world.target = target;
  // For the player `waitMs` means: an arrival still to be announced.
  player.waitMs = 1;
}

/** The free tile beside any of `tiles` that is cheapest to walk to; else the nearest one can get. */
function beside(world: World, tiles: Tile[]): Tile {
  const grid = gridOf(world.area);
  const from = resting(world.player);
  const crowded = standingTiles(world, world.player);
  let best: Tile | null = null;
  let cost = Infinity;
  for (const [x, y] of tiles) {
    // Below first: face to face is the nicer picture when two ways cost the same.
    for (const near of [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]] as Tile[]) {
      if (!walkable(grid, near) || tiles.some((t) => same(t, near))) continue;
      const route = findPath(grid, from, near, crowded);
      if (!route) continue;
      // Not on top of somebody else, if there is another side.
      const price = route.cost + (crowded.has(near[1] * grid.width + near[0]) ? C.PERSON_COST : 0);
      if (price < cost) [best, cost] = [near, price];
    }
  }
  return best ?? nearestReachable(grid, from, tiles[0]![0] + 0.5, tiles[0]![1] + 0.5);
}

/** What the player asked for with a tap. */
export function tap(world: World, hit: Tap): void {
  const grid = gridOf(world.area);
  if (hit.kind === 'person') {
    const other = world.people.find((w) => w.id === hit.id);
    if (!other) return;
    const spot = resting(other);
    // Already next to them: stay and talk.
    const near = Math.abs(spot[0] - world.player.tile[0]) + Math.abs(spot[1] - world.player.tile[1]) === 1;
    order(world, near && !world.player.next ? world.player.tile : beside(world, [spot]), other.id);
    return;
  }
  if (hit.kind === 'prop') {
    const prop = world.area.props.find((p) => p.id === hit.id);
    if (!prop) return;
    const [w, h] = prop.solid ?? [1, 1];
    const tiles = Array.from({ length: w * h }, (_, i): Tile => [prop.at[0] + (i % w), prop.at[1] + Math.floor(i / w)]);
    order(world, beside(world, tiles), prop.id);
    return;
  }
  const [x, y] = hit.tile;
  // The tile itself when it can be walked to, else the closest one that can.
  order(world, nearestReachable(grid, resting(world.player), x + 0.5, y + 0.5), null);
}

// ---------- time ----------

/** True for someone who has to stand still: being walked up to, or speaking. */
const held = (world: World, w: Walker) => world.target === w.id || world.bubble?.who === w.id;

function startStep(walker: Walker, over: number) {
  walker.next = walker.path.shift()!;
  walker.dir = facing(walker.tile, walker.next, walker.dir);
  walker.progress = over;
  walker.blockedMs = 0;
}

/** Moves a walker along the step under way; true when a tile was reached. */
function glide(walker: Walker, speed: number): boolean {
  walker.progress += (speed * C.STEP_MS) / 1000;
  walker.walkMs += C.STEP_MS;
  if (walker.progress < 1) return false;
  walker.tile = walker.next!;
  walker.next = null;
  walker.progress -= 1;
  return true;
}

function movePlayer(world: World, events: WorldEvent[]) {
  const player = world.player;
  const arrived = player.next ? glide(player, C.PLAYER_SPEED) : false;
  // The player never waits for anyone: others make way.
  if (!player.next && player.path.length) startStep(player, arrived ? player.progress : 0);
  if (player.next || player.path.length) return;
  player.progress = 0;
  player.walkMs = 0;
  if (!player.waitMs) return;
  const other = world.people.find((w) => w.id === world.target);
  // Someone on the move finishes their step first.
  if (other?.next) return;
  player.waitMs = 0;
  events.push({ type: 'arrived', tile: [player.tile[0], player.tile[1]], target: world.target });
  world.target = null;
  if (!other) return;
  player.dir = facing(player.tile, other.tile, player.dir);
  other.dir = facing(other.tile, player.tile, other.dir);
  if (other.lines.length) {
    world.bubble = { who: other.id, line: other.lines[other.said % other.lines.length]!, msLeft: C.BUBBLE_MS };
    other.said++;
  }
}

function nextLeg(world: World, walker: Walker) {
  const points = world.area.routes[walker.route!]!;
  walker.leg = (walker.leg + 1) % points.length;
  const to = spotOf(world.area, points[walker.leg]!.spot);
  walker.path = findPath(gridOf(world.area), walker.tile, to, standingTiles(world, walker))?.path ?? [];
}

/** How many people are on, or stepping onto, each tile. */
function occupancy(world: World): Map<number, number> {
  const width = gridOf(world.area).width;
  const taken = new Map<number, number>();
  const add = ([x, y]: Tile) => taken.set(y * width + x, (taken.get(y * width + x) ?? 0) + 1);
  for (const w of [world.player, ...world.people]) add(resting(w));
  return taken;
}

function moveWalker(world: World, walker: Walker, taken: Map<number, number>) {
  const arrived = walker.next ? glide(walker, C.WALKER_SPEED) : false;
  if (walker.next) return;
  if (arrived && !walker.path.length && walker.route) {
    const wait = world.area.routes[walker.route]![walker.leg]!.waitS * 1000;
    walker.waitMs = wait * (1 + C.WAIT_SPREAD * (2 * random(world) - 1));
  }
  // Only the queue walks without a route: at the end of it, face the door end of the line.
  if (arrived && !walker.path.length && !walker.route) {
    const door = world.area.spots['queue-1'];
    walker.dir = door && same(walker.tile, door) ? 'up' : 'right';
  }
  if (held(world, walker)) {
    walker.progress = 0;
    walker.walkMs = 0;
    return;
  }
  if (!walker.path.length) {
    if (!walker.route) return;
    walker.progress = 0;
    walker.walkMs = 0;
    walker.waitMs -= C.STEP_MS;
    if (walker.waitMs > 0) return;
    walker.waitMs = 0;
    nextLeg(world, walker);
    if (!walker.path.length) return;
  }
  const [x, y] = walker.path[0]!;
  const width = gridOf(world.area).width;
  // Someone there: wait a moment, then walk through. Nobody can be held up for longer.
  if ((taken.get(y * width + x) ?? 0) > 0 && walker.blockedMs < C.YIELD_MS) {
    walker.blockedMs += C.STEP_MS;
    walker.progress = 0;
    walker.walkMs = 0;
    return;
  }
  startStep(walker, arrived ? walker.progress : 0);
  taken.set(y * width + x, (taken.get(y * width + x) ?? 0) + 1);
}

/** Now and then the front of the queue goes to the back and everyone else moves up. */
function shuffleQueue(world: World) {
  const places = Object.keys(world.area.spots)
    .filter((name) => QUEUE_SPOT.test(name))
    .sort((a, b) => Number(QUEUE_SPOT.exec(a)![1]) - Number(QUEUE_SPOT.exec(b)![1]))
    .map((name) => world.area.spots[name]!);
  const queue: Walker[] = [];
  for (const place of places) {
    const w = world.people.find((p) => !p.route && same(p.path.at(-1) ?? resting(p), place));
    if (!w) return;
    queue.push(w);
  }
  if (queue.length < 2) return;
  const front = queue[0]!;
  const settled = queue.every((w) => !w.next && !w.path.length);
  if (!settled || queue.some((w) => held(world, w))) return;
  front.waitMs -= C.STEP_MS;
  if (front.waitMs > 0) return;
  front.waitMs = 0;
  queue[1]!.waitMs = between(world, C.QUEUE_MS);
  const grid = gridOf(world.area);
  queue.forEach((w, i) => {
    const to = places[(i + places.length - 1) % places.length]!;
    w.path = findPath(grid, w.tile, to, standingTiles(world, w))?.path ?? [];
  });
}

function step(world: World, events: WorldEvent[]) {
  if (world.bubble) {
    world.bubble.msLeft -= C.STEP_MS;
    if (world.bubble.msLeft <= 0) world.bubble = null;
  }
  movePlayer(world, events);
  shuffleQueue(world);
  const taken = occupancy(world);
  for (const walker of world.people) moveWalker(world, walker, taken);
}

/** Advances the world. A long gap (a sleeping tab) counts as a quarter of a second. */
export function tick(world: World, ms: number): WorldEvent[] {
  const events: WorldEvent[] = [];
  world.carryMs += Math.min(C.MAX_TICK_MS, Math.max(0, ms));
  // The margin keeps a frame of exactly 1/60 s from slipping to the next call.
  while (world.carryMs >= C.STEP_MS - 1e-6) {
    world.carryMs -= C.STEP_MS;
    world.ms += C.STEP_MS;
    step(world, events);
  }
  return events;
}

// ---------- reading the world ----------

/** Where the soles are drawn, in world art pixels. */
export function feet(walker: Walker): [x: number, y: number] {
  const [x, y] = walker.tile;
  const [nx, ny] = walker.next ?? walker.tile;
  const along = walker.next ? walker.progress : 0;
  return [(x + (nx - x) * along) * TILE + TILE / 2, (y + (ny - y) * along) * TILE + SPRITE.footInTile];
}

const ROW: Record<Dir, number> = { down: 0, left: 3, right: 3, up: 6 };
const STRIDE = [1, 0, 2, 0];

/** The sheet column to draw, and whether to mirror it. */
export function frame(walker: Walker): { column: number; mirrored: boolean } {
  const stride = walker.next ? STRIDE[Math.floor(walker.walkMs / C.FRAME_MS) % STRIDE.length]! : 0;
  return { column: ROW[walker.dir] + stride, mirrored: walker.dir === 'left' };
}

/**
 * What is under a finger at world art pixel (x, y). People reach at least 44 CSS px; of those
 * under the finger the one whose middle is nearest wins; otherwise it is a walk order.
 * `cssPerPx` is how many CSS px one art pixel takes on screen (zoom / devicePixelRatio).
 */
export function hit(world: World, xPx: number, yPx: number, cssPerPx: number = C.CSS_PER_PX): Tap {
  const reach = C.TOUCH_CSS_PX / 2 / cssPerPx;
  const halfWidth = Math.max(C.BODY.halfWidth, reach);
  const halfHeight = Math.max(C.BODY.halfHeight, reach);
  let found: string | null = null;
  let distance = Infinity;
  for (const w of world.people) {
    const [x, y] = feet(w);
    const dx = Math.abs(xPx - x);
    const dy = Math.abs(yPx - (y - C.BODY.middle));
    if (dx > halfWidth || dy > halfHeight) continue;
    const d = Math.hypot(dx, dy);
    if (d < distance) [found, distance] = [w.id, d];
  }
  if (found) return { kind: 'person', id: found };
  // Nothing in the walk test can be used, so props are walked to like any other place.
  return { kind: 'walk', tile: [Math.floor(xPx / TILE), Math.floor(yPx / TILE)] };
}
