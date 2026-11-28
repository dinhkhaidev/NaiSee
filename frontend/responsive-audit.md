# NaiSee — Responsive Audit (`responsive-audit.md`)

**Date:** 2026-11-25  
**Target Viewports:** `1920×1080`, `1440×900`, `1280×800`, `1024×768`, `768×1024`, `430×932`, `390×844`, `360×780`

---

## 1. Findings Across Experience Shells

| Khu vực / Route | Vấn đề trên Mobile / Tablet | Giải pháp tối ưu |
| :--- | :--- | :--- |
| **`/reports`, `/my-reports`, `/citizen`** | `@media (max-width: 600px)` thu nhỏ ảnh thẻ thành `88px` / `104px` bên trái, khó nhìn rõ sự cố | Chuyển thẻ trên Mobile thành **cột dọc (1-column Image-First)**: ảnh full chiều ngang phía trên tỷ lệ `16:9`, nội dung & badge bên dưới |
| **`/` (Homepage)** | Đã tốt: Hero carousel `90vw`, Recent Reports `82%` cuộn ngang, Map preview 10km | Giữ nguyên thiết kế đã duyệt, đảm bảo zero horizontal overflow & touch target $\ge 44\text{px}$ |
| **`/report/new`** | Khung preview ảnh `.photo` trên Mobile hơi thấp (`clamp(150px, 30vw, 230px)`) | Tăng chiều cao preview ảnh trên Mobile lên `clamp(210px, 56vw, 320px)` để xem rõ ảnh chụp trước khi gửi |
| **`/reports/[id]`, `/my-reports/[id]`** | Ảnh chi tiết cần hỗ trợ nhấn mở xem toàn màn hình (Lightbox) | Tích hợp `ImageLightbox` cho phép chạm để phóng to ảnh hiện trường & Before/After |
| **`/volunteer` & `/volunteer/tasks/[id]`** | Mobile field-ops tốt; cần giữ camera/GPS sticky actions & ảnh sự cố rõ ràng | Đảm bảo ảnh trong thẻ nhiệm vụ & chi tiết có fallback chuẩn và mở được Lightbox |
| **`/admin/*`** | Desktop CRM 1360px gọn; Mobile dùng drawer navigation & card list | Đảm bảo không tràn ngang bảng biểu trên Mobile (`overflow-x: auto` / card fallback) |
