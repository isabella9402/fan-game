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
  type Side,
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
    things: cast.things ?? [],
    player: person(PLAYER, 'you', cast.at?.tile ?? spotOf(area, cast.start), cast.at?.dir ?? 'down', [], 0),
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
    const says = p.mute ? [] : own.length ? own : passerLines;
    const walker = person(p.id, p.sprite, spotOf(area, p.spot), p.facing, says, own.length ? 0 : passers);
    if (p.id.startsWith('passer.')) passers++;
    if (p.from) walker.from = spotOf(area, p.from);
    if (p.route) walker.route = p.route;
    world.people.push(walker);
    // Only the front of a queue keeps time.
    if (p.spot === 'queue-1') walker.waitMs = between(world, C.QUEUE_MS);
  }

  const own = cast.crowd.reduce((n, c) => n + c.count, 0);
  const counts = share(cast, crowd === undefined ? own : Math.max(0, Math.round(crowd) - cast.people.length));
  // A look already worn by someone named is not handed to the crowd as well.
  const looks = SPRITES.filter((s) => s.startsWith('passer.') && !cast.people.some((p) => p.id !== s && p.sprite === s && !p.id.startsWith('passer.')));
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

// ---------- where one can stand ----------

/** True for someone who has to stand still: being walked up to, or speaking. */
const held = (world: World, w: Walker) => world.target === w.id || world.bubble?.who === w.id;

const queues = new WeakMap<AreaData, Tile[]>();
/** The places of the queue, front first. */
function queuePlaces(area: AreaData): Tile[] {
  let places = queues.get(area);
  if (!places) {
    const number = (name: string) => Number(QUEUE_SPOT.exec(name)![1]);
    const names = Object.keys(area.spots).filter((name) => QUEUE_SPOT.test(name));
    queues.set(area, (places = names.sort((a, b) => number(a) - number(b)).map((name) => area.spots[name]!)));
  }
  return places;
}

/** Tiles no order may end on: somebody stands there, or the queue does. */
function takenTiles(world: World): Set<number> {
  const width = gridOf(world.area).width;
  const tiles = new Set(queuePlaces(world.area).map(([x, y]) => y * width + x));
  for (const w of world.people) {
    if (!w.next && (!w.path.length || held(world, w))) tiles.add(w.tile[1] * width + w.tile[0]);
  }
  return tiles;
}

/** Whether the player may stop on a tile: walkable, on the map, and nobody standing or queueing there. */
export function free(world: World, tx: number, ty: number): boolean {
  const grid = gridOf(world.area);
  return walkable(grid, [tx, ty]) && !takenTiles(world).has(ty * grid.width + tx);
}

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

/** The free tile among `tiles` that is cheapest to walk to, or null if none can be. */
function cheapest(world: World, tiles: Tile[], taken: ReadonlySet<number>): Tile | null {
  const grid = gridOf(world.area);
  const from = resting(world.player);
  const crowded = standingTiles(world, world.player);
  let best: Tile | null = null;
  let cost = Infinity;
  for (const near of tiles) {
    if (!walkable(grid, near) || taken.has(near[1] * grid.width + near[0])) continue;
    const route = findPath(grid, from, near, crowded);
    if (route && route.cost < cost) [best, cost] = [near, route.cost];
  }
  return best;
}

/** The free tile nearest to [x, y] (in tiles) that the player can reach. */
const nearestFree = (world: World, x: number, y: number, taken: ReadonlySet<number> = takenTiles(world)) =>
  nearestReachable(gridOf(world.area), resting(world.player), x, y, taken);

/**
 * Where to stand to talk to someone at `spot`: at their side, so neither hides the other; else
 * below; above only when nothing else can be reached.
 */
function approach(world: World, [x, y]: Tile): Tile {
  const taken = takenTiles(world).add(y * gridOf(world.area).width + x);
  return (
    cheapest(world, [[x - 1, y], [x + 1, y]], taken) ??
    cheapest(world, [[x, y + 1]], taken) ??
    cheapest(world, [[x, y - 1]], taken) ??
    nearestFree(world, x + 0.5, y + 0.5, taken)
  );
}

/** Their own place to be talked to from, if they have one and it is free; else next to them. */
function approachTo(world: World, other: Walker): Tile {
  const from = other.from;
  if (from && free(world, from[0], from[1])) return from;
  return from ? nearestFree(world, from[0] + 0.5, from[1] + 0.5) : approach(world, resting(other));
}

/** What the player asked for with a tap. */
export function tap(world: World, hit: Tap): void {
  if (hit.kind === 'person') {
    const other = world.people.find((w) => w.id === hit.id);
    if (other) order(world, approachTo(world, other), other.id);
    return;
  }
  if (hit.kind === 'prop') {
    const prop = world.area.props.find((p) => p.id === hit.id);
    if (!prop) return;
    const [w, h] = prop.solid ?? [1, 1];
    const tiles = Array.from({ length: w * h }, (_, i): Tile => [prop.at[0] + (i % w), prop.at[1] + Math.floor(i / w)]);
    // Below first: facing the thing is the nicer picture when two ways cost the same.
    const around = tiles.flatMap(([x, y]): Tile[] => [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]]);
    const near = around.filter((n) => !tiles.some((t) => same(t, n)));
    order(world, cheapest(world, near, takenTiles(world)) ?? nearestFree(world, prop.at[0] + 0.5, prop.at[1] + 0.5), prop.id);
    return;
  }
  const [x, y] = hit.tile;
  // The tile itself when the player can stop there, else the closest one where she can.
  order(world, nearestFree(world, x + 0.5, y + 0.5), null);
}

// ---------- time ----------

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

function sideOf(speaker: Tile, player: Tile): Side {
  const dx = player[0] - speaker[0];
  const dy = player[1] - speaker[1];
  if (dx && Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'above' : 'below';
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
  // Somebody has come to stand here since the order was given: move on to a free tile.
  const [x, y] = player.tile;
  if (!free(world, x, y)) {
    const thing = world.area.props.find((p) => p.id === world.target);
    if (thing) tap(world, { kind: 'prop', id: thing.id });
    else order(world, other ? approachTo(world, other) : nearestFree(world, x + 0.5, y + 0.5), world.target);
    return;
  }
  player.waitMs = 0;
  events.push({ type: 'arrived', tile: [player.tile[0], player.tile[1]], target: world.target });
  const used = world.area.props.find((p) => p.id === world.target);
  if (used) player.dir = facing(player.tile, used.at, player.dir);
  world.target = null;
  if (!other) return;
  player.dir = facing(player.tile, other.tile, player.dir);
  other.dir = facing(other.tile, player.tile, other.dir);
  if (other.lines.length) {
    const line = other.lines[other.said % other.lines.length]!;
    world.bubble = { who: other.id, line, msLeft: C.BUBBLE_MS, side: sideOf(other.tile, player.tile) };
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
    const spread = 1 + C.WAIT_SPREAD * (2 * random(world) - 1);
    // Nobody stops on the tile the player is on or heading for.
    const { player } = world;
    walker.waitMs = same(walker.tile, player.path.at(-1) ?? resting(player)) ? 0 : wait * spread;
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
  const places = queuePlaces(world.area);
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

/** The box a walker is seen in, in art pixels around their feet, the way they face now. */
export function body(walker: Walker): { left: number; right: number; top: number; bottom: number } {
  const [left, right, top] = C.BODIES[walker.sprite][walker.dir === 'down' ? 0 : walker.dir === 'up' ? 2 : 1];
  const mirrored = walker.dir === 'left';
  const [l, r] = [Math.max(left, -C.BODY_HALF_MAX), Math.min(right, C.BODY_HALF_MAX)];
  return { left: mirrored ? -r : l, right: mirrored ? -l : r, top, bottom: C.BODY_BOTTOM };
}

/**
 * The usable prop at or near a finger. `on`: on its footprint, or on the picture standing above it
 * where nobody could walk anyway. Otherwise within a thumb of the footprint.
 */
function thingAt(world: World, xPx: number, yPx: number, reach: number): { id: string; on: boolean } | null {
  let near: { id: string; on: boolean } | null = null;
  let best = Infinity;
  for (const prop of world.area.props) {
    if (!world.things.includes(prop.id)) continue;
    const [w, h] = prop.solid ?? [1, 1];
    const [left, top] = [prop.at[0] * TILE, prop.at[1] * TILE];
    const [right, bottom] = [left + w * TILE, top + h * TILE];
    const tile: Tile = [Math.floor(xPx / TILE), Math.floor(yPx / TILE)];
    const within = xPx >= left && xPx < right && yPx < bottom;
    if (within && (yPx >= top || (yPx >= top - TILE && !free(world, ...tile)))) return { id: prop.id, on: true };
    const dx = Math.abs(xPx - (left + right) / 2);
    const dy = Math.abs(yPx - (top + bottom) / 2);
    const d = Math.hypot(dx, dy);
    if (dx <= Math.max((right - left) / 2, reach) && dy <= Math.max((bottom - top) / 2, reach) && d < best) {
      [near, best] = [{ id: prop.id, on: false }, d];
    }
  }
  return near;
}

/**
 * What is under a finger at world art pixel (x, y). In order: a body that is under it (the one
 * drawn in front wins); a body just beside or above it; and, only where the player could not stand
 * anyway (wall, road, somebody's tile), anybody within a thumb (44 CSS px). Otherwise it is a walk
 * order: a tap on free floor next to somebody goes there.
 * `cssPerPx` is how many CSS px one art pixel takes on screen (zoom / devicePixelRatio).
 */
export function hit(world: World, xPx: number, yPx: number, cssPerPx: number = C.CSS_PER_PX): Tap {
  const reach = C.TOUCH_CSS_PX / 2 / cssPerPx;
  const side = C.MARGIN_CSS.side / cssPerPx;
  const head = C.MARGIN_CSS.head / cssPerPx;
  const tile: Tile = [Math.floor(xPx / TILE), Math.floor(yPx / TILE)];
  let found: string | null = null;
  // 2: on the body; 1: within its margin; 0: only within a thumb.
  let rank = -1;
  let front = -Infinity;
  let distance = Infinity;
  for (const w of world.people) {
    const [fx, fy] = feet(w);
    const box = body(w);
    const x = xPx - fx;
    const y = yPx - fy;
    const dx = Math.abs(x - (box.left + box.right) / 2);
    const dy = Math.abs(y - (box.top + box.bottom) / 2);
    const on = x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
    const near = x >= box.left - side && x <= box.right + side && y >= box.top - head && y <= box.bottom;
    const thumb = dx <= Math.max((box.right - box.left) / 2, reach) && dy <= Math.max((box.bottom - box.top) / 2, reach);
    const its = on ? 2 : near ? 1 : thumb ? 0 : -1;
    if (its < 0 || its < rank) continue;
    // Only bodies under the finger hide one another; otherwise the nearest middle decides.
    const row = its === 2 ? fy : -Infinity;
    const d = Math.hypot(dx, dy);
    if (its > rank || row > front || (row === front && d < distance)) [found, rank, front, distance] = [w.id, its, row, d];
  }
  if (found && rank > 0) return { kind: 'person', id: found };
  const thing = thingAt(world, xPx, yPx, reach);
  if (thing?.on) return { kind: 'prop', id: thing.id };
  const open = free(world, ...tile);
  if (found && !open) return { kind: 'person', id: found };
  if (thing && !open) return { kind: 'prop', id: thing.id };
  // Other props are walked to like any other place.
  return { kind: 'walk', tile };
}
