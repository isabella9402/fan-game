# Đợt 03: đi được trong khu phố

**Mục tiêu:** cô fan đi lại được trong khu phố pixel pastel trên iPhone, có người qua lại và nói được vài câu bằng tiếng Anh hoặc tiếng Hàn; chưa có nhiệm vụ · **Phục vụ:** xác nhận hướng game mới bằng thứ chơi được (không chỉ ảnh); rủi ro S1 (độ mượt) và S2 (chạm để đi) của `tech.md`; ngưỡng 5, 6, 14

**Trạng thái:** chủ game duyệt ngày 22/12/2026; font: pixel cho tiêu đề và bong bóng ngắn, font của máy cho thoại dài. Đã làm xong trên nhánh làm việc; chờ chủ game cho đẩy lên `main` và thử trên iPhone.

**Vì sao làm bước nhỏ này trước cả stage:** lần trước director dựng trọn một bản rồi mới biết sai thể loại. Lần này chủ game được cầm thử sau bước đầu tiên, trước khi dựng nhiệm vụ và thử thách.

**Với người chơi:** mở một link riêng (`.../walk.html`; bản thử cũ vẫn ở link cũ). Thấy khu phố theo ảnh ý tưởng đã duyệt: tiệm album, quán cupsleeve, trạm xe. Chạm chỗ nào cô fan tự tìm đường đi tới đó. Khoảng 30 người đi lại theo lối riêng; chạm một người thì hiện bong bóng thoại ngắn. Có nút đổi English / 한국어 cho các câu đó. Có số fps khi thêm `?fps=1`. Chưa có nhiệm vụ, điện thoại, túi đồ, lưu game, âm thanh.

| Thứ tự | Agent | Việc | File | Song song với |
|---|---|---|---|---|
| 0 | dev | Chụp save v3 thật làm fixture trước khi đụng code; chốt kiểu dữ liệu của thế giới và bản đồ nháp của phố | `tests/fixtures`, `src/world/types.ts` | |
| 1 | dev | Va chạm, tìm đường khi chạm, người đi theo lối, chạm trúng ai; test ngẫu nhiên "không ai kẹt" | `src/world`, `tests` | ui-ux, art, writer |
| 1 | ui-ux | Vẽ phố lên canvas, máy quay theo nhân vật, phóng theo số nguyên không nhòe, bong bóng thoại, nút ngôn ngữ, trang `walk.html`, ảnh chụp 4 cỡ màn | `src/render`, `walk.html`, `scripts` | dev, art, writer |
| 1 | art | Khu phố pastel theo ảnh đã duyệt (nền, mặt tiền tiệm album và quán cupsleeve, trạm xe), cô fan đi bốn hướng, Jo, Tess, Leti và vài kiểu người qua đường | `art/`, `CREDITS.md` | dev, ui-ux, writer |
| 1 | writer | Khoảng 15 câu bong bóng ngắn của người trong phố, đúng giọng fan lâu năm, đủ tiếng Anh và tiếng Hàn | `content/` | dev, ui-ux, art |
| 2 | qa | Soát trên các cỡ màn: chạm nhầm, kẹt đường, xoay máy, rời tab, chữ Hàn tràn | Chỉ báo cáo | |

**Số lượt agent:** 5 trên 6 (dev, ui-ux, art, writer, qa). Director tự chạy type check, test, build, đo tải và xem ảnh chụp. Không gọi playtester: người chấm cảm giác đi lại là chủ game trên iPhone thật.

**Clip giọng phải tạo:** 0.

**Font:** theo đề xuất của tech-lead, tên stage, dòng nhiệm vụ, tên người và bong bóng ngắn dùng font pixel Galmuri11 (đủ chữ Hàn, giấy phép mở OFL 1.1, tự host, ghi vào `CREDITS.md`); hộp thoại dài và app trong điện thoại dùng font của máy. Đợt này chỉ có bong bóng ngắn nên chủ game sẽ thấy font pixel với cả chữ Anh lẫn chữ Hàn.

**Chủ game cần làm:**
1. Duyệt kế hoạch này và chọn font.
2. Khi director báo xong: cho đẩy lên `main`, bấm Run workflow, mở link `walk.html` trên iPhone khoảng 5 phút.
3. Trả lời: đi bằng chạm có thuận tay không, có chạm nhầm không; nhìn có đúng là thế giới bạn muốn không; số fps hiện bao nhiêu; chữ Hàn kiểu pixel có dễ đọc không.

**Đo đạt khi:** type check, test, build sạch; 0 lần kẹt trong test ngẫu nhiên; ảnh chụp 4 cỡ màn không nhòe, không tràn; tải lần đầu trong ngưỡng 3 (≤ 3 giây) và 4 (≤ 3 MB). Độ mượt (p5 ≥ 50 fps lúc đi) chỉ chủ game đo được trên iPhone.

**Rủi ro nói trước:**
- Máy làm việc của studio không có iPhone và không có card đồ họa, nên chưa ai biết iPhone chạy mượt tới đâu. Nếu giật, lối lùi đã có trong `tech.md` (canvas độ phân giải thấp, rồi tới PixiJS).
- Hình do agent art vẽ bằng code theo ảnh ý tưởng; khi thành bản đồ thật rộng hơn một màn, chất lượng có thể không đều bằng bốn ảnh đã xem.
- Tiếng Hàn do writer viết cần chủ game soát.

**Sau đợt này (đợt 04, sẽ gửi duyệt riêng):** trọn stage 3 "Album và photocard" với nhiệm vụ, mở album, đổi card, màn STAGE CLEAR, save mới; xóa code xếp lịch tuần cũ sau khi đặt mốc trong git; sửa các dòng ngưỡng chất lượng không còn hợp (đề xuất ở mục 10 của `gdd.md`).

## Kết quả

**Đã làm (22/12/2026):** trang `walk.html` với khu phố 32 × 36 ô, 31 người (cô fan, Jo, Tess, Leti, 4 người xếp hàng, 23 người đi 8 lối), chạm để đi, bong bóng thoại 18 câu Anh và Hàn, nút đổi ngôn ngữ, `?fps=1`, `?crowd=150`, `?view=160`; PC đi bằng WASD hoặc mũi tên, E hoặc Space để nói chuyện.

**Số lượt agent:** 7 (dev, ui-ux, art, writer, qa, rồi dev và ui-ux thêm một vòng sửa). Vượt mức 6 một lượt vì qa tìm ra 6 lỗi lớn cần sửa trước khi chủ game thử.

**Director tự chạy trên commit cuối:**

| Kiểm tra | Kết quả |
|---|---|
| `npx tsc -b` | sạch |
| `npx vitest run` | 11 file, 221 test đạt |
| `npx vite build` | ra cả hai trang; JS của trang đi thử 12,5 KB gzip, cộng phần React dùng chung 68,6 KB |
| `node scripts/smoke-walk.mjs` | đạt, 0 lỗi trang, gồm 7 nhóm kiểm tra lại lỗi của qa |
| `node scripts/shots-walk.mjs` | 24 ảnh trên 4 cỡ màn, 0 vi phạm (nhòe, cuộn ngang, tràn chữ) |
| `node scripts/measure_walk.mjs` | vẽ xong phố 0,51 giây (ngưỡng 3 giây), tải 156,7 KB (ngưỡng 3 MB); 60 fps với 30 và 150 người, nhưng là trình duyệt không màn hình ở máy chủ, không nói gì về iPhone |
| Bản thử cũ: `smoke.mjs`, `measure_load.mjs` | đạt; 0,48 giây, 100,6 KB; mã nguồn của nó không đổi so với `main` |

**qa:** 0 lỗi chặn, 6 lỗi lớn, 7 lỗi nhỏ; đã sửa cả 13 và thêm kiểm tra lại vào `smoke-walk.mjs` và `tests/world.test.ts`. qa không soát lại sau khi sửa; director chạy các kiểm tra lại đó.

**Quyết định của director trong đợt:** cô fan đi tới ai thì dừng bên cạnh người đó, hết chỗ mới đứng dưới, cuối cùng mới đứng trên, để không che người nói. Leti được vẽ cao hơn và áo dài hơn bảng nhân vật đã duyệt, để khỏi lẫn với cô fan.

**Chưa ai kiểm được, chờ chủ game trên iPhone:** độ mượt (ngưỡng: p5 từ 50 fps khi đi), cảm giác chạm để đi, chụm hai ngón và kéo để tải lại, vùng tai thỏ, chữ Hàn kiểu pixel có dễ đọc không.

**Còn mở:**
- Tiếng Hàn của 18 câu thoại và 3 dòng giao diện (`src/walk/strings.ts`) chờ chủ game soát; sửa chữ xong phải chạy lại `python art/build.py` để font có đủ chữ.
- Người qua đường đi xuyên qua người đang đứng nói, nên đôi khi che người nói trong chốc lát.
- Khi bật `?fps=1`, còn một khe nhỏ phía trên dòng fps sau khi thẻ hướng dẫn mờ đi.
- File font gốc `art/fonts/Galmuri11.woff2` nặng 496 KB nằm trong repo để cắt font; không vào bản phát hành.
