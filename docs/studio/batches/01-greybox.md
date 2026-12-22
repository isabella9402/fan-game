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

## Kết quả
(điền khi bàn giao)
