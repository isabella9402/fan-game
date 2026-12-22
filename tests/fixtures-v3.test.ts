// Version 3 saves written by the phone-style prototype as released, before the walkable world
// changes the save. Never regenerate them: the v3 → v4 migration is tested against these files.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { content } from '../src/content/load';
import { resume, step } from '../src/engine/step';
import { loadSave, SAVE_KEY } from '../src/save/save';
import { memoryStore, playUntil, winRush } from './helpers';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/saves/${name}.json`, import.meta.url), 'utf8');

const NAMES = [
  'v3-start',
  'v3-midweek',
  'v3-rush-queue',
  'v3-rush-pay',
  'v3-won',
  'v3-end-concert',
  'v3-end-home',
] as const;

describe('version 3 saves load today', () => {
  it.each(NAMES)('%s', (name) => {
    const raw = fixture(name);
    expect(JSON.parse(raw).v).toBe(3);
    const { store } = memoryStore({ [SAVE_KEY]: raw });
    const result = loadSave(store);
    if (result.status !== 'ok') throw new Error(result.status);
    let save = resume(result.save, content);

    if (name.startsWith('v3-end')) {
      expect(save.at).toMatchObject({ week: 7, ref: 'end' });
      expect(save.ticket).toBe(name === 'v3-end-concert' ? 'won' : 'lost');
      return;
    }
    if (name === 'v3-rush-queue') {
      expect(save.rush).toMatchObject({ stage: 'queue' });
      save = step(save, { type: 'ticket/fakeLose', at: save.rush!.entryAt }, content);
    }
    if (name === 'v3-rush-pay') {
      expect(save.rush).toMatchObject({ stage: 'pay', section: 'B' });
      const at = save.rush!.payUntil - 5000;
      save = step(save, { type: 'ticket/agree', at }, content);
      save = step(save, { type: 'ticket/pay', at }, content);
      expect(save.ticket).toBe('won');
    }
    if (name === 'v3-won') expect(save.rush).toMatchObject({ stage: 'won' });
    const week = save.at.week;
    expect(playUntil(save, content, (s) => s.at.week === week + 1).at.week).toBe(week + 1);
  });

  it('still wins the sale from a save taken just before it', () => {
    const { store } = memoryStore({ [SAVE_KEY]: fixture('v3-rush-pay') });
    const result = loadSave(store);
    if (result.status !== 'ok') throw new Error(result.status);
    const rush = result.save.rush!;
    // Back to "sit down" with the same money: the rules that wrote the file still buy a seat.
    const again = { ...result.save, rush: { ...rush, stage: 'sit' as const, pressAt: 0, seed: 0, page: '', seenAt: 0, section: null } };
    expect(winRush(again, content).ticket).toBe('won');
  });
});
