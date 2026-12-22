// Which fonts are in yet. Korean's is asked for only once Korean is, and its larger size is
// switched on (html.ko-font) only when it has arrived: the phone's own font is never scaled up.
import type { Lang } from './strings';

const FONTS: Record<Lang, string> = { en: '16px WalkText', ko: '24px WalkKo' };
/** A bubble waits this long for its font, then speaks in the phone's own. */
const WAIT_MS = 300;
const asked = new Map<Lang, { at: number; settled: boolean }>();

export function askFont(lang: Lang) {
  if (asked.has(lang)) return;
  const entry = { at: performance.now(), settled: false };
  asked.set(lang, entry);
  void document.fonts
    .load(FONTS[lang], 'a가1')
    .then((faces) => {
      if (lang === 'ko' && faces.length) document.documentElement.classList.add('ko-font');
    })
    .catch(() => {})
    .finally(() => (entry.settled = true));
}

export function fontPending(lang: Lang): boolean {
  const entry = asked.get(lang);
  return !!entry && !entry.settled && performance.now() - entry.at < WAIT_MS;
}
