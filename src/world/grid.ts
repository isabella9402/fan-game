// Which tiles can be stood on: the legend's solid characters plus the solid part of props.
import type { AreaData, Tile } from './types';

export interface Grid {
  width: number;
  height: number;
  /** Row by row, true where nobody can stand. */
  blocked: boolean[];
}

export function collisionGrid(area: AreaData): Grid {
  const width = area.rows[0]?.length ?? 0;
  const height = area.rows.length;
  const solid = new Set(area.solid);
  const blocked = area.rows.flatMap((row) => [...row].map((c) => solid.has(c)));
  for (const prop of area.props) {
    if (!prop.solid) continue;
    for (let dy = 0; dy < prop.solid[1]; dy++) {
      for (let dx = 0; dx < prop.solid[0]; dx++) blocked[(prop.at[1] + dy) * width + prop.at[0] + dx] = true;
    }
  }
  return { width, height, blocked };
}

export const walkable = (grid: Grid, [x, y]: Tile) =>
  x >= 0 && y >= 0 && x < grid.width && y < grid.height && !grid.blocked[y * grid.width + x];
