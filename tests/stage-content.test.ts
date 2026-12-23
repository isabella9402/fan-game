// The stage files against their shape. The example in content/README.md is always checked; the real
// files as soon as they are all there (a missing one is named).
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { problems } from '../src/content/stage-schema';
import type { Pack } from '../src/engine/content';
import room from '../content/areas/home.room.json';
import shop from '../content/areas/town.shop.json';
import street from '../content/areas/town.street.json';
import type { AreaData } from '../src/world/types';

const areas = [room, shop, street] as unknown as AreaData[];
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const FILES = {
  stage: 'content/kpop/y1/s3/stage.json',
  scenes: 'content/kpop/y1/s3/scenes.json',
  phone: 'content/kpop/y1/s3/phone.json',
  ui: 'content/ui.json',
  terms: 'content/terms.json',
};

const example = Object.fromEntries(
  [...read('content/README.md').matchAll(/^`(\w+)\.json`\n```json\n([\s\S]*?)\n```/gm)].map((m) => [m[1]!, JSON.parse(m[2]!)]),
) as unknown as Pack;
const missing = Object.values(FILES).filter((path) => !existsSync(new URL(`../${path}`, import.meta.url)));
const broken = (change: (pack: Pack) => void) => {
  const pack = structuredClone(example);
  change(pack);
  return problems(pack, areas).join('\n');
};

describe('the writer guide', () => {
  it('has an example of every file, and it is valid', () => {
    expect(Object.keys(example).sort()).toEqual(Object.keys(FILES).sort());
    expect(problems(example, areas)).toEqual([]);
  });

  it.each<[string, (pack: Pack) => void, RegExp]>([
    ['a missing language', (p) => (p.ui['ui.continue']!.ko = ''), /ui\.json ui\.continue\.ko/],
    ['a variable in one language only', (p) => (p.stage.clear.won.ko = '입주 완료.'), /en has \{bias\}, ko has \{\}/],
    ['a reversed particle', (p) => (p.stage.clear.won.ko = '{bias:는/은}'), /particle "는\/은"/],
    ['a particle in English', (p) => (p.stage.clear.won.en = '{bias:은/는}'), /particle/],
    ['an unknown term', (p) => (p.stage.title.en = '[[nope]]'), /no term nope/],
    ['broken markup', (p) => (p.stage.title.en = '[[bias'), /broken markup/],
    ['a long line', (p) => (p.stage.title.ko = '가'.repeat(46)), /ko is 46 characters/],
    ['British spelling', (p) => (p.stage.title.en = 'My favourite'), /not US spelling/],
    ['a scene that is not there', (p) => (p.stage.album.hit = 'd.none'), /no scene d\.none/],
    ['a spot that is not there', (p) => (p.stage.cast[0]!.spot = 'roof'), /no spot roof/],
    ['a thing that is not there', (p) => (p.stage.things[0]!.id = 'room.dog'), /no prop room\.dog/],
    ['a speaker with no name', (p) => delete p.ui['name.keeper'], /no name\.keeper/],
    ['a condition on an unknown quest', (p) => (p.stage.cast[1]!.when = { 'quest.q9': 'done' }), /no quest\.q9/],
    ['a sign without the cards', (p) => ((p.scenes[2]!.lines[0] as { text: unknown }).text = { en: 'Hi', ko: '안녕' }), /sign must show/],
  ])('catches %s', (_, change, message) => {
    expect(broken(change)).toMatch(message);
  });
});

describe('stage 3 files', () => {
  it.skipIf(missing.length > 0)(`are valid${missing.length ? ` (waiting for ${missing.join(', ')})` : ''}`, () => {
    const pack = Object.fromEntries(Object.entries(FILES).map(([key, path]) => [key, JSON.parse(read(path))])) as unknown as Pack;
    expect(problems(pack, areas)).toEqual([]);
  });
});
