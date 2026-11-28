# NAISEE — DANH SÁCH TOÀN BỘ ROUTES (ĐƯỜNG DẪN) HỆ THỐNG

Danh sách đường dẫn theo từng cổng trải nghiệm. Xem [`NaiSee/src/app/`](NaiSee/src/app/) để đối chiếu với các route hiện tại.

---

## 1. Cổng Thông Tin Công Cộng (Public Portal)

| STT | Đường dẫn (Route) | Mô tả chức năng |
| :-: | :--- | :--- |
| 1 | `/` | **Trang chủ:** Bản tin thời tiết/lưu ý, Hero Center Focus Carousel (4 ảnh Đồng Nai), Phản ánh gần đây (cuộn ngang), Bản đồ 10km xem trước, Thống kê biểu đồ tròn (`WardSummary`). |
| 2 | `/reports` | **Danh sách phản ánh công khai:** Tìm kiếm, lọc theo lĩnh vực/khu phố/thời gian/trạng thái, có phân trang. |
| 3 | `/reports/[id]` | **Chi tiết phản ánh công khai:** Ảnh Before/After, tiến độ xử lý, đánh giá hài lòng 1–5 sao, khiếu nại mở lại. |
| 4 | `/nearby-reports` | **Bản đồ phản ánh quanh tôi:** Lọc theo Khu phố, bật vị trí **Gần tôi (10km)**, xem cụm điểm trên bản đồ Leaflet. |
| 5 | `/tra-cuu` | **Tra cứu bằng mã hồ sơ:** Nhập mã (`CP-2026-XXXX`) để xem tiến độ và danh sách tra cứu gần đây. |
| 6 | `/huong-dan` | **Hướng dẫn gửi phản ánh:** Quy trình 3 bước chụp ảnh, ghim vị trí và theo dõi kết quả. |
| 7 | `/transparency` | **Cổng dữ liệu minh bạch:** Cam kết SLA và chỉ số xử lý công khai của Phường Trấn Biên. |

---

## 2. Cổng Định Danh & Đăng Nhập (Auth Gateway)

| STT | Đường dẫn (Route) | Mô tả chức năng |
| :-: | :--- | :--- |
| 8 | `/auth` | **Cổng đăng nhập tập trung:** Chuyển đổi nhanh vai trò demo (Người dân, Tình nguyện viên, Cán bộ) hoặc đăng nhập. |
| 9 | `/citizen/access` | **Đăng nhập công dân (Phone OTP):** Truy cập không mật khẩu bằng số điện thoại. |
| 10 | `/volunteer/login` | **Đăng nhập Tình nguyện viên:** Cổng xác thực đoàn viên Phường Trấn Biên. |
| 11 | `/admin/login` | **Đăng nhập Cán bộ / Admin:** Cổng xác thực công vụ UBND Phường Trấn Biên. |

---

## 3. Cổng Người Dân (Citizen Portal)

| STT | Đường dẫn (Route) | Mô tả chức năng |
| :-: | :--- | :--- |
| 12 | `/citizen` | **Bảng điều khiển Người dân:** 4 thẻ KPI tổng quan, nhắc đánh giá, lọc và xem danh sách hồ sơ của tôi. |
| 13 | `/report/new` | **Gửi phản ánh mới (3 bước):** Chụp/tải ảnh (gợi ý AI Vision), ghim bản đồ/GPS, nhập thông tin & phát hiện trùng lặp 50m. |
| 14 | `/report/success/[code]` | **Xác nhận gửi thành công:** Cấp mã hồ sơ độc bản `CP-...` và liên kết theo dõi. |
| 15 | `/my-reports` | **Phản ánh của tôi:** Theo dõi danh sách phản ánh đã gửi và hàng đợi đồng bộ offline. |
| 16 | `/my-reports/[id]` | **Chi tiết phản ánh của tôi:** Timeline tiến độ chi tiết, ảnh hiện trường, đánh giá & phản hồi. |
| 17 | `/citizen/reports` | **Điều hướng danh sách phản ánh cá nhân:** Chuyển hướng thống nhất về `/my-reports`. |
| 18 | `/citizen/notifications` | **Hộp thư thông báo:** Lọc Đã đọc/Chưa đọc/Loại thông báo, đánh dấu đã đọc và mở nhanh hồ sơ. |
| 19 | `/citizen/profile` | **Hồ sơ & Cài đặt công dân:** Thông tin cá nhân, chọn Sáng/Tối, Cỡ chữ (`A-`/`A`/`A+`), Tương phản cao, SMS/Zalo. |
| 20 | `/citizen/settings` | **Cài đặt công dân:** Chuyển hướng thống nhất về `/citizen/profile`. |

---

## 4. Không Gian Tác Nghiệp Tình Nguyện Viên (Volunteer Workspace)

| STT | Đường dẫn (Route) | Mô tả chức năng |
| :-: | :--- | :--- |
| 21 | `/volunteer` | **Bảng tác chiến thực địa:** 4 thẻ KPI, bộ lọc tab/lĩnh vực, danh sách nhiệm vụ có phân trang (5/trang) & khung chi tiết bên phải (Desktop) + giao diện Mobile. |
| 22 | `/volunteer/tasks` | **Danh sách nhiệm vụ:** Chuyển hướng thống nhất về `/volunteer`. |
| 23 | `/volunteer/tasks/[id]` | **Chi tiết nhiệm vụ:** Thông tin sự cố, ảnh dân gửi, vị trí, chỉ đường Google Maps, nút nhận việc / check-in. |
| 24 | `/volunteer/tasks/[id]/verify` | **Biên bản xác minh thực địa:** Chụp/tải ảnh bằng chứng, check-in GPS, chọn kết quả (`confirmed` / `already_fixed` / `invalid`) và gửi duyệt. |
| 25 | `/volunteer/history` | **Lịch sử xác minh:** Thống kê đóng góp, tìm kiếm, lọc lĩnh vực/trạng thái và nhật ký các nhiệm vụ đã tham gia. |
| 26 | `/volunteer/profile` | **Hồ sơ & Cài đặt Đoàn viên:** Thông tin đơn vị, điểm cống hiến, bán kính quét radar, âm thanh, camera, giao diện & cỡ chữ. |
| 27 | `/volunteer/settings` | **Cài đặt Tình nguyện viên:** Chuyển hướng thống nhất về `/volunteer/profile`. |

---

## 5. Trung Tâm Điều Hành Cán Bộ / Quản Trị (Admin Civic CRM)

| STT | Đường dẫn (Route) | Mô tả chức năng |
| :-: | :--- | :--- |
| 28 | `/admin` | **Tổng quan điều hành (Dispatch Center):** Thống kê xử lý, hàng chờ ưu tiên, bản đồ tác chiến và hoạt động gần đây. |
| 29 | `/officer` | **Điều hướng cổng Cán bộ:** Chuyển hướng thống nhất về `/admin`. |
| 30 | `/admin/reports` | **Hộp thư sự cố (Incident Inbox):** Bảng quản lý toàn bộ phản ánh, lọc đa chiều, tìm kiếm và thao tác nhanh. |
| 31 | `/admin/reports/[id]` | **Chi tiết hồ sơ 360°:** Kiểm tra ảnh ban đầu – ảnh TNV xác minh – ảnh thi công, phân công và cập nhật trạng thái. |
| 32 | `/admin/reports/[id]/resolve` | **Nghiệm thu & Đóng hồ sơ:** Đối chiếu Before/After và phê duyệt hoàn thành. |
| 33 | `/admin/assignments` | **Phân công lực lượng:** Điều phối Tình nguyện viên và Đội công ích chuyên trách theo khu vực. |
| 34 | `/admin/sla` | **Giám sát hạn mức SLA:** Theo dõi các hồ sơ sắp đến hạn / quá hạn theo từng loại sự cố. |
| 35 | `/admin/volunteers` | **Quản lý Tình nguyện viên:** Danh sách đoàn viên, điểm tin cậy và khóa/mở quyền tác nghiệp. |
| 36 | `/admin/citizens` | **Quản lý Cộng đồng công dân:** Thống kê đóng góp, bảo vệ dữ liệu riêng tư (PII). |
| 37 | `/admin/map` | **Bản đồ điều hành toàn màn hình:** Theo dõi cụm sự cố toàn địa bàn theo danh mục và trạng thái. |
| 38 | `/admin/analytics` | **Phân tích & Thống kê:** Biểu đồ hiệu suất xử lý và phân bố theo 4 khu phố. |
| 39 | `/admin/audit` | **Nhật ký kiểm toán (Audit Log):** Ghi nhận lịch sử thay đổi trạng thái, tác nhân và thời gian. |
| 40 | `/admin/settings` | **Cấu hình hệ thống:** Thiết lập giờ SLA theo danh mục và công cụ đặt lại dữ liệu kiểm thử. |

---

## 6. API Endpoints

| STT | Đường dẫn (Route) | Phương thức | Mô tả chức năng |
| :-: | :--- | :---: | :--- |
| 41 | `/api/reports/classify-image` | `POST` | Phân tích ảnh hiện trường bằng **Gemini Vision** để gợi ý loại sự cố (khi cấu hình `GEMINI_API_KEY`). |
