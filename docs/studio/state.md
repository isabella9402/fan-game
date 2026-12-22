# Trạng thái studio: game đu idol (chưa có tên)

**Giai đoạn:** 3 Bản thử vòng chơi (thiết kế và công nghệ đã duyệt 22/12/2026) · **Nhánh:** `claude/adoring-brahmagupta-nwprkw` · **Deploy:** chưa có

Repo này chỉ chứa game đu idol. Tài liệu được viết ở giai đoạn 1 và 2 trong một repo khác rồi chuyển sang đây ngày 22/12/2026.

## Đang làm
- Giai đoạn 2 đã đủ tài liệu nháp, dùng 4 agent (game-designer chạy hai lượt): `gdd.md` (đã nhập 4 lựa chọn của chủ game), `tech.md`, `audio.md`, `writing.md`. Tất cả đã commit. Chưa có dòng code nào.
- **Đợt 01 (bản thử ô xám)** đang chạy theo [batches/01-greybox.md](batches/01-greybox.md); chủ game đã duyệt kế hoạch ngày 22/12/2026.

## Chờ chủ game
- Khi đợt 01 xong: chơi bản thử trên iPhone qua Wi-Fi chung với máy Windows (khoảng 20 phút).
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
| 22/12 | Cái nhìn tích cực, cảm động và hài xen kẽ | Mục tiêu của chủ game |
| 22/12 | Cả đời fan nhiều năm, phát hành theo chương; bản đầu là năm đầu tiên | Chủ game muốn đủ một đời fan mà vẫn sớm có bản chơi được |
| 22/12 | Điện thoại dọc trước, PC cũng chạy | Chơi lúc rảnh, mở bằng link |
| 22/12 | Hình "điện thoại của fan" cộng chibi; nhạc gốc không lời | Chủ game chọn |
| 22/12 | Viết tài liệu trước, chỗ đặt code chốt khi duyệt thiết kế | Giai đoạn 1–2 chỉ có tài liệu |

## Việc tiếp theo
1. Chạy đợt 01 theo kế hoạch (6 lượt agent).
2. Sau bản ô xám: bản thử riêng cho trò nhịp fanchant trên iPhone (rủi ro độ trễ tiếng).
3. Giai đoạn 4: một chương hoàn chỉnh có tranh, giọng, nhạc; cần chủ game chốt tên, công cụ giọng và cách làm nhạc trước đó.

## Câu hỏi còn mở (không chặn bản thử)
- **Audio** (`audio.md` mục g): 1 idol nói gì ở bản tiếng Anh (đề xuất: giọng Anh mặc định, có công tắc giữ giọng Hàn); 2 công cụ giọng sau khi nghe mẫu (đề xuất: Supertonic 3 cho cả hai ngôn ngữ; Kokoro không đọc được tiếng Hàn); 3 nhạc viết bằng code (đề xuất) hay mẫu nhạc cụ CC0; 4 iPhone gạt im lặng thì game im theo (đề xuất).
- **Thiết kế:** thứ tự tập cuối và fanmeeting ở nhánh BL (để tới đợt BL).
- **Writer** (`writing.md` cuối file): 1 danh sách tên (director đã tra web sơ bộ: NOCTAVE, Basil on the Roof, From 1 A.M. không thấy trùng; FERMATA và 5 nghệ danh chưa kết luận; DinKhing và tên app chưa tra); 2 lời kể tiếng Hàn xưng "나" (đề xuất); 3 idol nói 반말 (đề xuất); 4 tên cặp đôi ghép từ tên nhân vật (đề xuất).
- **Rủi ro cần chủ game biết:** bản đầu chỉ có năm một, nên người chơi lỡ vé sẽ không có concert nào cho tới khi năm hai phát hành. GDD ước 290 câu có giọng (580 clip) cho năm đầu nhánh K-pop, sát trần 300 của brief.
- Chủ game nghe bộ mẫu giọng (lệnh PowerShell trong `audio.md`, chưa chạy thử trên Windows).
- Có mời thêm một người bạn fan chơi thử ngoài chủ game không.
