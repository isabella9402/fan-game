// The walk test's files: the street, who is on it and what they can say.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUBBLES, CAST, STREET } from '../src/world/data';
import { collisionGrid, walkable } from '../src/world/grid';
import { areaSchema, bubblesSchema, castSchema } from '../src/world/schema';
import { PLAYER_SPEED } from '../src/world/tune';
import type { Tile } from '../src/world/types';
import { createWorld, tick } from '../src/world/world';

const grid = collisionGrid(STREET);
const unique = (ids: string[]) => expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
const spot = (name: string): Tile => {
  const at = STREET.spots[name];
  expect(at, `spot ${name}`).toBeDefined();
  return at!;
};

describe('town.street', () => {
  it('matches the map format and is 64 x 72 tiles', () => {
    expect(areaSchema.safeParse(STREET).error?.issues ?? []).toEqual([]);
    expect(STREET.rows).toHaveLength(72);
    for (const row of STREET.rows) expect(row).toHaveLength(64);
    const used = new Set(STREET.rows.join(''));
    for (const c of used) expect(STREET.legend, `character ${c}`).toHaveProperty([c]);
    for (const c of STREET.solid) expect(STREET.legend).toHaveProperty([c]);
    unique(STREET.props.map((p) => p.id));
    for (const p of STREET.props) {
      const [w, h] = p.solid ?? [1, 1];
      expect(p.at[0] + w, p.id).toBeLessThanOrEqual(64);
      expect(p.at[1] + h, p.id).toBeLessThanOrEqual(72);
    }
  });

  it('has every spot, and so every route point, on a tile that can be stood on', () => {
    for (const [name, at] of Object.entries(STREET.spots)) expect(walkable(grid, at), name).toBe(true);
    for (const [name, points] of Object.entries(STREET.routes)) {
      for (const point of points) expect(walkable(grid, spot(point.spot)), `${name} ${point.spot}`).toBe(true);
    }
    for (const exit of STREET.exits) expect(walkable(grid, exit.at)).toBe(true);
  });

  it('is one connected place: every walkable tile reaches every other', () => {
    const open = grid.blocked.flatMap((blocked, i) => (blocked ? [] : [i]));
    const seen = new Set([open[0]!]);
    for (const i of seen) {
      const x = i % grid.width;
      const y = Math.floor(i / grid.width);
      for (const next of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Tile[]) {
        if (walkable(grid, next)) seen.add(next[1] * grid.width + next[0]);
      }
    }
    expect(open.filter((i) => !seen.has(i))).toEqual([]);
  });

  it('has the places of the walk test', () => {
    for (const name of ['start', 'shop-door', 'cafe-door', 'bus-stop', 'jo', 'tess', 'leti']) spot(name);
    for (const name of ['queue-1', 'queue-2', 'queue-3', 'queue-4']) spot(name);
    expect(Object.keys(STREET.routes).length).toBeGreaterThanOrEqual(4);
  });

  it("has the places of a fan's year", () => {
    const places = ['home', 'shop', 'cafe', 'netcafe', 'print', 'post', 'mart', 'photobooth', 'karaoke', 'terminal'];
    for (const name of places) spot(`${name}-door`);
    const arts = STREET.props.map((p) => p.art);
    for (const art of ['notice_board', 'stage_step', 'food_cart', 'pond', 'ad_screen', 'birthday_poster', 'parcel_locker']) {
      expect(arts, art).toContain(art);
    }
    expect(arts.filter((a) => a.startsWith('front_eatery_')).length).toBeGreaterThanOrEqual(3);
  });

  it('gets from any door to any other in 20 seconds at 5 tiles a second', () => {
    const doors = Object.keys(STREET.spots).filter((name) => name.endsWith('-door') || name === 'bus-stop');
    for (const from of doors) {
      const steps = new Map([[`${spot(from)}`, 0]]);
      const list = [spot(from)];
      for (const [x, y] of list) {
        for (const next of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Tile[]) {
          if (!walkable(grid, next) || steps.has(`${next}`)) continue;
          steps.set(`${next}`, steps.get(`${[x, y]}`)! + 1);
          list.push(next);
        }
      }
      for (const to of doors) expect(steps.get(`${spot(to)}`), `${from} to ${to}`).toBeLessThanOrEqual(20 * PLAYER_SPEED);
    }
  });

  /** Every place a 14 x 30 screen can be, one tile at a time. */
  const screens = () =>
    Array.from({ length: grid.height - 29 }, (_, y) => Array.from({ length: grid.width - 13 }, (_, x): Tile => [x, y])).flat();
  const inScreen = ([sx, sy]: Tile, x: number, y: number, w = 1, h = 1) =>
    x < sx + 14 && x + w > sx && y < sy + 30 && y + h > sy;

  it('lets nobody walk through a thing that stands on the ground', () => {
    // Flat on the floor, or strung overhead; a parasol's pole stands in its table.
    const over = new Set([
      'bay_lines', 'bunting', 'cafe_tray', 'chalk_hearts', 'chalk_moon', 'confetti', 'drain', 'lantern_line',
      'manhole', 'mosaic', 'petals', 'picnic', 'sleeve_line', 'stage_step', 'stepping_stones', 'stone_circle',
      'string_lights',
    ]);
    // Tiles the picture stands on, where that is more than one.
    const wide: Record<string, number> = {
      ad_screen: 6, bicycle: 2, bus: 7, car: 3, car_mint: 3, crates: 2, flowerbed: 3, pots: 2, scooter: 2, van: 3,
    };
    const through = STREET.props.filter(
      (p) =>
        !p.solid && !over.has(p.art) &&
        Array.from({ length: wide[p.art] ?? 1 }, (_, i): Tile => [p.at[0] + i, p.at[1]]).some((t) => walkable(grid, t)),
    );
    expect(through.map((p) => `${p.id} (${p.art}) at ${p.at}`)).toEqual([]);
  });

  it('has something to look at on every screen: a front or a prop', () => {
    const empty = screens().filter((at) => !STREET.props.some((p) => inScreen(at, ...p.at, ...(p.solid ?? [1, 1]))));
    expect(empty).toEqual([]);
  });

  it('has somebody on every screen, as the minutes pass', () => {
    const world = createWorld(STREET, CAST, BUBBLES, 1);
    for (let t = 0; t <= 120; t += 20) {
      const empty = screens().filter((at) => !world.people.some((w) => inScreen(at, ...w.tile)));
      expect(empty, `after ${t} s`).toEqual([]);
      for (let i = 0; i < 20 * 60; i++) tick(world, 1000 / 60);
    }
  });

  it('keeps people who stand at least 2 tiles apart, so a thumb can tell them apart', () => {
    const at = CAST.people.map((p) => spot(p.spot));
    at.forEach(([x, y], i) => {
      for (const [a, b] of at.slice(i + 1)) expect(Math.hypot(x - a, y - b)).toBeGreaterThanOrEqual(2);
    });
  });

  // Art may change props and tile names freely; if this fails, collision or a route moved.
  it('keeps its collision, spots and routes', () => {
    const blocked = Array.from({ length: grid.height }, (_, y) =>
      grid.blocked.slice(y * grid.width, (y + 1) * grid.width).map((b) => (b ? '#' : '.')).join(''),
    );
    expect({ blocked, spots: STREET.spots, routes: STREET.routes }).toMatchSnapshot();
  });
});

describe('the cast', () => {
  it('stands and walks in places that exist, about 60 strong', () => {
    expect(castSchema.safeParse(CAST).error?.issues ?? []).toEqual([]);
    expect(CAST.area).toBe(STREET.id);
    spot(CAST.start);
    for (const p of CAST.people) spot(p.spot);
    for (const c of CAST.crowd) expect(STREET.routes, c.route).toHaveProperty([c.route]);
    unique(CAST.people.map((p) => p.id));
    for (const id of ['jo', 'tess', 'leti']) expect(CAST.people.map((p) => p.id)).toContain(id);
    const everyone = 1 + CAST.people.length + CAST.crowd.reduce((n, c) => n + c.count, 0);
    expect(everyone).toBeGreaterThanOrEqual(58);
    expect(everyone).toBeLessThanOrEqual(64);
  });
});

describe('bubble lines', () => {
  const file = new URL('../content/walk/bubbles.json', import.meta.url);

  // The writer delivers this file; until then there is nothing to check.
  it.skipIf(!existsSync(file))('has both languages on every line', () => {
    const lines = JSON.parse(readFileSync(file, 'utf8'));
    expect(bubblesSchema.safeParse(lines).error?.issues ?? []).toEqual([]);
    unique(BUBBLES.map((l) => l.id));
    expect(BUBBLES).toEqual(lines);
  });

  it('rejects a line with one language', () => {
    const line = { id: 'walk.b01', who: 'jo', en: 'hi!', ko: '안녕!' };
    expect(bubblesSchema.safeParse([line]).success).toBe(true);
    expect(bubblesSchema.safeParse([{ ...line, ko: '' }]).success).toBe(false);
    expect(bubblesSchema.safeParse([{ ...line, ko: 'hi!' }]).success).toBe(false);
    expect(bubblesSchema.safeParse([{ ...line, en: ' ' }]).success).toBe(false);
  });
});
