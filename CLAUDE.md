# Christ Quest - A Life of Miracle

Game web 3D tiếng Việt về Chúa Giê-su và các sứ đồ, cho trẻ 6-12 tuổi. Người chơi là Ê-li, một nhân chứng.
Trả lời chủ dự án bằng tiếng Việt, xưng "em", gọi "anh". Giờ giấc theo giờ Việt Nam.

## Chạy
- Không có bước build: `npx serve .` rồi mở `index.html`. Three.js r128 (biến toàn cục `THREE`), thẻ `<script>` thường, không dùng ES module.
- `?gfxq=low|mid|high` ép mức đồ họa, `?gfx=0` xem bản hoạt hình cũ. `CQ.dbg.start(i)` trong console nhảy tới chương thứ i (từ 0).

## Triển khai
- Push lên `main` là lên mạng NGAY ở hai nơi: https://jesuslifegame.vercel.app (Vercel) và https://christquest.freedev.app (GitHub Actions qua FTP).
- Luôn làm trên nhánh riêng, push nhánh, đưa anh xem thử, và chỉ gộp vào `main` khi anh đồng ý.

## Cấu trúc (thứ tự nạp trong index.html rất quan trọng)
1. `js/sounds.js`
2. `js/gfx_core.js`: thay constructor của THREE (vật liệu, hộp vát cạnh, đá), sửa ShaderChunk. PHẢI trước `engine.js`.
3. `js/engine.js`: `window.CQ`, toàn bộ luật chơi, hội thoại, giọng đọc, mini-game.
4. `js/gfx.js` (trời, đất, cỏ, nước, hậu kỳ, tự hạ chất lượng), `js/gfx_props.js` (nhà, cây, thú, thuyền, lửa), `js/gfx_people.js` (nhân vật, cánh thiên sứ, đám đông). Phải sau engine và TRƯỚC các chương, vì chúng thay các hàm dựng `CQ.*`.
5. `js/characters.js` (`CQ.CAST`), 18 file `ch*`, 18 file `acts_*`, `js/map_med.js`, `js/extras.js`, cuối cùng là `CQ.boot()`.

`js/hd.js` và `preview_hd.html` là bản xem thử cũ, game không dùng.

## Điều dễ làm hỏng
- Hàm dựng cảnh dùng chung chuỗi ngẫu nhiên `R()`. Thay một hàm thì phải gọi `R()` đúng số lần cũ, nếu không vị trí vật thể trong chương sẽ đổi hết.
- Màu viết theo sRGB; shader đổi sang tuyến tính (`gxLin`). Kênh alpha của vật liệu đặc chứa độ sâu, dùng cho bóng khuất và tia nắng.
- Nhân vật phải giữ `P.legs`, `P.arms`, `P.head`: engine và nhiều chương xoay trực tiếp các phần này. Bình đội đầu phải là con trực tiếp của `P.head`.
- Trong file chương, dùng `window.GX` chứ không dùng `GX` trần.
- Giọng đọc: `audio/voice/<băm FNV-1a của câu>.mp3`. Sửa lời thoại dù một dấu phẩy cũng mất giọng đọc của câu đó. Sau khi sửa lời: `node tools/extract_lines.mjs`, rồi `py tools/make_voice.py` (cần `pip install edge-tts`).
- Nút "Tiếp" khóa tới khi giọng đọc xong (`gateSet`, `gateOpen` trong engine; localStorage `cq-lock`, bật sẵn). Không được để nút kẹt khi thiếu file hoặc iPhone chặn tiếng.
- iPhone Safari: nhạc và giọng chỉ phát sau khi người chơi chạm.

## Quyết định đã chốt với anh
- Người chơi không bao giờ đóng vai Chúa Giê-su.
- Địa danh theo bản Tin Lành (Ca-bê-na-um, không phải Ca-phác-na-um). Không hiện chữ "Bản Truyền Thống 1925".
- Bối cảnh sát Israel thế kỷ 1. Thời gian trong ngày theo Kinh Thánh, không cho chọn, mặc định ban ngày.
- Nhân vật cao 2,5-3 đầu, tươi sáng, da sáng. Chúa Giê-su cười rạng rỡ, mắt nhân từ. Trang phục riêng của Christ Quest, không sao chép nhân vật của kênh khác.
- Dấu "!" và "?" là khối 3D nổi, không có bong bóng thoại. Bấm vào nhân vật để nói chuyện; có nút điều hướng trên màn hình.
- Người bị quỷ ám chỉ thể hiện bằng vòng đen. Nhà tiên tri ghi là "Tiên tri Ê-li" để khỏi nhầm với Ê-li người chơi.
- Việc đơn giản thì giao cho sub-agent dùng model nhỏ để tiết kiệm token.

## Kiểm tra trước khi push
Cần Google Chrome. Lần đầu: `cd tools/test && npm install`. Nếu không tìm thấy Chrome, đặt biến `CHROME` là đường dẫn tới nó.
- `node play.js`: tự chơi cả 36 chương, mỗi dòng phải là `ok`. Một chương hoặc một khoảng: `node play.js "?gfxq=high" 0-3`.
- `node lock.js ok` và `node lock.js miss`: khóa nút Tiếp khi có và khi thiếu file giọng đọc.
- `node shot.js index.html example.json`: chụp ảnh cảnh vào `tools/test/out/`. Dòng lỗi 404 (mp3) và ERR_FAILED (font) là bình thường.

## Việc còn mở
- Chưa đo độ mượt trên iPhone và PC thật, nhất là chương 1 (đoàn thiên binh), 4 và 9.
- Màn hình dọc cỡ điện thoại: thanh nút phía trên che một phần ô nhiệm vụ.
- Trẻ có thể tự tắt khóa nghe trong Cài đặt; đã đề xuất thêm bước xác nhận của phụ huynh, anh chưa chọn.
- Tiến trình chơi lưu theo từng địa chỉ web, nên hai trang không dùng chung tiến trình.
