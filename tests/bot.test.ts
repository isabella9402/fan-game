// 1,000 seeded runs through the real content with random taps, timings, reloads and calls.
import { describe, expect, it } from 'vitest';
import { content } from '../src/content/load';
import * as B from '../src/engine/balance';
import {
  currentChat,
  currentEvent,
  legalActions,
  lockReason,
  newSave,
  resume,
  step,
  unreadPosts,
} from '../src/engine/step';
import { nextRandom } from '../src/engine/rng';
import { freeSeats } from '../src/engine/ticket';
import type { Action, SaveV1 } from '../src/engine/types';
import { loadSave, writeSave } from '../src/save/save';
import { memoryStore } from './helpers';

// Allowance every week plus three shifts in all six planning weeks.
const MONEY_MAX = B.MONEY_START + B.WEEKS * B.ALLOWANCE + (B.WEEKS - 1) * B.SLOTS * B.ACTION_EFFECTS.work.money;

const words = (text?: string) => (text ? text.split(/\s+/).filter(Boolean).length : 0);

/** Words the GDD counts for a week: posts, chat messages, story text and choice buttons. */
function newWords(before: SaveV1, after: SaveV1): number {
  if (before.at.ref === after.at.ref && before.at.step === after.at.step) {
    return after.at.phase === 'news' && before.at.week !== after.at.week ? postWords(after) : 0;
  }
  const event = currentEvent(after, content);
  const chat = currentChat(after, content);
  const node = event?.step ?? chat?.message;
  let n = words(node?.text?.en) + (node?.choices ?? []).reduce((sum, c) => sum + words(c.text.en), 0);
  if (after.at.phase === 'news') n += postWords(after);
  if (after.at.phase === 'recap') n += postWords(after);
  return n;
}
const postWords = (s: SaveV1) => unreadPosts(s, content).reduce((n, p) => n + words(p.text.en), 0);

function playRandom(seed: number) {
  let rng = seed;
  const rand = () => {
    const [r, next] = nextRandom(rng);
    rng = next;
    return r;
  };
  const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)]!;
  let save = newSave(seed);
  let now = 0;
  const weekWords: number[] = Array(B.WEEKS + 1).fill(0);
  weekWords[1] = postWords(save);
  let tired = false; // a shift was locked for lack of energy at some point

  for (let taps = 0; taps < 3000; taps++) {
    if (save.at.ref === 'end') return { save, weekWords, tired };
    tired ||= lockReason(save, 'work') === 'too-tired';
    let action: Action;
    const rush = save.rush;
    if (save.at.phase === 'milestone' && rush && rush.stage !== 'won' && rush.stage !== 'lost') {
      now += rand() * 2500;
      const roll = rand();
      if (rush.stage === 'choose') action = pick(legalActions(save, content));
      else if (roll < 0.03) {
        now += 10_000; // a phone call
        action = { type: 'ticket/tick', at: now };
      }
      else if (roll < 0.04) action = { type: 'ticket/fakeLose' };
      else if (rush.stage === 'countdown') action = { type: 'ticket/press', at: now, zeroAt: now + (rand() - 0.5) * 4000 };
      else if (rush.stage === 'queue') action = { type: 'ticket/openMap', at: now, relaxed: rand() < 0.2 };
      else if (roll < 0.15 || freeSeats(rush, now).length === 0) action = { type: 'ticket/tick', at: now };
      else if (rush.stage === 'map') action = { type: 'ticket/pick', at: now, seat: pick(freeSeats(rush, now)) };
      else action = { type: 'ticket/enter', at: now, code: rand() < 0.1 ? 'no' : rush.code! };
    } else {
      const all = legalActions(save, content);
      // Slots are removed now and then, or when nothing else is possible.
      const kept = all.filter((a) => a.type !== 'unplan' || rand() < 0.1);
      const legal = kept.length ? kept : all;
      if (legal.length === 0) throw new Error(`stuck at week ${save.at.week} ${save.at.phase} ${save.at.ref} (seed ${seed})`);
      action = pick(legal);
    }
    let next = step(save, action, content);
    weekWords[next.at.week]! += newWords(save, next);
    // Now and then, close the tab and open it again.
    if (rand() < 0.03) {
      const { store } = memoryStore();
      expect(writeSave(store, next, null, 1).ok).toBe(true);
      const loaded = loadSave(store);
      if (loaded.status !== 'ok') throw new Error(`reload failed: ${loaded.status} (seed ${seed})`);
      next = resume(loaded.save, content);
    }
    save = next;
    expect(save.energy).toBeGreaterThanOrEqual(0);
    expect(save.energy).toBeLessThanOrEqual(B.ENERGY_MAX);
    expect(save.money).toBeGreaterThanOrEqual(0);
    expect(save.money).toBeLessThanOrEqual(MONEY_MAX);
    expect(save.bond.c).toBeGreaterThanOrEqual(B.BOND_START);
    expect(save.bond.c).toBeLessThanOrEqual(B.BOND_MAX);
  }
  throw new Error(`never reached the end (seed ${seed}): week ${save.at.week} ${save.at.phase} ${save.rush?.stage}`);
}

describe('random players', () => {
  it('1,000 runs finish with no stuck state and stay within bounds', { timeout: 120_000 }, () => {
    const longest: number[] = Array(B.WEEKS + 1).fill(0);
    let concerts = 0;
    let locked = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const { save, weekWords, tired } = playRandom(seed);
      if (tired) locked++;
      if (save.ticket === 'won') concerts++;
      weekWords.forEach((n, week) => (longest[week] = Math.max(longest[week]!, n)));
    }
    console.log(`bot: ${concerts}/1000 reached the concert; ${locked}/1000 hit the low-energy lock; most words read per week 1-7: ${longest.slice(1).join(', ')}`);
    expect(concerts).toBeGreaterThan(0);
    expect(concerts).toBeLessThan(1000);
  });
});
