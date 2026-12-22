# Đợt 02: tiếng Hàn và hình pixel

**Mục tiêu:** 7 tuần hiện có chơi được bằng tiếng Anh hoặc tiếng Hàn, mang hình pixel toàn bộ, viết cho fan nữ đu K-pop lâu năm · **Phục vụ:** ngưỡng 14 (ngôn ngữ), 12 (đúng đời fan), 13 (nội dung gốc), 4 (dung lượng), 6 (khung hình); cổng giai đoạn 3 sang 4

**Trạng thái:** ĐÃ DỪNG ngày 22/12/2026, chưa chạy. Chủ game đổi thể loại sang thế giới pixel đi lại được; kế hoạch này viết cho bản "game trong điện thoại" nên không còn đúng. Giữ lại để tham khảo phần tiếng Hàn.

**Vì sao có đợt này:** chủ game mở bản ô xám ngày 22/12/2026 và thấy thiếu tiếng Hàn, thiếu hình. Chủ game chốt thêm ba điều: hình là **pixel toàn bộ** (thay cho "chibi pastel" trong brief), làm **tiếng Hàn và hình ngay** thay vì chấm luật chơi trên khung xám trước, và **người chơi là fan nữ đu K-pop lâu năm**.

**Với người chơi:** màn đầu có nút chọn English hoặc 한국어, đổi giữa chừng không mất tiến độ. Mọi câu truyện, chat, nút bấm và lời giải thích kết quả có đủ hai bản. Giọng viết dành cho người trong cuộc: ít giải thích, nhiều chi tiết mà fan lâu năm mới bật cười. Toàn bộ màn hình là pixel art: khung điện thoại, nút, chữ, chibi của idol và fan, sơ đồ ghế. Luật chơi và 7 tuần giữ nguyên; chưa có giọng, nhạc, 입덕, bias.

| Thứ tự | Agent | Việc | File | Song song với |
|---|---|---|---|---|
| 1 | art | Ba phương án hình pixel trên cùng ba màn mẫu (tiêu đề, xếp lịch tuần, chọn ghế trong app vé) có chữ Anh và chữ Hàn thật, kèm một chibi idol và một chibi fan; mỗi phương án ghi bảng màu, cỡ pixel, font. Tìm font pixel có đủ chữ Hàn, giấy phép rõ, đo dung lượng | `art/`, `docs/studio/art.md`, `CREDITS.md` | writer, dev |
| 1 | writer | Chỉnh giọng 7 tuần cho fan nữ lâu năm, rồi viết bản tiếng Hàn cho 248 câu truyện và chat (khoảng 2.500 từ tiếng Anh). Xuất bảng song ngữ để chủ game soát | `content/`, `docs/studio/writing.md` | art, dev |
| 1 | dev | Nút chọn ngôn ngữ và lưu lựa chọn; tách mọi chữ giao diện ra một bảng hai ngôn ngữ; tải nội dung theo ngôn ngữ; test "câu nào cũng đủ hai bản"; khung nạp tranh pixel (phóng theo bội số nguyên, không nhòe) và nạp font | `src/`, `tests/` | art, writer |
| 2 | chủ game | Chọn một trong ba phương án hình | | |
| 3 | writer (tiếp) | Bản tiếng Hàn cho bảng chữ giao diện và lời giải thích kết quả (khoảng 150 chuỗi) sau khi dev tách xong | Bảng chữ giao diện | art |
| 3 | art (tiếp) | Bộ hình đầy đủ theo phương án đã chọn cho mọi màn của 7 tuần | `art/`, `CREDITS.md` | writer |
| 4 | ui-ux | Khoác hình pixel lên mọi màn; kiểm chữ Hàn và chữ Anh ở 320 đến 430 px và khung PC; ảnh chụp cả hai ngôn ngữ | `src/ui`, `src/apps`, `src/minigames`, `scripts` | |
| 5 | qa | Soát đổi ngôn ngữ ở mọi bước, save cũ, tràn chữ, dung lượng tải | Chỉ báo cáo | playtester |
| 5 | playtester | Chơi cả hai ngôn ngữ trong vai fan nữ lâu năm: giọng viết có đúng người trong cuộc không, hình có đọc được không | Chỉ báo cáo | qa |

**Số lượt agent:** 6 trên 6 (art, writer, dev, ui-ux, qa, playtester; art và writer được gọi tiếp một lần). Director tự chạy type check, test, build, đo tải và ảnh chụp thay cho test-runner.

**Clip giọng phải tạo:** 0. Bản này chưa có câu nào có giọng.

**Chủ game cần làm:**
1. Duyệt kế hoạch này và trả lời câu hỏi bên dưới.
2. Chọn một trong ba phương án hình khi director gửi ảnh.
3. Soát bảng song ngữ Anh và Hàn (theo brief, câu tiếng Hàn do chủ game duyệt).
4. Cho phép đẩy lên `main`, bấm Run workflow, rồi chơi trên iPhone.

**Cần chủ game chọn ngay:**
- **Từ riêng của fandom (이선좌, 취켓팅, 포도알...) hiện thế nào với người chơi là fan lâu năm?** A (đề xuất): dùng tự nhiên, không chen lời giải nghĩa; chạm vào từ thì mở sổ từ. Việc này sửa câu "giải nghĩa ở lần đầu" của ngưỡng 14. B: giữ giải nghĩa ở lần đầu gặp như hiện tại.

**Rủi ro nói trước:**
- Hình do agent art tự vẽ từng điểm ảnh (công cụ tạo ảnh qua MCP `studio` bị cấm). Chất lượng sẽ ở mức gọn và nhất quán, khó bằng họa sĩ pixel chuyên nghiệp. Nếu cả ba phương án đều chưa đạt, lối khác là dùng gói pixel có giấy phép rõ, ghi vào `CREDITS.md`.
- Font pixel đủ chữ Hàn có thể nặng vài trăm KB tới hơn 1 MB; phải nằm trong 3 MB của lần tải đầu. Chưa đo.
- Chữ Hàn kiểu pixel ở cỡ nhỏ trên màn 320 px có thể khó đọc trong chat dài. Ba phương án sẽ thể hiện bằng chữ thật để chủ game thấy trước khi chọn.
- Tiếng Hàn do writer viết cần chủ game soát; agent không thay được tai của fan Hàn ngữ.
- Lỗi "xếp lịch tuần còn nhạt" của đợt 01 chưa nằm trong đợt này; để sau khi chủ game chơi.

## Kết quả
(điền khi bàn giao)
