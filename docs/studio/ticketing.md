# Săn vé: mô phỏng quy trình đặt vé thật

Thay luật săn vé cũ trong [gdd.md](gdd.md). Giữ nguyên: lỡ là lỡ thật, tiền chỉ trừ khi đặt xong, tỷ lệ đỗ đã chốt. App bán vé tên tạm **SeatPop**; thông báo của app bằng tiếng Hàn như fan thật thấy, bản tiếng Anh có dòng dịch nhỏ bên dưới (bản tiếng Hàn không có). Không dùng tên, giao diện hay địa điểm có thật. "Jo" là bạn fandom đi concert, "Tess" là bạn sưu tầm (tên tạm).

## a. Luồng đợt mở bán (tuần 5)

| Màn | Người chơi thấy | Thao tác | Lâu | Có thể sai | Lưu lại (chống làm lại) | Thong thả |
|---|---|---|---|---|---|---|
| 0. Ngồi vào bàn | "Ngồi xuống là đồng hồ chạy, như thật. Đừng tải lại trang." | 1 nút | Không giờ | Không | Mọi thứ ngẫu nhiên của buổi: độ lệch đồng hồ, độ đông, sơ đồ ghế, mã bảo mật, ghế của Jo | Chốt chế độ tại đây |
| 1. Chuẩn bị | 3 việc: 로그인, 결제수단, 서버시간; "티켓 오픈 20:00 (KST)" | Chạm từng dòng | 20 giây tới giờ mở | Bỏ sót một việc | Giờ mở bán (giờ thật), việc đã làm | 30 giây |
| 2. Bấm đặt (cùng màn 1) | Nút 예매하기, đồng hồ | Chạm đúng giây | Vài giây | Sớm: chưa mở, phải 새로고침. Muộn: số thứ tự lớn | Giờ bấm, số lần bấm sớm | Tải lại nhanh hơn, được trừ thêm 0,2 giây |
| 3. Hàng chờ | 나의 대기순서 đếm xuống, cảnh báo đừng tải lại | Không (nút 새로고침 là cái bẫy, có hỏi lại) | 3–8 giây | Tải lại: xuống cuối hàng. Số từ 10.000: hết vé | Số thứ tự, giờ vào phòng vé | Như thường |
| 4. Bảo mật | 4 chữ méo, bàn phím vẽ 9 chữ | Chạm 4 chữ theo thứ tự | Khoảng 4 giây, ghế đang bán | Sai: mã mới. Chậm: mất ghế | Mã, giờ qua ải | Chữ không méo, ghế bán chậm một nửa |
| 5. Khu và ghế | 3 khu kèm 잔여석, rồi sơ đồ 6×5 | Chạm khu, chạm ghế | 3–25 giây | 이미 선택된 좌석; khu hết ghế; 매진 | Thứ tự ghế bị lấy, khu đang xem, lúc chụp sơ đồ | Ghế bán chậm một nửa |
| 6. Thanh toán | Đồng hồ đếm lùi, cách thanh toán, 전체 동의, 결제하기 | 2 chạm (đã lưu) hoặc 3 chạm và chờ xác thực | Tối đa 15 giây | Hết giờ: mất ghế | Ghế đang giữ, hạn trả | 30 giây |
| 7. Kết quả | Đỗ hoặc lỡ, vì sao, lần sau thử gì | Tiếp tục | Không giờ | Không | Kết quả; trừ tiền lúc đặt xong | Như thường |

**Tổng thời gian:** thường 40–60 giây; chậm nhất ở chế độ thường, kể cả tab của Jo, khoảng 115 giây (ngưỡng 1: 2 phút). Chế độ thong thả chỉ vượt 2 phút nếu người chơi để máy đứng yên.

**Luật tải lại và thoát** (màn 1 và 2 là một: việc chưa làm vẫn làm được sau giờ mở, chỉ tốn giây)
- Trước khi bấm: vào lại thì giờ mở bán và độ lệch giữ nguyên; giờ đã qua thì bấm muộn.
- Từ màn 3 tới màn 5: tải lại, đóng trang, nút quay lại hay mở tab thứ hai đều **mất chỗ**: số mới tính như vừa bấm lúc đó (gần như chắc hết vé).
- Ở màn 6: vẫn giữ ghế, hạn trả không dừng. Đặt xong rồi thì không gì làm mất vé.
- Chỉ chuyển app, nghe điện thoại (trang không tải lại): giữ chỗ, nhưng giờ vẫn chạy và ghế vẫn bán.
- Chặn kéo xuống để tải lại (`overscroll-behavior`), để ngón tay lỡ kéo không mất chỗ.

**Chuẩn bị từ vòng tuần (không thêm việc mới)**

| Chuẩn bị | Cách có | Được gì (ghi đúng như vậy trên thẻ việc và tổng kết) |
|---|---|---|
| Tập săn vé (`practice`) | Một lần, 1 ô, -1 sức, ở tuần trước hoặc ngay tuần mở bán | Được trừ 0,5 giây thay vì 0,2 khi bấm; gõ mã thì ghế bán chậm hơn (tính 80% thời gian); đợt nửa đêm 새로고침 nhanh hơn |
| Thân Jo mức 6 | Nhắn bạn | Đợt mở bán: thêm máy thứ hai (một lần). Đợt nửa đêm: Jo canh hộ một khu. Ở chung phòng, đi lại 30 |

Đăng nhập, lưu cách thanh toán, mở đồng hồ server là chuẩn bị thật của fan nhưng nằm ngay trong màn 1, không tốn ô. Để bản đầy đủ: chọn sẵn khu muốn vào, suất mở bán sớm cho thành viên fanclub, sạc pin và mạng.

## b. Đồng hồ server và số thứ tự

- Đồng hồ điện thoại lệch đồng hồ server 1,0–3,0 giây, nhanh hay chậm chia đều, chốt lúc ngồi vào bàn.
- **Đã mở 서버시간:** giờ server tới phần mười giây, dòng "Điện thoại của bạn nhanh/chậm x giây", và 5 giây cuối có vòng tròn thu lại (đọc được khi tắt tiếng).
- **Chưa mở:** chỉ có đồng hồ điện thoại (tới giây) và dòng gợi ý "Đồng hồ điện thoại có thể lệch. Mở 서버시간 để biết". Tin theo máy chạy nhanh thì bấm sớm; theo máy chạy chậm thì bấm muộn đúng bằng độ lệch.
- **Bấm sớm** (dù 0,1 giây): hiện 예매 오픈 전입니다. Phải chạm 새로고침 (nút nằm giữa màn, khác chỗ 예매하기), chờ tải 0,8 giây, rồi bấm lại. Bấm sớm bao nhiêu lần cũng được, mỗi lần mất chừng ấy.
- **Chưa đăng nhập:** bấm xong hiện nút 로그인, tải 1 giây; số thứ tự tính từ lúc đăng nhập xong.

**Số thứ tự** = (300 + 4000 × max(0, d − trừ)) × ngẫu nhiên 0,8–1,2. `d` là số giây bấm sau giờ mở; `trừ` là 0,2 (đã tập: 0,5; thong thả cộng thêm 0,2).

**Còn lại bao nhiêu khi tới lượt** = q = 1 − (số − 800) / 9200, kẹp trong 0–1. Ghế mỗi khu lúc vào = làm tròn(ghế gốc × q).

| d (chưa tập) | Số (khoảng) | q | Ghế A / B / C lúc vào |
|---|---|---|---|
| 0,3 giây | 700 | 100% | 8 / 6 / 4 |
| 1,0 giây | 3.500 | 71% | 6 / 4 / 3 |
| 2,0 giây | 7.500 | 27% | 2 / 2 / 1 |
| từ 2,6 giây | 10.000 trở lên | 0 | hết vé trước lượt |

Thời gian chờ trên màn = 3 + số/2000 giây, tối đa 8. Số đếm dần về 0; giờ vào phòng vé tính sẵn lúc bấm, nên rời mắt đi ghế vẫn bán từ giờ đó.

## c. Bảo mật, khu, ghế, thanh toán

**Ký tự bảo mật:** 4 chữ khác nhau lấy từ A B C D E F G H J K L M N P R S T U V X Y. Bàn phím 3×3 gồm 4 chữ đúng và 5 chữ nhiễu, mỗi ô ≥ 56 px, có ⌫. Đủ 4 chữ thì tự gửi.

**Khu** (hạng cũ `near` là khu A, `normal` là khu B và C):

| Khu | Hạng, giá | Ghế gốc | Bán mỗi giây | Tính cách |
|---|---|---|---|---|
| A구역 (sàn, sát sân khấu) | near, 180 | 8 | 1,3 | Nhiều ghế nhất, hết nhanh nhất |
| B구역 (tầng 2, giữa) | normal, 120 | 6 | 0,9 | Lựa chọn thường |
| C구역 (tầng 2, bên) | normal, 120 | 4 | 0,55 | Ít ghế, ít người giành |

- Khu không đủ tiền (vé cộng đi lại) thì mờ, ghi thiếu tiền. Tiền chỉ trừ khi đặt xong.
- **Độ đông** của buổi: hệ số 0,3–1,7 nhân vào tốc độ bán của cả ba khu, chốt lúc ngồi vào bàn. Ghế bắt đầu bán từ giờ vào phòng vé, kể cả khi đang gõ mã.
- **Sơ đồ là ảnh chụp**, như thật: chỉ đổi khi chạm khu, chạm 새로고침 (tải 0,6 giây) hoặc sau khi dính ghế đã chọn. Ghế trống là chấm tròn có viền, ghế mất là dấu × (khác cả màu lẫn hình). Sân khấu ở trên.
- **이미 선택된 좌석입니다:** chạm một chấm mà người khác đã lấy sau lúc chụp. Không đổ xúc xắc lúc chạm: thứ tự bị lấy đã chốt sẵn. Ghế càng ít, sơ đồ càng cũ thì càng dễ dính (khoảng 1 lần mỗi 2–3 buổi).
- **Đọc ghế rủi ro:** người khác lấy hàng sát sân khấu trước (khóa thứ tự = số hàng + ngẫu nhiên 0–2). Chọn hàng sau an toàn hơn, đổi lại ngồi xa hơn trong cùng khu. Lần đầu dính, hiện một dòng gợi ý này.
- Khu trên ảnh chụp hết ghế: 잔여석이 없습니다, về danh sách khu. Mọi khu mua được thật sự hết: 매진, kết thúc ngay, không bắt đi tìm.

**Thanh toán:** ghế đã giữ, không ai giành; chỉ còn đồng hồ.
- Đã lưu thẻ ở màn 1: chạm 전체 동의, chạm 결제하기, xong.
- Chưa lưu: chọn 신용카드 hoặc 무통장입금, rồi 전체 동의, 결제하기, chờ 카드 인증 4 giây (tính vào 15 giây). Chọn 무통장입금 thì app báo chỉ nhận ngân hàng Hàn (fan quốc tế không có), phải chọn lại.
- Ở màn 1, lưu 무통장입금 cũng được; tới đây mới biết như trên.

## d. Đợt nửa đêm: 취켓팅 (tuần 6)

Đơn chưa thanh toán bị hủy lúc 2:00 sáng (KST), ghế quay lại lẻ tẻ. Không đếm ngược, không hàng chờ: chỉ có canh.

- Ngồi vào bàn, gõ mã một lần, rồi có **40 giây** (tính cả lúc gõ). Đăng nhập coi như xong; cách thanh toán đã lưu ở tuần 5 vẫn còn.
- Màn hình: 3 tab khu và một sơ đồ. **Không hiện số ghế trên tab**: mỗi lúc chỉ nhìn được một khu.
- **3 ghế** hiện ra trong đêm, rải đều, mỗi ghế rơi vào khu A 20%, B 40%, C 40%, sống 1–2 giây rồi có người lấy.
- Chạm tab hoặc 새로고침 để chụp lại khu đang xem; giữa hai lần phải chờ 1,5 giây (đã tập: 1,0) kèm 잠시 후 다시 시도해 주세요. Thấy chấm thì chạm; còn thì sang thanh toán, mất rồi thì 이미 선택된 좌석입니다.
- **Jo (thân từ 6):** canh một khu thường bạn không xem. Ghế hiện ở đó 0,6 giây thì có băng "Jo: C구역!! 떴다!"; chạm băng là sang khu đó và chụp mới ngay.
- Hết 40 giây: 매진, lỡ tới tour năm sau. Tải lại: gõ mã lại, giờ và ghế vẫn chạy theo lịch cũ.
- Cảm giác khác hẳn đợt đầu: yên, tối, chờ, rồi giật mình. Thong thả: 80 giây, ghế sống 2–4 giây.

## e. Thiếu tiền và tab của Jo

**Không đủ tiền cho khu rẻ nhất** (120 + đi lại): màn 0 đổi thành "Bấm hộ Tess". Cùng luật, chỉ khu B và C, thẻ của Tess đã lưu sẵn, người chơi không mất xu, không có vé cho mình. Chỉ thắng hộ một lần. Tuần 6 vẫn săn cho mình nếu đủ tiền; đã đỗ hộ mà vẫn thiếu tiền thì không có đợt nửa đêm (như luật đang có). Đủ tiền thường mà không đủ sàn: khu A mờ.

**Tab của Jo (đợt mở bán, thân từ 6):** khi máy của bạn hết đường (hết vé trước lượt, mọi khu hết, hết giờ trả, hoặc đã tải lại), Jo nhắn "dùng tab của tớ". Chạm một nút là vào thẳng màn chọn khu, không phải gõ mã. Tab đó còn A 3, B 2, C 2 ghế, đã bán được 0,6 giây khi bạn vào, cùng độ đông. Đồng hồ của tab chỉ chạy khi bạn chạm nút, đọc tin không bị phạt. Một lần; tải lại trên tab Jo là hết.

## f. Giải thích kết quả

Câu đầu nói chuyện gì xảy ra, câu sau là **một** việc làm khác đi. Số liệu lấy từ engine. Không câu nào trách người chơi. Nguyên văn do writer chốt; dưới đây là ý.

| Lỡ vì | Một dòng sự thật | Lần sau thử |
|---|---|---|
| Theo đồng hồ máy chạy chậm | "Máy bạn chậm x giây. Bạn bấm sau giờ mở y giây, xếp số N." | Mở 서버시간 trước giờ mở |
| Bấm sớm rồi tải lại | "Bạn bấm sớm x giây, tải lại mất y giây, xếp số N." | Chờ đồng hồ server chạm 20:00:00 |
| Chưa đăng nhập | "Đăng nhập mất x giây sau giờ mở." | Đăng nhập trước |
| Bấm muộn | "Bạn bấm sau giờ mở x giây, xếp số N. Vé hết ở khoảng 10.000." | Đặt ngón cái sẵn, bấm khi vòng khép (chưa tập thì thêm: tập trước được trừ 0,5 giây) |
| Tải lại trong hàng hoặc phòng vé | "Trang tải lại nên bạn xuống cuối hàng." | Ở yên trên trang |
| Hết ghế khi đang gõ mã | "Qua ải mất x giây, ghế hết trước đó." | Đọc đủ 4 chữ rồi chạm |
| Hết ghế ở sơ đồ | "Vào có n ghế, tới ghế đầu tiên sau x giây, dính ghế đã chọn k lần." | Chọn hàng sau, đổi khu sớm |
| Hết giờ thanh toán | "Chưa trả xong trong 15 giây." | Lưu thẻ trước giờ mở |
| Đêm: ghế ở khu khác | "Đêm nay 3 ghế quay lại, k ghế ở khu bạn không xem." | Tour sau: có người canh cùng |
| Đêm: thấy mà chậm | "Bạn chạm sau khi ghế đi x giây." | Tour sau: chạm ngay, xem giá sau |
| Nút giả trượt (bản thử) | "Bạn dùng nút giả trượt." | Không |

Thêm vào khi đúng là vậy: "Đêm nay đông hơn thường lệ" (độ đông trên 1,25) hoặc "vắng hơn" (dưới 0,75); "Tab của Jo đã dùng". Màn đỗ: khu, hàng, số thứ tự, số xu đã trả.

## g. Chuỗi trong app và từ vựng

Dấu **(?)**: chưa chắc là cách viết tự nhiên, xin chủ game xem.

| Tiếng Hàn | Dòng dịch (EN) | Xuất hiện ở |
|---|---|---|
| 티켓 오픈 | Tickets open | Đầu màn chuẩn bị |
| 로그인 / 로그인 완료 | Log in / Logged in | Chuẩn bị, sau khi bấm |
| 결제수단 | Payment method | Chuẩn bị, thanh toán |
| 신용카드 / 무통장입금 | Credit card / Bank transfer | Chọn cách trả |
| 국내 은행 계좌로만 입금할 수 있습니다. (?) | Korean bank accounts only. | Sau khi chọn chuyển khoản |
| 서버시간 | Server time | Chuẩn bị, đồng hồ |
| 예매하기 | Book now | Nút chính |
| 예매 오픈 전입니다. (?) | Booking is not open yet. | Bấm sớm |
| 새로고침 | Refresh | Bấm sớm, hàng chờ, sơ đồ |
| 접속 대기 중입니다. / 나의 대기순서 | You are waiting to get in. / Your place in line | Hàng chờ |
| 잠시만 기다려 주세요. | Please wait. | Hàng chờ, tải |
| 새로고침하면 대기순서가 초기화됩니다. (?) | Refreshing sends you to the back. | Hàng chờ |
| 새로고침하시겠습니까? | Refresh the page? | Hỏi lại trong hàng chờ |
| 확인 / 취소 | OK / Cancel | Mọi hộp thoại |
| 보안문자를 입력해 주세요. | Type the security characters. | Bảo mật |
| 입력한 문자가 일치하지 않습니다. | The characters do not match. | Gõ sai |
| 구역 선택 / 좌석 선택 | Choose a section / seat | Khu, ghế |
| A구역, B구역, C구역 / 잔여석 N석 | Section A, B, C / N seats left | Danh sách khu |
| 무대 | Stage | Sơ đồ |
| 이미 선택된 좌석입니다. | This seat is already taken. | Sơ đồ |
| 잔여석이 없습니다. | No seats left here. | Sơ đồ |
| 매진 | Sold out | Hết vé |
| 잠시 후 다시 시도해 주세요. | Try again in a moment. | Đêm, 새로고침 quá nhanh |
| 결제 남은 시간 (?) | Time left to pay | Thanh toán |
| 전체 동의 / 결제하기 | Agree to all / Pay | Thanh toán |
| 카드 인증 중입니다. (?) | Verifying your card. | Thẻ chưa lưu |
| 결제 시간이 초과되었습니다. | Payment time ran out. | Hết giờ trả |
| 예매가 완료되었습니다. | Booking complete. | Đỗ |

**Từ thêm vào sổ** (cạnh 피켓팅 đã có trong `writing.md`)

| Từ | English | 한국어 |
|---|---|---|
| 티켓팅 | booking tickets the moment sales open | 판매가 열리는 순간 표를 예매하는 일 |
| 서버시간 | the booking site's own clock | 예매 사이트 서버의 시각 |
| 광클 | clicking like mad | 미친 듯이 빠르게 누르기 |
| 대기순번 | your number in the waiting line | 접속을 기다리는 순서 |
| 이선좌 | "already-taken seat" message, shortened | "이미 선택된 좌석입니다"의 줄임말 |
| 포도알 | seat dots on the map, "grapes" | 좌석표에서 남은 자리를 나타내는 동그라미 |
| 취소표 | tickets that come back after cancellation | 취소되어 다시 나온 표 |
| 취켓팅 | hunting cancelled tickets, often late at night | 취소표를 노리는 티켓팅 |
| 새고 (?) | short for refresh | "새로고침"의 줄임말 |
| 용병 | a friend who joins your ticketing to help | 티켓팅을 대신 도와주는 사람 |

## h. Cân bằng

Cả bảng nằm trong `balance.ts`. Giờ tính bằng giây trừ khi ghi khác.

| Hằng số | Giá trị | Vì sao | Đổi thì hỏng gì |
|---|---|---|---|
| Chờ tới giờ mở (thong thả) | 20 (30) | Đủ đọc 3 dòng tiếng Hàn lần đầu | Ngắn: không kịp chuẩn bị; dài: sốt ruột |
| Độ lệch đồng hồ máy | 1,0–3,0 | Đủ lớn để thấy hậu quả, chưa chắc mất vé | Dưới 0,5: đồng hồ server vô nghĩa; trên 3: theo máy là chắc trượt |
| Tải lại khi bấm sớm (thong thả) | 0,8 (0,5) | Bấm sớm có giá thấy được | Dài: một lần sớm là mất; 0: bấm liên tục là thắng |
| Đăng nhập muộn | 1,0 | Quên đăng nhập bị số xa hơn, còn cơ hội | Dài: thành án phạt |
| Được trừ khi bấm (đã tập; thong thả cộng) | 0,2 (0,5; +0,2) | Tay người trễ tự nhiên; tập thì đỡ hơn | 0: máy chậm luôn thua; cao: giờ server thành thừa |
| Số thứ tự: nền / mỗi giây / xê dịch | 300 / 4000 / ±20% | Số nghìn như thật; mạng có hên xui | Xê dịch lớn: bấm giỏi vô ích |
| Số còn đủ ghế / số hết vé | 800 / 10.000 | Bấm trong 0,4 giây còn đủ; trễ quá 2,6 giây là hết | Ngưỡng hết thấp: trượt nhiều ở hàng chờ |
| Chờ trên màn | 3 + số/2000, tối đa 8 | Đủ hồi hộp, không lê thê | Dài: vỡ ngưỡng 1 |
| Độ dài mã / bàn phím | 4 / 9 chữ | Khoảng 4 giây một ngón | 6 chữ: quá chậm, mất ghế vì mã |
| Đã tập: phần thời gian gõ mã tính vào bán ghế | 80% | Tập trước đáng một ô | 100%: tập gần vô ích; thấp: gõ mã hết hồi hộp |
| Ghế gốc A / B / C (lưới 30) | 8 / 6 / 4 | Đủ thấy sơ đồ thưa dần | Nhiều: chắc đỗ; ít: may rủi |
| Bán mỗi giây A / B / C | 1,3 / 0,9 / 0,55 | A khó nhất, C chậm nhất | Cao: người chậm không bao giờ đỗ; thấp: không còn 이선좌 |
| Độ đông | 0,3–1,7 | Đêm vắng đêm đông; giảm chênh giữa tay nhanh và chậm | Hẹp: chỉ tay nhanh thắng; rộng: thuần hên xui |
| Độ nhiễu thứ tự hàng | 0–2 hàng | Chọn hàng sau có lợi mà không chắc | 0: hàng cuối luôn an toàn; lớn: hết gì để đọc |
| Chụp lại sơ đồ | 0,6 | 새로고침 có giá | 0: bấm liên tục, không còn 이선좌 |
| Hạn thanh toán (thong thả) | 15 (30) | Đủ thoải mái nếu đã lưu thẻ, gấp nếu chưa | Ngắn: trượt sau khi đã giành được, rất bực |
| Xác thực thẻ chưa lưu | 4 | Lưu thẻ trước có ích thật | Dài: chưa lưu là mất |
| Tab của Jo: ghế A / B / C, đã bán trước | 3 / 2 / 2; 0,6 | Thân bạn đáng khoảng +15 điểm | Nhiều: hết lỡ vé; ít: tab vô ích |
| Đêm: cửa sổ (thong thả) | 40 (80) | Một lượt canh đủ căng | Dài: chán; ngắn: chưa kịp hiểu |
| Đêm: số ghế / ghế sống (thong thả) | 3 / 1–2 (2–4) | Cơ hội thật nhưng mỏng | Thêm một ghế: tỷ lệ cứu lên khoảng 45–60% |
| Đêm: ghế rơi khu A / B / C | 20 / 40 / 40% | Vé sàn hiếm khi nhả | A cao: người ít tiền hết cơ hội |
| Đêm: nghỉ giữa hai lần chụp | 1,5 (đã tập 1,0) | Phải chọn lúc bấm | 0: bấm liên tục là thấy hết |
| Đêm: Jo báo sau | 0,6 | Đủ kịp nếu phản ứng ngay | Dài: Jo vô ích |
| Thong thả: tốc độ bán; lịch và tuổi ghế đêm; Jo bán trước | ×0,5; ×2; ×2 | Người chậm gấp đôi được cơ hội bằng người thường | Ít hơn: người chậm gần như không đỗ |

**Tỷ lệ đỗ mô phỏng** (nháp, ít nhất 20.000 lượt; bot trong repo phải ra lại, lệch tối đa 8 điểm). Đây là tỷ lệ với người bấm giả định, chưa phải người thật.

| Người chơi | Đợt đầu | Sau đợt đêm | Đích |
|---|---|---|---|
| Không chuẩn bị | 38% | 61% | 40 / 60 |
| Chỉ tập | 47% | 69% | |
| Chỉ có Jo | 54% | 74% | |
| Tập và có Jo | 59% | 79% | 60 / 80 |

- Chỉ nhắm khu A, không chuẩn bị tới đủ chuẩn bị: 31–45% ở đợt đầu.
- Biết chọn hàng sau nhất: thêm 3–5 điểm.
- **Nhạy với tốc độ tay:** chậm hơn mô hình 25% thì còn khoảng 26% (không chuẩn bị) và 44% (đủ chuẩn bị); chậm 50% thì 19% và 34%. Phải đo người thật trước khi tin các số trên.
- Thong thả: người chậm gấp đôi ra gần bằng đích (38 / 64 và 59 / 82); người nhanh bật lên thì khoảng 83–96% ở đợt đầu.

**Nút chỉnh, theo thứ tự ưu tiên:** 1) tốc độ bán; 2) ghế gốc; 3) số hết vé; 4) riêng cho chuẩn bị: ghế tab Jo, 80% của tập, mức trừ khi bấm; 5) riêng cho đợt đêm: số ghế, ghế sống. Không chỉnh bằng độ dài mã hay hạn thanh toán.

**Giả định người chơi cho bot** (`LN(m, s)` = m × e^(s×Z), Z chuẩn tắc; giờ tính bằng giây)
- "Không chuẩn bị" vẫn làm đủ 3 việc ở màn 1; chuẩn bị chỉ là `practice` và Jo.
- Bấm: 85% chú ý, d ~ Chuẩn(+0,25; 0,25); 15% lơ đãng, d đều 0,8–3,0. Bấm sớm: thêm LN(0,5; 0,3) + tải lại + LN(0,3; 0,3), lặp tới khi d ≥ 0.
- Gõ mã LN(3,5; 0,3), 8% sai thêm LN(3,0; 0,3). Chọn khu LN(1,2; 0,35), các lần sau LN(0,8; 0,3); lấy khu B hoặc C còn nhiều ghế nhất.
- Chạm ghế LN(1,2; 0,35), sau đó LN(0,8; 0,35), thêm 0,5 khi dính; chạm ngẫu nhiên đều trên các chấm đang thấy, không tự 새로고침 (báo cáo thêm chính sách "hàng sau nhất"). Thanh toán LN(2,5; 0,4).
- Đợt đêm: canh B hoặc C, chụp mỗi max(nghỉ, LN(1,2; 0,25)), thấy thì chạm sau LN(0,9; 0,35). Ghế thứ i (0–2) hiện lúc 3 + i×34/3 + đều(0; 0,7×34/3). Không có Jo: 8 giây đổi khu một lần (mất 0,6). Có Jo: đổi sau tin báo LN(0,6; 0,3).

## i. Trong bản thử

| Làm thật | Làm giả hoặc để sau |
|---|---|
| Màn 0–7 đủ đường; đồng hồ lệch, bấm sớm, số thứ tự | "Người khác" chỉ là tốc độ bán; không mô phỏng hàng người |
| Luật tải lại; ảnh chụp sơ đồ và 이선좌; hai cách trả | Chữ méo chỉ xoay nghiêng; thời gian tải là chờ cố định |
| Đợt đêm, tab Jo, Jo canh đêm, bấm hộ Tess | Sơ đồ là lưới chấm xám; một sơ đồ cho mọi địa điểm |
| Giải thích kết quả; chuỗi Hàn kèm dịch; chế độ thong thả; nút giả trượt | Không giọng, không nhạc; vẫn một tiếng bíp đếm ngược |
| Ghi lại giây gõ mã và giây chạm ghế đầu tiên để so với bot | Nhiều đêm diễn, mở bán sớm, xác minh khi vào cổng |

Ghi chú cho dev: trạng thái săn vé trong save đổi hẳn, nên theo luật của repo phải tăng phiên bản save, có migration và test nạp save cũ (đang có `v1-rush.json`). Save cũ đang dở buổi săn vé thì đưa về màn 0.
