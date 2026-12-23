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

// ---------- ticket rush (docs/studio/ticketing.md, table h). Seconds unless the name says ms. ----------

export const OPEN_WAIT_S = { normal: 20, relaxed: 30 } as const; // vì sao: đủ đọc 3 dòng tiếng Hàn lần đầu
export const SKEW_S = { min: 1, max: 3 } as const; // vì sao: đủ lớn để thấy hậu quả, chưa chắc mất vé
export const EARLY_REFRESH_S = { normal: 0.8, relaxed: 0.5 } as const; // vì sao: bấm sớm có giá thấy được
export const LOGIN_S = 1; // vì sao: quên đăng nhập bị số xa hơn, còn cơ hội
export const GRACE_S = { normal: 0.2, practiced: 0.5, relaxedBonus: 0.2 } as const; // vì sao: tay người trễ tự nhiên, tập thì đỡ hơn

export const QUEUE_BASE = 300; // vì sao: số hàng nghìn như thật
export const QUEUE_PER_S = 4000; // vì sao: mỗi giây muộn là vài nghìn chỗ
export const QUEUE_JITTER = 0.2; // vì sao: mạng có hên xui
export const NUMBER_ALL_SEATS = 800; // vì sao: bấm trong 0,4 giây còn đủ ghế
export const NUMBER_SOLD_OUT = 10_000; // vì sao: trễ quá 2,6 giây là hết
export const WAIT_BASE_S = 3; // vì sao: đủ hồi hộp
export const WAIT_PER_NUMBER = 2000; // vì sao: số lớn chờ lâu hơn một chút
export const WAIT_MAX_S = 8; // vì sao: không lê thê

export const CODE_LENGTH = 4; // vì sao: khoảng 4 giây một ngón
export const KEYPAD_SIZE = 9; // vì sao: 4 chữ đúng và 5 chữ nhiễu, ô đủ to
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPRSTUVXY'; // vì sao: bỏ các chữ dễ nhầm
export const PRACTICE_CAPTCHA_SHARE = 0.8; // vì sao: tập trước đáng một ô mà gõ mã vẫn hồi hộp

export const SEATS = { A: 8, B: 6, C: 4 } as const; // vì sao: đủ thấy sơ đồ thưa dần
export const SELL_PER_S = { A: 1.3, B: 0.9, C: 0.55 } as const; // vì sao: A khó nhất, C chậm nhất
export const CROWD = { min: 0.3, max: 1.7 } as const; // vì sao: đêm vắng đêm đông, giảm chênh giữa tay nhanh và chậm
export const CROWD_BUSY = 1.25; // vì sao: trên mức này nói "đông hơn thường lệ"
export const CROWD_QUIET = 0.75; // vì sao: dưới mức này nói "vắng hơn"
export const ROW_NOISE = 2; // vì sao: chọn hàng sau có lợi mà không chắc
export const SNAPSHOT_S = 0.6; // vì sao: 새로고침 có giá
export const PAY_S = { normal: 15, relaxed: 30 } as const; // vì sao: thoải mái nếu đã lưu thẻ, gấp nếu chưa
export const VERIFY_S = 4; // vì sao: lưu thẻ trước có ích thật

export const TAB_SEATS = { A: 3, B: 2, C: 2 } as const; // vì sao: thân bạn đáng khoảng +15 điểm
export const TAB_PRESOLD_S = 0.6; // vì sao: tab của Jo vào muộn một chút

export const NIGHT_S = 40; // vì sao: một lượt canh đủ căng
export const NIGHT_TICKETS = 3; // vì sao: cơ hội thật nhưng mỏng
export const NIGHT_LIFE_S = { min: 1, max: 2 } as const; // vì sao: thấy là phải chạm ngay
export const NIGHT_FIRST_S = 3; // vì sao: vài giây đầu để hiểu màn hình
export const NIGHT_SPACING_S = 34 / 3; // vì sao: ba ghế rải đều trong đêm
export const NIGHT_SPREAD = 0.7; // vì sao: giờ ghế hiện không đoán trước được
export const NIGHT_ODDS = { A: 0.2, B: 0.4, C: 0.4 } as const; // vì sao: vé sàn hiếm khi nhả
export const NIGHT_COOLDOWN_S = { normal: 1.5, practiced: 1 } as const; // vì sao: phải chọn lúc bấm
export const JO_ALERT_S = 0.6; // vì sao: đủ kịp nếu phản ứng ngay

export const RELAXED_SALE_FACTOR = 0.5; // vì sao: ghế bán chậm một nửa cho người thao tác chậm
export const RELAXED_NIGHT_FACTOR = 2; // vì sao: lịch và tuổi ghế đêm dài gấp đôi
export const RELAXED_TAB_PRESOLD_FACTOR = 2; // vì sao: giữ đúng số ghế đã bán khi ghế bán chậm một nửa

export const SEEN_STEP_MS = 250; // vì sao: ghi giờ 4 lần mỗi giây, lùi đồng hồ lợi tối đa 0,25 giây
export const SEAT_GRID = 30; // vì sao: tối đa 30 ghế vẫn chạm được trên màn 320 px
export const SEAT_COLUMNS = 6; // vì sao: sơ đồ 6 cột x 5 hàng
export const RING_S = 5; // vì sao: vòng thu lại 5 giây cuối, đọc được khi tắt tiếng
export const RELOAD_LOSES_PLACE = true; // vì sao: chủ game chưa đổi mặc định: trình duyệt tự tải lại cũng mất chỗ

/** @deprecated The old press windows. Only the stale practice text in Recap.tsx reads them. */
export const PRESS_WINDOWS = {
  normal: { front: 400, middle: 1200 }, // vì sao: chữ cũ, xóa cùng đoạn chữ đó
  practiced: { front: 600, middle: 1500 }, // vì sao: chữ cũ, xóa cùng đoạn chữ đó
} as const;

export const NAME_MAX = 12; // vì sao: đủ cho nick đu idol, mà câu có tên vẫn lọt một khung thoại
