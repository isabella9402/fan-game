// Numbers that set how walking feels. Speeds are tiles a second, times are ms.
import type { SpriteId } from './types';

export const STEP_MS = 1000 / 60; // vì sao: bước cố định 1/60 giây như tech.md, cùng hạt giống ra cùng kết quả
export const MAX_TICK_MS = 250; // vì sao: tab ngủ dậy không được bắt mô phỏng cả phút trong một khung

export const PLAYER_SPEED = 5; // vì sao: GDD muốn 50 ô đi trong 10 giây
export const WALKER_SPEED = 2.2; // vì sao: khách dạo phố chậm hơn người chơi, phố không hối hả
export const YIELD_MS = 300; // vì sao: tech.md, nhường tối đa 0,3 giây rồi đi xuyên qua

export const STEP_COST = 100; // vì sao: đơn vị giá của một ô
export const TURN_COST = 1; // vì sao: chỉ phá thế hòa, đường không dài thêm mà bớt bậc thang
export const PERSON_COST = 300; // vì sao: vòng tối đa 3 ô để khỏi đi xuyên người đang đứng

export const WAIT_SPREAD = 0.4; // vì sao: người cùng lối không dừng rồi đi cùng nhịp
export const QUEUE_MS = { min: 5000, max: 9000 } as const; // vì sao: đủ thấy hàng nhích mà không nhốn nháo

export const FRAME_MS = 140; // vì sao: hai bước chân mỗi ô ở tốc độ người chơi nhìn không trượt
export const BUBBLE_MS = 3500; // vì sao: đủ đọc một câu 45 ký tự

export const TOUCH_CSS_PX = 44; // vì sao: vùng chạm tối thiểu của ngưỡng chất lượng
export const CSS_PER_PX = 3; // vì sao: máy 390 px ở 3x phóng 9, một điểm tranh là 3 px CSS
export const MARGIN_CSS = { side: 0, head: 10 } as const; // vì sao: mô phỏng chạm (tests/world-hit): nới ngang làm ô sàn bên cạnh thành nói chuyện, nới trên đầu thì không

type Box = [left: number, right: number, top: number];
export const BODY_HALF_MAX = 10; // vì sao: chóp tóc và đồ cầm tay xa hơn mức này không phải chỗ người ta chạm vào; mô phỏng: rộng hơn thì ô sàn bên cạnh thành nói chuyện
export const BODY_BOTTOM = 2; // vì sao: viền giày thò 2 điểm tranh dưới gót ở mọi nhân vật (binder, túi xách thò thêm 1 thì bỏ qua)
// vì sao: khung thấy được của từng nhân vật khi nhìn xuống, sang phải, lên (điểm tranh quanh gót), đo từ
// src/assets/chars/street.png; test đọc lại ảnh và báo khi hai bên lệch nhau
export const BODIES: Record<SpriteId, [down: Box, side: Box, up: Box]> = {
  you: [[-9, 10, -31], [-8, 8, -32], [-10, 9, -31]],
  jo: [[-13, 12, -30], [-12, 11, -31], [-10, 12, -30]],
  tess: [[-11, 11, -27], [-11, 8, -29], [-11, 11, -27]],
  leti: [[-12, 10, -30], [-10, 8, -31], [-9, 13, -30]],
  'passer.a': [[-9, 11, -31], [-8, 8, -32], [-9, 11, -31]],
  'passer.b': [[-12, 12, -29], [-13, 8, -30], [-10, 10, -29]],
  'passer.c': [[-12, 12, -27], [-13, 8, -28], [-9, 13, -27]],
  'passer.d': [[-12, 13, -28], [-12, 9, -29], [-12, 12, -28]],
  'passer.e': [[-10, 11, -34], [-9, 9, -35], [-10, 11, -34]],
  'passer.f': [[-9, 13, -30], [-11, 8, -31], [-9, 11, -30]],
  keeper: [[-10, 12, -29], [-8, 8, -30], [-12, 10, -29]],
  'trader.1': [[-9, 10, -28], [-8, 10, -29], [-11, 9, -28]],
  'trader.2': [[-12, 12, -32], [-13, 8, -33], [-10, 10, -32]],
  'trader.3': [[-12, 9, -29], [-8, 10, -30], [-9, 13, -29]],
  'trader.4': [[-9, 13, -32], [-10, 13, -33], [-13, 10, -32]],
  'trader.5': [[-11, 11, -23], [-8, 8, -24], [-11, 11, -23]],
  'trader.6': [[-13, 10, -27], [-10, 9, -28], [-9, 13, -27]],
  'passer.g': [[-11, 11, -28], [-8, 8, -30], [-11, 11, -28]],
  'passer.h': [[-11, 11, -27], [-11, 8, -28], [-9, 9, -27]],
  'passer.i': [[-9, 9, -33], [-8, 10, -34], [-9, 9, -33]],
  'passer.j': [[-13, 10, -29], [-9, 8, -30], [-10, 13, -29]],
};
