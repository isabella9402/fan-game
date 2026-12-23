# Đợt 04: stage 3 "Album và photocard", chơi trọn từ đầu tới STAGE CLEAR

**Mục tiêu:** stage đầu tiên chơi được trọn vẹn trong thế giới pixel: có việc, có thử thách, có màn STAGE CLEAR cả hai kết quả, đủ tiếng Anh và tiếng Hàn · **Phục vụ:** cổng giai đoạn 3 (vòng chơi có vui không), sáu câu hỏi ở mục 11 của `gdd.md`

**Trạng thái:** chủ game duyệt ngày 23/12/2026. Đang chạy. Từ fandom: chỉ giải nghĩa khi chạm vào từ.

**Với người chơi (khoảng 15 phút):**
1. Đặt tên, chọn bias trong năm thành viên (stage 2 chưa có nên chọn ngay ở đầu). Tỉnh dậy trong phòng, ví 60 xu và đơn đặt trước đã trả tiền.
2. Ra phố, tới tiệm album nhận hàng, gặp chủ tiệm.
3. Mang về bàn, xé seal, lật card. Ba album ra cùng một người, không phải bias.
4. Đi mua sleeve và toploader trước khi card cong góc.
5. Trả lời một bài đổi card trên điện thoại, tìm đúng người trong đám đông theo mô tả. Đó là Tess, lần đầu gặp mutual ngoài đời.
6. **Thử thách, buổi đổi card:** sáu người đứng quanh tiệm giơ bảng "có / muốn"; tối đa 3 lần đổi, không hoàn tác, để đi tới card bias.
7. **STAGE CLEAR** theo kết quả: có card, hoặc ô để trống và Tess hứa để ý giúp. Lỡ là lỡ thật. Về phòng thấy đồ mới.

Việc phụ: phụ chủ tiệm xếp kệ (+40 xu). Thoát lúc nào cũng mở lại đúng chỗ.

**Chưa có:** âm thanh, giọng đọc, các stage khác, hai việc phụ còn lại (chụp card với đồ uống, đổi giúp Tess), săn vé trong thế giới.

| Thứ tự | Agent | Việc | File | Song song với |
|---|---|---|---|---|
| 1 | writer | Danh sách tình huống, toàn bộ hội thoại, bài đăng, chat, mô tả người; Anh và Hàn; giọng fan lâu năm | `content/kpop/y1/s3`, `content/ui.json` | art, dev |
| 1 | art | Phòng, trong tiệm album, chủ tiệm, sáu người đổi card, card và album năm thành viên, khung STAGE CLEAR; thêm 4 kiểu người qua đường; gỡ 5 vật cản bị che | `art/`, `src/assets` | writer, dev |
| 1 | dev | Luật stage, việc, hội thoại, túi, tiền, mở album, câu đố đổi card, save riêng cho game mới, bot tự clear cả hai kết quả | `src/engine`, `src/world`, `src/save`, `content/areas`, `tests` | writer, art |
| 2 | ui-ux | Hội thoại, dải nhiệm vụ, chỉ đường, túi và binder, mở album, bảng "có / muốn", điện thoại, STAGE CLEAR, zoom giữ nguyên | `src/ui`, `src/phone`, `src/walk`, `scripts` | |
| 3 | qa | Lỗi, kẹt, save, thoát giữa chừng ở mọi bước, 5 cỡ màn | Chỉ báo cáo | playtester |
| 3 | playtester | Có vui không, rõ việc không, đổi card có công bằng không, có đúng đời fan không | Chỉ báo cáo | qa |

**Số lượt agent:** 6, cộng một vòng sửa sau khi soát, ước 2–3 lượt (hai đợt trước đều cần vòng này). **Clip giọng phải tạo:** 0.

**Điểm dừng giữa đợt:** khi writer và art xong bước 1, director gửi chủ game danh sách tình huống, bảng thoại Anh | Hàn và ảnh (tiệm, phòng, card, STAGE CLEAR) để sửa trước khi ui-ux ráp vào.

**Director tự quyết (chủ game đổi được):**
- Link chính mở game mới. Bản thử "trong điện thoại" chuyển nguyên vẹn sang `old.html`, save cũ không bị đụng. Game mới dùng khóa save riêng nên chưa cần chuyển đổi v3 → v4 như `tech.md` viết; fixture v3 vẫn giữ. Code cũ và săn vé chưa xóa.
- Tên nhóm NOCTAVE, fandom FERMATA và tên thành viên vẫn là tên tạm.
- Ví đầu stage là 60 xu thay vì "đủ một album", vì đơn album đã trả trước.

**Đạt khi:** type check, test, build sạch; bot clear được với mọi bias và mọi card bốc ra, cả đỗ lẫn lỡ; script chạm thật đi tới STAGE CLEAR ở cả hai tiếng; thoát và mở lại ở mọi bước không mất tiến độ; qa còn 0 lỗi chặn, 0 lỗi lớn; tải lần đầu ≤ 3 giây, ≤ 3 MB. Chủ game chơi trọn trên iPhone và trả lời sáu câu ở mục 11 của `gdd.md`.

**Rủi ro nói trước:**
- Số fps trên iPhone chủ game chưa báo (chỉ nói "đã ổn"). Thêm hội thoại và ba khu có thể làm nặng hơn.
- Đây là đợt lớn nhất tới giờ. Nếu quá lớn, phần cắt đầu tiên là việc phụ xếp kệ.
- Tiếng Hàn cần chủ game soát.

## Kết quả
(điền khi bàn giao)
