import { describe, expect, it } from 'vitest';
import { newWorldSave, WORLD_SAVE_KEY } from '../src/engine/model';
import { SAVE_KEY } from '../src/save/save';

const stage = { id: 'kpop.y1.s3', coins: 60 };
const make = () => newWorldSave(stage, { area: 'home.room', x: 3, y: 4, dir: 'down' }, { seed: 7, build: 'test', now: 1 });

describe('the new game save', () => {
  it('has its own key, so the old prototype save is never touched', () => {
    expect(WORLD_SAVE_KEY).toBe('fangame.world');
    expect(WORLD_SAVE_KEY).not.toBe(SAVE_KEY);
  });

  it('starts at version 1 with the wallet of the stage, and survives a JSON round trip', () => {
    const save = make();
    expect([save.v, save.money, save.bias, save.draw, save.stage, save.queue]).toEqual([1, 60, null, null, { id: stage.id, phase: 'play' }, []]);
    expect(JSON.parse(JSON.stringify(save))).toStrictEqual(save);
  });

  it('shares nothing between two new games', () => {
    const [a, b] = [make(), make()];
    a.bond.tess = 1;
    a.seen.push('x');
    expect([b.bond.tess, b.seen]).toEqual([0, []]);
  });
});
