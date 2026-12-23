// The name the player types for herself.
import { NAME_MAX } from './balance';

/** Line breaks, and marks that would turn the text around it right to left. */
const UNWANTED = /[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
/** Something a reader can see: not a space, a format mark, a blank filler or a lone accent. */
const VISIBLE = /[^\p{White_Space}\p{Default_Ignorable_Code_Point}\p{Cf}\p{M}\u2800]/u;
const characters = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

const split = (text: string) => [...characters.segment(text)].map((s) => s.segment);

/**
 * The name as it will be kept: at most NAME_MAX whole characters, so an emoji built of several
 * joined ones stays whole. '' when there would be nothing to see: keep the button off.
 */
export function cleanName(raw: string): string {
  const seen = split(raw.replace(UNWANTED, '').normalize('NFC'))
    // A character made of invisible marks only is dropped, and a joiner left at the end of one.
    .filter((c) => VISIBLE.test(c) || /^\p{Zs}$/u.test(c))
    .map((c) => c.replace(/[\u200b-\u200d]+$/, ''))
    .join('')
    .trim();
  return split(seen).slice(0, NAME_MAX).join('').trim();
}
