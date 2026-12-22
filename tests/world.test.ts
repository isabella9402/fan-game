// The street in motion: paths, taps, yielding, the queue, and nobody ever stuck (tech.md, S4).
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { nextRandom } from '../src/engine/rng';
import { BUBBLES, CAST, STREET } from '../src/world/data';
import { collisionGrid, walkable } from '../src/world/grid';
import { findPath } from '../src/world/path';
import { TILE, type Tile, type Walker, type World, type WorldEvent } from '../src/world/types';
import { createWorld, feet, frame, free, hit, tap, tick } from '../src/world/world';

const grid = collisionGrid(STREET);
const FRAME = 1000 / 60;
/** The block of the first walk test, as it was counted before the map grew round it. */
const old = (x: number, y: number): Tile => [x + 16, y + 18];
const open = grid.blocked.flatMap((b, i): Tile[] => (b ? [] : [[i % grid.width, Math.floor(i / grid.width)]]));
const next = (w: Walker): Tile => w.next ?? w.tile;
const at = (a: Tile, b: Tile) => a[0] === b[0] && a[1] === b[1];
const apart = (a: Tile, b: Tile) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

const make = (seed = 1, crowd?: number) => createWorld(STREET, CAST, BUBBLES, seed, crowd);
/** Only the player and the named ones: nothing moves unless asked. */
const quiet = () => make(1, CAST.people.length);
const get = (world: World, id: string) => world.people.find((w) => w.id === id)!;

/** Ticks frame by frame for `ms`, collecting events. */
function run(world: World, ms: number): WorldEvent[] {
  const events: WorldEvent[] = [];
  for (let t = 0; t < ms - 1e-6; t += FRAME) events.push(...tick(world, FRAME));
  return events;
}
const walkTo = (world: World, tile: Tile) => tap(world, { kind: 'walk', tile });
/** Ticks until the order under way is done: the queue moves on again soon after. */
function arrive(world: World) {
  for (let i = 0; i < 60 * 30; i++) if (tick(world, FRAME).length) return;
  throw new Error('never arrived');
}

function shortest(from: Tile, to: Tile): number {
  const distance = new Map([[`${from}`, 0]]);
  const list = [from];
  for (const [x, y] of list) {
    for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Tile[]) {
      if (!walkable(grid, n) || distance.has(`${n}`)) continue;
      distance.set(`${n}`, distance.get(`${[x, y]}`)! + 1);
      list.push(n);
    }
  }
  return distance.get(`${to}`)!;
}

const turns = (from: Tile, path: Tile[]) => {
  const moves = path.map((t, i) => `${t[0] - (path[i - 1] ?? from)[0]},${t[1] - (path[i - 1] ?? from)[1]}`);
  return moves.filter((m, i) => i > 0 && m !== moves[i - 1]).length;
};

describe('paths on the street', () => {
  const anywhere = fc.constantFrom(...open);

  it('steps one tile at a time over walkable ground, and is as short as can be', () => {
    fc.assert(
      fc.property(anywhere, anywhere, (from, to) => {
        const { path } = findPath(grid, from, to)!;
        path.forEach((tile, i) => {
          expect(walkable(grid, tile)).toBe(true);
          expect(apart(tile, path[i - 1] ?? from)).toBe(1);
        });
        expect(path.at(-1) ?? from).toEqual(to);
        expect(path).toHaveLength(shortest(from, to));
      }),
      { numRuns: 150 },
    );
  });

  it('turns once across open pavement instead of climbing stairs', () => {
    expect(turns(old(2, 16), findPath(grid, old(2, 16), old(10, 21))!.path)).toBe(1);
  });

  it('goes round a standing person, but walks through where there is no way round', () => {
    const index = ([x, y]: Tile) => y * grid.width + x;
    const person = index(old(8, 17));
    const round = findPath(grid, old(6, 17), old(10, 17), new Set([person]))!.path;
    expect(round).not.toContainEqual(old(8, 17));
    // A passage two tiles wide, both taken: still passable.
    const wall = new Set([index(old(10, 13)), index(old(11, 13))]);
    expect(findPath(grid, old(10, 11), old(10, 16), wall)).not.toBeNull();
  });
});

describe('walking', () => {
  it('walks the player to a tapped tile at 5 tiles a second and says when it gets there', () => {
    const world = quiet();
    const from = world.player.tile;
    walkTo(world, old(2, 17));
    const length = shortest(from, old(2, 17));
    expect(run(world, (length / 5) * 1000 - 100)).toEqual([]);
    expect(run(world, 200)).toEqual([{ type: 'arrived', tile: old(2, 17), target: null }]);
    expect(world.player).toMatchObject({ tile: old(2, 17), next: null, path: [] });
    expect(run(world, 1000)).toEqual([]);
  });

  it('goes to the nearest free tile when a wall or a shop front is tapped', () => {
    const world = quiet();
    walkTo(world, old(15, 6)); // inside the album shop, nearer its door than its back
    run(world, 5000);
    expect(world.player.tile).toEqual(old(15, 7));
    walkTo(world, [-3, 99]);
    run(world, 20_000);
    expect(walkable(grid, world.player.tile)).toBe(true);
    expect(world.player.tile).toEqual([1, 69]);
  });

  it('turns back at once when asked to', () => {
    const world = quiet();
    walkTo(world, old(22, 8));
    run(world, 1000);
    const [x] = feet(world.player);
    walkTo(world, old(2, 8));
    run(world, 100);
    expect(feet(world.player)[0]).toBeLessThan(x);
  });

  it('draws the sheet column for the way someone faces and walks', () => {
    const world = quiet();
    expect(frame(world.player)).toEqual({ column: 0, mirrored: false });
    walkTo(world, old(20, 11));
    run(world, 200);
    const columns = new Set<number>();
    for (let i = 0; i < 40; i++) {
      tick(world, FRAME);
      columns.add(frame(world.player).column);
    }
    expect([...columns].sort()).toEqual([3, 4, 5]);
    expect(feet(world.player)[1]).toBe(old(0, 11)[1] * TILE + 13);
    expect(frame({ ...world.player, dir: 'left', next: null })).toEqual({ column: 3, mirrored: true });
    expect(frame({ ...world.player, dir: 'up', next: null }).column).toBe(6);
  });
});

describe('walking up to someone', () => {
  it('stops beside them, turns both to face, and says their next line', () => {
    const world = quiet();
    const jo = get(world, 'jo');
    const mine = BUBBLES.filter((l) => l.who === 'jo').map((l) => l.id);
    tap(world, { kind: 'person', id: 'jo' });
    const events = run(world, 8000);
    expect(events).toEqual([{ type: 'arrived', tile: world.player.tile, target: 'jo' }]);
    expect(apart(world.player.tile, jo.tile)).toBe(1);
    const towards = { '0,-1': 'up', '0,1': 'down', '-1,0': 'left', '1,0': 'right' } as Record<string, string>;
    expect(world.player.dir).toBe(towards[`${jo.tile[0] - world.player.tile[0]},${jo.tile[1] - world.player.tile[1]}`]);
    expect(jo.dir).toBe(towards[`${world.player.tile[0] - jo.tile[0]},${world.player.tile[1] - jo.tile[1]}`]);
    // Next to them already: the next line at once, then round again.
    const said = [mine[0]];
    for (let i = 0; i < mine.length; i++) {
      tap(world, { kind: 'person', id: 'jo' });
      run(world, 50);
      said.push(world.bubble!.line);
    }
    expect(said).toEqual([...mine, mine[0]]);
    run(world, 4000);
    expect(world.bubble).toBeNull();
  });

  it('gives each passer a passer line', () => {
    const world = quiet();
    tap(world, { kind: 'person', id: 'passer.02' });
    arrive(world);
    expect(world.bubble!.who).toBe('passer.02');
    expect(BUBBLES.find((l) => l.id === world.bubble!.line)!.who).toBe('passer');
  });

  it('makes a walker stand and wait to be reached, then walk on', () => {
    const world = make(3);
    const walker = world.people.find((w) => w.route === 'street-south')!;
    tap(world, { kind: 'person', id: walker.id });
    run(world, 500);
    const stood = next(walker);
    let arrived: WorldEvent[] = [];
    while (!arrived.length) {
      arrived = tick(world, FRAME);
      expect(next(walker)).toEqual(stood);
    }
    expect(arrived[0]).toMatchObject({ target: walker.id });
    run(world, 3000);
    expect(next(walker)).toEqual(stood);
    run(world, 2000);
    expect(next(walker)).not.toEqual(stood);
  });

  it('lets them go when the player changes their mind', () => {
    const world = make(3);
    const walker = world.people.find((w) => w.route === 'street-south')!;
    tap(world, { kind: 'person', id: walker.id });
    run(world, 500);
    const stood = next(walker);
    walkTo(world, old(1, 33));
    run(world, 1500);
    expect(next(walker)).not.toEqual(stood);
  });

  it('can walk up to a thing too', () => {
    const world = quiet();
    tap(world, { kind: 'prop', id: 'sign.cafe' });
    const events = run(world, 8000);
    expect(events[0]).toMatchObject({ target: 'sign.cafe' });
    expect(apart(world.player.tile, old(12, 18))).toBe(1);
  });
});

describe('where the player stops', () => {
  const queueSpots = [1, 2, 3, 4].map((n) => STREET.spots[`queue-${n}`]!);
  const put = (world: World, id: string, x: number, y: number) => (get(world, id).tile = [x, y]);
  const on = (world: World, tile: Tile) => world.people.filter((w) => `${w.tile}` === `${tile}`).map((w) => w.id);

  it('never on somebody: a tap on the road below Tess does not end inside her', () => {
    const world = quiet();
    world.player.tile = old(16, 8);
    expect(get(world, 'tess').tile).toEqual(old(13, 8));
    walkTo(world, old(13, 9));
    run(world, 5000);
    expect(world.player.tile).not.toEqual(old(13, 8));
    expect(on(world, world.player.tile)).toEqual([]);
    expect(apart(world.player.tile, old(13, 8))).toBe(1);
  });

  it('never on a queue spot, even a tapped one', () => {
    const world = quiet();
    const second = queueSpots[1]!;
    walkTo(world, second);
    run(world, 8000);
    expect(queueSpots).not.toContainEqual(world.player.tile);
    expect(apart(world.player.tile, second)).toBe(1);
  });

  it('moves on if somebody has come to stand there since the order', () => {
    const world = quiet();
    walkTo(world, old(2, 17));
    run(world, 500);
    put(world, 'jo', ...old(2, 17));
    const events = run(world, 8000);
    expect(events).toHaveLength(1);
    expect(world.player.tile).not.toEqual(old(2, 17));
    expect(apart(world.player.tile, old(2, 17))).toBe(1);
  });

  it('tells the screen which tiles are free to step on', () => {
    const world = quiet();
    expect(free(world, ...old(13, 8))).toBe(false); // Tess
    expect(free(world, ...old(12, 8))).toBe(true);
    expect(free(world, ...old(13, 9))).toBe(false); // road
    expect(free(world, -1, 8)).toBe(false);
    expect(free(world, 1, 99)).toBe(false);
    for (const [x, y] of queueSpots) expect(free(world, x, y)).toBe(false);
  });

  const ids = ['jo', 'tess', 'leti', 'passer.01', 'passer.02', 'passer.03', 'passer.04'];
  const starts: Tile[] = [old(16, 10), old(2, 8), old(28, 8), old(1, 33), old(28, 24), old(13, 7), old(9, 19), old(20, 16), old(12, 16)];

  it.each(ids)('at the side of %s from anywhere, facing each other', (id) => {
    for (const from of starts) {
      const world = quiet();
      world.player.tile = [from[0], from[1]];
      const other = get(world, id);
      tap(world, { kind: 'person', id });
      arrive(world);
      const [x, y] = other.tile;
      const side = world.player.tile[0] < x ? 'left' : 'right';
      expect([[x - 1, y], [x + 1, y]], `from ${from}`).toContainEqual(world.player.tile);
      expect(on(world, world.player.tile)).toEqual([]);
      expect(world.player.dir).toBe(side === 'left' ? 'right' : 'left');
    }
  });

  it('says on which side she stands', () => {
    for (const [from, side] of [[old(2, 17), 'left'], [old(28, 17), 'right']] as const) {
      const world = quiet();
      world.player.tile = [from[0], from[1]];
      tap(world, { kind: 'person', id: 'passer.02' });
      while (!world.bubble) tick(world, FRAME);
      expect(world.bubble.side).toBe(side);
      expect(get(world, 'passer.02').dir).toBe(side);
    }
  });

  /** Sends the player to passer.02, moved to `at`, with the given tiles taken by the named ones. */
  function talk(at: Tile, blocked: Tile[]) {
    const world = quiet();
    put(world, 'passer.02', ...at);
    blocked.forEach(([x, y], i) => put(world, ['jo', 'tess', 'leti'][i]!, x, y));
    tap(world, { kind: 'person', id: 'passer.02' });
    arrive(world);
    return world;
  }
  const pavement: Tile = old(16, 19); // open pavement all round

  it('below when both sides are taken, above only when below is too', () => {
    const below = talk(pavement, [old(15, 19), old(17, 19)]);
    expect(below.player.tile).toEqual(old(16, 20));
    expect(below.bubble!.side).toBe('below');
    expect(below.player.dir).toBe('up');
    const above = talk(pavement, [old(15, 19), old(17, 19), old(16, 20)]);
    expect(above.player.tile).toEqual(old(16, 18));
    expect(above.bubble!.side).toBe('above');
    // The bus shelter on one side and the bus sign below are as taken as a person.
    const sign = talk(old(8, 20), [old(9, 20)]);
    expect(sign.player.tile).toEqual(old(8, 19));
  });

  it('on a free tile even when all four sides are taken', () => {
    const world = talk(pavement, [old(15, 19), old(17, 19), old(16, 20)]);
    put(world, 'passer.04', ...old(16, 18));
    world.player.tile = old(2, 17);
    tap(world, { kind: 'person', id: 'passer.02' });
    arrive(world);
    expect(world.bubble!.who).toBe('passer.02');
    expect(on(world, world.player.tile)).toEqual([]);
    expect(queueSpots).not.toContainEqual(world.player.tile);
  });
});

describe('what is under the finger', () => {
  /** Three people shoulder to shoulder on the lower pavement. */
  function three() {
    const world = quiet();
    (['jo', 'tess', 'leti'] as const).forEach((id, i) => (get(world, id).tile = old(8 + i, 18)));
    return world;
  }
  const chest = (world: World, id: string): [number, number] => {
    const [x, y] = feet(get(world, id));
    return [x, y - 14];
  };

  it('picks the one whose middle is nearest', () => {
    const world = three();
    for (const id of ['jo', 'tess', 'leti']) expect(hit(world, ...chest(world, id))).toEqual({ kind: 'person', id });
    const [x, y] = chest(world, 'tess');
    expect(hit(world, x - 7, y)).toEqual({ kind: 'person', id: 'tess' });
    expect(hit(world, x - 9, y)).toEqual({ kind: 'person', id: 'jo' });
    expect(hit(world, x + 9, y + 3)).toEqual({ kind: 'person', id: 'leti' });
  });

  it('reaches a thumb wide only where the player could not stand', () => {
    const world = quiet();
    get(world, 'jo').tile = old(8, 20); // the bus shelter on the left, open pavement on the right
    const [x, soles] = feet(get(world, 'jo'));
    for (const cssPerPx of [1.5, 1]) {
      const half = 22 / cssPerPx - 0.01;
      expect(hit(world, x - half, soles - 4, cssPerPx)).toEqual({ kind: 'person', id: 'jo' });
      expect(hit(world, x + half, soles - 4, cssPerPx).kind).toBe('walk');
    }
  });

  it('picks the front person on their hair and face, the back one above their head', () => {
    const world = quiet();
    get(world, 'jo').tile = old(8, 18);
    get(world, 'tess').tile = old(8, 19);
    const [x, soles] = feet(get(world, 'tess'));
    for (const up of [3, 14, 23, 26]) {
      for (const cssPerPx of [3, 1]) expect(hit(world, x, soles - up, cssPerPx), `${up}`).toEqual({ kind: 'person', id: 'tess' });
    }
    // Above Tess's hair there is Jo, whose picture is what shows there.
    expect(hit(world, x, soles - 34)).toEqual({ kind: 'person', id: 'jo' });
    expect(hit(world, x, soles - 45)).toEqual({ kind: 'person', id: 'jo' });
  });

  it('prefers the body under the finger to a near miss of somebody else', () => {
    const world = quiet();
    get(world, 'jo').tile = old(8, 18);
    get(world, 'tess').tile = old(8, 20);
    const [x, soles] = feet(get(world, 'jo'));
    // Jo's shoes: also just above the head of Tess, who stands further in front.
    expect(hit(world, x, soles - 1, 1)).toEqual({ kind: 'person', id: 'jo' });
  });

  it('is a walk order anywhere else, the player included', () => {
    const world = three();
    const [x, y] = chest(world, 'jo');
    expect(hit(world, x - 30, y)).toEqual({ kind: 'walk', tile: old(6, 17) });
    const [px, py] = feet(world.player);
    expect(hit(world, px, py - 14)).toEqual({ kind: 'walk', tile: old(16, 9) });
  });
});

describe('the crowd', () => {
  it.each([undefined, 60, 150])('is %s people on walkable ground, all different', (crowd) => {
    const world = make(1, crowd);
    expect(world.people).toHaveLength(crowd ?? 61);
    expect(new Set(world.people.map((w) => w.id)).size).toBe(world.people.length);
    run(world, 30_000);
    for (const w of world.people) expect(walkable(grid, w.tile), w.id).toBe(true);
  });

  it('keeps every walker going: nobody waits at a point or for another for long', { timeout: 60_000 }, () => {
    const world = make(5, 150);
    const still = new Map<string, number>();
    let longestYield = 0;
    for (let i = 0; i < 60 * 90; i++) {
      tick(world, FRAME);
      for (const w of world.people) {
        if (!w.route) continue;
        longestYield = Math.max(longestYield, w.blockedMs);
        const stopped = w.next ? 0 : (still.get(w.id) ?? 0) + FRAME;
        still.set(w.id, stopped);
        // The longest wait on a route is 5 s, give or take 40%.
        if (stopped >= 7400) expect.fail(`${w.id} stood ${stopped} ms`);
      }
    }
    expect(longestYield).toBeGreaterThan(0);
    expect(longestYield).toBeLessThanOrEqual(300 + FRAME);
  });

  it('moves the cafe queue up now and then, the front one to the back', () => {
    const world = quiet();
    const at = () => [1, 2, 3, 4].map((n) => world.people.find((w) => `${w.tile}` === `${STREET.spots[`queue-${n}`]}` && !w.next)?.id);
    expect(at()).toEqual(['passer.01', 'passer.02', 'passer.03', 'passer.04']);
    run(world, 4900);
    expect(at()).toEqual(['passer.01', 'passer.02', 'passer.03', 'passer.04']);
    run(world, 9000);
    expect(at()).toEqual(['passer.02', 'passer.03', 'passer.04', 'passer.01']);
    expect(get(world, 'passer.02').dir).toBe('up');
    expect(get(world, 'passer.01').dir).toBe('right');
  });
});

describe('nobody is ever stuck (S4)', () => {
  const queue = [1, 2, 3, 4].map((n) => STREET.spots[`queue-${n}`]!);
  /** Somebody standing where the player is, or the queue's place: checked apart from `free`. */
  const occupied = (world: World) =>
    world.people.some((w) => !w.next && !w.path.length && at(w.tile, world.player.tile)) ||
    queue.some((place) => at(place, world.player.tile));

  /** 250 random taps; returns the longest the player had an order and did not move. */
  function play(seed: number, crowd: number) {
    const world = make(seed, crowd);
    let state = seed * 7919;
    const rand = () => {
      const [r, s] = nextRandom(state);
      state = s;
      return r;
    };
    let worst = 0;
    let stopped = 0;
    let arrivals = 0;
    for (let taps = 0; taps < 250; taps++) {
      const roll = rand();
      const somebody = world.people[Math.floor(rand() * world.people.length)]!;
      if (roll < 0.35) walkTo(world, open[Math.floor(rand() * open.length)]!);
      else if (roll < 0.65) tap(world, { kind: 'person', id: somebody.id });
      else {
        // A finger anywhere on the map, walls and people included.
        tap(world, hit(world, rand() * grid.width * TILE, rand() * grid.height * TILE));
      }
      // Up to 17 s, long enough to cross much of the map now and then.
      const frames = Math.floor(rand() * rand() * 1000) + 1;
      for (let f = 0; f < frames; f++) {
        const p = world.player;
        const ordered = !!p.next || p.path.length > 0 || p.waitMs > 0;
        const { tile, next: ahead, progress } = p;
        const events = tick(world, FRAME);
        arrivals += events.length;
        if (events.length) expect(free(world, p.tile[0], p.tile[1]), `seed ${seed}, tap ${taps}`).toBe(true);
        // And while she stays there, nobody comes to stand on her.
        if (!p.next && !p.path.length && !p.waitMs && taps > 0 && occupied(world)) expect.fail(`seed ${seed}, tap ${taps}: on somebody`);
        stopped = ordered && p.tile === tile && p.next === ahead && p.progress === progress ? stopped + FRAME : 0;
        worst = Math.max(worst, stopped);
        // Checked before asserting: an assertion every frame takes far longer than the walking.
        if (!walkable(grid, p.tile) || (p.next && apart(p.next, p.tile) !== 1)) expect.fail(`seed ${seed}: ${p.tile} to ${p.next}`);
      }
    }
    // Left alone, the last order is always reached.
    const last = run(world, 30_000);
    expect(world.player.waitMs).toBe(0);
    expect(world.player.path).toEqual([]);
    return { worst, arrivals: arrivals + last.length };
  }

  it.each([60, 150])('over 2,000 seeded taps with %i people', { timeout: 180_000 }, (crowd) => {
    let worst = 0;
    let arrivals = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const result = play(seed, crowd);
      worst = Math.max(worst, result.worst);
      arrivals += result.arrivals;
    }
    console.log(`${crowd} people: 2000 taps, ${arrivals} arrivals, longest standstill with an order ${worst.toFixed(0)} ms`);
    expect(worst).toBeLessThan(2000);
  });
});

describe('same seed, same street', () => {
  const play = (seed: number, chunk: number) => {
    const world = make(seed, 60);
    const script: Tile[] = [old(2, 17), old(28, 8), old(9, 24), old(17, 16)];
    for (const tile of script) {
      walkTo(world, tile);
      for (let t = 0; t < 6000; t += chunk) tick(world, chunk);
      tap(world, { kind: 'person', id: 'passer.07' });
      for (let t = 0; t < 6000; t += chunk) tick(world, chunk);
    }
    const { area: _area, carryMs: _carry, ms, ...rest } = world;
    return JSON.stringify({ ...rest, ms: Math.round(ms) });
  };

  it('gives the same result, however the time is cut into frames', () => {
    expect(play(9, 50)).toBe(play(9, 50));
    expect(play(9, 100)).toBe(play(9, 50));
    expect(play(10, 50)).not.toBe(play(9, 50));
  });

  it('does not run a minute at once after a sleeping tab', () => {
    const world = make();
    tick(world, 60_000);
    expect(world.ms).toBeCloseTo(250, 0);
  });
});

describe('cost of a tick', () => {
  it.each([60, 150])('with %i people', (crowd) => {
    const world = make(2, crowd);
    const times: number[] = [];
    for (let i = 0; i < 6000; i++) {
      if (i % 120 === 0) walkTo(world, open[(i * 37) % open.length]!);
      const start = performance.now();
      tick(world, FRAME);
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    const mean = times.reduce((a, b) => a + b) / times.length;
    console.log(`tick with ${crowd} people: mean ${mean.toFixed(3)} ms, p95 ${times[5700]!.toFixed(3)} ms, worst ${times.at(-1)!.toFixed(2)} ms`);
    expect(times[5700]).toBeLessThan(4);
  });
});
