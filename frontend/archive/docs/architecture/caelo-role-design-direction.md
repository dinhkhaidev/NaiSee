# CHẠM PHỐ — HƯỚNG THIẾT KẾ GIAI ĐOẠN TIẾP THEO (CAELO-INSPIRED ROLE EXPERIENCES)

> **Tham chiếu thị giác nghiên cứu:** `https://demo.codeandchill.store/caelo/`  
> **Phạm vi tài liệu:** Định hướng thiết kế cho giai đoạn nâng cấp tiếp theo của 3 phân hệ vai trò (Chính quyền Civic CRM, Tình nguyện viên Field Ops, Công dân Auth & Account) sau khi Landing Page hoàn tất nghiệm thu chất lượng thị giác.

---

## 1. Phân tích Ngôn ngữ Thiết kế Caelo (Từ kết quả kiểm tra trình duyệt thực tế)

Qua quá trình khảo sát trực tiếp giao diện vận hành của Caelo trên trình duyệt:
- **Thanh điều hướng ngang dạng viên thuốc (Command Pill Bar):** Đặt toàn bộ định hướng nghiệp vụ cùng bộ đếm trực tiếp (`Overview`, `Tasks 4`, `SLA 2`), tích hợp tìm kiếm nhanh, đồng hồ thời gian thực theo múi giờ địa phương, nút chuyển giao diện Sáng/Tối và nút hành động chính nổi bật.
- **Bố cục vận hành bất đối xứng (8/4 Operational Split):** Khung bản đồ/không gian trực quan chiếm 8 cột bên trái, kết hợp thanh tiến trình tác vụ trực tiếp 4 cột bên phải với thanh tiến độ ngang rõ ràng cho từng đầu việc đang diễn ra.
- **Thẻ dữ liệu cô đọng (Compact Telemetry Cards):** Không dùng thẻ rỗng trang trí; mỗi ô KPI đi kèm biểu đồ đường/miền tinh gọn, trạng thái quá hạn cảnh báo rõ nhưng tiết chế.
- **Dòng sự kiện bàn trực (Desk Activity & Readiness):** Nhật ký hoạt động theo thời gian thực gắn liền với trạng thái sẵn sàng của từng đội ngũ chuyên trách.

---

## 2. Chuyển hóa Ngôn ngữ Caelo sang Hệ sinh thái Chạm Phố

### A. Phân hệ Chính quyền — Civic CRM (`/admin`)
- **Bảng Tổng quan Điều hành:** Áp dụng bố cục Bản đồ Trấn Biên thời gian thực (8 cột) song hành cùng bảng "Sự cố đang điều phối" (4 cột) hiển thị thanh tiến trình cam kết SLA (`Tiếp nhận → Xác minh → Đang thi công → Nghiệm thu`).
- **Hộp thư Sự cố & Case 360:** Hiển thị mật độ thông tin cao, phân tách bằng đường kẻ mảnh `1px`, tích hợp ngăn kéo chi tiết ngữ cảnh (Contextual Detail Drawer) để đối chiếu ảnh Trước/Sau và lịch sử kiểm toán mà không mất ngữ cảnh danh sách.
- **Đồng bộ Bảng màu:** Sử dụng hệ màu Sáng mặc định (Light-First Blue & Cyan: `#F6FCFE`, `#FFFFFF`, `#0077B6`, `#00B4D8`, `#03045E`) và chế độ Tối chuyên dụng (`#020824`, `#041646`, `#48CAE4`) cho ca trực đêm.

### B. Phân hệ Tình nguyện viên — Field Operations (`/volunteer`)
- **Thiết kế Ưu tiên Di động Ngoài trời:** Thẻ nhiệm vụ độ tương phản cao dưới ánh nắng, hiển thị khoảng cách mét/km, mức ưu tiên, nút nhận việc độc quyền và quy trình chụp ảnh xác minh 3 trạng thái (`Xác nhận đúng` / `Đã xử lý trước đó` / `Không chính xác`).
- **Thanh tiến trình nhiệm vụ:** Lấy cảm hứng từ thanh chặng hành trình của Caelo để thể hiện rõ `Nhận lệnh → Di chuyển → Check-in GPS → Gửi bằng chứng`.

### C. Phân hệ Định danh & Tài khoản Công dân (`/auth`, `/citizen/access`, `/my-reports`)
- **Thiết kế Sáng, Nhẹ, Tin cậy:** Không ép buộc đăng ký mật khẩu khi gửi phản ánh hiện trường; hỗ trợ xác thực OTP số điện thoại để đồng bộ hồ sơ đa thiết bị và nhận thông báo kết quả xử lý.
