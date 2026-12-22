// Four-way A* with a small price for turning, and the nearest tile that can be reached.
import { walkable, type Grid } from './grid';
import { PERSON_COST, STEP_COST, TURN_COST } from './tune';
import type { Tile } from './types';

const MOVES: Tile[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/**
 * Binary heap of states, smallest priority first; of equal ones the newest, so a search across
 * open ground runs towards the goal instead of spreading over every equally good tile.
 */
class Heap {
  private keys: number[] = [];
  private states: number[] = [];
  private count = 0;

  get size() {
    return this.keys.length;
  }

  push(priority: number, state: number) {
    const { keys, states } = this;
    // Priority in the high digits, then the order of queueing, newest smallest.
    const key = priority * TIE - this.count++;
    let i = keys.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (keys[up]! < key) break;
      keys[i] = keys[up]!;
      states[i] = states[up]!;
      i = up;
    }
    keys[i] = key;
    states[i] = state;
  }

  pop(): number {
    const { keys, states } = this;
    const top = states[0]!;
    const key = keys.pop()!;
    const state = states.pop()!;
    if (keys.length) {
      let i = 0;
      for (;;) {
        let down = 2 * i + 1;
        if (down >= keys.length) break;
        if (down + 1 < keys.length && keys[down + 1]! < keys[down]!) down++;
        if (key < keys[down]!) break;
        keys[i] = keys[down]!;
        states[i] = states[down]!;
        i = down;
      }
      keys[i] = key;
      states[i] = state;
    }
    return top;
  }
}

const TIE = 2 ** 24; // more than a search can queue

// Kept from one search to the next, so walking makes no garbage for a phone to collect.
const scratch = new WeakMap<Grid, { best: Float64Array; parent: Int32Array }>();
function buffers(grid: Grid, states: number) {
  let kept = scratch.get(grid);
  if (!kept) scratch.set(grid, (kept = { best: new Float64Array(states), parent: new Int32Array(states) }));
  kept.best.fill(Infinity);
  kept.parent.fill(-1);
  return kept;
}

export interface Route {
  /** The tiles to walk, without the one started from. */
  path: Tile[];
  cost: number;
}

/**
 * The cheapest way from `from` to `to`, or null if there is none. `crowded` tiles (someone is
 * standing there) cost more but are never closed: people cannot wall anyone in.
 */
export function findPath(grid: Grid, from: Tile, to: Tile, crowded?: ReadonlySet<number>): Route | null {
  if (!walkable(grid, to) || !walkable(grid, from)) return null;
  const { width } = grid;
  const start = from[1] * width + from[0];
  const goal = to[1] * width + to[0];
  if (start === goal) return { path: [], cost: 0 };
  // A state is a tile and the move that entered it; 4 means "not moved yet".
  const { best, parent } = buffers(grid, width * grid.height * 5);
  const open = new Heap();
  best[start * 5 + 4] = 0;
  open.push(0, start * 5 + 4);
  while (open.size) {
    const state = open.pop();
    const cell = Math.floor(state / 5);
    const came = state % 5;
    if (cell === goal) {
      const path: Tile[] = [];
      for (let s = state; parent[s] !== -1; s = parent[s]!) {
        const c = Math.floor(s / 5);
        path.push([c % width, Math.floor(c / width)]);
      }
      return { path: path.reverse(), cost: best[state]! };
    }
    const x = cell % width;
    const y = Math.floor(cell / width);
    for (let move = 0; move < 4; move++) {
      const next: Tile = [x + MOVES[move]![0], y + MOVES[move]![1]];
      if (!walkable(grid, next)) continue;
      const index = next[1] * width + next[0];
      const cost =
        best[state]! +
        STEP_COST +
        (came !== 4 && came !== move ? TURN_COST : 0) +
        (index !== goal && crowded?.has(index) ? PERSON_COST : 0);
      const nextState = index * 5 + move;
      if (cost >= best[nextState]!) continue;
      best[nextState] = cost;
      parent[nextState] = state;
      open.push(cost + STEP_COST * (Math.abs(next[0] - to[0]) + Math.abs(next[1] - to[1])), nextState);
    }
  }
  return null;
}

/**
 * Of the tiles that can be walked to from `from`, the one whose middle is nearest to [x, y] (in
 * tiles). `taken` tiles are walked through but never chosen.
 */
export function nearestReachable(grid: Grid, from: Tile, x: number, y: number, taken?: ReadonlySet<number>): Tile {
  const seen = new Set([from[1] * grid.width + from[0]]);
  let found = from;
  let distance = Infinity;
  for (const cell of seen) {
    const cx = cell % grid.width;
    const cy = Math.floor(cell / grid.width);
    const d = Math.hypot(cx + 0.5 - x, cy + 0.5 - y);
    if (d < distance && !taken?.has(cell)) {
      distance = d;
      found = [cx, cy];
    }
    for (const [dx, dy] of MOVES) {
      const next: Tile = [cx + dx, cy + dy];
      if (walkable(grid, next)) seen.add(next[1] * grid.width + next[0]);
    }
  }
  return found;
}
