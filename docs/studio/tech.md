# Tech: game đu idol (chưa có tên)

Viết lại ngày 22/12/2026 cho thiết kế mới (thế giới pixel đi lại được, clear từng stage). **Chờ chủ game duyệt.** Dựa trên [brief](brief.md), [ngưỡng chất lượng](quality-bar.md), [thiết kế](gdd.md), [hình](art.md), [săn vé](ticketing.md), [audio](audio.md). Chủ game chỉ cần đọc mục **Chủ game chọn**; phần còn lại cho agent.

## Chủ game chọn

Trả lời một dòng, ví dụ "1A 2A 3A".

**1. Chữ trong game.** Font pixel đã thử là Galmuri11: đủ 11.172 chữ Hàn, giấy phép mở OFL 1.1 (được cắt nhỏ và tự host, phải ghi `CREDITS.md`).

| Phương án | Được | Mất |
|---|---|---|
| **A (đề xuất)** Font pixel cho tên stage, dòng nhiệm vụ, tên người, bong bóng ngắn; font của máy cho hộp thoại và app trong điện thoại | Ra chất pixel mà câu dài vẫn dễ đọc | Hai kiểu chữ trong một màn |
| B Font pixel ở mọi nơi | Đồng nhất nhất | Chữ rộng hơn: câu 84 ký tự Anh đã đầy 3 dòng ở máy 390 px, nên máy 320 px sẽ tràn |
| C Font của máy ở mọi nơi | Không tải thêm gì | Tên stage và HUD lệch chất với hình |

**2. Bản thử cũ ("game trong điện thoại").** Code xếp lịch tuần và truyện 7 tuần không dùng nữa.

| Phương án | Là gì |
|---|---|
| **A (đề xuất)** Xóa khỏi code, giữ một mốc trong lịch sử git | Gọn; cần thì lấy lại nguyên vẹn. Săn vé, chat, timeline **không** bị xóa |
| B Giữ file ở thư mục riêng, không chạy | Không mất gì, nhưng agent sau dễ đọc nhầm luật cũ |

**3. Thử sớm trên iPhone.** Studio không có iPhone; đây là rủi ro lớn nhất.

| Phương án | Là gì |
|---|---|
| **A (đề xuất)** Một trang thử nhỏ `walk.html` (đi trong phố, chưa có việc) trước khi dựng cả stage | Bạn bấm phát hành, mở link, đi vài phút rồi đọc số fps. Bản thử cũ vẫn ở link cũ |
| B Như A nhưng chạy từ máy Windows qua cùng Wi-Fi | Không cần phát hành |
| C Đợi bản thử đủ stage 3 | Bớt một lần thử; nếu đi giật hay chạm khó thì phải sửa nhiều hơn |

Đã chốt từ trước, giữ nguyên: repo công khai và GitHub Pages; cài lên màn hình chính cộng bản sao save, không hứa offline; phát hành bằng nút "Run workflow".

## Quyết định

**Stack:** giữ Vite 8, React 19, TypeScript strict, zustand, vitest, Playwright, iOS 16.4 trở lên. **Thế giới vẽ bằng Canvas 2D tự viết**; mọi chữ và nút vẫn là DOM. Luật đi lại (đường đi, NPC, va chạm) là TypeScript thuần, không nằm trong phần vẽ.

**Số đo thật** (22/12/2026): cùng một cảnh gồm nền phố 576×640, người đi bằng cùng một bộ luật, camera theo người, chạm để đi, tranh lấy từ `art/concept`. Dung lượng là JS gzip tăng thêm so với chỉ có luật. Thời gian là CPU mỗi khung (trung vị), Chromium 390×844 ở 3x, CPU chậm 4 lần.

| Phương án | Thêm (gzip) | 30 / 150 / 500 người | Có sẵn | Phải tự viết | Rủi ro trên iPhone |
|---|---|---|---|---|---|
| **Canvas 2D tự viết** | **+0,6 KB** (bản thử; bản thật ước 5–8 KB) | **0,8 / 1,2 / 2,5 ms** | Không gì | Vẽ, camera, vòng lặp, chuyển cảnh, hiệu ứng nhỏ | Vẽ phóng to cả màn 1170×2532: phải đo (S1). Không có chuyện mất ngữ cảnh WebGL |
| PixiJS 8.24 | +176 KB, trình duyệt tải thật 145 KB | 2,3 / 2,5 / 6,0 ms | Vẽ bằng GPU, atlas, hiệu ứng sáng | Vẫn phải viết camera, chạm, NPC, đường đi | Có thể mất ngữ cảnh WebGL khi app nằm nền lâu |
| Phaser 3.90 | +308 KB | 1,4 / 2,0 / 3,5 ms | Scene, camera, input, tilemap, tween | NPC, đường đi, luật; và phần nối với React, tỉ lệ pixel, tạm dừng | Như Pixi; có hệ input và âm thanh riêng phải tắt |
| Phaser 4.3 | +399 KB | 1,8 / 2,4 / 4,2 ms | Như trên, bộ vẽ mới | Như trên | Như trên; kinh nghiệm của studio là bản 3 |
| LittleJS 1.31 | +27 KB | chưa đo | Vẽ, input nhỏ gọn | Gần như Canvas | Tự nắm vòng lặp và cả trang, khó ghép với React |
| Excalibur 1.0 | +139 KB | chưa đo | Tương tự Phaser | Như Phaser | Không thấy lợi gì hơn Phaser cho game này |

Chỗ số đo **chưa** nói được: máy đo không có GPU nên fps ở đây không so được với iPhone, và thời gian CPU không gồm phần GPU. Không cài được WebKit (mạng chặn). Vì vậy Canvas 2D là kết luận **có điều kiện**, S1 phải xác nhận.

**Vì sao Canvas 2D:**
- Repo cần test mọi thứ không cần canvas, nên đi lại, NPC, đường đi, va chạm phải viết ngoài engine dù chọn gì. Khi đó Phaser chỉ còn việc "vẽ ảnh theo thứ tự", đổi lấy 308 KB và một hệ scene, input, âm thanh thứ hai phải dàn xếp với React.
- Bản đồ là ảnh nướng sẵn từ script, không cần tilemap. Mỗi khung chỉ vẽ một nền và vài chục nhân vật.
- 308 KB vẫn lọt ngưỡng 3 MB: dung lượng là lý do phụ, **bớt chỗ hỏng** là lý do chính.
- Giá phải trả: studio đã quen Phaser, còn phần vẽ này do mình tự chịu. Chặn rủi ro: chỉ thư mục `src/render/` được đụng canvas. S1 trượt, hoặc cảnh concert cần nhiều ánh sáng, thì thay riêng thư mục đó bằng PixiJS (thêm khoảng 145 KB); luật, save, UI, nội dung không đổi.

Cũng loại, không đo: vẽ thế giới bằng DOM (xếp lớp và camera cho khu đông người khó mượt); Godot, Unity (riêng phần máy đã ngốn phần lớn 3 MB).

## Kiến trúc

| Lớp | Thư mục | Việc | Giới hạn |
|---|---|---|---|
| Luật | `src/engine/` | Stage, nhiệm vụ, hội thoại, túi, tiền, thân, thử thách, săn vé. `step(save, action, content)` trả save mới, hoặc **đúng object cũ** nếu không hợp lệ | Không DOM, không `Date`, không `Math.random` |
| Đi lại | `src/world/` | Bản đồ, va chạm, tìm đường, NPC, chạm trúng ai. `tick(ms)` theo bước cố định 1/60 giây | Không canvas, không React |
| Vẽ | `src/render/` | Canvas, camera, atlas, vòng `requestAnimationFrame` | Đọc `world`, không đổi luật |
| Giao diện | `src/ui/`, `src/phone/`, `src/minigames/` | React DOM: HUD, hộp thoại, túi, mở album, STAGE CLEAR, điện thoại | Chỉ qua `useGame`, `dispatch` |

**Một vòng:** save đổi → `worldView(save, content)` cho biết khu này có ai, đứng hay đi lối nào, đồ nào hiện, cái nào chạm được, chỗ nào có dấu "!" → `world` cho họ đi → người chơi chạm Tess → nhân vật tự đi tới → `dispatch({type: 'use', target: 'tess'})` → engine mở cảnh → React hiện hộp thoại.
- Vị trí từng khung nằm trong `world`, **không** vào zustand, nên React không render lại lúc đi. Chỉ khi dừng, đổi khu, hoặc mỗi 2 giây mới gửi `world/at` để lưu.
- Vị trí NPC không lưu; vào khu là dựng lại từ save. Bước đi ngẫu nhiên của khách qua đường dùng `rng` có hạt giống riêng.

| Trạng thái | Khi nào | Thế giới |
|---|---|---|
| `run` | Đang đi | Chạy, nhận chạm |
| `talk` | Hộp thoại | Người khác vẫn đi, người đang nói đứng yên, không nhận chạm; camera dịch để mặt họ nằm trên hộp thoại |
| `stop` | Điện thoại, menu, album, STAGE CLEAR, tab ẩn, máy xoay ngang | Dừng cả vòng lặp, giữ khung cuối làm nền |

- **Săn vé** chạy trong lớp điện thoại ở trạng thái `stop`: `rushView` và mọi luật giữ nguyên. Tải lại trang khi đang trong hàng chờ thì vào thẳng app vé như hiện nay.
- **Đóng một lớp:** bỏ qua chạm trong 250 mili giây (dùng lại `ui/guard.ts`), để cú chạm cuối của hộp thoại không thành lệnh đi.

**Màn hình**
- Phóng số nguyên theo **điểm ảnh máy**: lấy số nguyên cho bề ngang thấy được (rộng khung × dpr / zoom) gần **256 điểm tranh (16 ô)** nhất, trong khoảng 11 đến 17 ô (`src/render/camera.ts`). Máy 320 px ở 2x ra 3 (13,3 ô), 375 px ở 2x ra 3 (15,6 ô), 375 px ở 3x ra 5 (14,1 ô), 390 px ở 3x ra 5 (14,6 ô), 430 px ở 3x ra 5 (16,1 ô), PC 1x ra 2 trong khung 390 px (12,2 ô). Chữ giữ nguyên cỡ CSS, không thu theo thế giới. Người chơi tự phóng to, thu nhỏ: chụm hoặc mở hai ngón tay trên phố; PC dùng phím `+`/`=`, `-` và con lăn chuột. Không có nút trên màn hình. Mỗi nấc là một số phóng nguyên, từ khoảng 8 tới khoảng 28 ô ngang (320 px ở 2x chỉ tới 20 ô, PC tới 24 ô). Mức đã chọn lưu theo số ô ngang ở khóa `fangame.walk.zoom`; `?view=` chỉ đổi cho lần mở đó và không ghi đè. So tầm nhìn khác bằng `?view=` (số điểm tranh ngang, ví dụ `?view=128` là 8 ô như bản đầu).
- Canvas có kích thước đúng điểm ảnh máy, tắt làm mịn; camera và nhân vật làm tròn theo điểm ảnh máy nên cuộn mượt mà ô không méo. Khung PC phải đặt ở tọa độ nguyên (Windows phóng 125% hay 150% dễ làm nhòe).
- Khu nhỏ hơn màn thì đặt giữa, tô màu tường. Camera chừa chỗ cho HUD trên, nút dưới và safe-area.
- Canvas phủ hết khung, kể cả dưới tai thỏ; chỉ HUD và nút tránh `env(safe-area-inset-*)`. `touch-action: none` trên canvas; cao theo `100dvh`.
- PC: khung 390×844 như hiện có. WASD hoặc mũi tên đi theo ô, E hoặc Space là `use` với thứ đứng cạnh, ra cùng lệnh như chạm.

## Bản đồ và đi lại

**Định dạng: JSON riêng, có hàng ký tự, do agent viết tay.** Loại Tiled: không có người vẽ màn, file của nó khó đọc trong diff và lặp lại dữ liệu mà script tranh đã có. Loại bản đồ viết trong TypeScript: script Python không đọc được. Python và game đọc **cùng một file**, nên tranh và va chạm không lệch nhau.

```json
{ "id": "town.shop", "rows": ["##########", "#........#", "#..cccc..#"],
  "legend": { "#": "wall", ".": "floor", "c": "counter" },
  "props": [{ "id": "shelf.new", "at": [2, 4], "art": "shelf_new", "solid": [2, 1], "when": { "stage": ">=3" } }],
  "spots": { "door": [5, 12], "counter": [5, 4], "tess": [7, 8] },
  "exits": [{ "at": [5, 13], "to": "town.street", "spot": "shop-door" }],
  "routes": { "browse": [{ "spot": "shelf-a", "waitS": 4 }, { "spot": "shelf-b", "waitS": 3 }] } }
```

- **Va chạm:** theo ô, từ `legend` cộng phần `solid` của đồ đang hiện. Nhân vật chiếm một ô ở chân.
- **Chạm:** vùng chạm của người và đồ nới tới ≥ 44 px; trùng nhau thì lấy tâm gần ngón tay nhất; không trúng ai thì là lệnh đi. Chạm vào tường thì đi tới ô trống gần nhất tới được.
- **Tìm đường:** A* bốn hướng, tự viết khoảng 60 dòng, phạt mỗi lần rẽ để không đi hình bậc thang.
- **Người đang đi không bao giờ chặn cứng người chơi:** NPC đứng yên là ô "đắt" để đi vòng; gặp người đang đi thì chờ tối đa 0,3 giây, NPC nhường, hết giờ thì đi xuyên qua. Người đang được chạm tới thì đứng lại chờ.
- **Lịch NPC** theo tiến độ, không theo đồng hồ: file stage ghi ai ở khu nào, đứng `spot` hay đi `route`, theo `when`. Khách qua đường chỉ là số lượng và lối đi.
- **Đổi khu:** ô `exit` gửi `world/exit`; engine đổi khu, mờ dần 200 mili giây. Ảnh mọi khu của stage đã tải sẵn nên không chờ. Mở bản đồ để tới thẳng nơi đã đến cũng dùng lệnh này.
- **Khu phố đổi theo stage:** một file bản đồ dùng cả năm; đồ có `when`, và ảnh vá đè lên nền (banner sinh nhật, poster tour). Không chép bản đồ cho từng stage.

## Tranh

`art/concept/` giữ làm tham khảo. Script chính thức ở `art/`, chạy một lệnh `python art\build.py`, đọc `content/areas/*.json` và xuất vào `src/assets/`; PNG được commit, CI không cần Python.

| Loại | Tên | Cách làm |
|---|---|---|
| Nền khu | `area/town.shop.png`, `area/town.shop.over.png` | Ảnh nướng nguyên khu; `over` là phần luôn che người (mái hiên, đèn treo) |
| Đồ | `props/<bộ>.png` và `.json` | Atlas; mỗi đồ có điểm chân để xếp trước sau theo `y` |
| Nhân vật | `chars/<bộ>.png` | Mỗi người một hàng 9 khung 26×40: xuống, ngang, lên × đứng, bước 1, bước 2. Trái là lật của phải |
| Chân dung, khung lớn | `cut/<stage>-<tên>.png` | Tải khi mở cảnh |

Cỡ PNG đo từ tranh ý tưởng: một khu 576×640 (lớn hơn khu phố 32×36 ô) **34 KB**, một phòng **14 KB**, 15 nhân vật đủ hướng **22 KB**. Một stage ước dưới 300 KB, xa mức 2 MB; thứ ăn dung lượng là nhạc.
- Không vẽ chữ của câu chuyện vào tranh; biển hiệu trang trí được phép. Gói ngoài phải có dòng trong `CREDITS.md`.
- `art/build.py` ghi mã băm của mọi đầu vào vào `src/assets/manifest.json`; một test tính lại và báo đỏ nếu sửa bản đồ hay script mà quên xuất tranh.
- Tranh đi qua `import.meta.glob` với `?url` của Vite nên tên có mã băm; tải lỗi thì thử lại, vẫn 404 (đã có bản mới) thì tải lại trang một lần, save đã lưu sẵn.

| Tải khi nào | Gồm | Ngân sách gzip |
|---|---|---|
| Trước khi bấm được "Bắt đầu" | JS và CSS (hiện 99 KB), tranh tiêu đề, font pixel phần chữ Anh (4 KB) | ≤ 300 KB |
| Ngay sau đó, ngầm | Gói stage đang chơi: khu, người, đồ, chữ một ngôn ngữ; font Hàn nếu chọn tiếng Hàn | ≤ 600 KB; tính cả nhạc vẫn trong 3 MB lần đầu |
| Vào thử thách của stage trước | Gói stage kế | ≤ 2 MB |
| Khi cần | Giọng, khung lớn, code săn vé (`import()`) | Theo ngưỡng 8 |

**Font pixel:** Galmuri11 đủ chữ nặng 493 KB nên không tải nguyên. Bộ 2.350 chữ Hàn thông dụng còn 44 KB nhưng thiếu chữ fan hay dùng ("읭"), nên script cắt theo **đúng các chữ có trong nội dung**; ước 20–45 KB. Test báo đỏ nếu có chữ nằm ngoài font. Nét chuẩn khi cỡ chữ là bội của 12 điểm ảnh máy (16 px ở iPhone 3x).

## Nội dung

Writer viết hai ngôn ngữ cạnh nhau. Bản đồ không có lời; lời không có tọa độ.

```json
{ "id": "kpop.y1.s3", "title": { "en": "...", "ko": "..." }, "coins": 60, "start": ["home.room", "bed"],
  "cast": [{ "who": "tess", "area": "town.shop", "route": "browse", "when": { "quest.q1": "done" } }],
  "quests": [{ "id": "kpop.y1.s3.q1", "kind": "main", "title": { "en": "...", "ko": "..." }, "source": "...",
    "steps": [{ "id": "a", "do": "talk", "target": "keeper", "scene": "kpop.y1.s3.d01", "give": { "album": 1 } },
              { "id": "b", "do": "use", "target": "room.desk", "open": "album" }] }],
  "challenge": { "id": "kpop.y1.s3.x", "kind": "swap", "won": "kpop.y1.s3.d20", "missed": "kpop.y1.s3.d21" },
  "opens": ["town.cafe"] }
```

- `content/<nhánh>/<năm>/<stage>/` có `stage.json`, `scenes.json`, `phone.json`; `content/areas/` cho bản đồ; `content/ui.json` cho chữ giao diện. Bước việc chỉ có `go`, `talk`, `use`, `carry`, `phone`.
- **Cảnh:** `{id, tone, source, lines}`; mỗi dòng là `{id, who, text}` hoặc `{id, choices: [{id, text, effect, reply}]}`; câu có giọng gọi bằng `say`. `effect` và `when` dùng chung một bộ từ khóa, mở rộng từ `matches` hiện có.
- **Build tách** phần luật (không chữ) và phần chữ từng ngôn ngữ; đổi ngôn ngữ chỉ tải thêm gói chữ. Bản thử chỉ có tiếng Anh nên gói chung vào JS như hiện nay; plugin tách làm khi có tiếng Hàn, khuôn không đổi.
- **Id không đổi, không dùng lại** sau khi phát hành: `tests/fixtures/released-ids.json`. Mỗi stage mang trạng thái `draft` hoặc `released`: thiếu dịch hay thiếu clip chỉ được đếm ở `draft`, báo lỗi ở `released` (`npm run check:release`).

| Test nội dung | Bắt lỗi gì |
|---|---|
| Khuôn zod, tham chiếu | Người, cảnh, đồ, khu, `spot`, tranh không tồn tại |
| **Đi tới được** | Với mọi tổ hợp `when` của stage: từ chỗ bắt đầu tới được mọi đích, mọi cửa hai chiều |
| **Khoảng cách** | Hai việc chính liền nhau ≤ 50 ô đường đi (10 giây); hai thứ chạm được cách ≥ 2 ô |
| **Clear được** | Bot engine clear stage bằng cả đường đỗ lẫn đường lỡ; câu đố đổi card giải được ≤ 3 lần với mọi card bốc ra và nhiều hạt giống |
| Độ dài, giọng kể | ≤ 90 ký tự Anh, 45 ký tự Hàn mỗi hộp; ≤ 6 hoặc 12 hộp; ≥ 1 cảnh cảm động, ≥ 1 cảnh hài |
| Ngôn ngữ | Thiếu một bản, biến `{...}` lệch nhau, chính tả Mỹ |

## Save

Phiên bản **4**. Bản thử vẫn dùng khóa `fangame.proto`; bản phát hành thật dùng `fangame.save.kpop` và `fangame.save.bl`, không lấy save bản thử.

```ts
interface SaveV4 {
  v: 4; route: 'kpop' | 'bl'; savedAt: number; build: string;
  player: { name: string; look: string }; bias: string | null;
  stage: { id: string; phase: 'play' | 'challenge' | 'clear' };
  done: Record<string, { result: 'won' | 'missed' | 'none'; side: string[] }>; // các stage đã qua
  quests: Record<string, { step: string; count?: number; done?: true }>;
  at: { area: string; x: number; y: number; dir: 'up' | 'down' | 'left' | 'right' };
  scene: { id: string; line: string } | null;      // hộp thoại đang mở
  challenge: { kind: string; leftMs: number; data: Record<string, unknown> } | null;
  items: Record<string, number>; cards: Record<string, number>;
  money: number; bond: { jo: number; tess: number; leti: number };
  flags: Record<string, number>; choices: Record<string, string>; seen: string[];
  memories: string[]; terms: string[]; games: Record<string, { plays: number; best: number }>;
  ticket: 'pending' | 'won' | 'lost'; rush: RushState | null; // giữ nguyên khuôn v3
  rng: number;
}
```

- **Tự lưu:** sau mọi hành động của engine, **trước** hiệu ứng; và `world/at` khi dừng chân, đổi khu, mỗi 2 giây lúc đang đi, `visibilitychange` và `pagehide`. Card và kết quả bốc được định và lưu ngay lúc bắt đầu.
- **Đồng hồ thử thách** lưu số mili giây còn lại nên đứng yên lúc vắng. Riêng săn vé dùng giờ thật theo ticketing.md.
- **Mở lại:** khu hay cảnh không còn thì về chỗ bắt đầu của bước việc hiện tại; ô đang đứng nay là tường thì ra ô trống gần nhất.
- **v3 → v4:** không quy đổi được (tuần, sức, tiền theo cân bằng cũ), nên kết quả là **ván mới ở stage 3 kèm thông báo**. Nguyên văn save cũ cất vào `fangame.proto.v3`, tách khỏi `.backup` vì `.backup` bị ghi đè ở lần chuyển sau. Cất không được thì không ghi đè. Hàm chuyển trả về một mẫu v4 viết cứng, không gọi `newSave`, để sau này đổi `newSave` không làm lệch.
- **Việc làm đầu tiên, trước khi sửa code:** hiện **chưa có fixture v3**, trong khi bản đang chạy ghi v3. Phải xuất bằng code hiện tại: `v3-start`, `v3-midweek`, `v3-rush-queue`, `v3-won`, `v3-end`. Fixture v0 đến v2 giữ nguyên và phải đi hết chuỗi tới v4.
- Giữ nguyên lớp save: từ chối save mới hơn, cất bản hỏng, khóa tab cũ. **Quay về bản phát hành cũ** thì bản cũ không mở được save v4 (báo, không ghi đè); đã phát hành v4 thì sửa tiến lên.

## Âm thanh (giữ từ bản trước)

- `AudioContext` chỉ tạo trong lần chạm đầu; chạm sau thấy khác `running` thì `resume()`. Tab ẩn thì dừng tiếng và vòng lặp. Bản thử chỉ có tiếng tạo bằng code.
- Giọng: `audio/voice/<nhánh>/<ngôn ngữ>/<người nói>/<mã câu>-<băm>.mp3`, mono 56 kbps; băm từ câu và phiên bản giọng nên đổi câu là tự thành "thiếu clip". Tải bằng `fetch` rồi giải mã, không dùng thẻ `<audio>`; tải trước theo cảnh; quá 1,5 giây thì chỉ hiện chữ.
- Nhạc: mỗi lúc một bản. Fanchant: đồng hồ `AudioContext.currentTime`, chấm bằng `event.timeStamp`, có màn chỉnh độ trễ, tắt tiếng vẫn chơi được theo hình.

## Kiểm tra và đo

| Việc | Lệnh | Ngưỡng |
|---|---|---|
| Kiểu, test, build | `npx tsc -b` · `npx vitest run` · `npx vite build` | Xanh |
| Tải lần đầu và dung lượng từng nhóm | `node scripts/measure_load.mjs` (thêm mốc "bắt đầu đi được") | ≤ 3 giây, ≤ 3 MB; stage ≤ 2 MB |
| Đi, nói, lưu, tải lại trang | `node scripts/smoke.mjs` | 0 lỗi trang |
| Clear stage 3 bằng chạm thật, hai kết quả | `node scripts/clear_stage.mjs` (mới) | Tới STAGE CLEAR |
| Ảnh ở 320×568, 390×844, 430×932, 1280×800 | `node scripts/shots.mjs` | Nút và vùng chạm ≥ 44 px, không cuộn ngang |
| CPU mỗi khung lúc đi | `node scripts/measure_walk.mjs` (mới, chậm 4 lần) | p95 ≤ 4 mili giây |
| fps thật | `?fps=1` trên iPhone, chỉ tính khung lúc đang đi, tắt tiết kiệm pin | p5 ≥ 50 (đề xuất của GDD) |

- **Test không cần canvas:** `engine` theo từng luật; `world` với fast-check: bản đồ, người, chạm ngẫu nhiên thì người chơi luôn tới đích hoặc ô gần nhất, không kẹt, không vào tường; cùng hạt giống ra cùng kết quả.
- **Móc cho Playwright:** mở với `?test=1` thì có `window.__game`: `where(id)` trả tọa độ màn của người, đồ hoặc `spot`; `idle()` chờ đi xong; `speed(n)`; `state()`. Script **vẫn chạm thật** vào tọa độ đó, nên vùng chạm và camera cũng được kiểm. Móc không có lệnh sửa save, và phải có trong bản build thật vì script chạy trên `dist/`.

## Bố cục repo sau khi đổi

| Nhóm | File |
|---|---|
| **Giữ** | `engine/ticket.ts`, `engine/rng.ts`, `save/save.ts` (thêm v4), `store.ts`, `ui/` (trừ `StatusBar`), `tests/ticket`, `tests/sim`, `tests/view`, `tests/save`, workflow |
| **Sửa** | `engine/step.ts` (chia: `step`, `stage`, `scene`, `swap`, `rush`, `when`); `engine/view.ts` và `minigames/ticket/` (bỏ phụ thuộc `at.phase` và số tuần, chỉ cần có `save.rush`; `bond.c` thành `bond.jo`); `balance.ts` (bỏ phần tuần, giữ nguyên phần săn vé); `App.tsx`; `apps/Chat`, `Choices`, `Panels`, `Title`, phần `Posts` của `News.tsx` (chuyển sang `src/phone/` và `src/ui/`); script |
| **Mới** | `src/world/`, `src/render/`, `src/phone/`, `src/assets/`, `content/areas/`, `content/kpop/y1/s3/`, `art/build.py`, `walk.html`, `scripts/clear_stage.mjs`, `scripts/measure_walk.mjs` |
| **Bỏ khi chủ game chọn 2A và director cho phép** | `apps/Plan`, `Live`, `Recap`, `End`, phần còn lại của `News`; `ui/StatusBar`; `content/proto/*.json`; phần tuần trong `step.ts`; `tests/energy`, `tests/bot`, phần tuần của `tests/engine` và `tests/content`. Gắn tag git `proto-phone` trước |

## Rủi ro và cách thử rẻ, theo thứ tự

| # | Rủi ro | Thử | Đạt khi | Không đạt thì |
|---|---|---|---|---|
| S1 | iPhone đi giật với canvas 1170×2532 | `walk.html`: phố thật, 30 và 150 người, `?fps=1` | p5 ≥ 50 lúc đi | (1) `?res=low`: canvas 130×282 để CSS phóng; trên máy đo không GPU ra 301 khung thay vì 121 trong 5 giây, nhưng cuộn theo bậc. (2) PixiJS sau `src/render/` |
| S2 | Chạm để đi khó chịu: trúng nhầm, ngón che, 8 ô là chật | Cùng trang đó: 3 người đứng gần, 1 cửa, `?view=128` và `160` | Chủ game nói thuận tay | Đổi số ô thấy được, vùng chạm, hoặc thêm cần gạt (không đụng luật) |
| S3 | Mất save của người đã chơi bản cũ | Fixture v3 thật và test chuỗi v1 → v4 | Test xanh, `fangame.proto.v3` còn nguyên | Không phát hành |
| S4 | NPC và người chơi kẹt nhau trong tiệm 10×14 | Test ngẫu nhiên trong `world`, không cần tranh | 0 lần kẹt | Cho đi xuyên mọi người |
| S5 | Gỡ luật tuần làm hỏng săn vé | Làm riêng một bước, chạy lại test săn vé và tỷ lệ đỗ | `ticket`, `sim`, `view` xanh, tỷ lệ không đổi | Trả lại bước đó |
| S6 | Fanchant lệch tiếng (chưa thuộc bản thử này) | Bản thử riêng trước stage 6 | Lệch trung vị < 50 mili giây | Chơi theo hình |

## Thứ tự làm bản thử stage 3

Mỗi cột sở hữu riêng file của mình; cần đổi file người khác thì báo. `App.tsx`, `walk.html`, `scripts/shots.mjs` thuộc `ui-ux`; `store.ts`, `vite.config.ts` và script còn lại thuộc `dev`.

| Bước | `dev` (engine, world, save, khuôn nội dung, store, test) | `ui-ux` (render, ui, phone, minigames, css) | `art`, `writer` |
|---|---|---|---|
| 0 | Fixture v3; chốt kiểu `world/types.ts` và `engine/model.ts` (save v4, `worldView`), bản đồ nháp 3 khu, một save mẫu | Chờ | `art`: phố, 3 nhân vật |
| 1 | `world`: va chạm, A*, NPC, chạm trúng ai, test ngẫu nhiên (S4) | `render`: vẽ, camera, phóng số nguyên, `walk.html` | `writer`: `stage.json`, `scenes.json` |
| 2 | **Chủ game thử S1, S2 trên iPhone.** Trong lúc chờ: save v4 (S3), tách săn vé (S5) | Khung hộp thoại, HUD, túi bằng dữ liệu mẫu | `art`: tiệm, phòng, đồ |
| 3 | `stage`, `scene`, `use`, tự lưu, `worldView`; mở album, đổi card, bot engine | Nối hộp thoại, nhiệm vụ, điện thoại (chat, một bài đổi card) | `art`: 6 người đổi card, chủ tiệm |
| 4 | `clear_stage.mjs`, `measure_walk.mjs`, móc `?test=1` | Màn mở album, bảng "có / muốn", STAGE CLEAR hai kết quả, phòng hiện đồ mới, PC | `writer`: sửa theo độ dài |
| 5 | `qa` và `playtester`, rồi chủ game chơi trọn stage trên iPhone | | |

Xong bước 0 thì `dev` và `ui-ux` chạy song song. **Bước 0 và 1 chỉ thêm file mới** (cộng một dòng trong `vite.config.ts` cho `walk.html`), không sửa game cũ, nên phát hành commit cuối bước 1 vẫn còn bản thử cũ ở link chính. Cuối bước 1 là lúc đầu tiên đi được trong phố.

## Tech-lead đã tự quyết

| Quyết định | Vì sao |
|---|---|
| Phóng theo điểm ảnh máy, luôn thấy ít nhất 8 ô | Khớp ảnh đã duyệt ở 390 px; máy 320 px không bị còn chưa tới 7 ô như khi phóng cứng 3 lần |
| Bản đồ nướng thành ảnh, không vẽ từng ô lúc chạy | Tranh sinh từ script, mỗi khu chỉ vài chục KB |
| Săn vé dùng nguyên khuôn save và luật | Phần được test kỹ nhất repo |
| Tự viết tìm đường | Khoảng 60 dòng, cần luật nhường người riêng; hai thư viện quen dùng không cập nhật từ 2022 |
| Không service worker ở bản thử | Chưa hứa offline, đây là phần dễ hỏng nhất |

## Quy ước

- Hằng số cân bằng chỉ ở `balance.ts`, có `// vì sao:`. Id chỉ dùng `a-z 0-9 . -`. Không `Math.random`, `Date` trong `engine` và `world`.
- Mỗi agent một cổng dev, chỉ tắt server của mình. Chủ game dùng `npm run ...` trong PowerShell. CI kiểm khi đẩy code; phát hành bằng nút, có ô chọn phiên bản cũ.
