# Hướng hình ảnh

**Chủ game đã chốt:** phương án 1 "pastel ấm", một khu phố liền, tầm nhìn mặc định 14 ô ngang, khu phố rộng gấp khoảng 4 lần (64 × 72 ô). Ảnh ý tưởng ở `art/concept/` chỉ còn để tham khảo.

## Khung, màu, nhân vật
- Ô 16 px. Trên iPhone 390 × 844 mỗi điểm ảnh gốc phóng 5 lần: một màn thấy khoảng 14 × 30 ô. Chỉ phóng số nguyên, không làm mờ.
- Nhìn xa nên **dáng và mảng màu quan trọng hơn chi tiết**: mỗi mặt tiền phải nhận ra được chỉ bằng dáng mái và màu.
- Màu: viền `#4a2c44`; tường `#f6cdb9`; gỗ `#b9744f`; đường `#7a7192`; cỏ `#a8d297`; nhấn `#ff8fa3` `#ffd66b` `#8fd1b8` `#b79cf0`.
- Chibi đầu to: rộng khoảng 1 ô, cao khoảng 2 ô, viền 1 px. Bóng dưới chân do game vẽ, không nằm trong tranh.
- Hoạ tiết chung của phố và lightstick: nửa vầng trăng có chấm (dấu fermata).

| Ai | Dấu nhận ra |
|---|---|
| `you` | búi nhỏ trên đỉnh, hoodie tím, túi đeo chéo |
| `jo` / `tess` / `leti` | mũ lệch, giơ lightstick / hai búi, balo, váy / cao, đuôi tóc thấp, kính, áo len dài, túi vải |
| `passer.a` / `b` / `c` | tóc đen dài, nơ hồng / tóc tím, balo cam to / đuôi ngựa, váy hồng |
| `passer.d` / `e` / `f` | cô hàng xóm tóc uốn xám, túi đi chợ / mũ len quả bông, tóc tết / anh cao, kính, ống poster |

## Mỗi quận một nền, một điểm nhận ra

| Quận | Nền | Nhận ra bằng |
|---|---|---|
| Nhà ở | phiến đá cát ấm, vườn hoa rào trắng | mái đỏ, xanh, mái bằng phơi đồ; sân chơi; mèo |
| Phố ăn | gạch đất nung đan rổ | món khổng lồ trên mái (nồi bánh gạo, tô mì, cơm cuộn, đùi gà), mái hiên, đèn lồng, dù |
| Bưu điện, cửa hàng tiện lợi, quán net | gạch xanh xám | mái vòm phong bì, hộp trắng sọc "24" |
| Quảng trường fan | ô cờ tím | bảng tin dán thẻ đổi đồ, bục nhảy, dây sleeve, bàn đổi card |
| Khu phố cũ | gạch hồng nhạt như đợt trước | giữ nguyên; tạp hoá đổi biển thành FRUIT cho khỏi nhầm cửa hàng tiện lợi |
| Quảng trường màn hình | gạch hồng lát chéo | màn hình và poster sinh nhật, trạm xe dán bánh kem |
| Công viên | cỏ, đường mòn | ao vịt, chòi mái ngói, màn hình lớn, cây hoa nhiều màu |
| Bến xe | bê tông, nhựa đường vạch vàng | tháp đồng hồ, bảng giờ, ba xe ba màu |

## Quy trình xuất tranh
Một lệnh: `python art\build.py` (cần `pip install pillow fonttools brotli`). Chạy lại cho đúng file cũ. PNG và font được commit, CI không cần Python.

Kiểm xem tranh có cũ so với nguồn không: `python art\build.py --check` (chỉ cần Python, thoát mã 1 nếu cũ). **Sửa chữ trong bong bóng hoặc giao diện, hay sửa bản đồ, thì phải chạy lại lệnh xuất.**

| File trong `art/` | Việc |
|---|---|
| `build.py` | đọc bản đồ, ghép nền và lớp che, xuất, ghi `src/assets/manifest.json`, `--check` |
| `ground.py` | nền theo ô và theo quận, vạch đường, hình vẽ trên đất |
| `fronts.py`, `fronts_town.py` | mặt tiền (đợt trước / khu mới) |
| `props.py`, `props_town.py` | đồ trên phố (tên hàm là `art` trong bản đồ); `VARIANTS` đổi màu lần xuất hiện sau cho đỡ lặp |
| `chars.py`, `pixel.py` | nhân vật, đồ nghề vẽ |
| `font.py` | cắt Galmuri11 (tiếng Anh) và Dongle (tiếng Hàn, chủ game chọn, cỡ 24 px, giãn dòng bong bóng 1,05) theo chữ trong `content/walk/bubbles.json` và `src/walk/strings.ts` |
| `preview.py` | ảnh xem thử ở `art/preview/`: `town_full.png` và bốn khung điện thoại `town_*.png` |

Kết quả trong `src/assets/`: `area/town.street.png` (1024 × 1152), `area/town.street.over.png`, `chars/street.png` (10 hàng × 9 khung 26×40), `fonts/galmuri11-walk.woff2`, `fonts/dongle-walk.woff2`. Tổng khoảng 265 KB.

- **Lớp che** chỉ chứa phần có thể che người đứng phía sau và không đè người đứng phía trước. Cả lớp che để trong (độ đậm tối đa 100/255; màn hình, bảng tin, poster còn 65–75; `SEE_THROUGH` và `THINNER` trong `build.py`), nên đứng sau bất cứ thứ gì vẫn thấy rõ mình; không ai đứng sau thì nhìn như đặc. Dây đèn, đèn lồng, dây sleeve luôn ở trên đầu người.
- **Đồ trong bản đồ:** ảnh canh mép trái ở `at`, đáy ở hàng cuối của móng. Cây, vòng gạch, bàn, dù, chòi, poster đứng canh giữa. Đồ thêm cho đỡ trống đều không chặn đường.
- Chữ trong tranh chỉ là biển hiệu một hai từ (ALBUMS, CAFE, PRINT, NET CAFE, FRUIT, PHOTO, SING, POST, BUS, 24). Không có tên hay logo thật.

## Còn để sau
- Chưa có hoạt ảnh môi trường (đèn, cờ đứng yên, đỡ tốn pin).
- 53 người qua đường dùng chung 6 mẫu, nên đôi khi thấy hai người giống nhau đứng gần nhau.
- Người chơi chưa có mẫu ngoại hình để chọn (đề xuất: 4 kiểu tóc, 4 màu da, 6 màu áo).
