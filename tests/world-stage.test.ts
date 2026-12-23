// Fingers on the stage's rooms: things, people behind counters and doors.
import { describe, expect, it } from 'vitest';
import { STAGE3 as game } from '../src/content/stage';
import { newStageSave } from '../src/engine/stage';
import { arrival, worldOf } from '../src/engine/stage-view';
import { TILE, type World } from '../src/world/types';
import { body, createWorld, feet, hit, tap, tick } from '../src/world/world';

const save = newStageSave(game, { seed: 1, build: 'test', now: 0 });
/** The area as it is when everybody of the stage file is there. */
function room(area: string): World {
  const data = game.areas[area]!;
  const cast = {
    area,
    start: Object.keys(data.spots).find((s) => s === 'door' || s === 'home-door')!,
    things: game.pack.stage.things.map((t) => t.id).filter((id) => data.props.some((p) => p.id === id)),
    people: game.pack.stage.cast
      .filter((c) => c.area === area && !c.who.startsWith('stranger.'))
      .map((c) => ({ id: c.who, sprite: 'keeper' as const, spot: c.spot!, from: c.from, facing: 'down' as const, mute: true })),
    crowd: [],
  };
  return createWorld(data, cast, [], 1);
}

function arrive(world: World) {
  for (let i = 0; i < 60 * 30; i++) {
    const found = tick(world, 1000 / 60).find((e) => e.type === 'arrived');
    if (found) return found;
  }
  throw new Error('never arrived');
}

const PHONES = [1.5, 5 / 3, 2];

describe.each(['home.room', 'town.shop'])('%s', (area) => {
  const things = room(area).things;

  it.each(things)('a tap on %s walks up to it and uses it', (id) => {
    for (const cssPerPx of PHONES) {
      const world = room(area);
      const prop = world.area.props.find((p) => p.id === id)!;
      const [w, h] = prop.solid ?? [1, 1];
      const what = hit(world, (prop.at[0] + w / 2) * TILE, (prop.at[1] + h / 2) * TILE, cssPerPx);
      expect(what).toEqual({ kind: 'prop', id });
      tap(world, what);
      const event = arrive(world);
      expect(event.target).toBe(id);
      // Beside it: within one tile of the footprint.
      const [x, y] = event.tile;
      const gap = Math.max(prop.at[0] - x, x - (prop.at[0] + w - 1), 0) + Math.max(prop.at[1] - y, y - (prop.at[1] + h - 1), 0);
      expect(gap).toBe(1);
    }
  });

  it('a tap on a person walks up to them, at their own place if they have one', () => {
    for (const other of room(area).people) {
      const world = room(area);
      const who = world.people.find((w) => w.id === other.id)!;
      const [fx, fy] = feet(who);
      const what = hit(world, fx, fy + (body(who).top + body(who).bottom) / 2, 2);
      expect(what, other.id).toEqual({ kind: 'person', id: other.id });
      tap(world, what);
      const event = arrive(world);
      expect([event.target, world.bubble]).toEqual([other.id, null]);
      if (who.from) expect(event.tile).toEqual(who.from);
    }
  });
});

describe('doors', () => {
  it('turn an arrival on the door tile into leaving, and anywhere else into nothing', () => {
    const exit = game.areas['home.room']!.exits[0]!;
    expect(arrival(save, game, { type: 'arrived', tile: exit.at, target: null })).toEqual({ type: 'exit', to: 'town.street' });
    expect(arrival(save, game, { type: 'arrived', tile: [3, 5], target: null })).toBeNull();
    expect(arrival(save, game, { type: 'arrived', tile: [3, 5], target: 'room.cat' })).toEqual({ type: 'use', target: 'room.cat' });
  });

  it('open from a tap on the door tile', () => {
    const { area, cast } = worldOf(save, game);
    const world = createWorld(area, cast, [], 1);
    const [x, y] = area.exits[0]!.at;
    const what = hit(world, x * TILE + 8, y * TILE + 8, 2);
    expect(what).toEqual({ kind: 'walk', tile: [x, y] });
    tap(world, what);
    expect(arrival(save, game, arrive(world))).toEqual({ type: 'exit', to: 'town.street' });
  });
});
