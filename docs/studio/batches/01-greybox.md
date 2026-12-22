# Đợt 01: bản thử ô xám

**Mục tiêu:** một bản chơi được trên điện thoại để trả lời ba câu hỏi của GDD: xếp lịch tuần có làm người ta muốn chơi thêm một tuần không, săn vé có hồi hộp không, trượt vé thật có tiếc mà vẫn thấy công bằng không · **Phục vụ:** cổng giai đoạn 3 (chủ game chơi rồi quyết định: làm tiếp, đổi, hay dừng)

**Trạng thái:** chủ game duyệt ngày 22/12/2026; chơi bản thử theo cách A (máy Windows và iPhone cùng Wi-Fi, repo vẫn riêng tư).

**Với người chơi:** 7 tuần trong game bằng khung xám, chỉ tiếng Anh, chữ tạm. Mỗi tuần xếp 3 việc, có tiền, sức, độ thân với một người bạn fandom. Tuần 5 săn vé, tuần 6 vé nhả, tuần 7 là đêm concert (đỗ: một thẻ kết; lỡ: đường ở nhà bản ngắn). Chưa có tranh, giọng, nhạc, 입덕, bias. Phạm vi đầy đủ ở cuối `gdd.md`, thứ tự dựng ở cuối `tech.md`.

| Thứ tự | Agent | Việc | File | Song song với |
|---|---|---|---|---|
| 0 | director | Chép bộ studio (agent, skill `studio*`, mẫu tài liệu, luật chung của `CLAUDE.md`) và tài liệu `docs/studio/` sang repo mới thành `docs/studio/` | Repo mới | |
| 1 | dev | Khung Vite + React + TypeScript; CI chạy type check, test, build khi đẩy code; workflow phát hành bấm tay; `engine` cho vòng tuần và luật săn vé; `balance.ts`; save v1 (khóa `fangame.proto`) kèm test save; bot chơi nghìn lượt để kiểm tiền, sức và tỷ lệ đỗ vé | `src/engine`, `src/save`, `tests`, `.github` | writer |
| 1 | writer | Chữ tạm tiếng Anh theo khuôn nội dung của `tech.md`: 8–10 sự kiện có lựa chọn, một đoạn chat, đường ở nhà bản ngắn, lời an ủi khi trượt | `content/` | dev |
| 2 | ui-ux | Khung điện thoại, màn xếp lịch, sự kiện, chat, tổng kết, săn vé (đếm ngược, hàng chờ, sơ đồ ghế, mã 4 số), nút "giả trượt" của bản thử, đồng hồ tuần, `?fps=1`; script chụp ảnh 4 cỡ màn | `src/apps`, `src/minigames`, `src/ui`, `scripts` | |
| 3 | test-runner | Type check, test, build, đo tải lần đầu, ảnh chụp, tỷ lệ đỗ của bot | Không sửa gì | |
| 4 | qa | Soát lỗi trên diff của đợt: save và tải lại trang ở mọi bước, săn vé thoát giữa chừng, màn 320 px | Chỉ báo cáo | playtester |
| 4 | playtester | Chơi 7 tuần: nhịp tuần, độ hồi hộp của săn vé, cảm giác khi trượt | Chỉ báo cáo | qa |

**Số lượt agent:** 6 trên 6. Không gọi tech-lead soát save vì save của bản thử dùng khóa riêng và không chuyển sang game thật.

**Clip giọng phải tạo:** 0 (bản thử không có giọng).

**Ngưỡng kiểm ở đợt này** (theo bảng trong `tech.md`): 1 thời lượng tuần, 3 tải lần đầu, 5 độ mượt, 6 chạm và khung hình, 9 save, 10 QA, 15 chủ game chơi thử. Bot phải ra đúng tỷ lệ đỗ vé trong bảng cân bằng.

**Chủ game cần làm:**
1. Tạo repo mới và cho ứng dụng Claude trên GitHub truy cập repo đó.
2. Duyệt kế hoạch này.
3. Chơi bản thử trên iPhone khoảng 20 phút rồi trả lời ba câu hỏi ở mục tiêu.

**Cần chủ game chọn ngay:**
- **Chơi bản thử trên iPhone bằng cách nào?** A (đề xuất): chạy trên máy Windows rồi mở bằng iPhone cùng Wi-Fi, repo vẫn riêng tư. B: chuyển repo sang công khai và bật GitHub Pages ngay, có link chơi ở mọi nơi nhưng code công khai từ bây giờ.

## Mở rộng ngày 22/12/2026: mô phỏng ticketing thật (chủ game yêu cầu và duyệt)

Chủ game muốn trò săn vé mô phỏng đúng quy trình fan thật trải qua, làm ngay trong đợt này rồi mới chơi thử. Mức đã chọn: **đủ quy trình**: chuẩn bị trước giờ mở bán (đăng nhập, cách thanh toán, đồng hồ giờ server và độ lệch của đồng hồ máy) → bấm 예매하기 đúng giây theo giờ server (bấm sớm thì nút chưa mở) → hàng chờ có số thứ tự, tải lại là mất chỗ → ký tự bảo mật → chọn khu, chọn ghế, dính "이미 선택된 좌석입니다" thì chọn lại → thanh toán trong giới hạn thời gian. Đợt vé nhả thành 취켓팅 lúc nửa đêm. Thông báo của app vé bằng tiếng Hàn như fan thật thấy, bản tiếng Anh kèm dòng dịch nhỏ; app và giao diện vẫn hư cấu.

| Thứ tự | Agent | Việc | File |
|---|---|---|---|
| 5 | game-designer | Luật chi tiết của trò săn vé mới, giữ các tỷ lệ đỗ đã chốt và luật "lỡ là lỡ thật" | `docs/studio/ticketing.md`, mục Săn vé và bảng cân bằng của `gdd.md` |
| 6 | dev | Viết lại luật săn vé trong engine, test, mô phỏng tỷ lệ | `src/engine`, `tests` |
| 7 | ui-ux | Các màn của app vé mới | `src/minigames/ticket`, `scripts` |
| 8 | qa | Soát lại trò săn vé mới và các lỗi đã sửa | Chỉ báo cáo |

**Số lượt agent:** 5 đã dùng (dev, writer, ui-ux, qa, playtester; director tự chạy kiểm tra thay test-runner) cộng 4 lượt mở rộng = 9, vượt mức 6. Lý do: chủ game đổi phạm vi giữa đợt và đã duyệt số lượt thêm.

**Clip giọng phải tạo:** vẫn 0.

## Kết quả (22/12/2026, chờ chủ game chơi)

**Đã có:** bản ô xám 7 tuần chơi được trọn hai đường (concert, ở nhà), vòng tuần 3 ô việc, chat tự chạy, và trò săn vé mô phỏng quy trình thật (app SeatPop: chuẩn bị, giờ server, 예매하기, hàng chờ có số, ký tự bảo mật, khu và ghế với 이미 선택된 좌석입니다, thanh toán có hạn, 취켓팅 nửa đêm ở tuần 6, tab của Jo, bấm hộ Tess, chế độ thong thả). Save đang ở phiên bản 3, có migration từ v1 và v2 kèm test.

**Director tự chạy lần cuối:** `npx tsc -b` sạch; `npx vitest run` 162/162; `npx vite build` được; `node scripts/smoke.mjs` qua hết, 0 lỗi trang; `node scripts/measure_load.mjs` 0,49 giây, 100 KB (ngưỡng 3 giây, 3 MB). `node scripts/shots.mjs`: ui-ux báo 284 ảnh, 0 vi phạm ở 4 cỡ màn; director chỉ xem một số ảnh, không chạy lại.

**Tỷ lệ đỗ theo bot (dev báo, test tự báo lỗi nếu lệch quá 8 điểm):** không chuẩn bị 40% / 61%; có tập và có bạn giúp 59% / 78%; chỉ tập 49% / 70%; chỉ có bạn 55% / 74%. Một buổi săn vé của bot dài 33 giây (lâu nhất 51).

**Số lượt agent:** dev, writer, ui-ux, qa, playtester, game-designer, qa lần hai = 7 agent, nhiều agent được gọi tiếp nhiều lượt để sửa. Vượt mức 6 vì chủ game đổi phạm vi giữa đợt. Clip giọng: 0.

**Lỗi đã biết, chưa sửa:**
- Xếp lịch tuần còn nhạt: sức hiếm khi cạn vì "xem content" hồi 2 sức quá dễ (đã giảm sức hồi mỗi tuần của bản thử từ 3 xuống 1 mà chưa đủ). Chờ chủ game chơi rồi game-designer sửa.
- Tỷ lệ đỗ nhạy với tốc độ tay: chậm hơn mô hình 25% thì đợt mở bán còn khoảng 26% (43% khi có chuẩn bị). Bản thử ghi số giây gõ mã và chạm ghế đầu để so.
- Người có chuẩn bị mà luôn chọn khu B thấp hơn đích khoảng 8 điểm; 이선좌 ở đợt mở bán hiếm hơn bản luật ghi (14% đến 26% số buổi).
- Chỉnh lùi đồng hồ máy không lấy lại được ghế hay giờ, nhưng buổi săn vé đứng yên trong lúc đồng hồ bị lùi. Không có máy chủ thì không khóa hết được.
- Sau mỗi lần đổi màn trong app vé, cú chạm trong 0,5 giây đầu bị bỏ qua (chống bấm liên tục trúng nút màn sau). Cần cảm nhận trên máy thật.
- Sau khi bấm hộ Tess, câu về đợt nửa đêm chỉ nói có điều kiện vì engine chưa cho biết chắc.
- Thiếu phím tắt trên PC; save bị sửa tay cho ra màn lỗi; tin trả lời lựa chọn trong chat hiện như lời Jo; truyện tuần 5 và 6 còn vài chữ "returns" chưa đổi sang 취켓팅.
- Chưa ai kiểm trên iPhone thật hay Safari: tiếng bíp, vùng an toàn, chữ Hàn, cảm giác bấm, độ mượt, việc iPhone tự tải lại trang.

**Chờ chủ game:** chơi khoảng 20 phút rồi trả lời ba câu hỏi ở mục tiêu; soát 6 chuỗi tiếng Hàn đánh dấu (?) trong `ticketing.md` mục g.
