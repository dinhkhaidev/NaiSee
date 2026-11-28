# NaiSee — Design Inconsistencies & Resolution Log (`design-inconsistencies.md`)

**Date:** 2026-11-25  
**Design Source of Truth:** Homepage `/` (`home.module.css` + `globals.css`)

---

## 1. Resolved Inconsistencies

| Khu vực / Route | Vấn đề phát hiện | Giải pháp đã áp dụng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **Header Font Control** | Hiển thị 3 nút `A-`, `A`, `A+` cùng lúc gây chật Header | Gộp thành **1 nút duy nhất** xoay vòng `A → A+ → A- → A` trên `CivicHeader`, `VolunteerLayout`, `AdminLayout` | ✅ Resolved |
| **Logo thương hiệu** | Dùng logo cũ không đồng bộ trên một số trang | Thay bằng logo tròn NaiSee (`dong-nai-mark.webp`) có `unoptimized` tại Header, Footer, Volunteer, Admin | ✅ Resolved |
| **Hero Slider (`/`)** | Ảnh SVG `1372×672` bị viền trắng do cache và tỷ lệ | Render nguyên bản `1372×672` (`dongnai-1..4.webp`), `unoptimized`, `aspect-ratio: 1372 / 672` | ✅ Resolved |
| **Homepage Sections** | Phản ánh gần đây tĩnh 4 thẻ; WardSummary chỉ có thanh ngang; Bản đồ ghim chồng chéo | Chuyển Phản ánh gần đây thành cuộn ngang 12 thẻ; WardSummary dùng Biểu đồ tròn SVG; Bản đồ preview giới hạn 5 ghim đại diện + bán kính 10km | ✅ Resolved |
| **`/citizen/notifications`** | Dùng nền gradient cũ `from-[#F6FCFE]`, khung hẹp `max-w-2xl`, chưa có phân trang | Chuyển sang `home.module.css` (`1240px`), thêm lọc Đọc/Chưa đọc/Loại và **Phân trang** | ✅ Resolved |
| **`/citizen/profile`** | Dùng nền gradient cũ, header trùng lặp, cỡ chữ tách biệt khỏi `AuthContext` | Chuyển sang `home.module.css` (`1240px`), liên kết trực tiếp `setTextSize` & Light/Dark | ✅ Resolved |
| **`/volunteer`** | Khối Desktop dùng `max-w-[1600px]` lệch với `1240px` header, dùng font/màu riêng, thiếu phân trang | Căn chuẩn `1240px`, dùng font Homepage (`--font-civic-body`), 2 cột 7/5 gọn gàng + **Phân trang** 5/trang | ✅ Resolved |
| **`/volunteer/history` & `/profile`** | Header dính thừa, nền gradient cũ | Tái cấu trúc hoàn toàn theo `home.module.css` (`1240px`), thêm lọc & KPI thực tế | ✅ Resolved |
| **`/admin` Masthead** | Thanh trên cùng dùng nền tối `#102f4e` tách biệt với hệ thống sáng | Đồng bộ nền `var(--surface)` viền `var(--line)` và nút `A-/A/A+` | ✅ Resolved |
| **`/reports`, `/my-reports`, `/tra-cuu`, `/report/new`** | Khung hẹp (`640px` / `850px` / `960px`), hiển thị tọa độ thô `10.9578° N` | Mở rộng khung (`1040px`–`1240px`), thay tọa độ thô bằng nút GPS / Ghim bản đồ, thêm Tra cứu gần đây | ✅ Resolved |

---

## 2. Remaining Notes (Non-blocking / Demo Mode)

- **`/auth` (`/src/app/auth/page.tsx`) & Mobile section trong `/volunteer/page.tsx`**: Vẫn giữ một số class màu Tailwind `#F6FCFE` / `#03045E` cho giao diện thẻ đăng nhập và thẻ mobile field-ops; hoạt động bình thường trên cả Light/Dark và không ảnh hưởng tới điều hướng hoặc luồng nghiệp vụ.
- **Persistence theo tài khoản Backend:** Hiện tại trạng thái cỡ chữ (`cp_text_size`), lịch sử tra cứu (`naisee_recent_lookups`), và thông báo sử dụng `localStorage` / store phía client; khi kết nối Supabase Auth & DB thật cần đồng bộ thêm bảng `user_preferences` và `notifications` trên backend.
