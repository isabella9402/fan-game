# Tech: game đu idol (chưa có tên)

Bản đề xuất, chờ chủ game duyệt. Dựa trên [brief](brief.md), [ngưỡng chất lượng](quality-bar.md) và [thiết kế](gdd.md); công cụ giọng, nhạc, hiệu ứng nằm ở [audio.md](audio.md). Chủ game chỉ cần đọc mục **Owner decisions** ngay dưới đây; phần còn lại dành cho agent `dev`, `audio`, `qa`.

## Owner decisions (chủ game chọn)

Trả lời một dòng, ví dụ: "1A 2A 3A".

**1. Code nằm ở đâu, phát hành ở đâu**

| Phương án | Là gì | Được | Mất |
|---|---|---|---|
| **A (đề xuất)** Repo riêng, chuyển sang công khai khi phát hành | Director tạo repo riêng tư. Lúc muốn có link, bạn đổi nó thành Public trong Settings và bật GitHub Pages | Miễn phí. Đúng cách deploy bạn đã quen. Tách hẳn khỏi Office Quest | Ai cũng xem được code, kịch bản và toàn bộ lịch sử sửa. Bạn làm tay một lần khoảng 3 bước |
| B Repo riêng tư mãi, phát hành ở Cloudflare Pages | Nối dịch vụ đó với repo riêng tư | Code kín, link vẫn công khai, có gói miễn phí | Thêm một tài khoản và một nơi phải quản lý; giới hạn gói miễn phí phải xem lại lúc đăng ký |
| C Repo riêng tư, GitHub Pages trả phí | Nâng tài khoản GitHub lên gói Pro | Code kín, vẫn chỉ dùng GitHub | Trả tiền hằng tháng; trang web vẫn công khai |
| D Thư mục trong repo này | Dùng chung Pages và CI với Office Quest | Không phải tạo gì | Ba vấn đề thật, xem ngay dưới |

Vì sao không chọn D:
- **Hết chỗ.** Giọng đọc của Office Quest đã khoảng 921 MB, trong khi GitHub Pages giới hạn 1 GB cho một trang. Mỗi "năm của một nhánh" ở game mới cần khoảng 20–35 MB, tức chỉ đủ khoảng 2–3 năm-nhánh trong khi game nhắm tới nhiều năm, và Office Quest cũng cần chỗ đó.
- **Vướng nhau khi deploy.** Hai game lên cùng một lượt. Office Quest đang thiếu clip thì test báo lỗi và game mới cũng không lên được, và ngược lại.
- **Vướng nhau trên máy người chơi.** Service worker của Office Quest quản mọi đường dẫn con: mất mạng mà mở game mới thì nó trả về màn hình Office Quest.

Với A, code và kịch bản công khai không lộ gì thêm nhiều: nội dung của game web nào cũng đọc được từ trình duyệt. Trước lần chuyển công khai, `release` soát cả lịch sử git (thông tin cá nhân, tên thật, tài nguyên không có license).

**2. Cài lên màn hình chính và chơi khi mất mạng**

Safari trên iPhone có thể **tự xóa dữ liệu của một trang web sau 7 ngày dùng Safari mà không ghé lại trang đó**. Với game nhiều năm, đây là đường mất save dễ xảy ra nhất. App đã thêm vào màn hình chính không bị quy tắc này, nhưng có kho save riêng, không tự lấy save từ Safari.

| Phương án | Là gì | Giá phải trả |
|---|---|---|
| **A (đề xuất)** Cài được, có bản sao save, không hứa chơi offline | Icon và lời mời thêm vào màn hình chính; nút "Lưu bản sao / Mở bản sao" trong Cài đặt. Đang chơi mà rớt mạng thì vẫn chơi tiếp được chương đang mở | Nhỏ, làm trong bản đầu. Mở game lúc không có mạng thì không vào được |
| B Offline đầy đủ | Như A, thêm service worker lưu cả chương và giọng | Cần cả một đợt riêng; đây là phần từng hỏng nhiều nhất ở Office Quest. Thêm sau được, không phải làm lại |
| C Không làm gì | Chỉ là link web | Rẻ nhất, nhưng người chơi nghỉ hơn một tuần có thể mất save |

**3. Deploy bằng cách nào**

| Phương án | Là gì | Giá phải trả |
|---|---|---|
| **A (đề xuất)** Bấm nút | Đẩy code chỉ chạy kiểm tra. Bạn bấm "Run workflow" trên GitHub, từ PC hay điện thoại, thì mới phát hành; cùng nút đó quay về bản cũ được | Thêm một lần bấm |
| B Đẩy lên `main` là phát hành | Giống Office Quest | Dễ lên nhầm; quay về bản cũ phải gõ lệnh git |

## Decision

**Stack:** Vite 8, React 19, TypeScript, giao diện DOM + CSS, một Canvas 2D cho trò nhịp, zustand (không dùng `persist`), Web Audio, vitest + fast-check, Playwright, hosting tĩnh. `zod` chỉ dùng lúc build và test. Nhắm iOS 16.4 trở lên.

| Phương án | Hợp game này vì | Kết luận |
|---|---|---|
| **React + DOM, canvas riêng cho trò nhịp** | Cả game là chữ, danh sách cuộn, nút, chat. Trình duyệt lo sẵn xuống dòng tiếng Hàn, cuộn mượt, ô nhập tên, cỡ chữ. Studio đã có kinh nghiệm và script đo | **Chọn** |
| Phaser hoặc PixiJS cho cả game | Mạnh về hình động | Loại: phải tự làm lại cuộn, bàn phím tiếng Hàn, xuống dòng; tải thêm vài trăm KB; game không có bản đồ hay vật lý |
| Phaser chỉ cho trò nhịp | Có sẵn vòng lặp, âm thanh | Loại: 40 nhịp và một nút chỉ cần một canvas nhỏ; cả engine cho 70 giây là quá đắt |
| Svelte hoặc Preact + DOM | File nhỏ hơn React khoảng vài chục KB | Loại: so với mức 3 MB thì không đáng, và mất kinh nghiệm đã có |
| Godot hoặc Unity xuất web | Có công cụ dựng cảnh | Loại: riêng phần máy đã vượt hoặc ngốn gần hết 3 MB; chữ Hàn và safe-area trên iPhone khó hơn |

- **Săn vé, đổi card:** DOM. Tối đa 30 ghế, vòng đếm ngược dùng `transform`. Chấm lúc bấm bằng `event.timeStamp`, không bằng lúc React vẽ xong. Mã 4 số dùng bàn phím vẽ trong game, không gọi bàn phím iPhone.
- **Trò nhịp:** một `<canvas>` với `requestAnimationFrame`; trong 70 giây đó React không render lại.
- **Font:** chữ thường dùng font có sẵn của máy (iPhone, Android, Windows đều có tiếng Hàn đẹp), vì font Hàn đầy đủ nặng cỡ MB. Font trang trí cho tiêu đề: license mở, cắt chỉ giữ ký tự có dùng, tự host, ≤ 150 KB mỗi ngôn ngữ.
- **Khung điện thoại trên PC:** khung là một CSS container; kích thước tính theo khung (`cqw`), không theo cửa sổ, nên 1280 px và 390 px dùng chung một layout.

**Top risks:**

| Rủi ro | Theo dõi và giảm |
|---|---|
| Safari xóa save sau 7 ngày; mở link trong app mạng xã hội thì save nằm ở kho khác | Quyết định 2A; chủ game thử trên iPhone thật |
| Độ trễ tiếng, nhất là tai nghe Bluetooth (thường 150–300 mili giây, bằng cả sai số cho phép) | Đo độ trễ trong Cài đặt; bản thử riêng trên iPhone trước khi làm nội dung concert |
| Save mới bị bản code cũ ghi đè | Lớp save tự viết từ chối mở save có version cao hơn (mục Save format) |
| Tab đang mở, có bản deploy mới, file chương cũ không còn trên máy chủ | Tải lỗi thì thử lại; vẫn 404 thì tải lại trang một lần (save đã lưu sẵn) |
| Nội dung tải dần chỉ hỏng ở bản build thật, test không thấy | Có một lượt Playwright chạy trên `dist/`, không chỉ trên dev server |
| Nhạc phồng trong bộ nhớ: 80 giây là khoảng 15 MB mono, 30 MB stereo sau giải nén | Mỗi lúc chỉ giữ một bản nhạc; ra khỏi cảnh là bỏ |

## Layout

Đường dẫn tính từ gốc repo mới (nếu chọn 1D thì là một thư mục con có `package.json` riêng).

| Thư mục | Nội dung |
|---|---|
| `content/<nhánh>/route.json` | Thành viên, bạn fandom, tài khoản, người nói và giọng |
| `content/<nhánh>/y1/c01/` | `events.json`, `posts.json`, `chats.json`, `voice.json`: nguồn, mỗi câu có đủ Anh và Hàn cạnh nhau |
| `content/<nhánh>/glossary.json`, `content/ui.json` | Sổ từ; chữ giao diện |
| `src/engine/` | Luật game thuần, không React, không DOM: `step.ts`, `balance.ts` (file cân bằng duy nhất mà GDD nhắc tới), `rng.ts`, luật từng mini-game |
| `src/save/` | Đọc, ghi, chuyển đổi version, bản sao |
| `src/content/` | Tải gói nội dung, thay biến và trợ từ tiếng Hàn |
| `src/audio/` | Một AudioContext, giọng, nhạc, hiệu ứng, đồng hồ nhịp |
| `src/apps/` | Từng app trong chiếc điện thoại: mạng xã hội, chat, vé, stream, video, sổ kỷ niệm |
| `src/scenes/`, `src/minigames/`, `src/ui/` | Cảnh chibi; ba mini-game; khung điện thoại và nút dùng chung |
| `audio/voice/`, `audio/music/`, `art/` | Clip, nhạc, tranh đã duyệt (ngoài `public/`: build chỉ chép file đang dùng) |
| `tools/content-pack.ts` | Plugin Vite chia nội dung thành gói |
| `scripts/`, `tests/`, `tests/fixtures/saves/` | Script đo; test; save cũ mẫu |

Repo mới chép bộ agent, skill `studio*`, mẫu tài liệu và phần luật chung của `CLAUDE.md`; **không** chép mục riêng của Office Quest.

## Content format

**Viết cạnh nhau, tải tách ra.** Writer sửa một file có cả hai ngôn ngữ; lúc build, plugin chia thành phần luật (không chữ) và phần chữ từng ngôn ngữ.

```json
{ "id": "kpop.y1.c05.e03", "weeks": [20, 21], "when": { "bond.c": ">=3" }, "tone": "funny",
  "source": "mô tả chung tình huống thật",
  "steps": [
    { "id": "s1", "text": { "en": "...", "ko": "..." } },
    { "id": "s2", "say": "kpop.y1.c05.v04" },
    { "id": "s3", "choices": [
      { "id": "a", "text": { "en": "...", "ko": "..." }, "effect": { "energy": -1, "bond.c": 1 } } ] } ] }
```

| Loại | Cách lưu |
|---|---|
| Sự kiện | Như trên; lựa chọn nằm ngay trong bước |
| Bài đăng | `account`, `kind`, `text`, `tags`, `likes`, `image`, `when`, `replies` |
| Đoạn chat | `room`, danh sách tin (`from`, `text` hoặc `sticker`), chỗ chèn `choices` |
| Câu có giọng | `id`, `speaker`, `bias` (nếu có), `text` hai ngôn ngữ. Nơi khác chỉ gọi bằng `say` |
| Từ trong sổ | `term`, nghĩa hai ngôn ngữ, ví dụ, `firstSeen`, `reading` cho từ Thái. Trong câu đánh dấu `[[lightstick]]` |

**Gói tải về** (tên có mã băm):

| Gói | Khi nào tải |
|---|---|
| `kpop.base.core`, `kpop.base.en` (hoặc `.ko`) | Ngay sau khi màn tiêu đề bấm được |
| `kpop.y1.c03.core`, `kpop.y1.c03.en` | Chương 1 cùng lúc với gói base; chương kế tải trước ở tuần áp chót |
| Tranh, nhạc của chương | Cùng chương. Tranh theo bias chỉ tải của bias đã chọn |
| Giọng | Từng cảnh, xem Audio |

- Nội dung là file JSON tải bằng `fetch`, không phải file JS `import()`: hỏng thì thử lại được, đổi ngôn ngữ chỉ tải thêm gói chữ. Sổ kỷ niệm mở lại cảnh cũ bằng cách đọc nhánh và chương ngay trong id.
- Loại: mỗi ngôn ngữ một file nguồn (dễ lệch nhau) và thư viện i18n (hợp với nhãn nút, không hợp với kịch bản có nhánh).
- **Id không bao giờ đổi hay dùng lại** sau khi phát hành, vì save lưu id. `tests/fixtures/released-ids.json` giữ danh sách; test báo nếu một id biến mất.
- Hai ngôn ngữ dùng chung một phần luật. Vì vậy chỗ GDD muốn bản Hàn khác bản Anh ("đang chờ fan dịch") chỉ được **khác lời**, không khác sự kiện, lựa chọn hay tác động; nếu không, đổi ngôn ngữ giữa chừng sẽ lệch tiến độ.
- Tên người chơi trong câu tiếng Hàn: hàm chọn trợ từ (은/는, 이/가...). Tên chữ Latin không đoán chắc được nên writer ưu tiên câu không cần trợ từ. Câu có giọng không được chứa tên người chơi.
- Tranh không vẽ chữ; banner, vé, thư là chữ DOM đặt lên tranh để có đủ hai ngôn ngữ.

**Test dò lỗi nội dung** (chạy trên file nguồn, không cần trình duyệt):

| Lỗi | Cách bắt |
|---|---|
| Thiếu một ngôn ngữ | `en` hoặc `ko` trống; `ko` không có chữ Hàn (trừ danh sách cho phép); hai bản y hệt nhau; biến `{...}` hoặc từ `[[...]]` không khớp giữa hai bản |
| Thiếu clip | Tính tên clip phải có từ câu và giọng; không thấy trong `audio/voice/` là thiếu. Kiểm cả hai ngôn ngữ, mọi bias |
| Tham chiếu gãy | `say`, tài khoản, tranh, từ trong sổ, id phòng chat đều phải tồn tại |
| Quá dài | Trần chữ từng loại và tổng mỗi tuần theo `balance.ts`; câu có giọng quá 7 giây |
| Lọt nhầm | Gói `.core` không có chữ; gói `.en` không có chữ Hàn ngoài danh sách; gói nhánh này không có id nhánh kia |

Mỗi chương có trạng thái `draft` hoặc `released` trong một file. `npm test` chỉ **báo số** bản dịch và clip còn thiếu ở chương `draft`; `npm run check:release` **báo lỗi** nếu chương `released` thiếu, và workflow phát hành chạy lệnh này. Build không đóng gói chương `draft`. Nhờ vậy chờ clip không chặn việc khác như ở Office Quest.

## Audio

**Giọng**
- Tên file theo [audio.md](audio.md): `audio/voice/<nhánh>/<ngôn ngữ>/<người nói>/<mã câu>-<băm>.mp3`. Phần đầu để người đọc hiểu; băm là 8 ký tự đầu SHA-256 của "phiên bản giọng|câu" (chuẩn hóa Unicode NFC để Windows và Linux ra cùng kết quả). Đổi câu hoặc đổi giọng là tự thành "thiếu clip", không bao giờ đọc sai lời.
- Clip cũ không bị xóa khỏi repo; build chỉ chép clip đang dùng nên trang phát hành không phình.
- MP3 mono 56 kbps: 7 giây là khoảng 49 KB, dưới ngưỡng 60 KB. `npm run voice:todo` xuất danh sách clip cần tạo cho công cụ giọng trên Windows.
- Ngôn ngữ giọng là một cài đặt tách khỏi ngôn ngữ chữ (mặc định giống nhau), để lựa chọn "giữ giọng Hàn cho idol" trong audio.md làm được mà không đổi kiến trúc. Bật nó thì chỉ tải thêm clip Hàn, không tải gói chữ Hàn.
- Tải bằng `fetch` nguyên file rồi `decodeAudioData`, **không dùng thẻ `<audio>`**: thẻ này trên iPhone gửi Range request, đúng nguyên nhân clip Office Quest không lưu offline được. Cách này cũng chạy trên mọi hosting.
- Mở một cảnh thì tải trước mọi câu của cảnh đó (3 file cùng lúc). Phụ đề hiện ngay; clip chưa sẵn sàng sau 1,5 giây thì bỏ qua, không đọc muộn. Nút loa cho nghe lại khi clip đã tới. Giữ tối đa 12 clip đã giải nén.

**Nhạc và hiệu ứng**
- 5 bản, mỗi bản ≤ 500 KB, tải theo cảnh. Bản của fancam đầu tải trước ngay khi màn tiêu đề xong, vì giây thứ 8 đã cần. Hiệu ứng tạo bằng code, không phải tải. Có giọng thì nhạc tự nhỏ xuống.
- Lặp nhạc bằng `loopStart`/`loopEnd` để không hở tiếng do MP3 thêm khoảng lặng ở đầu và cuối.

**Mở khóa trên iPhone**
- Chỉ tạo `AudioContext` trong lần chạm "Bắt đầu" hoặc "Chơi tiếp" (`click`, không phải `pointerdown`). Mọi lần chạm sau: nếu trạng thái không phải `running` thì gọi `resume()`; iPhone có thêm trạng thái `interrupted` sau cuộc gọi hoặc Siri.
- Tab ẩn thì dừng tiếng, vòng lặp và mini-game. Công tắc im lặng của iPhone tắt cả tiếng game: mặc định giữ nguyên, có một dòng nhắc (quyết định 4 trong audio.md).

**Trò nhịp**
- **Đồng hồ:** `AudioContext.currentTime`, nhạc hẹn giờ bắt đầu trước 0,5 giây. Mỗi khung hình nối đồng hồ này với `performance.now()` để hình không giật. Chấm bằng `event.timeStamp` của lần chạm, nên máy tụt fps vẫn chấm đúng.
- **Mốc đầu:** bản nhạc mở bằng một tiếng gõ; khi nạp, code tìm mẫu tiếng đầu tiên và tính nhịp từ đó, vì mỗi trình duyệt cắt khoảng lặng của MP3 khác nhau.
- **Độ trễ:** Cài đặt có "Chỉnh nhịp": nghe 8 tiếng gõ và chạm theo, lấy trung vị, kèm thanh chỉnh tay. Lưu theo máy, không theo save. Cả hình lẫn cách chấm đều dời theo số này. Mời chỉnh trước lần fanchant đầu; bỏ qua được.
- **Tắt tiếng hoặc không mở được tiếng:** cùng luật, đồng hồ đổi sang `performance.now()`, độ trễ bằng 0, chơi theo hình.
- **Bị ngắt giữa bài** (cuộc gọi, chuyển app, tải lại trang): dừng, quay lại thì chơi lại từ đầu bài, không mất gì.
- iPhone bật tiết kiệm pin bị giới hạn 30 fps: đo ngưỡng 50 fps với chế độ này tắt; game vẫn chấm đúng khi nó bật.

## Save format

| Khóa trong localStorage | Nội dung |
|---|---|
| `fangame.save.kpop`, `fangame.save.bl` | Mỗi nhánh một save, không đụng nhau |
| `fangame.save.<nhánh>.backup` | Bản ngay trước khi chuyển version, và bản chốt ở đầu mỗi chương |
| `fangame.settings` | Ngôn ngữ, âm lượng, độ trễ, chế độ thong thả: theo máy, có version riêng |

Tên khóa cố định kể cả khi game có tên chính thức.

```ts
interface SaveV1 {
  v: 1; route: 'kpop' | 'bl'; savedAt: number; build: string;
  player: { name: string; look: string };
  at: { year: number; chapter: number; week: number; phase: 'news' | 'plan' | 'live' | 'chat' | 'recap' | 'milestone'; ref?: string; step?: string };
  energy: number; money: number; bond: Record<string, number>; bias: string | null;
  plan: string[]; flags: Record<string, number>; choices: Record<string, string>; seen: string[];
  cards: Record<string, number>; memories: string[]; terms: string[];
  games: Record<string, { plays: number; best: number }>;
  rng: number;
}
```

- **Save chỉ có id và số, không có lời thoại.** Đổi ngôn ngữ là tải gói chữ khác rồi vẽ lại đúng chỗ đang đứng.
- **Tự lưu:** mọi hành động đi qua `step(save, action)`; lưu ngay khi có kết quả, trước hiệu ứng. Số ngẫu nhiên nằm trong save nên thoát ra vào lại không đổi được card đã mở.
- **Mở save:** đọc, kiểm khuôn, chuyển lần lượt v1 → v2 → ..., cất bản cũ vào `backup`, rồi mới ghi. Version **cao hơn** code thì không mở, không ghi, báo người chơi tải lại trang. JSON hỏng thì giữ nguyên bản hỏng, mời mở `backup`.
- **Vị trí không còn tồn tại** (nội dung đã sửa) thì về đầu tuần đó, không báo lỗi. Hai tab cùng mở: tab cũ ngừng ghi khi thấy save mới hơn. Ghi thất bại (hết chỗ, chế độ riêng tư) thì hiện cảnh báo.
- **Bản sao:** xuất và nhập một file, đi qua đúng đường kiểm và chuyển version như trên.
- **Vì sao không dùng `persist` của zustand:** nó không có sẵn luật từ chối save mới hơn; Office Quest đã ghi nhận lỗ hổng này. Lớp tự viết khoảng 150 dòng, dễ test.
- **Test từ ngày đầu:** `tests/fixtures/saves/v1-*.json` (đầu game, giữa tuần, giữa mini-game) phải mở được và chơi tiếp một tuần; test chuỗi chuyển version bằng một v0 giả; test từ chối v99 mà không ghi đè; test đổi Anh sang Hàn rồi so save giống hệt. Mỗi lần tăng version thêm fixture của version cũ, không bao giờ xóa fixture.
- **Quay lui:** bản phát hành có tăng version thì sửa tiến lên, không quay về bản cũ. Lỡ quay về thì save vẫn nguyên, chỉ tạm không mở được.

## Checks

| Việc | Lệnh |
|---|---|
| Type check | `npx tsc -b` |
| Test | `npx vitest run` |
| Build | `npx vite build` |
| Kiểm trước phát hành (đủ dịch, đủ clip, tên cấm) | `npm run check:release` |
| Tải lần đầu, đúng gói | `node scripts/measure_load.mjs` |
| Dung lượng | `node scripts/check_size.mjs` |
| Thời lượng, 45 giây đầu | `node scripts/autoplay.mjs` |
| Ảnh chụp, cỡ nút | `node scripts/shots.mjs` |
| Độ mượt | Mở game với `?fps=1` trên iPhone thật |

### 15 ngưỡng được đo bằng gì

"Trước bản thử" nghĩa là phải có trước khi chủ game chấm bản ô xám.

| # | Tiêu chí | Đo bằng | Ai | Trước bản thử |
|---|---|---|---|---|
| 1 | Thời lượng | `autoplay.mjs` chơi hết với tốc độ đọc 147 từ Anh hoặc 300 ký tự Hàn mỗi phút; test tổng chữ mỗi tuần; đồng hồ tuần trong bản thử | Script, chủ game | **Có** (đồng hồ và test chữ) |
| 2 | Lần đầu vui | `autoplay.mjs --first` từ save trống tới lựa chọn đầu | Script, chủ game | Không, bản thử chưa có 입덕 |
| 3 | Tải lần đầu | `measure_load.mjs`: Fast 4G, tắt cache, bản build thật, nút bấm được | Script | **Có** |
| 4 | Dung lượng | `check_size.mjs` cộng từng gói; `measure_load.mjs` ghi mọi địa chỉ đã tải, báo lỗi nếu thấy gói của nhánh hoặc ngôn ngữ khác | Script | Bản đơn giản |
| 5 | Độ mượt | `?fps=1` hiện p5 trong 10 giây | Chủ game trên iPhone | **Có** |
| 6 | Chạm, khung | `shots.mjs` ở 320x568, 390x844, 430x932, 1280x800, cả hai ngôn ngữ; đo nút dưới 44 px, cuộn ngang, chữ tràn; safe-area xem trên máy thật | Script, qa | **Có** |
| 7 | Âm thanh | `check_size.mjs`; `autoplay.mjs --muted` chơi hết các mini-game | Script | Không |
| 8 | Giọng | Test clip ở `check:release`; `check_size.mjs` từng clip; `autoplay.mjs --no-voice` chặn mọi clip và vẫn chơi hết | Test, script | Không |
| 9 | Save | `tests/save.test.ts` như mục Save format; Playwright tải lại trang sau mỗi hành động | Test | **Có** |
| 10 | QA | Báo cáo `qa` mỗi đợt | qa | **Có** |
| 11 | Giọng kể | Test đếm nhãn `tone` mỗi chương ≥ 1 cảm động và ≥ 1 hài; phần còn lại chấm tay | Test, playtester, chủ game | Không |
| 12 | Đúng đời fan | Test: mọi sự kiện có `source`; script xuất danh sách tình huống theo chương để duyệt | Chủ game | Không |
| 13 | Nội dung gốc | `check_names.mjs` dò danh sách tên cấm trong nội dung và tên file; mọi file tranh, nhạc có dòng trong `CREDITS.md`; tranh soát bằng mắt | Script, release | Không, bật từ nội dung thật đầu tiên |
| 14 | Ngôn ngữ | Test nội dung; test chính tả Mỹ; test đổi ngôn ngữ giữ save; từ `[[...]]` đều có trong sổ | Test, chủ game | Chỉ test đổi ngôn ngữ |
| 15 | Chơi thử | Chủ game chơi hết chương | Chủ game | Bản thử: 7 tuần |

"Lần tải đầu" ở dòng 4 được hiểu chặt: **mọi thứ tải về cho tới lựa chọn đầu tiên**, gồm cả nhạc fancam. Ngân sách dự kiến khoảng 1,5 MB: JS và CSS 250 KB, font 150 KB, nội dung 60 KB, tranh 500 KB, nhạc 500 KB.

## Conventions
- Trạng thái: `engine` là hàm thuần; zustand chỉ giữ save hiện tại và màn đang mở. Không gọi `Math.random` hay `Date` trong `engine`.
- Hằng số cân bằng chỉ ở `balance.ts`, có chú thích `// vì sao:`. Id viết thường, không dấu, chỉ `a-z 0-9 . -`; tên file không có chữ Hàn.
- Dev server: `npx vite --port <cổng>`, mỗi agent một cổng, chỉ tắt server của mình.
- Playwright nằm trong `devDependencies`, không chạy cùng `npm test`. Đo tải bằng Chromium; ảnh chụp thêm WebKit cho gần Safari, nhưng không thay được iPhone thật.
- Chủ game dùng PowerShell: mọi lệnh hằng ngày là `npm run ...`, không dùng cú pháp riêng của Linux.
- CI: mỗi lần đẩy code chạy type check, test, build. Phát hành là workflow bấm tay, có ô nhập phiên bản để quay về bản cũ.

## Prototype plan (bản ô xám)

Phạm vi theo cuối GDD: 7 tuần, săn vé (đỗ hoặc lỡ thật) và đường ở nhà bản ngắn, chỉ tiếng Anh, không tranh, không giọng.

| Bước | Làm | Xong khi |
|---|---|---|
| 1 | Sau quyết định 1: tạo repo, khung Vite, CI, `balance.ts` | Type check, test, build xanh |
| 2 | `engine` cho tuần: 3 ô, tiền, sức, thân; mô phỏng nghìn lượt chơi ngẫu nhiên | Không kẹt; tiền và sức đúng bảng cân bằng |
| 3 | `save` v1 và toàn bộ test save cũ | Tải lại trang ở bước nào cũng chơi tiếp đúng chỗ |
| 4 | Khung điện thoại, màn xếp lịch, sự kiện, chat, tổng kết; nội dung theo đúng khuôn có sẵn ô `ko` để trống | Chơi được 7 tuần; `shots.mjs` đạt ở 4 cỡ màn |
| 5 | Săn vé đủ đường thắng, thua, vé nhả | Bot chơi ra đúng tỷ lệ đỗ trong bảng cân bằng của GDD (không chuẩn bị: 40% đợt đầu, gần 60% sau vé nhả; có chuẩn bị: 60% và khoảng 80%) |
| 6 | Tiếng bíp đếm ngược, đồng hồ tuần, `?fps=1`, `measure_load.mjs` | Có tiếng trên iPhone; đủ số để chấm |
| 7 | Chủ game chơi trên iPhone | Theo điều kiện đạt trong GDD |

Để chơi trên iPhone ở bước 7: phát hành thử theo quyết định 1, hoặc chạy trên PC Windows rồi mở bằng cùng Wi-Fi (không cần công khai gì). Save của bản thử dùng khóa riêng `fangame.proto`, không chuyển sang game thật; màn hình ghi rõ điều đó.

**Thử sớm, theo thứ tự rủi ro:**
1. **Bản thử trò nhịp trên iPhone, ngay sau bản ô xám:** một bản nhạc, 40 nhịp, màn chỉnh độ trễ. Thử loa máy, tai nghe dây, Bluetooth, tắt tiếng, có cuộc gọi đến. Đạt khi sau chỉnh, lệch trung vị dưới 50 mili giây và p5 ≥ 50 fps. Không đạt thì chuyển sang trò chơi theo hình, tiếng chỉ là nền.
2. **Save trên iPhone:** thêm vào màn hình chính, xuất và nhập bản sao, mở từ link trong app mạng xã hội.
3. **Chương 1 với gói nội dung thật, hai ngôn ngữ:** đổi ngôn ngữ giữa cảnh, mạng chậm, deploy bản mới khi tab còn mở.
4. **Công cụ giọng tiếng Hàn:** 5 câu mẫu, đo dung lượng clip (việc của agent `audio`).
