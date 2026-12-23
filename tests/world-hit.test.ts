// What a finger means: the body boxes against the sprite sheet, the door tiles, and a simulation of
// thumbs on crowds at three phone sizes (QA round 2 on the big map).
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { nextRandom } from '../src/engine/rng';
import { BUBBLES, CAST, STREET } from '../src/world/data';
import { collisionGrid, walkable } from '../src/world/grid';
import * as C from '../src/world/tune';
import { SPRITE, SPRITES, TILE, type Tile, type Walker, type World } from '../src/world/types';
import { body, createWorld, feet, free, hit, tap, tick } from '../src/world/world';

/** 320 px at 2x, 390 px at 3x, 430 px at 3x: what the camera's whole-number zoom gives, in CSS px per art px. */
const PHONES = [1.5, 5 / 3, 2];
const make = (seed: number, crowd?: number) => createWorld(STREET, CAST, BUBBLES, seed, crowd);
const quiet = () => make(1, CAST.people.length);
const get = (world: World, id: string) => world.people.find((w) => w.id === id)!;

/** The alpha channel of a PNG as written by the art build: 8 bit RGBA, not interlaced. */
function alpha(path: string) {
  const file = readFileSync(new URL(path, import.meta.url));
  const [width, height] = [file.readUInt32BE(16), file.readUInt32BE(20)];
  expect([file[24], file[25], file[28]], 'bit depth, colour type, interlace').toEqual([8, 6, 0]);
  const chunks: Buffer[] = [];
  for (let at = 8; at < file.length; at += file.readUInt32BE(at) + 12) {
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') chunks.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  }
  const data = inflateSync(Buffer.concat(chunks));
  const stride = width * 4;
  const out = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = data[y * (stride + 1)]!;
    for (let i = 0; i < stride; i++) {
      const left = i >= 4 ? out[y * stride + i - 4]! : 0;
      const up = y ? out[(y - 1) * stride + i]! : 0;
      const corner = i >= 4 && y ? out[(y - 1) * stride + i - 4]! : 0;
      const p = left + up - corner;
      const [a, b, c] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
      const guess = [0, left, up, (left + up) >> 1, a <= b && a <= c ? left : b <= c ? up : corner][filter]!;
      out[y * stride + i] = data[y * (stride + 1) + 1 + i]! + guess;
    }
  }
  return { width, height, at: (x: number, y: number) => out[y * stride + x * 4 + 3]! };
}

describe('body boxes', () => {
  it('match the opaque bounds of the sprite sheet, three frames to a facing', () => {
    const sheet = alpha('../src/assets/chars/street.png');
    expect([sheet.width, sheet.height]).toEqual([SPRITE.w * 9, SPRITE.h * SPRITES.length]);
    const found = SPRITES.map((_, row) =>
      [0, 1, 2].map((facing) => {
        let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
        for (let y = 0; y < SPRITE.h; y++) {
          for (let x = 0; x < SPRITE.w * 3; x++) {
            if (sheet.at(facing * 3 * SPRITE.w + x, row * SPRITE.h + y) <= 8) continue;
            const column = x % SPRITE.w;
            left = Math.min(left, column - SPRITE.axis);
            right = Math.max(right, column + 1 - SPRITE.axis);
            top = Math.min(top, y - SPRITE.feet);
            bottom = Math.max(bottom, y + 1 - SPRITE.feet);
          }
        }
        // Something carried low (a binder, a tote) may hang one pixel below the shoes.
        expect([C.BODY_BOTTOM, C.BODY_BOTTOM + 1]).toContain(bottom);
        return [left, right, top];
      }),
    );
    expect(Object.fromEntries(SPRITES.map((s, i) => [s, found[i]])), 'BODIES in src/world/tune.ts').toEqual(C.BODIES);
  });

  it('are mirrored for someone facing left', () => {
    const walker = get(quiet(), 'jo');
    const right = body({ ...walker, dir: 'right' });
    const left = body({ ...walker, dir: 'left' });
    expect([left.left, left.right]).toEqual([-right.right, -right.left]);
  });
});

describe('the doors', () => {
  const doors = Object.entries(STREET.spots).filter(([name]) => name.endsWith('-door'));

  it('have nobody standing, queueing or waiting on them or right below them', () => {
    const standing = [
      ...CAST.people.map((p) => p.spot),
      ...Object.keys(STREET.spots).filter((name) => name.startsWith('queue-')),
      ...Object.values(STREET.routes).flatMap((points) => points.filter((p) => p.waitS > 0).map((p) => p.spot)),
    ];
    for (const [door, [x, y]] of doors) {
      for (const name of standing) expect([`${[x, y]}`, `${[x, y + 1]}`], `${name} at ${door}`).not.toContain(`${STREET.spots[name]}`);
    }
  });

  it.each(doors)('%s: a tap on its tile walks there and talks to nobody', (_, door) => {
    const grid = collisionGrid(STREET);
    const starts: Tile[] = ['start', 'bus-stop', 'park.1'].map((name) => STREET.spots[name]!);
    for (const from of starts) {
      expect(walkable(grid, from), `${from}`).toBe(true);
      for (const cssPerPx of PHONES) {
        const world = quiet();
        world.player.tile = [from[0], from[1]];
        const what = hit(world, door[0] * TILE + TILE / 2, door[1] * TILE + TILE / 2, cssPerPx);
        expect(what).toEqual({ kind: 'walk', tile: door });
        tap(world, what);
        for (let i = 0; i < 60 * 30 && (world.player.next || world.player.path.length); i++) tick(world, 1000 / 60);
        tick(world, 1000 / 60);
        expect(world.player.tile, `from ${from}`).toEqual(door);
        expect(world.bubble).toBeNull();
      }
    }
  });
});

// ---------- thumbs on crowds ----------

/** Up to 12 CSS px off the aim, anywhere in that circle alike. */
const ERROR_CSS = 12;

function thumbs(seed: number) {
  let state = seed;
  const rand = () => {
    const [r, s] = nextRandom(state);
    state = s;
    return r;
  };
  return {
    rand,
    tap(world: World, x: number, y: number, cssPerPx: number) {
      const radius = (ERROR_CSS / cssPerPx) * Math.sqrt(rand());
      const angle = 2 * Math.PI * rand();
      return hit(world, x + radius * Math.cos(angle), y + radius * Math.sin(angle), cssPerPx);
    },
  };
}

/** Whether `a` is drawn over `b`: further down the screen, or later in the list in the same row. */
const inFront = (world: World, a: Walker, b: Walker) =>
  feet(a)[1] > feet(b)[1] || (feet(a)[1] === feet(b)[1] && world.people.indexOf(a) > world.people.indexOf(b));

/** The middle of what can be seen of someone, which is where a finger goes; null if hidden. */
function seen(world: World, who: Walker): [number, number] | null {
  const [fx, fy] = feet(who);
  const box = body(who);
  const covers = world.people
    .filter((w) => w !== who && inFront(world, w, who) && Math.abs(feet(w)[0] - fx) < 32 && Math.abs(feet(w)[1] - fy) < 48)
    .map((w) => ({ at: feet(w), box: body(w) }));
  const points: [number, number][] = [];
  let all = 0;
  for (let y = fy + box.top + 0.5; y < fy + box.bottom; y += 2) {
    for (let x = fx + box.left + 0.5; x < fx + box.right; x += 2) {
      all++;
      if (!covers.some(({ at, box: b }) => x >= at[0] + b.left && x <= at[0] + b.right && y >= at[1] + b.top && y <= at[1] + b.bottom)) points.push([x, y]);
    }
  }
  // Less than a quarter showing is nothing to aim at.
  if (points.length * 4 < all) return null;
  const mx = points.reduce((n, p) => n + p[0], 0) / points.length;
  const my = points.reduce((n, p) => n + p[1], 0) / points.length;
  return points.reduce((best, p) => (Math.hypot(p[0] - mx, p[1] - my) < Math.hypot(best[0] - mx, best[1] - my) ? p : best));
}

const hidden = (world: World, x: number, y: number) =>
  world.people.some((w) => {
    const [fx, fy] = feet(w);
    const box = body(w);
    return x >= fx + box.left && x <= fx + box.right && y >= fy + box.top && y <= fy + box.bottom;
  });

const clustered = (world: World, who: Walker) =>
  world.people.some((w) => w !== who && Math.abs(feet(w)[0] - feet(who)[0]) <= 24 && Math.abs(feet(w)[1] - feet(who)[1]) <= 24);

/** The live street at many moments, and knots of seven people on neighbouring tiles. */
function scenes(): World[] {
  const out: World[] = [];
  for (const crowd of [60, 150]) {
    const world = make(4, crowd);
    for (let i = 0; i < 6; i++) {
      for (let f = 0; f < 60 * 13; f++) tick(world, 1000 / 60);
      out.push(structuredClone(world));
    }
  }
  const grid = collisionGrid(STREET);
  const { rand } = thumbs(99);
  while (out.length < 90) {
    const [cx, cy] = [2 + Math.floor(rand() * 58), 8 + Math.floor(rand() * 60)];
    const around = Array.from({ length: 20 }, (_, i): Tile => [cx + (i % 5), cy + Math.floor(i / 5)]).filter((t) => walkable(grid, t));
    if (around.length < 14) continue;
    const world = quiet();
    for (const w of world.people) w.tile = around.splice(Math.floor(rand() * around.length), 1)[0]!;
    out.push(world);
  }
  return out;
}

describe('the empty tile between two in the queue', () => {
  it.each(PHONES)('at %f CSS px per art px is floor to nearly every touch', (cssPerPx) => {
    const world = quiet();
    let talk = 0;
    let all = 0;
    // Nine points across each gap, clear of the edges.
    for (const n of [1, 2, 3]) {
      const x = STREET.spots[`queue-${n}`]![0] - 1;
      const y = STREET.spots[`queue-${n}`]![1];
      for (const dx of [4, 8, 12]) {
        for (const dy of [4, 8, 12]) {
          all++;
          if (hit(world, x * TILE + dx, y * TILE + dy, cssPerPx).kind === 'person') talk++;
        }
      }
    }
    console.log(`${cssPerPx.toFixed(2)} css/px: ${talk} of ${all} touches between queuers talk`);
    expect(talk / all).toBeLessThanOrEqual(0.12);
  });
});

describe('a thumb on a crowd', () => {
  const all = scenes();

  it.each(PHONES)('at %f CSS px per art px: hits who it aims at, and leaves free floor free', (cssPerPx) => {
    const thumb = thumbs(7);
    const aimed = { all: [0, 0], cluster: [0, 0] };
    const floor = [0, 0];
    for (const world of all) {
      for (const who of world.people) {
        const at = seen(world, who);
        if (!at) continue;
        const close = clustered(world, who);
        for (let i = 0; i < 4; i++) {
          const what = thumb.tap(world, at[0], at[1], cssPerPx);
          const right = what.kind === 'person' && what.id === who.id ? 1 : 0;
          aimed.all = [aimed.all[0]! + right, aimed.all[1]! + 1];
          if (close) aimed.cluster = [aimed.cluster[0]! + right, aimed.cluster[1]! + 1];
        }
        if (who.next) continue;
        // The free tiles left, right and below, where their middle is floor one can see: a middle
        // under somebody's picture is that somebody.
        const [x, y] = who.tile;
        for (const [tx, ty] of [[x - 1, y], [x + 1, y], [x, y + 1]] as Tile[]) {
          if (!free(world, tx, ty) || hidden(world, tx * TILE + TILE / 2, ty * TILE + TILE / 2)) continue;
          for (let i = 0; i < 4; i++) {
            const what = thumb.tap(world, tx * TILE + TILE / 2, ty * TILE + TILE / 2, cssPerPx);
            floor[0]! += what.kind === 'person' ? 1 : 0;
            floor[1]! += 1;
          }
        }
      }
    }
    const rate = ([n, of]: number[]) => n! / of!;
    console.log(
      `${cssPerPx.toFixed(2)} css/px: aimed ${(100 * rate(aimed.all)).toFixed(1)}% of ${aimed.all[1]}, in clusters ${(100 * rate(aimed.cluster)).toFixed(1)}% of ${aimed.cluster[1]}; floor beside a person talks ${(100 * rate(floor)).toFixed(1)}% of ${floor[1]}`,
    );
    expect(aimed.cluster[1]).toBeGreaterThan(1000);
    expect(rate(aimed.all)).toBeGreaterThanOrEqual(0.95);
    expect(rate(aimed.cluster)).toBeGreaterThanOrEqual(0.92);
    expect(rate(floor)).toBeLessThanOrEqual(0.12);
  });
});
