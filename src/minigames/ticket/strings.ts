// Every SeatPop string (docs/studio/ticketing.md, section g). Korean as written there, with the
// gloss the English game shows under it. Correct wording here and nowhere else.
import type { RushNotice, Section } from '../../engine/types';

export interface AppText {
  ko: string;
  en: string;
}

const t = (ko: string, en: string): AppText => ({ ko, en });

export const S = {
  app: t('SeatPop', ''),
  opens: t('티켓 오픈', 'Tickets open'),
  logIn: t('로그인', 'Log in'),
  loggedIn: t('로그인 완료', 'Logged in'),
  method: t('결제수단', 'Payment method'),
  card: t('신용카드', 'Credit card'),
  bank: t('무통장입금', 'Bank transfer'),
  bankRefused: t('국내 은행 계좌로만 입금할 수 있습니다.', 'Korean bank accounts only.'),
  serverTime: t('서버시간', 'Server time'),
  book: t('예매하기', 'Book now'),
  notOpen: t('예매 오픈 전입니다.', 'Booking is not open yet.'),
  refresh: t('새로고침', 'Refresh'),
  waiting: t('접속 대기 중입니다.', 'You are waiting to get in.'),
  place: t('나의 대기순서', 'Your place in line'),
  wait: t('잠시만 기다려 주세요.', 'Please wait.'),
  refreshResets: t('새로고침하면 대기순서가 초기화됩니다.', 'Refreshing sends you to the back.'),
  refreshAsk: t('새로고침하시겠습니까?', 'Refresh the page?'),
  ok: t('확인', 'OK'),
  cancel: t('취소', 'Cancel'),
  captcha: t('보안문자를 입력해 주세요.', 'Type the security characters.'),
  captchaWrong: t('입력한 문자가 일치하지 않습니다.', 'The characters do not match.'),
  chooseSection: t('구역 선택', 'Choose a section'),
  chooseSeat: t('좌석 선택', 'Choose a seat'),
  stage: t('무대', 'Stage'),
  taken: t('이미 선택된 좌석입니다.', 'This seat is already taken.'),
  noSeats: t('잔여석이 없습니다.', 'No seats left here.'),
  soldOut: t('매진', 'Sold out'),
  tooSoon: t('잠시 후 다시 시도해 주세요.', 'Try again in a moment.'),
  payLeft: t('결제 남은 시간', 'Time left to pay'),
  agree: t('전체 동의', 'Agree to all'),
  pay: t('결제하기', 'Pay'),
  verifying: t('카드 인증 중입니다.', 'Verifying your card.'),
  payTimeout: t('결제 시간이 초과되었습니다.', 'Payment time ran out.'),
  done: t('예매가 완료되었습니다.', 'Booking complete.'),
} as const;

export const sectionName = (s: Section) => t(`${s}구역`, `Section ${s}`);
export const seatsLeft = (n: number) => t(`잔여석 ${n}석`, `${n} seats left`);
export const joBanner = (s: Section) => t(`Jo: ${s}구역!! 떴다!`, `Section ${s}!! One just showed up!`);

export const NOTICES: Record<RushNotice, AppText> = {
  'not-open': S.notOpen,
  'captcha-wrong': S.captchaWrong,
  taken: S.taken,
  'no-seats': S.noSeats,
  'too-soon': S.tooSoon,
  'bank-refused': S.bankRefused,
  'pay-timeout': S.payTimeout,
};
