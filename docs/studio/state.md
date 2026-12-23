# Trạng thái studio: game đu idol (chưa có tên)

**Giai đoạn:** 3 Bản thử vòng chơi của thiết kế mới (thiết kế và công nghệ mới đã duyệt 22/12/2026) · **Nhánh:** `claude/adoring-brahmagupta-nwprkw` · **Deploy:** bản thử ô xám, chủ game bấm Run workflow ngày 22/12/2026 (commit `7466489` trên `main`), link `https://isabella9402.github.io/fan-game/`

Repo này chỉ chứa game đu idol. Tài liệu được viết ở giai đoạn 1 và 2 trong một repo khác rồi chuyển sang đây ngày 22/12/2026.

## Đang làm
- **Thiết kế mới đã được chủ game duyệt ngày 22/12/2026** sau khi xem bốn ảnh ý tưởng (`art/concept/`) và danh sách 8 stage trong `gdd.md`. Chủ game chọn: phong cách pastel ấm; một khu phố liền nhau; fansign năm đầu là sang Hàn, có sảnh fansign. Director lấy mặc định theo đề xuất của game-designer cho hai điểm chưa hỏi: đi tự do trong stage, hội thoại 2 đến 6 hộp (chủ game đổi được).
- `gdd.md` đã sửa theo lựa chọn của chủ game (stage 7 là fansign ở Hàn; năm đầu khoảng 153 phút). `tech.md` đã viết lại: giữ Vite, React, zustand; thế giới vẽ bằng Canvas 2D tự viết trong `src/render/`, luật đi lại thuần TypeScript trong `src/world/`, mọi chữ và giao diện là DOM. Tech-lead đã đo: Canvas 2D thêm khoảng 5–8 KB, PixiJS 176 KB, Phaser 3 308 KB. Chưa ai đo được trên iPhone.
- **Đợt 03 ([batches/03-walk.md](batches/03-walk.md)) đã phát hành ngày 22/12/2026** (commit `7852c23`): trang `walk.html`, khu phố 32 × 36 ô, chạm để đi, bong bóng Anh và Hàn. Chủ game đi thử trên iPhone và nói: "màn hình zoom quá cận tạo cảm giác bức bối, map nhỏ" và "font tiếng Hàn không phải font dùng trong game". Số fps và cảm giác chạm chủ game chưa báo.
- **Đợt 03b ([batches/03b-wide-town.md](batches/03b-wide-town.md)) xong:** đã phát hành ngày 23/12/2026 từ nhánh làm việc (commit `2361a2d`), có khu phố lớn, Dongle, zoom bằng chụm tay. Chủ game thử trên iPhone 14 Pro Max và nói "đã ổn"; số fps chưa báo. `main` đã được đẩy lên `0701da6` (cùng bản game), chủ game đồng ý ngày 23/12/2026.
- **Đợt 04 ([batches/04-stage3.md](batches/04-stage3.md)): trọn stage 3, chủ game đã duyệt ngày 23/12/2026, đang chạy.** Bước 1 xong (thoại, luật chơi, tranh phòng và tiệm). Bước 2 đang chạy: ui-ux ráp giao diện, art vẽ đủ 10 card. Sau đó qa và playtester.
- Việc director còn nợ: sửa các dòng của `ticketing.md` còn nói về ô lịch tuần và sức (danh sách ở mục "Chuẩn bị săn vé trong thế giới" của `gdd.md`); dòng brief ghi fansign là chương sau; đề xuất sửa ngưỡng chất lượng (mục 10 của `gdd.md`) cần chủ game duyệt ở đợt 04.
- Kế hoạch đợt 02 cũ ([batches/02-korean-pixel.md](batches/02-korean-pixel.md)) đã dừng, chưa agent nào chạy. Tiếng Hàn và hình pixel sẽ vào kế hoạch mới sau khi thiết kế được duyệt.
- Bài học: mọi lựa chọn về thể loại và hình phải kèm ảnh minh họa cho chủ game, không chỉ mô tả bằng chữ.
- **Đợt 01 (bản thử ô xám) đã xong phần làm, chờ chủ game chơi.** Kết quả, số đo và lỗi đã biết ở cuối [batches/01-greybox.md](batches/01-greybox.md). Trò săn vé đã được làm lại thành mô phỏng ticketing thật theo [ticketing.md](ticketing.md).
- Repo đã công khai và bật GitHub Pages (chủ game làm ngày 22/12/2026). Director đã bỏ tên model khỏi dòng cuối các commit của nhánh và đẩy nhánh lên `main` theo lựa chọn của chủ game. Workflow `release` chạy đạt cả build lẫn deploy. Director không mở được trang từ máy làm việc (mạng chặn), nên chưa ai xác nhận trang hiển thị đúng ngoài chủ game.

## Chờ chủ game
- Chơi bản thử trên iPhone qua link khoảng 20 phút và trả lời ba câu hỏi của bản thử. Cách dự phòng: chạy trên Windows bằng `npm run build` rồi `npm run preview:lan`, mở từ iPhone cùng Wi-Fi.
- Soát 6 chuỗi tiếng Hàn đánh dấu (?) trong `ticketing.md` mục g.
- Ba điểm director tạm quyết theo đề xuất của game-designer: chế độ thong thả làm người tay nhanh gần như chắc đỗ; trang tự tải lại cũng mất chỗ; khu sàn khó hơn khu tầng trên.
- Nghe bộ mẫu giọng theo `audio.md` (tự làm trên Windows).

## Quyết định
| Ngày | Quyết định | Vì sao |
|---|---|---|
| 22/12 | Mô phỏng đời fan, mốc lớn là mini-game | Ôm được trọn hệ sinh thái đu idol |
| 22/12 | Idol, diễn viên, phim đều hư cấu | Không vướng hình ảnh, thương hiệu của người thật |
| 22/12 | Hai nhánh: idol K-pop và cặp đôi phim BL Thái; làm K-pop trước | Chủ game muốn cả hai; làm lần lượt để sớm có bản chơi được |
| 22/12 | Người chơi chọn tiếng Anh hoặc tiếng Hàn; không có tiếng Việt | Chủ game chọn |
| 22/12 | Có giọng cho idol và cảnh chính, chat chỉ là chữ | Giọng idol là điểm nhấn; giữ số clip ở mức vài trăm mỗi nhánh |
| 22/12 | Nhân vật chính là fan quốc tế; idol K-pop người Hàn, cặp BL người Thái | Chủ game chọn; hợp với game tiếng Anh và tiếng Hàn |
| 22/12 | Giao tiếp và tình huống dựa theo thực tế fandom trên Twitter; app trong game tên hư cấu | Chủ game yêu cầu đúng đời thật |
| 22/12 | Nhánh BL hợp mọi lứa tuổi, không nói về đời tư diễn viên; tiếng Anh chính tả Mỹ; từ Thái chỉ là gia vị | Chủ game xác nhận |
| 22/12 | Chủ game duyệt brief và 15 dòng ngưỡng chất lượng | Cổng giai đoạn 1 |
| 22/12 | Không dùng MCP tên `studio` ở mọi phiên và mọi agent (luật trong `CLAUDE.md`) | Chủ game yêu cầu |
| 22/12 | Thiếu tiền, trượt vé "thật như đời": lỡ là lỡ tới năm sau, kể cả concert đầu | Chủ game chọn; đường "ở nhà" vẫn phải ấm áp (ngưỡng 11) |
| 22/12 | Đời thường chỉ làm nền; bias có cảnh và khoảng 20 câu giọng riêng; nhóm nam 5 người | Chủ game chọn |
| 22/12 | Code ở repo mới do chủ game tự tạo; giữ save bằng cài lên màn hình chính và bản sao save, không hứa offline; phát hành bằng nút "Run workflow", không phải đẩy lên `main` | Chủ game chọn ở cổng thiết kế |
| 22/12 | Chủ game tạo repo riêng tư `fan-game`; duyệt kế hoạch đợt 01; chơi bản thử qua Wi-Fi chung với máy Windows, repo vẫn riêng tư | Chủ game chọn |
| 22/12 | Trò săn vé mô phỏng đủ quy trình ticketing thật (giờ server, hàng chờ, 이선좌, thanh toán, 취켓팅), làm ngay trong đợt 01; thông báo của app vé bằng tiếng Hàn kèm dòng dịch | Chủ game yêu cầu và chọn mức "đủ quy trình" |
| 22/12 | Chuyển repo sang công khai và phát hành bản thử lên GitHub Pages để mở thẳng trên iPhone; `main` nhận code của nhánh làm việc | Chủ game chọn thay cho cách chạy trên Windows |
| 22/12 | Hình là pixel toàn bộ (thay "chibi pastel"); người chơi là fan nữ đu K-pop lâu năm; làm tiếng Hàn và hình ngay ở đợt 02 | Chủ game chốt sau khi mở bản ô xám |
| 22/12 | Thể loại: thế giới pixel nhìn từ trên xuống, nhân vật đi lại, clear từng stage theo mốc đời fan; trượt thử thách là lỡ thật; app vé, chat, timeline đã làm thành điện thoại của nhân vật | Chủ game chốt sau khi thấy bản ô xám không phải game mình muốn |
| 22/12 | Duyệt thiết kế mới: 8 stage theo mốc đời fan; phong cách pastel ấm; một khu phố liền nhau; fansign năm đầu ở Hàn, có sảnh fansign | Chủ game chọn sau khi xem ảnh ý tưởng |
| 23/12 | Thoại, tranh phòng, tiệm và nhân vật stage 3: ráp vào game luôn, sửa chữ sau | Chủ game chọn |
| 23/12 | Card thành viên: idol chibi. Card album kiểu C2 (cận mặt, pixel mịn), card đặc điển kiểu C3 (toàn thân tạo dáng). Loại hướng mặt tả thực A, B ("xấu quá") | Chủ game chọn |
| 23/12 | Từ riêng của fandom không tự giải nghĩa; chạm vào từ mới mở nghĩa | Chủ game chọn |
| 23/12 | Zoom chỉ bằng chụm và mở ngón tay, không có nút + và −; mặc định nhìn rộng thêm một nấc | Chủ game yêu cầu |
| 22/12 | Tiếng Hàn dùng font Dongle (J trong bảng so 16 font); tiếng Anh giữ font pixel Galmuri11 (director tự quyết, chủ game đổi được) | Chủ game chọn |
| 22/12 | Tầm nhìn mặc định khoảng 14 ô ngang (trước là 8); khu phố rộng gấp khoảng 4 lần | Chủ game chọn sau khi đi thử trên iPhone và xem ảnh so bốn mức |
| 22/12 | Duyệt công nghệ mới và kế hoạch đợt 03; chữ: font pixel Galmuri11 cho tiêu đề, HUD và bong bóng ngắn, font của máy cho thoại dài và app trong điện thoại | Chủ game chọn |
| 22/12 | Cái nhìn tích cực, cảm động và hài xen kẽ | Mục tiêu của chủ game |
| 22/12 | Cả đời fan nhiều năm, phát hành theo chương; bản đầu là năm đầu tiên | Chủ game muốn đủ một đời fan mà vẫn sớm có bản chơi được |
| 22/12 | Điện thoại dọc trước, PC cũng chạy | Chơi lúc rảnh, mở bằng link |
| 22/12 | Hình "điện thoại của fan" cộng chibi; nhạc gốc không lời | Chủ game chọn |
| 22/12 | Viết tài liệu trước, chỗ đặt code chốt khi duyệt thiết kế | Giai đoạn 1–2 chỉ có tài liệu |

## Việc tiếp theo
1. Sau khi chủ game chơi: game-designer sửa vòng xếp lịch (sức, giá trị của nghỉ và xem content) và chỉnh trò săn vé theo số đo tay thật; writer đổi chữ tuần 5 và 6 theo 취켓팅 và viết lời giải thích kết quả.
2. Bản thử riêng cho trò nhịp fanchant trên iPhone (rủi ro độ trễ tiếng).
3. Giai đoạn 4: một chương hoàn chỉnh có tranh, giọng, nhạc; cần chủ game chốt tên, công cụ giọng và cách làm nhạc trước đó.

## Câu hỏi còn mở (không chặn bản thử)
- **Audio** (`audio.md` mục g): 1 idol nói gì ở bản tiếng Anh (đề xuất: giọng Anh mặc định, có công tắc giữ giọng Hàn); 2 công cụ giọng sau khi nghe mẫu (đề xuất: Supertonic 3 cho cả hai ngôn ngữ; Kokoro không đọc được tiếng Hàn); 3 nhạc viết bằng code (đề xuất) hay mẫu nhạc cụ CC0; 4 iPhone gạt im lặng thì game im theo (đề xuất).
- **Thiết kế:** thứ tự tập cuối và fanmeeting ở nhánh BL (để tới đợt BL).
- **Writer** (`writing.md` cuối file): 1 danh sách tên (director đã tra web sơ bộ: NOCTAVE, Basil on the Roof, From 1 A.M. không thấy trùng; FERMATA và 5 nghệ danh chưa kết luận; DinKhing và tên app chưa tra); 2 lời kể tiếng Hàn xưng "나" (đề xuất); 3 idol nói 반말 (đề xuất); 4 tên cặp đôi ghép từ tên nhân vật (đề xuất).
- **Rủi ro cần chủ game biết:** bản đầu chỉ có năm một, nên người chơi lỡ vé sẽ không có concert nào cho tới khi năm hai phát hành. GDD ước 290 câu có giọng (580 clip) cho năm đầu nhánh K-pop, sát trần 300 của brief.
- Chủ game nghe bộ mẫu giọng (lệnh PowerShell trong `audio.md`, chưa chạy thử trên Windows).
- Có mời thêm một người bạn fan chơi thử ngoài chủ game không.
