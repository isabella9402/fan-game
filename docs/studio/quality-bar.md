# Ngưỡng chất lượng: game đu idol (chưa có tên)

Chủ game duyệt ngày 22/12/2026. Chỉ đổi một dòng khi chủ game đồng ý.

| # | Tiêu chí | Ngưỡng | Vì sao con số này | Cách đo |
|---|---|---|---|---|
| 1 | Thời lượng | Một tuần trong game ≤ 3 phút; một mini-game mốc lớn ≤ 2 phút; phiên 5–10 phút luôn dừng được ở chỗ đã lưu | Chơi lúc rảnh trên điện thoại; bỏ ngang không mất gì | Script chơi tự động bấm giờ; chủ game bấm giờ |
| 2 | Lần đầu thấy vui | ≤ 45 giây từ lúc bấm "Bắt đầu" tới cảnh 입덕 có lựa chọn đầu tiên | Fan vào game để gặp idol, không để đọc hướng dẫn | Script đo; chủ game bấm giờ trên save mới |
| 3 | Tải lần đầu | Màn tiêu đề bấm được ≤ 3 giây trên Fast 4G | Mở bằng link, người chơi không chờ lâu hơn thế | Script đo tải có giả lập mạng |
| 4 | Dung lượng | Lần tải đầu ≤ 3 MB gzip; mỗi chương tải riêng ≤ 2 MB, không tính clip giọng; chỉ tải nội dung của nhánh và ngôn ngữ đang chơi | Tranh chibi và nhạc dễ phình; hai nhánh và hai ngôn ngữ không được làm màn đầu nặng gấp bốn | Kích thước file trong build |
| 5 | Độ mượt | iPhone: p5 ≥ 30 fps mọi màn; mini-game theo nhịp p5 ≥ 50 fps | Giao diện kiểu điện thoại ít chuyển động; riêng trò nhịp thì giật là hỏng | Overlay FPS, chủ game đo trên iPhone thật |
| 6 | Chạm và khung hình | Nút ≥ 44 px; tôn trọng safe-area; chạy đúng từ rộng 320 đến 430 px, không cuộn ngang; PC hiện khung điện thoại ở giữa | Chuẩn chạm của iPhone; dải máy đang dùng phổ biến | Ảnh chụp Playwright ở 320, 390, 430 và 1280 px |
| 7 | Âm thanh | Nhạc và hiệu ứng của bản đầu ≤ 3 MB, mỗi bản nhạc ≤ 500 KB; mọi mini-game chơi được khi tắt tiếng | Nhạc là hồn của game idol nhưng phải vừa mạng di động; nhiều người chơi tắt tiếng | Kích thước file; chơi thử tắt tiếng |
| 8 | Giọng đọc | Mỗi câu có giọng đủ clip ở cả hai ngôn ngữ; clip tải khi cần, không nằm trong lần tải đầu; mỗi clip ≤ 60 KB; thiếu clip thì hiện chữ, không đứng game | Vài trăm clip mỗi nhánh; người chơi vẫn chơi được khi mạng chậm | Test nội dung đếm clip; kích thước file |
| 9 | An toàn save | Save cũ luôn mở được; tự lưu sau mỗi hành động; mỗi nhánh một save riêng | Game dài nhiều chương, mất save là mất cả "đời fan" | Test nạp save cũ ở mỗi lần đổi định dạng |
| 10 | QA | 0 lỗi chặn hoặc lỗi nặng còn mở mỗi đợt | Như mọi game của studio | Báo cáo qa |
| 11 | Giọng kể | Mỗi chương có ít nhất 1 cảnh cảm động và 1 cảnh hài; không cảnh nào chế giễu fan; không chương nào kết bằng việc phạt người chơi vì làm fan | Mục tiêu của chủ game: cái nhìn tích cực, cảm động và hài xen kẽ | playtester chấm theo rubric; chủ game đọc duyệt |
| 12 | Đúng đời fan | Mỗi tình huống và cách fan nói chuyện dựa theo thực tế fandom trên Twitter; chủ game duyệt danh sách tình huống của từng chương | Fan K-pop và fan BL Thái đều nhận ra ngay chi tiết sai | Chủ game duyệt; writer ghi nguồn gốc tình huống |
| 13 | Nội dung gốc | 0 tên hay hình idol, diễn viên, phim, công ty, app, thương hiệu có thật; mọi hình và nhạc là của studio hoặc có license ghi trong CREDITS | Repo có thể công khai; luật của studio | Script dò danh sách tên cấm; agent release soát CREDITS |
| 14 | Ngôn ngữ | Mọi câu có đủ bản tiếng Anh và tiếng Hàn; tiếng Anh chính tả Mỹ; đổi ngôn ngữ giữa chừng không mất tiến độ; từ riêng của fandom không tự hiện nghĩa, chạm vào từ thì mở nghĩa trong sổ từ (chủ game đổi ngày 23/12/2026) | Người chơi chọn một trong hai ngôn ngữ; người mới vào fandom vẫn hiểu | Test nội dung dò câu thiếu bản dịch; chủ game duyệt tiếng Hàn |
| 15 | Chơi thử | Chủ game chơi hết mỗi chương trên iPhone trước khi phát hành | Chỉ fan thật mới biết game có "đúng" không | Chủ game |

Chỉ chủ game đo được: dòng 5 (fps trên iPhone thật), 12, 15, phần duyệt tiếng Hàn ở dòng 14, và phần bấm giờ ở dòng 1 và 2.
