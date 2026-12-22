# MusicPlay

Thư viện video nhạc YouTube cá nhân, viết bằng HTML, CSS và JavaScript thuần.

## Chạy trên máy

Cần Python 3. Trong thư mục dự án, chạy

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Mở [MusicPlay](http://127.0.0.1:8765/). Dùng cùng địa chỉ và cổng để truy cập cùng thư viện đã lưu.

## Sử dụng

- Chọn **Thêm video**, dán link YouTube và lấy thông tin tự động hoặc nhập tên, nghệ sĩ.
- Chọn các mục để phân loại. Có thể tạo playlist, thể loại và mục khác ngay trong hộp thoại.
- Mở rộng nhóm Ca sĩ, Thể loại hoặc Playlist trong menu để xem và thêm mục con. Dấu **+** cạnh Bộ sưu tập tạo nhóm lớn.
- Dùng nút trái tim trên trình phát để thêm hoặc bỏ video khỏi mục Yêu thích.
- Tìm theo tên video, nghệ sĩ hoặc tên mục. Tìm kiếm hỗ trợ tiếng Việt không dấu.
- Chọn ảnh video để phát, dùng thanh phát để chuyển bài, tạm dừng hoặc bật/tắt tự chuyển.
- Dùng biểu tượng trái tim để đánh dấu yêu thích. Mục **Nghe nhiều** xếp theo lượt chọn phát trên trình duyệt.
- Nút ba chấm trên thẻ mở phần chỉnh sửa và xóa video.
- Nhấn nút giao diện để chuyển lần lượt theo máy, sáng và tối. Trên điện thoại, mở menu để duyệt các mục.
- Kéo cạnh phải của menu để đổi chiều rộng. Khung phát nằm ở cuối vùng nội dung. Kéo tay nắm bên trái để di chuyển ngang và tay nắm bên phải để đổi chiều rộng, chiều cao video. Có thể dùng phím mũi tên khi tay nắm được chọn.
- YouTube yêu cầu trình phát nhúng hiển thị khi phát bằng API. Có thể mở video trực tiếp trên YouTube bằng ảnh thu nhỏ trên thanh phát. Quảng cáo trong trình phát do YouTube quản lý.
- **Tất cả video** là trang mặc định, hiển thị toàn bộ video đã lưu.
- Menu bên trái có chức năng sao lưu và nhập tệp JSON. Khi nhập, video đã có được giữ nguyên.

## Lưu trữ và phát

Thư viện được lưu trong trình duyệt bằng localStorage và IndexedDB. Khi mở lại, ứng dụng ưu tiên bản có thời điểm lưu mới hơn. Các tab cùng địa chỉ nhận thay đổi localStorage từ nhau. Dùng nút **Kiểm tra lưu trữ** trong menu để kiểm tra dữ liệu đọc lại được và yêu cầu trình duyệt giữ dữ liệu lâu dài nếu được hỗ trợ.

Hãy mở cùng địa chỉ GitHub Pages bằng cùng trình duyệt và hồ sơ. Trình duyệt tích hợp trong ứng dụng nhắn tin và chế độ riêng tư có thể không giữ dữ liệu sau khi đóng. Quyền lưu bền vững do trình duyệt quyết định. Dữ liệu có thể mất khi xóa dữ liệu trang web. Dùng **Sao lưu** để giữ tệp JSON và **Nhập sao lưu** để khôi phục. GitHub Pages không ghi dữ liệu người dùng vào repo và không đồng bộ giữa thiết bị.

Trình phát dùng YouTube IFrame API và cần kết nối Internet. Một số video có thể không cho phép nhúng hoặc bị giới hạn theo khu vực. Thông tin tự động lấy từ YouTube oEmbed khi khả dụng. Video được phát từ YouTube, không tải về máy.

## Cấu trúc

- `index.html` là khung giao diện và các hộp thoại.
- `css/app.css` chứa giao diện, theme và bố cục responsive.
- `js/main.js` điều phối giao diện, tìm kiếm và thao tác thư viện.
- `js/modules/library-store.js` quản lý lưu trữ và xử lý link.
- `js/modules/durable-storage.js` lưu bản sao IndexedDB và đọc lại khi mở trang.
- `js/modules/player.js` điều khiển YouTube Player.
- `js/modules/resize-layout.js` xử lý kích thước menu và trình phát.
- `js/modules/collections.js` quản lý nhóm và mục con, đồng thời chuyển dữ liệu cũ vào nhóm tương ứng.
- `js/modules/icons.js` chứa biểu tượng SVG.
- `js/data/videos.js` cung cấp 23 video ban đầu khi chưa có thư viện đã lưu.

## Kiểm thử

Với Node.js 18 trở lên, chạy `npm test` để kiểm tra xử lý link, chuẩn hóa tiếng Việt và lưu thư viện.
