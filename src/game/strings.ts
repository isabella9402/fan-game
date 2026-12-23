// The few words content/ui.json does not have. Placeholder Korean for the owner to check.
// art/font.py reads this file: every glyph here is in the game's fonts.
import type { Lang } from '../engine/text';

export const WORDS = {
  en: {
    stop: 'Stop',
    stopAsk: 'Stop trading now? The meet ends here.',
    signs: 'All signs',
    youHave: 'In hand',
    traded: 'Traded',
    sealed: 'Three albums. Still sealed.',
    preorder: 'And the preorder card.',
    cards: 'Cards',
    items: 'Things',
    none: 'Nothing yet.',
    restartAsk: 'Start stage 3 over? This progress is lost.',
    newer: 'This save is from a newer version. Please reload.',
    stale: 'The game moved on in another tab. Please reload.',
    corrupt: 'The save could not be read. A copy was kept and a new game started.',
    writeFailed: 'Saving failed. Keep this page open.',
    reload: 'Reload',
    rotate: 'Please turn your phone upright',
    done: 'Done',
  },
  ko: {
    stop: '그만',
    stopAsk: '교환을 그만할까? 오늘 교환은 여기서 끝.',
    signs: '팻말 모아 보기',
    youHave: '갖고 있음',
    traded: '교환 완료',
    sealed: '앨범 세 장. 아직 미개봉.',
    preorder: '그리고 특전 포카.',
    cards: '포카',
    items: '물건',
    none: '아직 없어.',
    restartAsk: '3스테이지를 처음부터 할까? 지금 진행은 사라져.',
    newer: '더 새 버전의 저장이야. 새로고침해 줘.',
    stale: '다른 탭에서 게임이 더 진행됐어. 새로고침해 줘.',
    corrupt: '저장을 읽지 못했어. 사본은 남겨 두고 새로 시작해.',
    writeFailed: '저장 실패. 이 화면을 닫지 마.',
    reload: '새로고침',
    rotate: '휴대폰을 세로로 돌려 주세요',
    done: '완료',
  },
} as const;

/** Each language under its own name, on the first screen and in the settings. */
export const LANGUAGES: [Lang, string][] = [
  ['en', 'English'],
  ['ko', '한국어'],
];
