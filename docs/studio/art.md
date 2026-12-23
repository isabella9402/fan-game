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

### Người ở tiệm album (stage 3)
Mỗi người một điểm dễ tả; danh sách gốc ở mục "Who the artist draws" của `content/README.md`. Chỉ Tess có đủ tóc cam hai búi, váy hồng và balo.

| Ai | Dấu nhận ra |
|---|---|
| `keeper` | tạp dề xanh đậm, bút chì sau tai |
| `trader.1` / `2` / `3` | kính tròn, binder tai mục lục / đồng phục, balo đỏ rượu to / blazer be, dây thẻ, cà phê |
| `trader.4` / `5` / `6` | mũ nồi hồng, toploader dán sticker / em nhỏ, hoodie vàng, hai chỏm tóc / đuôi tóc bạc, gi-lê jeans, binder sờn |
| `passer.g` / `h` (cố ý hơi giống Tess) | hai búi, không balo / váy hồng, balo, tóc đen dài |
| `passer.i` / `j` | áo khoác jeans, cầm bưu thiếp / túi vải đầy huy hiệu |

## Đồ của stage 3 (`src/assets/s3/`)
Tên khung và toạ độ `[x, y, rộng, cao]` nằm trong `index.json`. Không tranh nào có chữ; chỉ phóng số nguyên.

| File | Nội dung |
|---|---|
| `cards.large.png` / `cards.small.png` | 160 × 224 / 80 × 112: `card.<thành viên>.std|pob`, `back`, `empty`. `std` là card album (chibi bán thân, khung màu thành viên); `pob` là card đặt trước (cả người, trang phục khác, khung ánh cầu vồng viền vàng, vương miện) |
| `covers.large.png` / `covers.small.png` | `sleeve` 168 × 232 / 84 × 116, `toploader` 184 × 248 / 92 × 124: đặt lên card, lệch theo `offset` (−4, −12 / −2, −6) |
| `album.png` | `sealed`, `tear1`, `tear2`, `torn`, `open` (112 × 112) |
| `binder.png` | trang 224 × 400, một điểm bằng một điểm của card nhỏ; `slots` là chỗ đặt card nhỏ, ô `extra` cho bản card thứ hai. `slot.sticker` (80 × 112, cỡ card nhỏ): sticker trăng đặt lên ô bias còn trống khi lỡ card |
| `clear.png` | `got` (đặt card lớn ở `cardAt` [64, 112], rồi phủ `got.front`) và `miss`; khung 288 × 400, một điểm bằng một điểm của card lớn; dải băng trống để giao diện viết chữ |
| `icons.png` | 16 px: túi, binder, điện thoại, xu, nhiệm vụ và 5 món đồ; `strip` là nền dải nhiệm vụ (cắt 9 mảnh, mép `stripSlice`) |
| `room.png` + `room.json` | đồ mới trong phòng: `albums`, `frame.<thành viên>`, `sticker`, `sticker.binder`, `note` (`frame.*` cỡ 18 × 18); `at` là chỗ đặt trong phòng; `aboveOver` thì vẽ sau lớp che, còn lại vẽ trước người |
| `backdrop.home.room.png`, `backdrop.town.shop.png` | phông quanh phòng cho màn hình cao (240 × 480, 256 × 512), cùng lưới điểm với phòng; `room` trong `index.json` là vị trí góc trên trái của phòng trong ảnh, chỗ phòng để trong suốt; mép ảnh trùng màu `surround` |

Năm thành viên là chibi kiểu C2 (chủ game chọn), không dựa trên người thật; `pob` theo kiểu C3. Dáng đầu thấp và tròn, không ai cao vống lên:

| Ai | Tóc và màu | Mắt, biểu cảm | `std` / `pob` |
|---|---|---|---|
| SEOJU | đen tím, mềm, rẽ ngôi lệch, mái rủ qua một bên mày, đuôi xếp lớp cạnh tai; xanh navy | xanh, hiền | áo cổ lọ kem, xoè tay / vest xanh đêm, ôm tim |
| YEOUN | nâu gợn ngắn, vén tai; tím | tím, ngái mà ngọt | cardigan, ôm gối mây / đồ trắng, hát |
| HWIMO | xanh dương phủ một mắt, một khuyên tai; xanh ngọc | lim dim, lạnh mà vẫn đáng yêu | áo da, tim tay / đồ nhảy |
| DODAM | vàng xù; hồng | tròn, má phúng phính | ôm bánh cá / đầu bếp, bánh kem |
| RAON | đỏ cam tỉa lớp, một lọn dựng; cam | nháy mắt, răng khểnh | áo sân khấu, chữ V / áo bóng chày, nhảy cẫng |

Đầu tí hon (`mini`) cho đồ trong phòng, áp phích, tấm bìa và màn hình; đầu thu nhỏ từ card (`peek`) cho khung STAGE CLEAR. Cả hai nằm trong `cards.py`.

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
| `interiors.py` | phòng của fan và trong tiệm album: nền, tường, đồ đạc, đồ mới sau stage |
| `backdrops.py` | phông quanh phòng và tiệm (`items.py` gọi, không phải chạy riêng) |
| `cards.py`, `items.py` | photocard, sleeve, toploader / album, binder, khung STAGE CLEAR, biểu tượng |
| `chars.py`, `pixel.py` | nhân vật, đồ nghề vẽ |
| `font.py` | cắt Galmuri11 (tiếng Anh) và Dongle (tiếng Hàn, chủ game chọn, cỡ 24 px, giãn dòng bong bóng 1,05) theo chữ trong `content/walk/bubbles.json` và `src/walk/strings.ts` |
| `preview.py` | ảnh xem thử ở `art/preview/`: `town_*.png` và sáu khung `s3_*.png` cỡ 430×932 @3, `backdrop_home.png` / `backdrop_shop.png` (cả màn hình kèm phác hộp giao diện) |

Kết quả trong `src/assets/`: `area/` (nền và lớp che của phố, phòng, tiệm), `chars/street.png` (21 hàng × 9 khung 26×40, thứ tự hàng theo `SPRITES` trong `src/world/types.ts`), `s3/`, `fonts/`. Tổng khoảng 580 KB.

- **Lớp che** chỉ chứa phần có thể che người đứng phía sau và không đè người đứng phía trước. Cả lớp che để trong (độ đậm tối đa 100/255; màn hình, bảng tin, poster còn 65–75; `SEE_THROUGH` và `THINNER` trong `build.py`), nên đứng sau bất cứ thứ gì vẫn thấy rõ mình; không ai đứng sau thì nhìn như đặc. Dây đèn, đèn lồng, dây sleeve luôn ở trên đầu người.
- **Đồ trong bản đồ:** ảnh canh mép trái ở `at`, đáy ở hàng cuối của móng. Cây, vòng gạch, bàn, dù, chòi, poster đứng canh giữa. Đồ thêm cho đỡ trống đều không chặn đường.
- Chữ trong tranh chỉ là biển hiệu một hai từ (ALBUMS, CAFE, PRINT, NET CAFE, FRUIT, PHOTO, SING, POST, BUS, 24). Không có tên hay logo thật.

## Còn để sau
- Chưa có hoạt ảnh môi trường (đèn, cờ đứng yên, đỡ tốn pin).
- Người qua đường trên phố còn dùng chung ít mẫu; bốn mẫu mới (`passer.g`–`j`) chỉ xuất hiện ở nơi stage đặt vào.
- Người chơi chưa có mẫu ngoại hình để chọn (đề xuất: 4 kiểu tóc, 4 màu da, 6 màu áo).
