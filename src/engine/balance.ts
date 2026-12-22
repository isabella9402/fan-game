// Every balance number of the prototype (GDD "Balance" and "Prototype scope").

export const WEEKS = 7; // vì sao: bản ô xám 7 tuần, đủ để dành dụm, săn vé, đêm concert
export const SALE_WEEK = 5; // vì sao: bốn tuần chuẩn bị trước khi mở bán
export const RETURNS_WEEK = 6; // vì sao: đợt vé nhả cách đợt đầu một tuần
export const CONCERT_WEEK = 7; // vì sao: đêm diễn khép lại bản thử

export const SLOTS = 3; // vì sao: phải bỏ bớt việc mà vẫn quyết trong 30 giây
export const ENERGY_MAX = 10; // vì sao: đủ gần 2 tuần dốc sức liền rồi phải nghỉ
export const ENERGY_START = 10; // vì sao: bắt đầu khỏe hẳn
export const LOW_ENERGY = 2; // vì sao: cảnh báo trước khi chạm đáy, khóa việc nặng

export const MONEY_START = 90; // vì sao: bản thử phải làm ít nhất 2 ca mới đủ vé thường
// CHỈ BẢN THỬ (GDD là 3): không có việc cày nên hồi 3 thì sức không bao giờ bó buộc.
export const ENERGY_WEEKLY = 1; // vì sao: xếp lịch phải cân nhắc giữa ca làm và nghỉ
export const ALLOWANCE = 10; // vì sao: thiếu tiền chỉ do tự tiêu

export const BOND_START = 3; // vì sao: kịp chạm mốc 6 trong 7 tuần
export const BOND_MAX = 10; // vì sao: thang thân 0-10
export const BOND_CLOSE = 6; // vì sao: mốc bạn mở tab phụ và cho chung phòng
export const MSG_PER_WEEK = 1; // vì sao: không giới hạn thì đầy thanh thân quá sớm
export const RANDOM_EVENTS = 1; // vì sao: tối đa một chuyện phụ mỗi tuần để không vượt số chữ

export const ACTION_EFFECTS = {
  browse: { energy: -1, money: 0, bond: 0 }, // vì sao: lướt hơi mệt, đổi lại có bài đăng và chuyện phụ
  msg: { energy: 0, money: 0, bond: 1 }, // vì sao: một ô cho tình bạn
  content: { energy: 2, money: 0, bond: 0 }, // vì sao: idol tiếp sức nhưng kém nghỉ
  rest: { energy: 4, money: 0, bond: 0 }, // vì sao: hồi gấp đôi nhưng không có content
  work: { energy: -3, money: 20, bond: 0 }, // vì sao: ca làm bằng 2 tuần trợ cấp, đáng 3 sức
  practice: { energy: -1, money: 0, bond: 0 }, // vì sao: chỉ bản thử, tập trước tốn chút sức
} as const;

export const TICKET_PRICE = { normal: 120, near: 180 } as const; // vì sao: mục tiêu dành dụm lớn nhất
export const TRAVEL = 50; // vì sao: nỗi đau của fan quốc tế, phải tính trước
export const TRAVEL_SHARED = 30; // vì sao: chung phòng là phần thưởng của tình bạn

export const PRESS_WINDOWS = {
  normal: { front: 400, middle: 1200 }, // vì sao: người chú ý thường vào nhóm giữa hoặc đầu
  practiced: { front: 600, middle: 1500 }, // vì sao: tập trước thì cửa sổ bấm rộng hơn
} as const; // ms from zero

// 0 ghế = hết vé trước lượt: không mở sơ đồ, vì vài ghế còn lại sẽ mất nhanh hơn người kịp bấm.
export const QUEUE_SEATS = { front: 11, middle: 7, back: 0 } as const; // vì sao: chỉnh bằng bot cho đỗ đợt đầu gần 40% / 60% mà giữa hàng vẫn còn cơ hội
export const FIRST_LOSS_PER_SEC = 2; // vì sao: ghế bị người khác lấy, tạo hồi hộp
export const RETURN_SEATS = 4; // vì sao: chỉnh bằng bot cho sau vé nhả gần 60% và 80%, cơ hội có thật nhưng mỏng
export const RETURN_LOSS_PER_SEC = 1; // vì sao: ít người canh hơn đợt đầu
export const RELAXED_LOSS_FACTOR = 0.5; // vì sao: chế độ thong thả cho người thao tác chậm
export const SEAT_GRID = 30; // vì sao: tối đa 30 ghế vẫn chạm được trên màn 320 px
export const CODE_LENGTH = 4; // vì sao: đủ căng mà vẫn gõ kịp
export const COUNTDOWN_MS = 5000; // vì sao: đủ để đặt ngón tay, chưa kịp sốt ruột
