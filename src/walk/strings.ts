// The walk page's own words. Placeholder Korean for the owner to check.
export type Lang = 'en' | 'ko';

export const UI = {
  en: {
    tag: 'TEST',
    title: 'Walk test',
    hint: 'Tap to walk. Tap a person to chat.',
    hintKeys: 'Click or WASD to walk. E to chat.',
    back: 'Back to start',
    other: '한국어',
    rotate: 'Please turn your phone upright',
  },
  ko: {
    tag: '테스트',
    title: '산책 테스트',
    hint: '탭해서 걷기, 사람 탭하면 대화',
    hintKeys: '클릭이나 WASD로 걷고, E로 말 걸어요.',
    back: '처음으로',
    other: 'English',
    rotate: '휴대폰을 세로로 돌려 주세요',
  },
} as const;

const KEY = 'fangame.walk.lang';

export function loadLang(): Lang {
  try {
    return localStorage.getItem(KEY) === 'ko' ? 'ko' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // Blocked storage: the choice lasts until the page closes.
  }
}
