# Hướng hình ảnh

**Chủ game đã chốt:** phương án 1 "pastel ấm", phóng 3 lần, một khu phố liền. Ảnh ý tưởng ở `art/concept/` chỉ còn để tham khảo.

## Khung, màu, nhân vật
- Ô 16 px, phóng 3 lần trên iPhone: thấy khoảng 8 ô ngang, 17,5 ô dọc. Chỉ phóng số nguyên, không làm mờ.
- Màu: viền `#4a2c44`; tường `#f6cdb9`; gỗ `#b9744f`; lát vỉa hè `#dccdcb`; đường `#7a7192`; cỏ `#a8d297`; nhấn `#ff8fa3` `#ffd66b` `#8fd1b8` `#b79cf0`.
- Chibi đầu to: rộng khoảng 1 ô, cao khoảng 2 ô, viền 1 px. Bóng dưới chân do game vẽ, không nằm trong tranh.
- Hoạ tiết chung của phố và lightstick: nửa vầng trăng có chấm (dấu fermata).

| Ai | Dấu nhận ra |
|---|---|
| `you` | búi nhỏ trên đỉnh, hoodie tím, túi đeo chéo |
| `jo` / `tess` / `leti` | mũ lệch, giơ lightstick / hai búi, balo, váy / cao, đuôi tóc thấp, kính, áo len dài, túi vải |
| `passer.a` / `b` / `c` | tóc đen dài, nơ hồng / tóc tím, balo cam to / đuôi ngựa, váy hồng |
| `passer.d` / `e` / `f` | cô hàng xóm tóc uốn xám, túi đi chợ / mũ len quả bông, tóc tết / anh cao, kính, ống poster |

Leti được làm cao hơn và áo dài hơn so với ảnh ý tưởng để bóng đen khác người chơi rõ hơn.

## Quy trình xuất tranh
Một lệnh: `python art\build.py` (cần `pip install pillow fonttools brotli`). Chạy lại cho đúng file cũ. PNG và font được commit, CI không cần Python.

| File trong `art/` | Việc |
|---|---|
| `build.py` | đọc bản đồ, ghép nền và lớp che, xuất, ghi `src/assets/manifest.json` |
| `ground.py`, `fronts.py`, `props.py` | nền theo ô, sáu mặt tiền, đồ trên phố (tên hàm là `art` trong bản đồ) |
| `chars.py`, `pixel.py` | nhân vật, đồ nghề vẽ |
| `font.py` | cắt Galmuri11 theo chữ trong `content/walk/bubbles.json` và `src/walk/strings.ts` |
| `preview.py` | ảnh xem thử ở `art/preview/` (cả phố 2x và ba khung điện thoại) |

Kết quả trong `src/assets/`: `area/town.street.png` (512×576), `area/town.street.over.png`, `chars/street.png` (10 hàng × 9 khung 26×40), `fonts/galmuri11-walk.woff2`. Cả bốn khoảng 76 KB.

- **Sửa chữ trong bong bóng hoặc giao diện, hay sửa bản đồ, thì phải chạy lại lệnh trên.** `manifest.json` giữ mã sha256 (file chữ đọc CRLF như LF) để test phát hiện khi quên.
- **Lớp che** chỉ chứa phần có thể che người đứng phía sau và không đè người đứng phía trước: ngọn cây, mái trạm xe, màn hình công viên, đỉnh đồ cao, dây đèn ngang ngõ. Tán cây, mái kính và màn hình hơi trong để không mất dấu nhân vật.
- Mái hiên tiệm nằm trên nền vì không có chỗ đứng phía sau nó.
- **Đồ trong bản đồ:** ảnh canh mép trái ở `at`, đáy ở hàng cuối của móng. Ngoại lệ: cây và vòng gạch canh giữa vì rộng hơn móng. Dây cờ và đồ treo cao có phần đệm trong suốt bên dưới.
- Chữ trong tranh chỉ là biển hiệu trang trí (ALBUMS, CAFE, PRINT, NET CAFE, MART).

## Còn để sau
- Chưa có hoạt ảnh môi trường (đèn, cờ đứng yên, đỡ tốn pin).
- Người chơi chưa có mẫu ngoại hình để chọn (đề xuất: 4 kiểu tóc, 4 màu da, 6 màu áo).
