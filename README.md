# Mầm tim ngày sinh nhật

Microsite sinh nhật tương tác dành cho người yêu hoặc crush. Trang chạy bằng HTML, CSS và JavaScript thuần, không cần backend hay bước build.

## Chạy thử

Cách nhanh nhất là mở `index.html`. Một số trình duyệt giới hạn âm thanh khi mở bằng `file://`; khi đó hãy chạy máy chủ tĩnh:

```powershell
python -m http.server 8080
```

Sau đó mở `http://localhost:8080`.

## Cá nhân hóa

Mở `config.js` và sửa các nhóm sau:

- `recipient`: tên và cách gọi người nhận.
- `sender`: tên người gửi.
- `content`: lời mở đầu, lời nhắn ngắn, lời chúc cuối và bức thư đầy đủ.
- `memories`: đường dẫn ảnh, mô tả ảnh, tiêu đề và chú thích.
- `audio`: file nhạc/video, âm lượng và thời điểm hiện end-card ở cuối.
- `lyrics`: lời bài hát cùng timestamp để đồng bộ và chạm-tua.
- `cubeGallery`: tiêu đề và sáu ảnh trên sáu mặt của từng cube 3D.
- `theme`: màu của trải nghiệm.
- `timing`: nhịp chuyển cảnh.

Thay ba ảnh trong `assets/photos/` bằng ảnh của bạn. Có thể dùng JPG, PNG, WebP hoặc SVG. Mỗi ảnh nên dưới 500 KB để điện thoại tải nhanh.

### Dùng nhạc của riêng bạn

Đặt file MP3 hoặc MP4 vào `assets/audio/`, rồi sửa:

```js
audio: {
  enabled: true,
  src: "assets/audio/ten-bai-hat.mp4",
  volume: 0.18,
  loop: false,
  title: "Tên bài hát",
  artist: "Tên nghệ sĩ",
  endCardLeadTime: 6.5
}
```

`endCardLeadTime` là số giây trước khi video kết thúc mà hình được thay bằng end-card của website; âm thanh vẫn phát đến hết. Tính năng này dùng để ẩn phần hình kết thúc không muốn hiển thị, chẳng hạn watermark/logo cuối video. Chỉ dùng bài hát bạn có quyền chia sẻ.

Timestamp lyric đặt theo giây và có thể chỉnh từng câu trong `lyrics.lines`. Nếu toàn bộ lời chạy sớm hoặc trễ như nhau, chỉ cần đổi `lyrics.offset`:

```js
lyrics: {
  offset: 0,
  lines: [
    { time: 4.8, section: "Verse 1", text: "Câu đầu tiên" },
    { time: 10.2, text: "Câu tiếp theo" }
  ]
}
```

Số dương làm lyric sáng sớm hơn so với video; số âm làm lyric sáng trễ hơn.

### Thay ảnh trên cube 3D

Mỗi khối trong `cubeGallery` nhận đúng sáu đường dẫn ảnh, lần lượt cho mặt trước, sau, phải, trái, trên và dưới:

```js
{
  title: "Kỷ niệm của anh và em",
  images: [
    "assets/photos/01.webp",
    "assets/photos/02.webp",
    "assets/photos/03.webp",
    "assets/photos/04.webp",
    "assets/photos/05.webp",
    "assets/photos/06.webp"
  ]
}
```

Bạn có thể thêm tối đa sáu cube. Trên điện thoại chúng tự xếp dọc và thu nhỏ.

## Kiểm tra

Máy cần Node.js 22 trở lên để chạy bộ kiểm tra; website không cần Node.js khi sử dụng.

```powershell
npm run verify
```

Bộ kiểm tra xác nhận cú pháp JavaScript, cấu trúc bảy scene, nội dung truy cập được, reduced motion và sự tồn tại của ảnh cấu hình.

Để chạy smoke test bằng Chrome hoặc Edge headless:

```powershell
npm run test:browser
```

Smoke test dùng viewport mobile `320×700` và desktop `1440×900`, đi qua bảy scene, mở album, mở thư, phát lại và kiểm tra lỗi runtime. Ảnh render nằm trong `tests/artifacts/`.

## Triển khai

Có thể đưa nguyên thư mục lên GitHub Pages, Netlify, Vercel hoặc bất kỳ static hosting nào. Không đưa ảnh riêng tư lên repository public nếu người trong ảnh chưa đồng ý.

`config.js` được tải xuống trình duyệt như mọi tệp JavaScript khác. Tên, lời chúc, thư và đường dẫn ảnh trong đó đều có thể bị người truy cập xem. Không đặt ngày sinh đầy đủ, mật khẩu, số điện thoại hoặc nội dung nhạy cảm vào cấu hình nếu trang được triển khai công khai. URL khó đoán không thay thế cho xác thực.

Trang hỗ trợ các phiên bản Chrome, Edge, Firefox và Safari hiện đại có native `<dialog>`. Nếu album hoặc bức thư không mở, hãy cập nhật trình duyệt.

## Nguồn tham khảo

Thiết kế học cách tổ chức hành trình nhiều cảnh từ các dự án có giấy phép rõ ràng, nhưng phần SVG tim, cây, bánh, state machine, âm thanh và confetti trong source này được viết riêng. Xem `THIRD_PARTY_NOTICES.md`.
