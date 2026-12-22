import { describe, expect, it } from 'vitest';
import { content } from '../src/content/load';
import { contentSchema } from '../src/content/schema';
import { WEEKS } from '../src/engine/balance';
import { newSave, step } from '../src/engine/step';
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

  // The real files: c18 after the second miss, and one concert variant per ticket tier.
  it('plays the week-6 "home" message only after the returns round is lost', () => {
    const save = playUntil(newSave(1), content, (s) => s.at.week === 6 && s.rush !== null);
    expect(save.seen).not.toContain('proto.c18');
    expect(playUntil(save, content, (s) => s.at.week === 7).seen).toContain('proto.c18');
    const won = playUntil(newSave(1), content, (s) => s.at.ref === 'end', { plan: ['work', 'work', 'rest'], win: true });
    expect(won.seen).not.toContain('proto.c18');
  });

  it.each([
    ['near', 'proto.e17', 'proto.e18'],
    ['normal', 'proto.e18', 'proto.e17'],
  ] as const)('plays the %s concert variant and not the other', (tier, shown, hidden) => {
    let s = playUntil(newSave(1), content, (x) => x.rush !== null, { plan: ['work', 'work', 'rest'] });
    s = step({ ...s, money: 500 }, { type: 'ticket/choose', tier }, content);
    s = step(s, { type: 'ticket/press', at: 0, zeroAt: 0 }, content);
    s = step(s, { type: 'ticket/openMap', at: 0 }, content);
    s = step(s, { type: 'ticket/pick', at: 0, seat: s.rush!.seats.at(-1)! }, content);
    s = step(s, { type: 'ticket/enter', at: 0, code: s.rush!.code! }, content);
    const end = playUntil(s, content, (x) => x.at.ref === 'end');
    expect(end.seen).toEqual(expect.arrayContaining(['proto.e09', shown]));
    expect(end.seen).not.toContain(hidden);
  });

  it('always offers a choice that costs no money', () => {
    for (const set of choiceSets) expect(set.some((c) => (c.effect?.money ?? 0) >= 0)).toBe(true);
  });
});
