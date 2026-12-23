import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { NAME_MAX } from '../src/engine/balance';
import { cleanName } from '../src/engine/name';

const FAMILY = '\u{1F468}\u200d\u{1F469}\u200d\u{1F467}';
const RAINBOW = '\u{1F3F3}\ufe0f\u200d\u{1F308}';
const SCOTLAND = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}';
const length = (s: string) => [...new Intl.Segmenter().segment(s)].length;

describe('the name she types', () => {
  it.each([FAMILY, RAINBOW, SCOTLAND, `moon ${FAMILY}`, '\u{1F1F0}\u{1F1F7}', '하루', 'Zoë'])('keeps %s whole', (name) => {
    expect(cleanName(name)).toBe(name);
  });

  it('is cut between characters, never inside one', () => {
    expect(cleanName(FAMILY.repeat(20))).toBe(FAMILY.repeat(NAME_MAX));
    expect(cleanName(`${'a'.repeat(11)}${RAINBOW}b`)).toBe(`${'a'.repeat(11)}${RAINBOW}`);
  });

  it.each(['', '   ', '\n\t', '\u200b', '\u200d\u200d', '\u3164', '\u2800 \u2800', '\u00ad\ufeff', '\u3000\u00a0', '\u0301'])(
    'is nothing when there is nothing to see: %j',
    (name) => expect(cleanName(name)).toBe(''),
  );

  it('drops line breaks, direction marks and stray invisible marks', () => {
    expect(cleanName(' moon\nrice\u202e\u200b\u200d ')).toBe('moonrice');
  });

  it('is never longer than the limit and does not change when cleaned again', () => {
    fc.assert(
      fc.property(fc.string({ unit: fc.constantFrom('a', ' ', '하', FAMILY, RAINBOW, '\u200d', '\u200b', '\u3164', '\n'), maxLength: 30 }), (raw) => {
        const name = cleanName(raw);
        expect(length(name)).toBeLessThanOrEqual(NAME_MAX);
        expect(cleanName(name)).toBe(name);
      }),
    );
  });
});
