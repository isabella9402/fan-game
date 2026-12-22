// Does energy bind with prototype recovery 1? Seeded players on the real content.
import { describe, expect, it } from 'vitest';
import { content } from '../src/content/load';
import { nextRandom } from '../src/engine/rng';
import { canPlan, legalActions, lockReason, newSave, step } from '../src/engine/step';
import type { ActionId } from '../src/engine/types';

const RUNS = 1000;

/** Plays to the week-5 sale: the fixed jobs per week, the other slots at random from `filler`. */
function toSale(seed: number, jobs: Record<number, ActionId[]>, filler: ActionId[]) {
  let rng = seed;
  const pick = <T>(list: T[]) => {
    const [r, next] = nextRandom(rng);
    rng = next;
    return list[Math.floor(r * list.length)]!;
  };
  let save = newSave(seed);
  let locked = false;
  let refused = 0;
  let rests = 0;
  const plan = (id: ActionId) => {
    locked ||= lockReason(save, 'work') === 'too-tired';
    const next = step(save, { type: 'plan', id }, content);
    if (next !== save && id === 'rest') rests++;
    save = next;
  };
  for (let i = 0; i < 1000 && !save.rush; i++) {
    if (save.at.phase !== 'plan') {
      save = step(save, pick(legalActions(save, content)), content);
      continue;
    }
    for (const id of jobs[save.at.week] ?? []) {
      if (!canPlan(save, id)) refused++;
      plan(id);
    }
    while (save.plan.length < 3) plan(pick(filler.filter((id) => canPlan(save, id))));
    locked ||= lockReason(save, 'work') === 'too-tired';
    save = step(save, { type: 'confirmPlan' }, content);
  }
  expect(save.at.week).toBe(5);
  return { energy: save.energy, locked, refused, rests };
}

function summary(jobs: Record<number, ActionId[]>, filler: ActionId[]) {
  const runs = Array.from({ length: RUNS }, (_, i) => toSale(i + 1, jobs, filler));
  const mean = (f: (r: (typeof runs)[number]) => number) => runs.reduce((n, r) => n + f(r), 0) / RUNS;
  return {
    energy: mean((r) => r.energy),
    locked: mean((r) => (r.locked ? 1 : 0)),
    refused: mean((r) => r.refused),
    rests: mean((r) => r.rests),
  };
}

const TWO_SHIFTS = { 2: ['work'], 3: ['work'], 4: ['practice'] } as Record<number, ActionId[]>;

describe('energy at the week-5 sale, two shifts and one practice', () => {
  it('reports it, and never needs a rest to fit both shifts', () => {
    const mixed = summary(TWO_SHIFTS, ['browse', 'msg', 'content', 'rest']);
    const noRest = summary(TWO_SHIFTS, ['browse', 'msg', 'content']);
    const onlyBrowse = summary(TWO_SHIFTS, ['browse', 'msg']);
    for (const [name, s] of Object.entries({ mixed, 'no rest': noRest, 'browse and msg only': onlyBrowse })) {
      console.log(
        `${name}: energy ${s.energy.toFixed(1)}, hit the lock ${(100 * s.locked).toFixed(1)}%, ` +
          `shifts refused ${s.refused.toFixed(2)}, rests ${s.rests.toFixed(1)}`,
      );
    }
    expect(noRest.refused).toBe(0);
    // Energy has to matter: skipping rest leaves clearly less of it.
    expect(onlyBrowse.energy).toBeLessThan(5);
  });
});
