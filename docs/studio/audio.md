# Âm thanh: game đu idol (chưa có tên)

Bản đề xuất, chờ chủ game nghe mẫu và duyệt. Dựa trên [brief](brief.md), [ngưỡng chất lượng](quality-bar.md) dòng 7 và 8, [thiết kế](gdd.md).
Chưa có code, chưa có clip nào trong repo.

**Nhãn:** "đã kiểm (nguồn)" là đã đọc hoặc chạy thật ngày 22/12/2026. "Chưa kiểm" là chưa. Chưa ai **nghe** thử, nên mọi nhận xét về độ hay, độ tự nhiên đều chưa kiểm.

## a. Giọng đọc

### Đề xuất ngắn

Dùng **Supertonic 3 cho cả tiếng Anh và tiếng Hàn**: mỗi nhân vật một giọng có sẵn, giữ nguyên giọng đó ở cả hai thứ tiếng. Chốt sau khi nghe mẫu.

Đã chạy thử trên máy cloud Linux (`supertonic==1.3.1`): 6 câu Anh và 6 câu Hàn đều ra tiếng, dài 3,9–6,3 giây, 27–44 KB sau khi nén. File thử nằm ngoài repo, không dùng trong game.

### Tiếng Hàn

| Công cụ | Đọc tiếng Hàn | Độ đa dạng giọng | License | Chạy trên Windows | Rủi ro |
|---|---|---|---|---|---|
| **Supertonic 3 (đề xuất)** | Có: đã kiểm (model card, chạy thử) | 5 nam (M1–M5), 5 nữ (F1–F5): đã kiểm (danh sách file giọng) | Model OpenRAIL-M, code MIT: đã kiểm (file LICENSE, model card) | CPU, không cần GPU: đã kiểm (model card). Office Quest đã hướng dẫn cài trên Windows | Độ tự nhiên chưa kiểm. Kho mã đã lưu trữ, không còn hỗ trợ |
| Qwen3-TTS 1.7B | Có: đã kiểm (model card) | Tạo giọng bằng mô tả chữ (VoiceDesign) rồi giữ lại (clone). Giọng Hàn có sẵn chỉ một nữ (Sohee): đã kiểm (model card) | Apache 2.0: đã kiểm (model card) | Chưa kiểm. Ví dụ chính thức dùng GPU NVIDIA; chạy CPU chưa kiểm | Cài khó hơn nhiều; cần biết máy bạn có GPU gì |
| MeloTTS-Korean | Có: đã kiểm (model card) | Ví dụ chỉ có một giọng `KR`: đã kiểm (model card) | MIT: đã kiểm (model card) | Chưa kiểm | **Không đủ cho 5 idol.** Loại |

- **Kokoro** (công cụ tiếng Anh của Office Quest) **không đọc được tiếng Hàn**: đã kiểm (`VOICES.md` không có tiếng Hàn).
- **Chưa công cụ nào được xác nhận là đọc tiếng Hàn hay**, vì chưa ai nghe. Người duyệt là bạn.
- **Nếu Supertonic nghe chưa đạt:** (1) thử Qwen3-TTS nếu máy có GPU; (2) không được thì chỉ giữ giọng cho câu ngắn đạt yêu cầu, câu còn lại hiện chữ (game vẫn chạy đúng ngưỡng 8, nhưng phải xin bạn đổi ngưỡng "đủ clip").

### Tiếng Anh

| Công cụ | Đọc tiếng Anh | Độ đa dạng giọng | License | Chạy trên Windows | Rủi ro |
|---|---|---|---|---|---|
| **Supertonic 3 (đề xuất)** | Có: đã kiểm (chạy thử) | 10 giọng, cùng giọng với bản Hàn | Như trên | Như trên | Giọng Anh nghe bản xứ hay lơ lớ: chưa kiểm |
| Kokoro-82M (đang dùng ở Office Quest) | Có: đã kiểm (`VOICES.md`: Mỹ 11 nữ, 9 nam) | Nữ tốt (hạng A, A-). **Nam yếu hơn, cao nhất hạng C+**: đã kiểm (`VOICES.md`) | Apache 2.0: đã kiểm (model card) | Có: đã kiểm (hướng dẫn Office Quest) | Idol một giọng ở bản Anh, giọng khác ở bản Hàn |
| Chatterbox Multilingual | Có, cả tiếng Hàn: đã kiểm (model card) | Bắt chước giọng từ file mẫu, nên cần file giọng mẫu có license | MIT: đã kiểm (model card); clip bị đóng dấu watermark | Chưa kiểm (ví dụ dùng GPU) | Phải đi tìm giọng mẫu hợp lệ. Không đề xuất |

Giọng Anh có chất Hàn hoặc chất Thái: **chưa công cụ nào ở đây được kiểm là làm được**. Kế hoạch coi giọng Anh là giọng model đọc ra, không hứa accent. Tuyệt đối không bắt chước giọng người thật.

### Chia giọng

| Vai | Cách chia |
|---|---|
| 5 idol (nam) | M1–M5, dùng hết cả năm. Bạn fandom lấy F |
| 5 idol (nữ) | F1–F5, dùng hết cả năm. Bạn fandom lấy M, hoặc đổi bạn thành nhân vật nam |
| 3 bạn fandom | 3 giọng khác giới với nhóm idol, để không lẫn |
| 2 diễn viên Thái (nhánh sau) | 2 giọng M nghe khác nhau nhất; khác nhánh nên được dùng lại |

- **Rủi ro lớn nhất:** đúng 5 giọng mỗi giới, không có dư. Nếu hai giọng nghe giống nhau thì phải trộn file giọng (công cụ bên thứ ba "Voice Mixer" được nhắc trong README của Supertonic; cách trộn chưa kiểm) hoặc đổi công cụ.
- Dịch vụ tạo giọng riêng (Voice Builder) không còn trong bản lưu trữ: đã kiểm (README GitHub).
- Cảm xúc: model card ghi có thẻ `<laugh>`, `<breath>`, `<sigh>`; hiệu quả với tiếng Hàn chưa kiểm.

### Bộ mẫu để bạn nghe (PowerShell trên Windows)

Dùng môi trường riêng `fg-tts` để không đụng môi trường của Office Quest. Mẫu lưu ở `$HOME\fg-samples`, ngoài repo.
Cú pháp `supertonic tts` đã chạy được trên Linux; **toàn bộ lệnh PowerShell dưới đây chưa chạy thử trên Windows**. Cần Python 3.12 đã cài.

**1. Cài (một lần)**

```powershell
py -3.12 -m venv $HOME\fg-tts
```

```powershell
& $HOME\fg-tts\Scripts\python.exe -m pip install supertonic==1.3.1
```

```powershell
$st = "$HOME\fg-tts\Scripts\supertonic.exe"; $out = "$HOME\fg-samples"; New-Item -ItemType Directory -Force $out | Out-Null
```

**2. Khai báo 6 câu mỗi thứ tiếng** (câu tạm, chưa phải lời game)

```powershell
$ko = @("안녕하세요, 여러분! 오늘도 만나러 와 줘서 정말 고마워요.", "정말 긴장했는데, 여러분 응원 덕분에 끝까지 할 수 있었어요.", "생일 축하해요! 오늘은 좋아하는 거 마음껏 먹고, 꼭 웃는 하루 보내요.", "오늘 많이 힘들었죠? 밥은 꼭 챙겨 먹고, 일찍 자요.", "우와, 이거 직접 만든 거예요? 평생 간직할게요!", "이제 마지막 곡이에요. 우리 같이 크게 불러 볼까요?")
```

```powershell
$en = @("Hi, everyone! Thank you so much for coming to see me today.", "I was so nervous, but your cheering got me all the way to the end.", "Happy birthday! Eat something you love and smile a lot today.", "Was today a long day? Please eat well and get some sleep.", "Wow, did you make this yourself? I'll keep it forever!", "This is our last song. Shall we sing it together, really loud?")
```

**3. Vòng 1: nghe 10 giọng, mỗi giọng câu số 1** (20 file; lần đầu tải model khoảng 390 MB)

```powershell
foreach ($v in "M1","M2","M3","M4","M5","F1","F2","F3","F4","F5") { & $st tts $ko[0] -o "$out\ko_${v}_1.wav" --voice $v --lang ko; & $st tts $en[0] -o "$out\en_${v}_1.wav" --voice $v --lang en }
```

```powershell
explorer $out
```

**4. Vòng 2: đủ 6 câu cho các giọng bạn thích** (sửa danh sách giọng ở đầu lệnh)

```powershell
foreach ($v in "M1","M3","F2") { 0..5 | ForEach-Object { & $st tts $ko[$_] -o "$out\ko_${v}_$($_+1).wav" --voice $v --lang ko; & $st tts $en[$_] -o "$out\en_${v}_$($_+1).wav" --voice $v --lang en } }
```

**5. (Tùy chọn) So với Kokoro cho tiếng Anh.** Dùng môi trường và model Office Quest đã cài theo `docs/HUONG-DAN-TU-LAM.md`, chỉ đọc, không đổi gì. Chưa chạy thử.

```powershell
@'
import os, soundfile as sf
from kokoro_onnx import Kokoro
d = os.path.expanduser('~/oq-tts/kokoro')
k = Kokoro(os.path.join(d, 'kokoro-v1.0.onnx'), os.path.join(d, 'voices-v1.0.bin'))
text = 'Hi, everyone! Thank you so much for coming to see me today.'
for v in ['am_fenrir', 'am_michael', 'am_puck', 'af_heart', 'af_bella']:
    wav, sr = k.create(text, voice=v)
    sf.write(os.path.expanduser(f'~/fg-samples/kokoro_{v}.wav'), wav, sr)
'@ | & $HOME\oq-tts\Scripts\python.exe -
```

**Khi nghe, chấm:** (1) tiếng Hàn có tự nhiên không, có đọc sai hay nuốt chữ không; (2) 5 giọng cùng giới có phân biệt được khi nhắm mắt không; (3) giọng Anh nghe có ổn cho một idol người Hàn không; (4) câu vui và câu xúc động có khác nhau đủ không.

### Sau khi chọn giọng

`tech-lead` và `audio` làm script tạo hàng loạt (đọc câu từ content, chỉ tạo câu thiếu, không xóa clip cũ). Bạn chạy một lệnh. Ước tính 580 clip mất khoảng 30 phút trên CPU (suy từ lần chạy thử, chưa đo trên Windows).

## b. Nhạc

5 bản pop gốc, không lời, tải khi cần.

| # | Dùng ở | Độ dài | Ghi chú |
|---|---|---|---|
| 1 | Điện thoại hằng ngày, màn tiêu đề | vòng 30–45 giây | Nhẹ, không gây mỏi |
| 2 | Bài của [GROUP]: fancam, stream | vòng 30–45 giây | Giai điệu nhận diện nhóm |
| 3 | Fanchant ở concert | 70 giây, không lặp | Đặc tả bên dưới |
| 4 | Cảnh cảm động | vòng 40 giây | Chậm, chừa chỗ cho giọng |
| 5 | Săn vé, chờ hàng | vòng 20–30 giây | Hồi hộp |

**Cách làm (đề xuất):** viết bản nhạc thành dữ liệu (nốt, nhịp, nhạc cụ tổng hợp) và render bằng code trong repo. Nhạc hoàn toàn của studio, sửa được từng nốt. Rủi ro: nghe "điện tử, đơn giản"; vì vậy làm một đoạn mẫu 20 giây của bài 2 cho bạn nghe trước khi làm cả 5. Phương án khác ở mục Owner decisions.

**Bài fanchant cần:**
- Tempo cố định (đề xuất 120 BPM), không đổi giữa bài.
- Bản đồ nhịp sinh ra từ chính dữ liệu bản nhạc: thời điểm (mili giây), loại (chạm hoặc giữ), 40 nhịp theo bảng cân bằng.
- Đoạn gọi và đáp rõ: nhạc cụ dẫn "gọi" một ô nhịp, ô sau để trống giai điệu cho người chơi "đáp", trống vẫn giữ phách.
- Mở đầu đếm 4 phách; đoạn hát cùng là nốt ngân dài.
- Canh giờ theo đồng hồ của `AudioContext`, không theo `setTimeout`. Cài đặt có "độ trễ" (đã có trong gdd) cho tai nghe Bluetooth.
- Tắt tiếng: biển đèn và vòng tròn chạy theo cùng bản đồ nhịp.

**Vòng lặp và định dạng:** MP3 hoặc AAC (`.m4a`), phát qua Web Audio (`decodeAudioData`), lặp bằng `loopStart`/`loopEnd` vì MP3 có khoảng lặng đệm ở đầu cuối. Không dùng Ogg. Việc phát và lặp trên iOS Safari **chưa kiểm**, cần thử trên iPhone ở bản thử fanchant, gồm cả độ lệch nhịp.

## c. Hiệu ứng

Tạo bằng code (Web Audio), 0 byte tải. Ngắn, nhỏ, không đè lên giọng.

| Sự kiện | Tiếng | Dài tối đa |
|---|---|---|
| Thông báo mới | hai nốt "ting" | 0,3 s |
| Gửi tin, đăng bài | "vút" nhẹ | 0,2 s |
| Đếm ngược săn vé | tích mỗi giây, 3 giây cuối cao dần | 0,1 s |
| Mở bán (về 0) | một tiếng bật rõ | 0,3 s |
| Giữ được ghế / mất ghế | lấp lánh / hai nốt trầm mềm | 0,4 s |
| Xé seal, lật card | tiếng giấy bằng nhiễu lọc / "tách" | 0,4 s |
| Ra card bias, mốc thân, sticker | chuỗi nốt vui | 1,2 s |
| Đám đông concert | nhiễu lọc, dâng theo đoạn; chỉ nằm trong nhạc nền concert | theo cảnh |

- **Im lặng:** cuộn bảng tin, chuyển app, tua chữ, chọn câu trả lời, đặt việc vào ô, tổng kết tuần, chạm lightstick trong fanchant (tiếng bấm lệch nhịp do độ trễ sẽ phá nhạc; phản hồi bằng hình và rung nếu máy hỗ trợ).
- Nhiều tiếng cùng lúc: chỉ phát tiếng ưu tiên nhất (mốc > đúng hoặc sai > thông báo > gửi).
- Đám đông làm bằng code dễ nghe như tiếng gió; nếu vậy sẽ xin dùng bản thu CC0 và ghi vào CREDITS.

## d. Khi nào game phát tiếng

1. Không tạo `AudioContext`, không phát gì trước lần chạm hoặc bấm phím đầu tiên. Mọi tiếng đi qua một `AudioContext` duy nhất.
2. Cài đặt: nút tắt tất cả, cộng ba thanh riêng **Giọng**, **Nhạc**, **Hiệu ứng**. Lưu lại giữa các phiên.
3. Giọng không bao giờ chặn nút. Chạm sang câu khác thì dừng giọng cũ. Có nút loa để nghe lại.
4. Phụ đề **luôn hiện**, không có tùy chọn tắt.
5. Khi có giọng: nhạc hạ còn 30%, hiệu ứng không phát đè (chờ hoặc bỏ).
6. Thiếu clip hoặc mạng lỗi: chỉ hiện chữ, không đứng game, không dùng giọng máy của điện thoại.
7. Ẩn tab hoặc khóa máy: dừng mọi tiếng. Quay lại: nhạc chạy tiếp, giọng không tự phát lại; fanchant chơi lại từ đầu.
8. iPhone gạt im lặng: game im theo, không tìm cách lách (hành vi thật của Web Audio khi gạt im lặng **chưa kiểm** trên máy). Game không đọc được nút gạt, nên lần đầu có giọng hiện một dòng nhắc "Bật tiếng để nghe".
9. Một màn thông tin ghi rõ **"Giọng nói trong game do máy tạo"** (license của Supertonic yêu cầu, xem mục f).

**Test bắt buộc khi viết code:** bảng sự kiện → tiếng (gồm cả các sự kiện im lặng); "không có `AudioContext` trước lần chạm đầu"; tắt từng loại thì loại đó không phát; ẩn tab thì dừng; thiếu clip thì không lỗi.

## e. Ngân sách và định dạng

### Clip giọng

| | |
|---|---|
| Định dạng | MP3, mono, 44,1 kHz, 56 kbps (như Office Quest) |
| Âm lượng | -16 LUFS, đỉnh -1,5 dB (`ffmpeg loudnorm`); đã chạy thử, đo được -16,7 đến -17,0 LUFS |
| Kiểm 7 giây | 7 giây ở 56 kbps = 49.415 byte, dưới 60 KB: đã kiểm (ffmpeg) |
| Câu quá 7 giây | Script báo lỗi; writer rút câu, không tăng tốc giọng |
| Dung lượng | Khoảng 34 KB một clip; 580 clip khoảng 20 MB mỗi nhánh, tải từng câu khi cần |

**Đặt tên:** `audio/voice/<nhánh>/<ngôn ngữ>/<người nói>/<mã câu>-<băm>.mp3`
Ví dụ: `audio/voice/kpop/ko/idol1/c6-ment-03-1a2b3c4d.mp3`

- `<nhánh>`: `kpop`, `bl`. `<ngôn ngữ>`: `en`, `ko`. `<người nói>`: `idol1`–`idol5`, `friend-a|b|c`, `actor1`, `actor2`.
- `<băm>` tính từ "phiên bản giọng|câu". Sửa câu hay đổi giọng thì ra file mới, không ghi đè và **không xóa** file cũ.
- Mỗi nhánh và ngôn ngữ có một danh sách clip riêng; test đếm đủ (ngưỡng 8) và kiểm từng file ≤ 60 KB.

### Nhạc và hiệu ứng (ngưỡng 7: tổng ≤ 3 MB, mỗi bản ≤ 500 KB)

| Nhóm | Bitrate | Dự tính |
|---|---|---|
| 4 bản vòng lặp (≤ 45 giây) | 80 kbps | tối đa khoảng 450 KB mỗi bản |
| Bài fanchant 70 giây | 56 kbps mono | 490.467 byte: đã kiểm (ffmpeg). Sát trần 500 KB, không kéo dài thêm |
| Hiệu ứng | code | 0 |
| **Tổng** | | **tối đa khoảng 2,3 MB** |

Không bản nào nằm trong lần tải đầu (ngưỡng 4). Nhạc tính vào 2 MB của chương đầu tiên dùng nó, nên một chương không kéo quá 2 bản mới.

## f. License

Ghi vào `CREDITS.md` khi bạn đã chọn (lúc đó mới sửa file này).

| Thứ | License | Việc phải làm |
|---|---|---|
| Supertonic 3 (model) | OpenRAIL-M: đã kiểm (LICENSE) | Bên cấp phép không đòi quyền trên file tạo ra; người dùng chịu trách nhiệm. Cấm đăng nội dung máy tạo mà không nói rõ, và cấm giả giọng người khác khi không được phép: game ghi "giọng do máy tạo" |
| Supertonic (code, gói `supertonic`) | MIT: đã kiểm (model card, PyPI) | Ghi tên |
| Kokoro-82M, nếu dùng | Apache 2.0: đã kiểm (model card) | Ghi tên |
| Qwen3-TTS, nếu dùng | Apache 2.0: đã kiểm (model card) | Ghi tên, giữ mô tả giọng đã dùng |
| ffmpeg | chỉ dùng để nén trên máy | Không phát hành kèm |
| Nhạc, hiệu ứng viết bằng code | của studio | Ghi "nhạc gốc của studio" |

- **Kho Supertonic đã lưu trữ** (đã kiểm, README GitHub): model chuyển sang `supertone-oss-archive`. Địa chỉ cũ mà gói 1.3.1 dùng hôm nay vẫn tải được; có thể ngừng bất kỳ lúc nào. Sau khi tải lần đầu, nên chép giữ thư mục model ở máy bạn.
- Không đưa model vào repo. Không chép file giọng, bản thu hay bài hát có thật vào repo.

## g. Owner decisions

Trả lời một dòng, ví dụ: "1C 2A 3A 4A". Số 2 trả lời sau khi nghe mẫu.

**1. Ở bản tiếng Anh, idol người Hàn nghe thế nào?** (tính theo GDD đã sửa: 290 câu, gồm khoảng 263 câu idol và 27 câu bạn fandom mỗi ngôn ngữ)

| | Là gì | Số clip mỗi nhánh-năm | Ghi chú |
|---|---|---|---|
| A | Giọng Anh do máy đọc | 580 | Đúng brief |
| B | Idol nói tiếng Hàn, phụ đề Anh | khoảng 317 (bớt khoảng 263) | Giống đời fan quốc tế nhất; phải đổi dòng "Ngôn ngữ" của brief; người chơi không nghe giọng idol bằng tiếng Anh |
| **C (đề xuất)** | A làm mặc định, thêm công tắc "Giữ giọng Hàn cho idol" | 580 (không thêm clip, vì clip Hàn đã có) | Ai thích "đúng chất" thì bật; thêm một mục cài đặt |

**2. Công cụ giọng?** **A (đề xuất, tùy mẫu)** Supertonic 3 cho cả hai · B Kokoro cho tiếng Anh, Supertonic cho tiếng Hàn (idol đổi giọng giữa hai ngôn ngữ, nam yếu) · C Thử Qwen3-TTS (cần cho biết máy có GPU NVIDIA nào; tốn thêm một đợt chuẩn bị).

**3. Cách làm nhạc?** **A (đề xuất)** Viết và render bằng code, nghe một đoạn mẫu trước · B Ghép từ mẫu nhạc cụ CC0 (ấm hơn, phải kiểm license từng bộ; chưa kiểm bộ nào).

**4. iPhone đang gạt im lặng thì sao?** **A (đề xuất)** Game im theo, hiện dòng nhắc · B Giọng idol vẫn phát khi người chơi bấm nút loa (cần thử trên iPhone, chưa chắc làm được).
