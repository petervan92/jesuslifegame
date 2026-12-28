# Christ Quest - A Life of Miracle

Game phiêu lưu 3D trên web về cuộc đời Chúa Giê-su, dành cho thiếu nhi 6-12 tuổi. Người chơi là nhân chứng đi theo câu chuyện.

- Mở `index.html` qua một máy chủ tĩnh (ví dụ `npx serve .`) để chơi.
- `js/engine.js`: engine dùng chung (cảnh 3D, dấu dẫn hướng, hội thoại, mini-game, trang kể chuyện).
- `js/characters.js`: bảng nhân vật. Sửa màu, râu, khăn, kích thước ở đây; hoặc thay bằng model `.glb` (hướng dẫn ở đầu file).
- 36 chương: 18 chương về Chúa Giê-su (`ch*.js`) và 18 chương về các sứ đồ (`acts_*.js`). 18 chương đầu sắp theo trình tự (số chương nằm trong trường `no` của từng file):
  1 `ch1_bethlehem` · 2 `ch2_jordan` · 3 `ch3_wilderness` · 4 `ch4_capernaum` · 5 `ch_cana` · 6 `ch_nicodemus` · 7 `ch_samaria` · 8 `ch_bethesda` · 9 `ch5_galilee` · 10 `ch_gerasa` · 11 `ch_jairus` · 12 `ch_transfig` · 13 `ch_blind` · 14 `ch_shepherd` · 15 `ch6_road` · 16 `ch_footwash` · 17 `ch7_jerusalem` · 18 `ch8_risen`
- Đồ họa 3D (nạp trong `index.html`, áp dụng cho mọi chương, không cần sửa file chương):
  - `js/gfx_core.js`: vật liệu và ánh sáng vật lý, texture đá, đất, cỏ sinh bằng code. Phải nạp TRƯỚC `engine.js`.
  - `js/gfx.js`: trời, mây, nắng, mặt đất, cỏ, nước, hậu kỳ (HDR, bloom, bóng khuất, tia nắng), tự hạ chất lượng khi máy chậm.
  - `js/gfx_props.js`: nhà, cây, thuyền, chiên, lừa ngựa, lửa, mộ đá, chim bướm. `js/gfx_people.js`: nhân vật, nét mặt, đám đông.
  - Mức đồ họa nằm trong Cài đặt (Tự động, Cao, Vừa, Nhẹ), lưu ở localStorage `cq-gfx`. Thử nhanh bằng `?gfxq=low`; tắt hẳn để xem bản cũ bằng `?gfx=0`.
  - `js/hd.js` và `preview_hd.html` là bản xem thử cũ, game chính không dùng nữa.
- `js/sounds.js`, `audio/`, `soundboard.html`, `CREDITS.md`: âm thanh và nguồn.
- `jesus.html`: bản prototype 2D ban đầu.

Kinh Thánh trích theo Bản Truyền Thống 1925 (không hiện tên bản dịch trong game).

Nghe hết mới được bấm Tiếp: nút "Tiếp" khóa cho tới khi giọng đọc xong. Bật sẵn, tắt trong Cài đặt (localStorage `cq-lock`).
