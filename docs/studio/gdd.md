# Thiết kế game: game đu idol (chưa có tên)

Bản đề xuất mới, **chờ chủ game duyệt trước khi viết code**. Thay bản "game trong chiếc điện thoại". Dựa trên [brief](brief.md), [ngưỡng chất lượng](quality-bar.md), [săn vé](ticketing.md), [giọng kể](writing.md).
Tên người và app ([BIAS], Jo, Tess, Leti, SeatPop) là tên tạm. Mọi con số là điểm xuất phát, chỉnh sau bản ô xám.

**Trò chơi trong một câu:** bạn điều khiển cô fan đi trong một thế giới pixel, sống từng mốc đời fan như qua từng màn, clear màn này thì màn sau và nơi mới mở ra; thử thách cuối màn mà lỡ thì lỡ thật.

## Cần bạn chọn (4 câu)

Trả lời một dòng, ví dụ "1A 2A 3A 4A". Tài liệu đang viết theo các phương án A.

**1. Thế giới ghép thế nào?**

| Phương án | Được | Giá phải trả |
|---|---|---|
| **A (đề xuất)** Một khu phố liền nhau quanh nhà; nơi xa thì đi xe buýt | Vẽ một lần dùng cả năm; phố đổi theo mốc nên thấy đời fan đang trôi | Phải vẽ khu phố tử tế ngay từ đầu |
| B Mỗi stage một bản đồ nhỏ riêng | Mỗi màn một cảnh mới, làm từng màn độc lập | Tốn tranh hơn nhiều; không có cảm giác một thế giới |
| C Không có phố, chọn nơi đến trên một tấm bản đồ | Rẻ nhất, không phải đi xa | Giống chọn menu, dễ lại thành thứ bạn đã bác |

**2. Đi tự do hay chia theo ngày?**

| Phương án | Được | Giá phải trả |
|---|---|---|
| **A (đề xuất)** Đi tự do trong stage; trời chỉ tối, ngày chỉ trôi khi xong việc chính | Không phải tính lượt; dừng lúc nào cũng được | Ít phải đắn đo (chỉ còn tiền và việc phụ sắp hết hạn) |
| B Mỗi ngày một số hành động, hết thì đi ngủ | Có đánh đổi | Lại thành xếp lịch và đếm lượt |
| C Đường thẳng, làm đúng thứ tự | Dễ làm, kể chuyện chặt | Ít khám phá, chơi như đọc truyện |

**3. Mỗi cuộc nói chuyện dài bao nhiêu (trên màn điện thoại)?** Mọi phương án: một hộp tối đa 3 dòng.

| Phương án | Được | Giá phải trả |
|---|---|---|
| **A (đề xuất)** Thường 2–6 hộp; cảnh cảm động tối đa 12 | Đủ tính cách, vẫn là game đi lại | Writer phải cắt gắt |
| B Luôn 1–3 hộp | Rất nhanh | Bạn bè nhạt, khó rưng rưng |
| C 10–20 hộp như truyện tranh tương tác | Kể được sâu | Đọc nhiều hơn chơi; gấp đôi chữ Anh, Hàn |

**4. Fansign ở năm đầu làm kiểu gì?**

| Phương án | Được | Giá phải trả |
|---|---|---|
| **A (đề xuất)** Fansign gọi video (영통), ngay trong phòng | Đúng nhất với fan quốc tế; rẻ tranh | Không có sảnh fansign để đi lại |
| B Bay sang Hàn, sảnh fansign thật, ngồi trước bàn | Cảnh đáng mơ nhất | Thêm khu mới và tranh bàn ký; hơi quá sớm cho năm đầu |
| C Để fansign sang năm hai | Năm đầu gọn còn 7 stage | Thiếu một mốc bạn đã kể tên |

## 1. Vòng chơi chính (một phiên 5–10 phút trong một stage)

1. **Mở game:** nhân vật đứng đúng chỗ đã thoát; dải nhiệm vụ trên đầu nói việc kế.
2. **Đi:** chạm chỗ muốn tới. Người đi lại, đồ vật lấp lánh nhẹ, dọc đường có thứ để chạm.
3. **Làm một nhiệm vụ:** nói chuyện, tìm đồ, xếp hàng, bê đồ, đổi card, hoặc mở điện thoại.
4. **Thấy được cái mình nhận:** món đồ hiện trong phòng hay sổ kỷ niệm, một dấu trên thẻ stage; tự lưu.
5. **Đủ việc chính:** vào thử thách cuối, hiện màn **STAGE CLEAR**, một nơi mới mở.

Cái vui đến từ ba thứ: nhận ra mình trong từng món đồ và câu nói; luôn có một đích rõ ở cuối màn; đích đó có thể lỡ.

**Phút đầu:** bấm "Bắt đầu", điện thoại đang chiếu fancam (8 giây, một câu có giọng); máy quay lùi ra, cô ấy nằm trong phòng tối lúc 1 giờ sáng. Việc đầu: tìm tai nghe kẻo cả nhà thức. Không hướng dẫn chữ; một vòng tròn chỉ chỗ chạm.

## 2. Điều khiển

Cầm dọc, một ngón cái, không cần vuốt, không cần cần gạt ảo. PC chơi trong khung điện thoại ở giữa.

| Hành động | Điện thoại | PC |
|---|---|---|
| Đi | Chạm một chỗ trên sàn; nhân vật tự tìm đường, đổi ý thì chạm chỗ khác | WASD hoặc mũi tên; click |
| Nói chuyện, chạm đồ | Chạm người hoặc đồ (vùng chạm ≥ 44 px); nhân vật tự đi tới rồi làm | Click; đứng cạnh và bấm E hoặc Space |
| Hội thoại đi tiếp | Chạm bất kỳ đâu: lần 1 hiện hết chữ, lần 2 sang hộp kế. Giữ để tua | Space, Enter, click |
| Chọn câu trả lời | Chạm nút ở nửa dưới màn | Phím 1–3, click |
| Mở điện thoại | Nút điện thoại góc dưới phải (≥ 56 px), rung và có chấm khi có tin; thế giới đứng yên | P, click |
| Sổ kỷ niệm và túi đồ | Nút sổ góc dưới trái | B, click |
| Chỉ đường | Chạm dải nhiệm vụ: mũi tên chỉ hướng; nơi đã đến thì mở bản đồ để tới thẳng | M, click |
| Cài đặt (ngôn ngữ, âm lượng, chế độ thong thả) | Nút góc trên | Esc |

Trong điện thoại của cô ấy: timeline fandom, chat nhóm, app vé, app stream và vote, app video, tin nhắn thoại của idol. Các màn đã làm được dùng lại; điện thoại là **một đồ vật trong thế giới**, không phải cả game.

## 3. Thế giới năm đầu

Ô 16 px, nhìn chếch 3/4. Một "màn" là khoảng 12 × 20 ô (điện thoại 390 px, phóng 2 lần); máy quay đi theo nhân vật.
**Người trong thế giới luôn cử động:** bạn và người qua đường đi theo lối riêng, nhân viên xếp kệ, hàng người nhích lên.

| Khu | Cỡ (ô; số màn) | Gặp ai | Làm gì ở đó | Mở ở |
|---|---|---|---|---|
| Phòng của fan | 12 × 16; dưới 1 | Người nhà (gõ cửa), mèo | Lướt điện thoại, mở album, cài playlist, săn vé, xem từ xa; **đồ sưu tầm bày ra ở đây** | Stage 1 |
| Khu phố và trạm xe | 36 × 40; 6 | Người qua đường, Jo, fan có móc khóa | Đi giữa các nơi, nhận ra đồng fan, xin vote, phát quà | Stage 2 |
| Tiệm album | 12 × 16; dưới 1 | Chủ tiệm, Tess, người đổi card | Mua và nhận album, mua sleeve, chụp cùng standee, đổi card | Stage 3 |
| Quán cupsleeve | 14 × 20; hơn 1 | Leti, chủ quán, hàng fan | Gọi nước lấy sleeve, chụp góc trang trí, bày sinh nhật | Stage 4 |
| Quán net | 12 × 16; dưới 1 | Chủ quán, người cũng săn vé | Tập săn vé, săn thật (hoặc ở phòng mình, luật như nhau) | Stage 5 |
| Sân trước nhà thi đấu (thành phố khác) | 36 × 40; 6 | Đám đông, quầy merch, fan phát quà | Xếp hàng, đổi quà tay, nhận slogan | Stage 6 |
| Trong nhà thi đấu | 24 × 40; 4 | Khán đài đầy lightstick; idol trên sân khấu | Tìm ghế, fanchant, giơ slogan | Stage 6 |
| Sảnh fansign (chỉ khi chọn 4B) | 14 × 20; hơn 1 | Staff, idol sau bàn | Xếp số, nói chuyện ở bàn | Stage 7 |

**Idol xuất hiện đúng như đời:** trên màn hình (điện thoại, TV tiệm album, màn lớn ngoài phố), trên poster và standee, trên sân khấu, và ở bàn fansign hoặc cuộc gọi fansign. **Không bao giờ đi ngoài đường**, không ghé quán, không là nhân vật để đuổi theo.
Cảnh gần (mắt nhìn, ment, fansign) có một khung chân dung pixel lớn kèm giọng.

## 4. Các stage của năm đầu (nhánh K-pop): 8 stage, khoảng 2,5 giờ

Tám vì mỗi stage là một mốc fan nào cũng nhớ, thêm đúng một nơi hoặc một kiểu chơi mới, và 8 × khoảng 20 phút nằm trong 2–3 giờ của brief. Ít hơn thì phải nhét hai mốc lớn vào một màn; nhiều hơn thì không đủ sức vẽ.

Luật chung mỗi stage:
- Việc **chính** (3–5) phải xong mới vào được thử thách cuối. Việc **phụ** (1–3) tùy chọn, cho tiền, độ thân, đồ sưu tầm; qua stage là hết, như sự kiện ngoài đời. Trước thử thách, game báo còn mấy việc phụ.
- Kết quả thử thách được lưu ngay, **không chơi lại để đổi**. Lỡ thì stage vẫn clear theo đường khác; cơ hội kế tiếp là đợt sau thật sự (tour sau, comeback sau).

### Stage 1 · 입덕 (một đêm, 12 phút)
- **Nơi, người:** phòng lúc 1 giờ sáng; người nhà sau cánh cửa; một tài khoản fan lạ (mutual đầu tiên).
- **Việc chính:** (1) tìm tai nghe dưới gối; (2) điện thoại còn 3%, tìm sạc; (3) tra xem cậu ấy là ai rồi rơi vào chuỗi video; (4) ngồi vào bàn lập tài khoản fan: đặt tên, chọn ngoại hình.
- **Thử thách:** *Gọi đúng tên năm người* từ năm clip đã đổi màu tóc; manh mối nằm trong các video và poster đã xem. **Clear:** đúng cả 5 trong một lượt.
- **Lỡ:** bạn đăng bài gọi nhầm tên; mutual sửa nhẹ nhàng và follow. Bài đó vào sổ kỷ niệm mãi mãi.
- **Hài:** "mình chỉ xem một video" khi ngoài trời đã sáng. **Cảm động:** người lạ trả lời bài đầu tiên: chào mừng.
- **Mở:** khu phố, điện thoại đầy đủ.

### Stage 2 · Comeback đầu tiên (20 phút)
- **Nơi, người:** phòng, khu phố; **Jo** (người lạ ở trạm xe đeo đúng móc khóa).
- **Việc chính:** (1) canh teaser 0 giờ KST, đặt báo thức và tính nhầm múi giờ; (2) xếp playlist stream đúng luật; (3) dán poster đầu tiên lên tường: **chọn bias**; (4) bắt chuyện với người đeo móc khóa.
- **Phụ:** cùng Jo tập fanchant ở trạm xe; dọn chỗ treo poster thứ hai.
- **Thử thách:** *Đêm chốt vote*: 90 giây đi khắp phố nhờ từng người cài app và vote (mẹ, chủ tiệm tạp hóa, bạn cùng lớp...), mỗi người một thao tác nhỏ. **Clear:** đủ 50 vote trước giờ chốt.
- **Lỡ:** nhóm đứng thứ hai, sát nút. Cả fandom không trách ai; các thành viên live cảm ơn vì "hạng hai đầu tiên". Cúp đầu chờ comeback sau.
- **Hài:** mẹ vote xong hỏi "thế đứa tóc xanh ăn cơm chưa". **Cảm động:** lời live của [BIAS].
- **Mở:** tiệm album.

### Stage 3 · Album và photocard (22 phút)
- **Nơi, người:** tiệm album, phố, phòng; chủ tiệm, **Tess**, sáu người mang binder.
- **Việc chính:** (1) nhận album đặt trước ở tiệm; (2) mang về bàn, xé seal, lật card; (3) mua sleeve và toploader trước khi cong góc; (4) trả lời một bài đổi card, tìm đúng người trong đám đông theo mô tả ("hoodie xanh, kẹp nơ").
- **Phụ:** ca phụ chủ tiệm xếp kệ (+40 xu); chụp ảnh card với đồ uống; đổi giúp Tess một card.
- **Thử thách:** *Buổi đổi card*: sáu người đứng quanh tiệm, mỗi người giơ bảng "có / muốn"; đi tới từng người, tối đa 3 lần đổi, không hoàn tác; luôn có ít nhất một đường. **Clear:** lấy được card [BIAS] bản mình muốn (đã bốc trúng bias thì đích là bản tặng kèm đặt trước).
- **Lỡ:** ô đó trong binder để trống; không mất card nào; Tess hứa để ý giúp.
- **Hài:** ba album ra cùng một người, không phải bias. **Cảm động:** lần đầu gặp mutual ngoài đời, Tess nhét thêm sticker tự làm và thư tay.
- **Mở:** quán cupsleeve.

### Stage 4 · Sinh nhật [BIAS]: cộng đồng fan (22 phút)
- **Nơi, người:** quán cupsleeve, tiệm in trên phố; **Leti**, chủ quán, hàng fan.
- **Việc chính:** (1) xếp hàng gọi nước, lấy sleeve, chụp với standee; (2) góp quỹ dự án (10/20/40 xu, mức nào cũng được cảm ơn); (3) ra tiệm in lấy banner và **soát chính tả**; (4) đi phố phát quà nhỏ (나눔) cho đúng đồng fan.
- **Phụ:** bê hàng giúp Leti; săn đủ góc chụp; đổi quà với Jo.
- **Thử thách:** *Mở cửa đúng giờ*: 60 giây bê 8 món (standee, đèn, khung ảnh...) vào đúng chỗ theo sơ đồ của Leti. **Clear:** đủ 8 món trước khi cửa mở.
- **Lỡ:** khách vào khi một góc còn trống; fan tự dán giấy nhớ lấp góc đó. Ảnh đẹp nhất trong ngày lại không phải ảnh bạn định bày.
- **Hài:** phát hiện banner thiếu một chữ sát giờ. **Cảm động:** [BIAS] đăng ảnh đứng nhìn dự án của fan. Cuối màn: **công bố tour và giá vé**.
- **Mở:** quán net, app vé.

### Stage 5 · Săn vé (18 phút)
- **Nơi, người:** quán net, phòng; Jo, chủ quán.
- **Việc chính:** (1) đọc sơ đồ, giá vé, tiền đi lại và xem ví mình; (2) lập tài khoản vé, lưu cách thanh toán (gặp cảnh thẻ quốc tế); (3) hẹn với Jo; (4) chọn chỗ ngồi săn và tới trước giờ mở.
- **Phụ:** *tập săn vé* ở quán net; làm thêm (+40 xu); mua nước mời Jo (tăng thân).
- **Thử thách:** *Ticketing* đúng theo [ticketing.md](ticketing.md): đợt mở bán, rồi đợt canh vé hủy nửa đêm (취켓팅). **Clear:** đặt xong một vé. Không đủ tiền thì bấm hộ Tess.
- **Lỡ:** không có vé tới tour sau; stage clear theo đường "concert ở nhà". Tiền còn nguyên.
- **Hài:** đúng 19:59 người nhà gọi xuống ăn cơm. **Cảm động:** Jo: đỗ hay trượt cũng xem cùng nhau.
- **Mở:** stage 6A (sân nhà thi đấu) hoặc 6B (đêm ở nhà).

### Stage 6 · Đêm concert đầu tiên (20 phút): hai đường, cả hai trọn vẹn

| | 6A: có vé | 6B: ở nhà |
|---|---|---|
| Nơi, người | Xe buýt đêm, sân và trong nhà thi đấu; Jo, đám đông | Phòng (và phố để mua đồ); Jo qua video, Leti, Tess |
| Việc chính | Soạn túi (vé, giấy tờ, pin); xếp hàng merch; đổi quà tay; nhận slogan và tìm ghế | Dựng bàn xem (lightstick, đèn, đồ ăn); gom clip fan quay trên timeline; nối máy xem hai màn; nhận cuộc gọi của Jo |
| Phụ | Chụp standee; nhặt quà cho Tess | Mua suất xem trực tuyến (25 xu); mời Tess sang xem chung |
| Thử thách | *Fanchant* rồi *slogan event*: giơ đúng lúc ở bài cuối | *Fanchant* trong phòng rồi *giơ slogan* trước màn hình đúng lúc |
| Lỡ | Giơ trễ: ảnh cả khán đài sáng chữ, chỗ bạn tối một nhịp | Giơ trễ: Jo đã giơ hộ, gửi ảnh |
| Hài | Quên lắp pin lightstick; mai mất giọng | Cuộc gọi toàn trần nhà và tiếng Jo hét |
| Cảm động | Ment cuối, biển đèn | Đúng ment đó, Jo giơ điện thoại lên cho bạn nghe |

**Clear:** hát hết bài (fanchant không thua, 1–3 sao). **Mở:** stage 7.

### Stage 7 · Fansign (18 phút)
- **Nơi, người:** phòng, tiệm album, phố; chủ tiệm, Tess, staff trên màn hình.
- **Việc chính:** (1) mua album để có suất bốc thăm (1–5 suất, tự quyết); (2) làm bảng chữ và băng đô; (3) chuẩn bị **một câu quan trọng nhất**; (4) chỉnh đèn, mạng, góc máy trong phòng.
- **Phụ:** giúp Tess đếm "cut" trúng; làm thêm; hỏi Leti phát âm câu tiếng Hàn.
- **Thử thách:** *Lượt của bạn*: cuộc gọi 60 giây, tự chọn thứ tự (nói, hỏi, giơ bảng, xin làm tim); cậu ấy hỏi lại, staff đếm giờ. **Clear:** nói trọn câu quan trọng trước khi hết giờ.
- **Lỡ:** (a) không trúng thăm: đêm đó Tess trúng và đọc tên bạn hộ; (b) trúng nhưng đứng hình: cuộc gọi tắt giữa câu, cậu ấy kịp vẫy tay.
- **Hài:** tập cả tuần rồi nói được mỗi "ờ... ăn cơm chưa". **Cảm động:** cậu ấy nhắc đúng tên tài khoản hoặc dự án sinh nhật.
- **Mở:** stage 8.

### Stage 8 · Một năm (15 phút)
- **Nơi, người:** mọi khu; ba bạn; một fan mới.
- **Việc chính:** (1) đi lại từng nơi, nhặt một kỷ niệm; (2) bày góc một năm trong phòng; (3) viết lời gửi cho video kỷ niệm của fandom; (4) hẹn ba bạn ở quán cũ.
- **Phụ:** đọc lại bài đầu tiên; đổi nốt card còn thiếu với người mới (tặng).
- **Thử thách:** *Đón người mới*: dắt cô bé một vòng phố, trả lời câu hỏi bằng chính chuyện của save này. **Clear:** đi hết vòng. **Không có lỡ (cố ý):** màn kết không phạt ai.
- **Hài:** đọc lại bài 입덕 và muốn độn thổ. **Cảm động:** cô ấy hỏi "chị bắt đầu từ đâu?" và màn hình lùi về căn phòng 1 giờ sáng.
- **Mở:** đoạn nhá hàng năm hai (tour mới, Jo đã mở sẵn tab).

## 5. Tài nguyên

**Bỏ sức và ô lịch.** Đi lại và nói chuyện không tốn gì. Chỉ còn hai thứ, cộng đồ sưu tầm.

| Thứ | Được từ | Dùng vào | Cách hiện |
|---|---|---|---|
| Ví (xu) | 60 xu đầu mỗi stage từ stage 2 ("để dành giữa hai mốc"), ca làm thêm ở việc phụ, nhặt tiền lẻ | Album, merch, dự án, vé, đi lại | Số ở góc, chỉ hiện ở nơi tiêu tiền và trong sổ |
| Thân (Jo, Tess, Leti) | Việc phụ của bạn đó +2; trả lời hợp ý +1 (tối đa một lần mỗi stage) | Cảnh riêng, tab phụ khi săn vé, lời đổi card | 5 trái tim (thang 0–10); không bao giờ giảm |

**Thay cho lịch 3 ô:** việc chính dẫn đường, việc phụ là chỗ để chọn, thử thách là đích. Đánh đổi còn lại là tiền: thêm album bây giờ hay vé sau này.
**Không bị kẹt:** giá vé báo ở cuối stage 4; khi một món mua làm ví tụt dưới mức vé rẻ nhất, Jo nhắc "nhớ còn vé" (vẫn mua được); luôn có việc làm thêm ở stage 5.

**Khớp với ticketing.md** (giữ nguyên mọi luật, số và tỷ lệ đỗ; chỉ đổi cách tới đó):

| Trong ticketing.md | Trong thế giới mới |
|---|---|
| Tập săn vé `practice` (1 ô, -1 sức) | Việc phụ ở quán net, không tốn gì |
| Thân Jo mức 6 | Đạt bằng 2 việc phụ của Jo (stage 2–5) và 2 lần trả lời hợp ý |
| Tuần 5 / tuần 6 | Tối mở bán / nửa đêm hôm sau |
| Vòng tuần, sổ từ | Việc trong stage, sổ kỷ niệm |

## 6. Mini-game và thử thách

| Trò | Vào từ thế giới bằng cách | Nguồn |
|---|---|---|
| Săn vé | Ngồi vào máy ở quán net hoặc bàn trong phòng trước 20:00 | **Đã làm và test**, giữ nguyên |
| Fanchant | Đứng ở ghế (6A) hoặc bàn xem (6B) khi đèn tắt | Giữ: 70 giây, chạm và giữ lightstick theo vòng nhịp, 1–3 sao, chạm không phát tiếng |
| Mở album | Đặt album lên bàn ở nhà | Giữ: xé seal, lật card ngẫu nhiên, không bảo hiểm |
| Đổi card | Đi tới người giơ bảng "có / muốn" | Giữ luật nối 3 lần đổi; nay đi bộ giữa người thật, bỏ hoàn tác |
| Gọi tên năm người | Cuối đêm 입덕, ở bàn | Mới: năm clip, gán đúng năm tên, một lượt |
| Đêm chốt vote | Ra phố khi điện thoại báo còn ít giờ | Mới: 90 giây, 6 người, mỗi người 10–15 vote sau một thao tác 3 chạm |
| Mở cửa đúng giờ | Nói "bắt đầu bày" với Leti | Mới: mỗi lần cầm một món, chạm chỗ đặt đúng |
| Lượt fansign | Bấm nhận cuộc gọi ở bàn | Mới: 60 giây, mỗi hành động tốn một quãng, chọn thứ tự |
| Slogan event | Tự hiện ở bài cuối | Mới: chạm giữ để giơ khi đèn đổi màu, một lần |

Trò mới đều dùng lại đi, chạm, hội thoại và đồng hồ, không cần bộ máy riêng.
**Chế độ thong thả:** mọi đồng hồ gấp đôi (săn vé theo ticketing.md). Mọi tín hiệu đều thấy được khi tắt tiếng.
**Thoát giữa thử thách:** vào lại đúng bước, đồng hồ đứng lúc vắng; bốc thăm và card ngẫu nhiên được định và lưu ngay lúc bắt đầu. Săn vé theo luật riêng. Fanchant chơi lại từ đầu nếu bị ngắt.

## 7. Tiến trình và sưu tầm

**Màn STAGE CLEAR:** tên mốc và ngày; kết quả thử thách (đỗ hay lỡ đều có một tấm ảnh kỷ niệm riêng, không có chữ "FAIL"); số việc phụ đã làm; món mới; nơi mới mở.

**Căn phòng là tủ khoe:** mỗi stage để lại đồ nhìn thấy được và chạm vào được: poster, lightstick, binder, sleeve cupsleeve, cuống vé hoặc ảnh "đêm mình ở nhà", bảng chữ fansign. Người lớn lên trong fandom nhìn phòng là biết đã trải qua gì.

**Sổ kỷ niệm:** mỗi stage một trang (khoảnh khắc, lời bạn gửi, bài đăng của mình); binder card 5 thành viên; sổ từ; chơi lại fanchant (không đổi kết quả cũ).

Fan lâu năm muốn khoe: **card bias đúng bản đã đổi được**, cuống vé đầu tiên, ảnh banner sinh nhật có tên mình, câu cậu ấy trả lời ở fansign, và cả những trang "lỡ". Nút chụp ảnh phòng để đăng: để sau bản đầu.

| Lúc | Người chơi có |
|---|---|
| 1 phút | Đi được trong phòng, đã thấy idol |
| 12 phút | Clear stage 1; có tài khoản fan; phố mở |
| 30 phút | Có bias, poster trên tường, gặp Jo |
| Giữa năm (80 phút) | Binder, ba bạn, quán cupsleeve |
| Hết năm (khoảng 2,5 giờ) | Phòng đầy kỷ niệm; mang tiền, thân, sổ sang năm hai |

## 8. Nhánh BL Thái (mức dàn ý, làm sau)

Cùng bộ máy đi lại, hội thoại, điện thoại, stage, sổ kỷ niệm, săn vé và cùng căn phòng (bày đồ khác). Cảm giác khác: diễn viên **có thể gặp ngoài đời ở sự kiện công khai** (sân khấu nhãn hàng ở trung tâm thương mại, fanmeeting), vẫn không theo ra đời tư.

| Stage | Nơi mới | Đích |
|---|---|---|
| 1. Một clip ngắn | Phòng | "Xem một tập thôi" tới sáng |
| 2. Đêm phát sóng | Quán xem chung | Đoán và phản ứng đúng nhịp cùng cả bàn |
| 3. Đẩy hashtag | Phố | Đăng đúng luật, đúng giờ, rủ đủ người |
| 4. Sự kiện nhãn hàng | Trung tâm thương mại | Giành chỗ đứng đẹp, đưa được quà qua staff |
| 5. Tập cuối | Quán xem chung | Tạm biệt nhân vật |
| 6. Săn vé fanmeeting | Quán net | Dùng lại ticketing, sơ đồ khác |
| 7. Fanmeeting | Hội trường | Trò chơi trên sân khấu, hát cùng; lỡ vé thì ở nhà |
| 8. Một năm phát sóng | Mọi khu | Dự án fan, đón người mới |

Thứ tự tập cuối và fanmeeting: đang đề xuất tập cuối trước; hỏi lại khi lên đợt BL.

## 9. Cân bằng

Số ngoài săn vé nằm trong một file `balance`; số săn vé ở [ticketing.md](ticketing.md) mục h.

| Hằng số | Giá trị | Vì sao | Đổi thì hỏng gì |
|---|---|---|---|
| Ô gạch / độ phóng | 16 px / 2 lần (×3 trên iPhone là 6 điểm ảnh máy) | Nét, không nhòe; thấy 10–13 ô bề ngang | Phóng 3: chỉ thấy 8 ô, lạc; không nguyên: pixel méo |
| Tốc độ đi | 5 ô/giây | Ngang khu phố 36 ô mất khoảng 7 giây | Chậm: đi là cực hình; nhanh: phố bé tí, chạm khó dừng |
| Đi bộ tối đa giữa hai việc chính | 10 giây | Đi để thấy, không phải để chờ | Dài: chán; 0: thế giới thành thừa |
| Vùng chạm / khoảng cách hai đồ chạm được | ≥ 44 px / ≥ 2 ô | Chuẩn iPhone, không chạm nhầm | Nhỏ hơn: chạm người này ra đồ kia |
| Số stage năm đầu | 8 | Mỗi stage một mốc, tổng khoảng 2,5 giờ | Ít: nhét mốc; nhiều: không đủ sức vẽ và viết |
| Việc chính / phụ mỗi stage | 3–5 / 1–3 | Một phiên xong được 1–3 việc | Nhiều: quên đích; ít: màn mỏng |
| Một việc / một stage | ≤ 5 phút / 12–22 phút | Một stage gói trong 2–3 phiên | Dài: bỏ ngang quên chuyện |
| Chữ mỗi hộp | ≤ 90 ký tự Anh hoặc 45 ký tự Hàn (3 dòng) | Vừa màn 320 px mà không che nhân vật | Dài: tràn, hoặc thu nhỏ chữ |
| Hộp mỗi cuộc (thường / cảm động) | ≤ 6 / ≤ 12 | Đang chơi game, không đọc truyện | Dài: người chơi tua hết |
| Ví ban đầu | 30 | Đúng một album | 0: stage 3 kẹt; cao: hết cảm giác dành dụm |
| Tiền đầu mỗi stage (từ 2) | 60 | Cẩn thận thì tới stage 5 còn khoảng 220: đủ vé tầng và đi lại (170); vé sàn (230) cần thêm một việc làm thêm | Cao: tiền vô nghĩa; thấp: trượt vì nghèo |
| Ca làm thêm | +40 (stage 3, 5, 7 mỗi stage một ca) | Cứu được người lỡ tiêu nhiều | Vô hạn: cày tiền |
| Album / lightstick | 30 / 60 | Album thứ hai phải nghĩ; lightstick là món muốn có | Rẻ: card mất giá; đắt: stage 3 đứng hình |
| Sleeve và toploader | 5 | Món nhỏ fan nào cũng mua, gần như không ảnh hưởng tiền vé | Đắt: thành thuế bắt buộc |
| Vé sàn / vé tầng / đi lại (chung phòng) | 180 / 120 / 50 (30) | Theo ticketing.md | Đổi là phải tính lại dòng tiền đầu stage |
| Nước cupsleeve / góp dự án | 5 / 10, 20, 40 | Rẻ để ai cũng ghé; góp mức nào cũng được cảm ơn | Một mức cao: người hết tiền đứng ngoài |
| Merch concert / xem trực tuyến | 40 / 25 | Tiền còn việc để làm; ở nhà không bị thiệt hai lần | Đắt: người ở nhà tủi |
| Thân: việc phụ / trả lời | +2 / +1 mỗi stage | Jo tới 6 bằng 2 việc phụ và 2 câu | Cao: ai cũng có tab phụ; thấp: không kịp stage 5 |
| Mốc thân (cảnh riêng) | 3 / 6 / 10 | Mốc đầu sớm, mốc cuối phải chăm cả năm | Cao: không ai thấy cảnh cuối |
| Gọi tên | 5/5, một lượt | Là "lễ nhập môn" fan nào cũng nhớ | Cho sai 1: không còn hồi hộp |
| Đêm chốt vote: giờ / cần / tối đa | 90 giây / 50 / 70 vote (6 người) | Cần 4–5 người, được bỏ một người | Cần 70: trượt nhiều; 30: khỏi phải chạy |
| Mở cửa: món / giờ | 8 / 60 giây | Mỗi món khoảng 5 giây, dư một ít | 90: không thể lỡ; 45: người chậm luôn lỡ |
| Đổi card: số lần / số người | 3 / 6 | Câu đố giải được bằng cách đi một vòng nhìn bảng | Nhiều: rối; 1 lần: hết đố |
| Card bias mỗi album | 1/5, không bảo hiểm | Hồi hộp như thật | Tăng: khỏi cần đổi |
| Fansign: trúng theo 1 / 2 / 3 / 4 / 5 suất | 20 / 35 / 50 / 65 / 80% | "Đếm cut" như thật, không ai chắc 100% | 100%: mất hồi hộp; thấp: thấy phí tiền |
| Fansign: độ dài cuộc gọi | 60 giây | Ngắn đúng kiểu thật, đủ cho 3–4 hành động | 90: làm được hết, hết phải chọn |
| Fanchant: dài / nhịp | 70 giây / 40 | Một cao trào, khoảng 1,75 giây một nhịp | Dài: mỏi; dày: khó một ngón |
| Fanchant: sai số chuẩn / chấp nhận | ±150 / ±300 mili giây | Rộng tay vì độ trễ tai nghe | Hẹp: thua vì máy |
| Fanchant: sao | dưới 50% / 50–79% / từ 80% | Lần đầu thường 2 sao | Khó: không ai chơi lại |
| Slogan: cửa sổ giơ | 2 giây | Báo trước bằng đèn, lỡ là do lơ đãng | 0,5: oan; 5: không thể lỡ |

Số ở các thử thách mới chưa qua người thật; bản ô xám và các bản thử sau phải đo.

## Khuôn nội dung và luật viết

**Khuôn đề xuất (chờ tech-lead chốt, rồi mới viết hàng loạt):** `stage` gồm khu, người, việc chính, việc phụ, thử thách, đường lỡ, cảnh hài, cảnh cảm động. Mỗi việc là chuỗi bước `đi / nói / chạm / bê / mở điện thoại`, mỗi bước có đích, lời hai ngôn ngữ, tác động, nguồn tình huống. Bản đồ là file ô gạch riêng, lời không nằm trong bản đồ.

- Người chơi là **người trong cuộc**: không giải thích fandom cho cô ấy; chạm vào từ lạ thì mở sổ từ.
- Mỗi câu đủ Anh (chính tả Mỹ) và Hàn, chỉ khác lời. Không lựa chọn nào "sai" ngoài thử thách. Không câu nào trách người chơi.
- Mỗi stage, kể cả 6A và 6B, có ít nhất 1 cảnh cảm động và 1 cảnh hài. Đùa cùng fan, không đùa trên fan.
- Hành vi xấu (đầu cơ, bám đuổi, fan war) được xuất hiện, không bao giờ có thưởng.
- Giọng chỉ cho idol và cảnh chính, câu có giọng không chứa tên người chơi. Năm đầu vẫn giữ khoảng 290 câu (580 clip); fansign lấy khoảng 40 câu từ phần idol chung, writer chia lại.

## 10. Bỏ khỏi bản cũ, và ngưỡng chất lượng cần sửa

**Bỏ:** xếp lịch 3 ô mỗi tuần; sức và kiệt sức; cấu trúc 8 chương 40 tuần và màn "Tin mới", "Tổng kết tuần"; thanh đổi app làm giao diện chính; chương "chọn bias" riêng (nay ở stage 2); thanh mục tiêu fandom luôn đạt; 3 mục tiêu tự chọn mỗi chương (nay là việc phụ); khoảng 23 tranh cảnh chibi (thay bằng cảnh diễn ngay trong thế giới và khoảng 1–2 khung pixel lớn mỗi stage); hoàn tác khi đổi card; chuỗi mở đầu 45 giây chỉ có đọc và chọn.
**Giữ:** săn vé, fanchant, mở album, đổi card; lỡ là lỡ thật; đường ở nhà trọn vẹn; bias có cảnh và khoảng 20 câu riêng; nhóm 5 người; đời thường làm nền; điện thoại của cô ấy.

**Đề xuất sửa ngưỡng** (chưa sửa `quality-bar.md`, chờ bạn đồng ý):

| Dòng | Câu đề xuất | Vì sao |
|---|---|---|
| 1 | Một việc ≤ 5 phút; một thử thách ≤ 2 phút; một stage ≤ 25 phút; dừng ở đâu mở lại đứng đúng đó | Không còn "tuần" |
| 2 | ≤ 15 giây thấy idol; ≤ 45 giây tự đi được trong thế giới | Thứ phải vui sớm nay là điều khiển nhân vật |
| 4 | "Mỗi chương" thành "mỗi stage", bản đồ và tranh tải theo stage; mức MB giữ nguyên | Đơn vị mới |
| 5 | Đi lại và fanchant p5 ≥ 50 fps; màn khác ≥ 30 fps | Bản đồ trượt mà giật là thấy ngay |
| 6 | Thêm: người và đồ trong thế giới có vùng chạm ≥ 44 px; pixel phóng số nguyên | Ô gạch chỉ 32 px |
| 9 | "Tự lưu sau mỗi hành động" gồm cả chỗ đứng và bước việc | Dừng giữa chừng |
| 11 | "Mỗi chương" thành "mỗi stage" | Đơn vị mới |
| 14 | "Giải nghĩa ở lần đầu" thành "chạm vào từ thì mở sổ từ" | Người chơi là fan lâu năm |

## 11. Phạm vi bản ô xám

**Một stage: stage 3, Album và photocard**, vì thử thách cuối của nó chính là đi trong thế giới. (Săn vé đã thử ở đợt 01; ghép nó vào thế giới làm ở đợt sau.)

| Làm thật | Làm giả hoặc để sau |
|---|---|
| Ba khu: phòng, một đoạn phố, tiệm album | Không các stage khác; mở game là vào đầu stage 3, ví đủ một album |
| Chạm để đi, tự tìm đường, máy quay theo, hội thoại, túi đồ | Không tiếng Hàn, không giọng, không nhạc |
| Nhân vật pixel tạm đi bốn hướng; chủ tiệm, Tess, 6 người đổi card đi lại | Tranh tạm nhưng **có màu, ra hình người và đồ vật**, không phải khung xám |
| 4 việc chính, 1 việc phụ (xếp kệ), mở album, đổi card, màn STAGE CLEAR cả hai kết quả, phòng hiện đồ mới | Điện thoại chỉ có chat và một bài đổi card |
| Tự lưu chỗ đứng; đo fps và giờ chơi | Một người mẫu cho mọi NPC, đổi màu |

Bản thử dài khoảng 15 phút. **Câu phải trả lời:**
1. Đi bằng chạm trên iPhone có sướng không, có chạm nhầm không, chữ có vừa không?
2. Bạn có tự muốn chạm thử đồ và người ngoài việc được giao không?
3. Đổi card bằng cách đi tới từng người có vui hơn một bảng danh sách không?
4. Qua màn STAGE CLEAR, bạn có muốn chơi stage kế không?
5. Lỡ card có tiếc mà công bằng không?
6. Đây đã đúng là "một thế giới có nhân vật đi lại, clear từng stage" bạn muốn chưa?

**Đạt khi** cả sáu câu là "có", iPhone giữ p5 ≥ 50 fps lúc đi, và một người chơi mới xong stage mà không cần ai chỉ. Nên cho bạn xem ảnh mẫu khu phố và phòng trước khi dựng.
Ghi chú cho dev: save đổi hẳn, theo luật repo phải tăng phiên bản, có migration và test nạp save cũ của bản ô xám trước.
