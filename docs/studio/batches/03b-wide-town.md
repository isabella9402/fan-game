# Đợt 03b: nhìn rộng hơn, khu phố rộng hơn

**Mục tiêu:** sửa hai điều chủ game thấy khi đi thử trên iPhone ngày 22/12/2026: "màn hình zoom quá cận tạo cảm giác bức bối, map nhỏ"; và xem lại font tiếng Hàn ("font tiếng Hàn không phải font dùng trong game") · **Phục vụ:** cảm giác của thế giới trước khi dựng nhiệm vụ stage 3

**Trạng thái:** chủ game duyệt ngày 22/12/2026 sau khi xem ảnh so bốn mức nhìn. Đang chạy.

**Chủ game chọn:** tầm nhìn mức C (khoảng 14 ô ngang, trước là 8); khu phố rộng gấp khoảng 4 lần (gấp đôi mỗi chiều, 64 × 72 ô).

| Thứ tự | Agent | Việc | File | Song song với |
|---|---|---|---|---|
| 1 | dev | Vẽ lại bản đồ khu phố 64 × 72 ô (giữ khối tiệm album, đường, quán cupsleeve; thêm phố nhà ở, phố quán ăn, quảng trường, công viên lớn hơn, bến xe và các nơi năm đầu cần), thêm người và lối đi, test | `content/areas`, `content/walk/cast.json`, `src/world`, `tests` | ui-ux, art (bảng font) |
| 1 | ui-ux | Tầm nhìn mặc định 14 ô theo số nguyên gần nhất trên mọi cỡ màn, máy quay và giao diện ở tầm nhìn mới, sửa script | `src/render`, `src/walk`, `scripts` | dev, art |
| 1 | art | Bảng so font tiếng Hàn (font pixel và font tròn kiểu game) để chủ game chọn bằng mắt | `art/preview` | dev, ui-ux |
| 2 | art | Vẽ phần khu phố mới theo cùng phong cách | `art/`, `src/assets` | |
| 3 | qa | Soát lại ở tầm nhìn và bản đồ mới | Chỉ báo cáo | |

**Số lượt agent:** 4 (dev, ui-ux, art, qa); art làm hai việc nối nhau. **Clip giọng phải tạo:** 0.

**Chủ game cần làm:** chọn font tiếng Hàn khi có bảng so; khi director báo xong thì cho đẩy lên `main`, bấm Run workflow và đi thử lại.

**Rủi ro nói trước:** khu phố rộng gấp 4 lần do agent vẽ bằng code nên dễ có đoạn lặp hoặc trống; director sẽ xem toàn cảnh trước khi báo. Ở tầm nhìn rộng nhân vật nhỏ hơn, chạm trúng người khó hơn khi đông.

## Kết quả
(điền khi bàn giao)
