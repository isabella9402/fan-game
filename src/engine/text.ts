// Player text: `{var}` variables, Korean particles after them, and `[[term]]` glossary words.

export type Lang = 'en' | 'ko';
export type Text = Record<Lang, string>;

export const VARS = ['name', 'bias', 'have', 'want', 'give', 'get', 'price', 'n'] as const;
/** `A/B`: A after a final consonant, B after a vowel. Writing them reversed is a content error. */
export const PARTICLES = ['은/는', '이/가', '을/를', '과/와', '아/야', '으로/로', '이랑/랑', '이야/야', '이라/라', '이에요/예요', '이/'];

/** A piece of a line; `term` marks a word that opens the glossary when tapped. */
export interface Part {
  text: string;
  term?: string;
}

// Digits as read aloud: 영 일 이 삼 사 오 육 칠 팔 구.
const DIGITS = ['other', 'rieul', 'none', 'other', 'none', 'none', 'other', 'rieul', 'rieul', 'none'] as const;

/**
 * How a word ends in Korean speech. The player types the name, so Latin letters are a guess from
 * the usual Korean spelling: l, m, n and ng stay final consonants, everything else takes a vowel.
 */
export function ending(word: string): 'none' | 'rieul' | 'other' {
  const last = word.replace(/[^0-9A-Za-z\uac00-\ud7a3]+$/, '').slice(-2);
  const c = last.slice(-1);
  if (!c) return 'none';
  const code = c.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const final = (code - 0xac00) % 28;
    return final === 0 ? 'none' : final === 8 ? 'rieul' : 'other';
  }
  if (c >= '0' && c <= '9') return DIGITS[Number(c)]!;
  if (/l/i.test(c)) return 'rieul';
  if (/[mn]/i.test(c) || /ng$/i.test(last)) return 'other';
  return 'none';
}

/** The half of `A/B` that follows `word`. */
export function particle(word: string, pair: string): string {
  const [closed = '', open = ''] = pair.split('/');
  const end = ending(word);
  // 으로 also drops its 으 after ㄹ.
  return end === 'none' || (end === 'rieul' && closed === '으로') ? open : closed;
}

export const TOKEN = /\{([a-z]+)(?::([^{}]*))?\}|\[\[([a-z0-9.-]+)(?:\|([^[\]|{}]+))?\]\]/g;

/**
 * A line ready to show. `vars` are already in the line's language; `word` gives a term's own word.
 * An unknown variable stays as written, so a mistake shows.
 */
export function parts(line: string, vars: Readonly<Record<string, string>>, word: (term: string) => string): Part[] {
  const out: Part[] = [];
  let plain = '';
  let from = 0;
  for (const match of line.matchAll(TOKEN)) {
    const [whole, name, pair, term, shown] = match;
    plain += line.slice(from, match.index);
    from = match.index + whole.length;
    if (term !== undefined) {
      if (plain) out.push({ text: plain });
      plain = '';
      out.push({ text: shown ?? word(term), term });
    } else {
      const value = vars[name!];
      plain += value === undefined ? whole : value + (pair === undefined ? '' : particle(value, pair));
    }
  }
  plain += line.slice(from);
  if (plain) out.push({ text: plain });
  return out;
}
