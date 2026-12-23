// Shape of the world's files. Imported by tests only, so zod stays out of the build.
import { z } from 'zod';
import { SPRITES } from './types';

const id = z.string().regex(/^[a-z0-9.-]+$/);
const tile = z.tuple([z.int().nonnegative(), z.int().nonnegative()]);

export const areaSchema = z.strictObject({
  id,
  surround: z.string().regex(/^#[0-9a-f]{6}$/).optional(),
  rows: z.array(z.string().min(1)).min(1),
  legend: z.record(z.string().length(1), z.string().min(1)),
  solid: z.array(z.string().length(1)),
  props: z.array(
    z.strictObject({
      id,
      at: tile,
      art: z.string().regex(/^[a-z0-9_]+$/),
      solid: z.tuple([z.int().positive(), z.int().positive()]).optional(),
      when: z.record(z.string(), z.string()).optional(),
    }),
  ),
  spots: z.record(id, tile),
  exits: z.array(z.strictObject({ at: tile, to: id, spot: id })),
  routes: z.record(id, z.array(z.strictObject({ spot: id, waitS: z.number().nonnegative() })).min(2)),
});

export const castSchema = z.strictObject({
  area: id,
  start: id,
  people: z.array(
    z.strictObject({ id, sprite: z.enum(SPRITES), spot: id, facing: z.enum(['up', 'down', 'left', 'right']) }),
  ),
  crowd: z.array(z.strictObject({ route: id, count: z.int().positive() })),
});

/** At most 90 English and 45 Korean characters to a box (tech.md, content tests). */
export const bubblesSchema = z.array(
  z.strictObject({
    id: z.string().regex(/^walk\.b\d{2,}$/),
    who: z.enum(['jo', 'tess', 'leti', 'passer']),
    en: z.string().trim().min(1).max(90),
    ko: z.string().trim().min(1).max(45).regex(/[\uac00-\ud7a3]/, 'needs Korean text'),
  }),
);
