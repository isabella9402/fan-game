import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { ending, particle, parts, PARTICLES } from '../src/engine/text';

const word = (term: string) => ({ bias: '최애' })[term] ?? term;
const show = (line: string, vars: Record<string, string>) => parts(line, vars, word).map((p) => p.text).join('');

describe('Korean particles after a variable', () => {
  it.each([
    ['서주', '서주는', '서주가', '서주를', '서주야', '서주로', '서주요'],
    ['여운', '여운은', '여운이', '여운을', '여운아', '여운으로', '여운이요'],
    ['달', '달은', '달이', '달을', '달아', '달로', '달이요'],
    ['Mia', 'Mia는', 'Mia가', 'Mia를', 'Mia야', 'Mia로', 'Mia요'],
    ['Kim', 'Kim은', 'Kim이', 'Kim을', 'Kim아', 'Kim으로', 'Kim이요'],
    ['soul_', 'soul_은', 'soul_이', 'soul_을', 'soul_아', 'soul_로', 'soul_이요'],
    ['moon97', 'moon97은', 'moon97이', 'moon97을', 'moon97아', 'moon97로', 'moon97이요'],
  ])('%s', (name, topic, subject, object, call, by, please) => {
    const lines = ['{name:은/는}', '{name:이/가}', '{name:을/를}', '{name:아/야}', '{name:으로/로}', '{name:이/}요'];
    expect(lines.map((line) => show(line, { name }))).toEqual([topic, subject, object, call, by, please]);
  });

  it('always adds one of the two halves, whatever the player typed', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'grapheme', maxLength: 12 }), fc.constantFrom(...PARTICLES), (name, pair) => {
        expect(pair.split('/')).toContain(particle(name, pair));
        expect(['none', 'rieul', 'other']).toContain(ending(name));
      }),
    );
  });

  it('follows every Hangul syllable by its final consonant', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 11171 }), (n) => {
        expect(particle(String.fromCharCode(0xac00 + n), '은/는')).toBe(n % 28 ? '은' : '는');
      }),
    );
  });
});

describe('markup', () => {
  it('splits terms out so they can be tapped', () => {
    expect(parts('내 [[bias]]는 {bias}. [[bias|biases]]!', { bias: '라온' }, word)).toEqual([
      { text: '내 ' },
      { text: '최애', term: 'bias' },
      { text: '는 라온. ' },
      { text: 'biases', term: 'bias' },
      { text: '!' },
    ]);
  });

  it('never reads markup inside the typed name, and leaves an unknown variable in sight', () => {
    expect(parts('{name} {nope}', { name: '[[bias]] {bias}' }, word)).toEqual([{ text: '[[bias]] {bias} {nope}' }]);
  });
});
