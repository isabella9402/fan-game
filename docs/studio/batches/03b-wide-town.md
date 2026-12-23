# Đợt 03b: nhìn rộng hơn, khu phố rộng hơn

**Mục tiêu:** sửa hai điều chủ game thấy khi đi thử trên iPhone ngày 22/12/2026: "màn hình zoom quá cận tạo cảm giác bức bối, map nhỏ"; và xem lại font tiếng Hàn ("font tiếng Hàn không phải font dùng trong game") · **Phục vụ:** cảm giác của thế giới trước khi dựng nhiệm vụ stage 3

**Trạng thái:** chủ game duyệt ngày 22/12/2026 sau khi xem ảnh so bốn mức nhìn. Đã làm xong trên nhánh làm việc; chờ chủ game cho đẩy lên `main` và thử lại trên iPhone.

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

**Đã làm (22/12/2026):** tầm nhìn mặc định khoảng 14 ô ngang trên mọi cỡ iPhone (320@2: 13,3; 375@3: 14,1; 390@3: 14,6; 430@3: 13,4; PC: 12,2); khu phố 64 × 72 ô với 61 người, vẽ theo từng khu (phố nhà ở, phố quán ăn, bưu điện và quán net, quảng trường fan, quảng trường màn hình, công viên có hồ, bến xe); tiếng Hàn dùng font Dongle (chủ game chọn J trong bảng so 16 font), tiếng Anh giữ Galmuri11.

**Số lượt agent:** 7 (dev, ui-ux, art, qa, rồi dev, ui-ux, art thêm một vòng sửa). Vượt 4 lượt đã báo vì qa tìm ra 1 lỗi lớn và 6 lỗi nhỏ ở bản đồ mới.

**Director tự chạy trên commit `a821753`:**

| Kiểm tra | Kết quả |
|---|---|
| `npx tsc -b` | sạch |
| `npx vitest run` | 13 file, 255 test đạt; kiểm tra tự động trên GitHub cũng đạt |
| `npx vite build` | ra cả hai trang; JS trang đi thử 16,4 KB gzip |
| `python3 art/build.py --check` | hình khớp bản đồ |
| `node scripts/smoke-walk.mjs` | đạt, 0 lỗi trang |
| `node scripts/shots-walk.mjs` | 45 ảnh trên 5 cỡ màn, 0 vi phạm |
| `node scripts/measure_walk.mjs` | vẽ xong phố 0,50 giây, tải 338 KB (trước 157 KB: hình phố lớn hơn); 60 fps headless, không nói gì về iPhone |
| Bản thử cũ | `smoke.mjs` đạt; 0,47 giây, 100,6 KB |

**qa vòng hai:** 13 lỗi vòng một không còn tái hiện; tìm thêm 1 lỗi lớn (không chạm được cửa quán vì hàng chờ che) và 6 lỗi nhỏ; đã sửa 6, lỗi còn lại (bề rộng bong bóng đổi khi font Hàn về muộn) được giảm bằng cách chờ font tối đa 0,3 giây. qa không soát lại sau vòng sửa; director chạy lại các kiểm tra.

**Chạm trúng người (mô phỏng của dev, sai số ngón tay 12 px, máy 320 / 390 / 430):** tính chung 97,9 / 98,4 / 98,7%; trong cụm 96,1 / 96,9 / 97,6%; chạm ô trống cạnh người thành nói chuyện 9,0 / 6,2 / 2,6%.

**Luật đổi trong đợt:** chạm vào ô trống đi được, ngoài thân hình nhìn thấy của mọi người, luôn là lệnh đi. Một bước trong `smoke-walk.mjs` còn đòi luật cũ nên hỏng sau khi gộp; director viết lại bước đó theo luật mới.

**Còn mở:**
- Chưa thử trên iPhone: độ mượt với hình nền lớn hơn, cảm giác chạm khi nhân vật nhỏ hơn, font Dongle.
- Năm đồ vật là vật cản nhưng gần như bị hình cao hơn che mất (vật cản vô hình): `flowers.east` [54,30], `planter.lane` [15,11], `bench.park.east` [41,49], `flowers.big.8` [14,67], `crates.terminal` [52,67]. Sửa ở đợt sau.
- 54 người qua đường dùng chung 6 kiểu hình nên có người giống hệt nhau đứng gần nhau.
- Chạm xuống mặt đường ngay dưới chân một người (quá 3 pixel hình) thì cô fan đi tới cạnh người đó nhưng không nói chuyện.
- Chữ Hàn của 18 câu thoại và 3 dòng giao diện chờ chủ game soát. Đổi font Hàn phải cắt lại mẩu font 3 chữ của nút "한국어" trong `walk.css`.
- `python3 art/build.py` cần fontTools và brotli; máy chưa có thì cài vào môi trường riêng ngoài repo.
- File gốc `art/fonts/Dongle-Regular.ttf` nặng 4,4 MB nằm trong repo, không vào bản phát hành.

## Bổ sung ngày 23/12/2026 (chủ game thử bản rộng trên iPhone 14 Pro Max)

Chủ game nói "mở rộng thêm 1 xíu nữa", rồi yêu cầu thêm zoom, **chỉ bằng chụm và mở ngón tay, không có nút + và −**.
- Mặc định nhắm 16 ô ngang (430@3 từ 13,4 lên 16,1 ô; các cỡ khác không đổi).
- Zoom theo nấc nguyên, khoảng 8 đến 27 ô ở 430@3; máy 320 px tối đa 20 ô. Nhớ mức đã chọn (`fangame.walk.zoom`). PC: phím `+`, `-` và lăn chuột. Code: `src/walk/touch.ts`, `src/walk/zoom.ts`.
- Đổi hành vi: chạm nhanh khi một ngón khác đang tì chỉ thành lệnh đi lúc nhấc ngón.
- Director tự chạy: 255 test, `smoke-walk.mjs` 0 lỗi (giờ dài hơn 10 phút, chạy nền), 65 ảnh 0 vi phạm, bản thử cũ đạt, tải 340 KB. Thêm 1 lượt ui-ux; qa không soát phần zoom.
- Chưa thử chụm tay trên iPhone thật.
