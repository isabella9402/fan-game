// Numbers that set how walking feels. Speeds are tiles a second, times are ms.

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
export const BODY = { halfWidth: 8, halfHeight: 15, middle: 14 } as const; // vì sao: thân người 16x30 điểm tranh, tâm trên gót 14
