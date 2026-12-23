// The two rooms of stage 3 and their doors to the street.
import { describe, expect, it } from 'vitest';
import room from '../content/areas/home.room.json';
import shop from '../content/areas/town.shop.json';
import street from '../content/areas/town.street.json';
import { collisionGrid, walkable } from '../src/world/grid';
import { areaSchema } from '../src/world/schema';
import type { AreaData, Tile } from '../src/world/types';

const rooms = [room, shop] as unknown as AreaData[];
const areas = new Map([...rooms, street as unknown as AreaData].map((a) => [a.id, a]));

describe.each(rooms)('$id', (area) => {
  const grid = collisionGrid(area);

  it('matches the map format', () => {
    expect(areaSchema.safeParse(area).error?.issues ?? []).toEqual([]);
    for (const row of area.rows) expect(row).toHaveLength(area.rows[0]!.length);
    for (const c of new Set(area.rows.join(''))) expect(area.legend, `character ${c}`).toHaveProperty([c]);
  });

  it('is one connected floor, with every spot on it but the keeper behind the counter', () => {
    const open = grid.blocked.flatMap((blocked, i) => (blocked ? [] : [i]));
    const seen = new Set([open[0]!]);
    for (const i of seen) {
      const [x, y] = [i % grid.width, Math.floor(i / grid.width)];
      for (const next of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Tile[]) {
        if (walkable(grid, next)) seen.add(next[1] * grid.width + next[0]);
      }
    }
    expect(open.filter((i) => !seen.has(i))).toEqual([]);
    for (const [name, at] of Object.entries(area.spots)) expect(walkable(grid, at), name).toBe(name !== 'keeper');
  });

  it('has doors that lead there and back', () => {
    expect(area.exits.length).toBeGreaterThan(0);
    for (const exit of area.exits) {
      const other = areas.get(exit.to)!;
      expect(walkable(grid, exit.at)).toBe(true);
      expect(walkable(collisionGrid(other), other.spots[exit.spot]!), `${exit.to} ${exit.spot}`).toBe(true);
      const back = other.exits.find((e) => e.to === area.id)!;
      expect(walkable(collisionGrid(other), back.at)).toBe(true);
      // Coming back through it lands next to (or in) this door.
      const land = area.spots[back.spot]!;
      expect(Math.abs(land[0] - exit.at[0]) + Math.abs(land[1] - exit.at[1])).toBeLessThanOrEqual(1);
    }
  });

  it('keeps a free tile between any two things to touch', () => {
    const boxes = area.props.filter((p) => p.id !== 'shop.desk').map((p) => ({ id: p.id, at: p.at, size: p.solid ?? [1, 1] }));
    const gap = (a: (typeof boxes)[number], b: (typeof boxes)[number], i: 0 | 1) =>
      Math.max(b.at[i] - (a.at[i] + a.size[i] - 1), a.at[i] - (b.at[i] + b.size[i] - 1));
    for (const a of boxes) {
      for (const b of boxes) if (a !== b) expect(Math.max(gap(a, b, 0), gap(a, b, 1)), `${a.id} and ${b.id}`).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('the swap floor', () => {
  const traders = [1, 2, 3, 4, 5, 6].map((n) => (shop as unknown as AreaData).spots[`trader.${n}`]!);

  it('lets each trader see every other, with room to walk between', () => {
    const grid = collisionGrid(shop as unknown as AreaData);
    for (const a of traders) {
      for (const b of traders) {
        if (a === b) continue;
        expect(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))).toBeGreaterThanOrEqual(2);
        for (let t = 0; t <= 1; t += 1 / 32) {
          const tile: Tile = [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)];
          expect(walkable(grid, tile), `${a} to ${b} at ${tile}`).toBe(true);
        }
      }
    }
  });
});
