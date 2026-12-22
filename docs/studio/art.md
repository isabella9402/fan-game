# Hướng hình ảnh (bản ý tưởng, chờ chủ game chọn)

Ảnh ở `art/concept/` chỉ để xem hướng đi, chưa phải hình chính thức. Số stage, tên stage và câu chữ trên ảnh là ví dụ.
Vẽ lại: `python art\concept\make.py` (cần Pillow; chạy lại cho đúng ảnh cũ). `pixel.py`, `chars.py`, `hud.py`, `bedroom.py`, `outdoor.py` là phần của nó.

Xem theo thứ tự: `00_bedroom_compare` → `01_bedroom_v1_cozy` → `02_bedroom_v2_neon` → `03_street` → `04_concert_dusk` → `05_characters`.

## Khung và tỉ lệ
- Ô 16 px, phóng 3 lần trên iPhone (390×844): thấy khoảng 8 ô ngang, 17,5 ô dọc. Màn gốc 130×282 px, ảnh xuất 2x là 780×1688.
- Chỉ phóng số nguyên, không làm mờ. Chừa phía trên cho tai thỏ, phía dưới cho vạch home.
- Phóng 4 lần thì nhân vật to hơn nhưng chỉ còn 6×13 ô, phố và sân concert sẽ chật. Đề xuất giữ 3 lần.
- HUD: thanh tên stage, một dòng mục tiêu, nút điện thoại góc dưới phải (cạnh 69 px trên màn thật).

## Hai phương án màu
| Vai màu | 1: Pastel ấm | 2: Đêm neon |
|---|---|---|
| Tường / sàn | `#f6cdb9` / `#d9a178` | `#2b2361` / `#211a4a` |
| Gỗ / chăn | `#b9744f` / `#c3a9ee` | `#3c3170` / `#5a2f8e` |
| Viền | `#4a2c44` (nâu mận) | `#0b0720` (gần đen) |
| Nhấn | `#ff8fa3` `#ffd66b` `#8fd1b8` `#9db4f2` | `#ff4fc3` `#ffe27a` `#4ff5d2` `#7c8cff` |
| Chất | góc bo tròn, rèm, ván gỗ, đèn bàn vàng | góc vuông, sàn ô, đèn LED, biển neon |

**Đề xuất phương án 1** (phố và concert đã vẽ theo nó):
- Nhân vật và chữ nổi rõ trên nền sáng ở cỡ điện thoại; ở phương án 2 đồ đạc dễ chìm vào nhau.
- Đổi được theo giờ (ngày, chạng vạng, đêm) mà vẫn cùng một game. Cảnh concert trong nhà có thể mượn ánh neon.

## Nhân vật
- Chibi đầu to: rộng khoảng 1 ô, cao khoảng 1,7–2 ô; đầu và tóc chiếm hơn nửa. Viền 1 px.
- Người chơi đi bốn hướng, mỗi hướng 2 khung bước; trái là ảnh lật của phải.
- Phân biệt bằng dáng trước, màu sau (xem dải bóng đen trong `05_characters`):

| Ai | Dấu nhận ra |
|---|---|
| Người chơi | búi nhỏ trên đỉnh, hoodie tím, túi đeo chéo có huy hiệu |
| Leti / Tess / Jo | đuôi tóc thấp, kính, túi vải / hai búi, balo, váy / mũ lưỡi trai lệch, giơ lightstick |
| SEOJU / YEOUN / HWIMO | cao nhất, tóc vuốt dựng, áo dài / tóc dài, khăn / mũ tai bèo |
| DODAM / RAON | tóc bông tròn, tai nghe đeo cổ / thấp nhất, chỏm tóc, áo phao |

- Người chơi và Leti có bóng đen gần nhau hơn các cặp khác; bản chính thức nên tách thêm.
- Lightstick: nửa vầng trăng có chấm (dấu fermata).

## Vẽ bằng code và gói ngoài
- Trong ảnh này mọi thứ đều do code vẽ, kể cả hai bộ chữ; không dùng gì bên ngoài.
- Nên tiếp tục tự vẽ: nhân vật, lightstick, album, card, đồ sự kiện fan (phần làm nên chất riêng).
- Có thể lấy từ gói có giấy phép rõ: sàn, tường, đường, cây, đồ nội thất thường. Phải hợp màu, ghi vào `CREDITS.md`.
- Chữ tiếng Hàn và tiếng Anh trong game sẽ dùng font thật (chọn sau, cần giấy phép rõ).

## Chủ game chọn
1. Phương án 1 hay 2 (hoặc 1 cho đời thường, 2 cho concert).
2. Cỡ phóng 3 lần (đề xuất) hay 4 lần.
3. Nhân vật: tỉ lệ đầu thân như ảnh được chưa; người nào cần đổi dáng, tóc, màu.
4. Người chơi có mấy mẫu ngoại hình để chọn (đề xuất: 4 kiểu tóc, 4 màu da, 6 màu áo).
5. Điều khiển đi lại: chạm vào chỗ muốn tới (đề xuất) hay nút điều hướng trên màn hình. Ảnh chưa vẽ nút.
