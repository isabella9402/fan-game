import { describe, expect, it } from 'vitest';
import { content } from '../src/content/load';
import { contentSchema } from '../src/content/schema';
import { WEEKS } from '../src/engine/balance';
import { newSave } from '../src/engine/step';
import type { Choice } from '../src/engine/types';
import { playUntil } from './helpers';

const unique = (ids: string[]) => expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
const choiceSets: Choice[][] = [
  ...content.events.flatMap((e) => e.steps.map((s) => s.choices)),
  ...content.chats.flatMap((c) => c.messages.map((m) => m.choices)),
].filter((c) => c !== undefined);

describe('content/proto', () => {
  it('matches the agreed shape', () => {
    const result = contentSchema.safeParse(content);
    expect(result.error?.issues ?? []).toEqual([]);
    expect(content.events.length * content.posts.length * content.chats.length).toBeGreaterThan(0);
  });

  it('has unique ids', () => {
    unique([...content.events, ...content.posts, ...content.chats].map((x) => x.id));
    content.events.forEach((e) => unique(e.steps.map((s) => s.id)));
    choiceSets.forEach((set) => unique(set.map((c) => c.id)));
  });

  it('stays inside the prototype weeks', () => {
    for (const e of content.events) {
      expect(e.weeks[0]).toBeLessThanOrEqual(e.weeks[1]);
      expect(e.weeks[1]).toBeLessThanOrEqual(WEEKS);
    }
    for (const x of [...content.posts, ...content.chats]) expect(x.week).toBeLessThanOrEqual(WEEKS);
  });

  // The order the writer counts on, played through the real files.
  it('reaches each result-dependent line on its path', () => {
    const lost = playUntil(newSave(1), content, (s) => s.at.ref === 'end').seen;
    const has = (seen: string[], ids: string) => ids.split(' ').filter((id) => !seen.includes(`proto.${id}`));
    expect(has(lost, 'e06 c10 p10 e07 c07 p11 p13 e10 c11 c12 p16')).toEqual([]);
    const won = playUntil(newSave(1), content, (s) => s.at.ref === 'end', {
      plan: ['work', 'work', 'rest'],
      win: true,
    }).seen;
    expect(has(won, 'e05 p19 e08 c06 p12 e09 c12')).toEqual([]);
    expect(lost).not.toContain('proto.e09');
    expect(won).not.toContain('proto.c11');
  });

  it('always offers a choice that costs no money', () => {
    for (const set of choiceSets) expect(set.some((c) => (c.effect?.money ?? 0) >= 0)).toBe(true);
  });
});
