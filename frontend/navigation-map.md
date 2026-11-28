# NaiSee — Navigation Map (`navigation-map.md`)

**Date:** 2026-11-25  
**Scope:** 40 UI Routes + 1 API Endpoint across 4 Experience Shells

---

## 1. Public Portal Navigation Flow

```text
CivicHeader (Logo · Trang chủ · Phản ánh · Bản đồ · Phản ánh của tôi · Tra cứu · Hướng dẫn · A-/A/A+ · Gửi phản ánh · Đăng nhập)
├── / (Homepage)
│   ├── HeroCenterFocusCarousel → /report/new, /my-reports, /tra-cuu
│   ├── #phan-anh (Cuộn ngang) → /reports, /reports/[id]
│   ├── #map (HomeMapPreview 10km) → /nearby-reports, /reports/[id]
│   └── WardSummary (Biểu đồ tròn) → /transparency
├── /reports → /reports/[id] (giữ back navigation)
├── /nearby-reports → /reports/[id]
├── /tra-cuu → /my-reports/[code] hoặc /reports/[id] + /my-reports
├── /huong-dan → /report/new, /nearby-reports, /tra-cuu
└── /transparency → /reports
```

---

## 2. Authentication & Role Gateway

```text
/auth (Gateway chung)
├── /citizen/access (Phone OTP) ──▶ /citizen (hoặc return-to URL)
├── /volunteer/login ─────────────▶ /volunteer
└── /admin/login ─────────────────▶ /admin
```

---

## 3. Citizen Portal Navigation Flow

```text
/citizen (Citizen Dashboard)
├── /report/new (3 bước) → /report/success/[code] → /my-reports/[code]
├── /my-reports (alias: /citizen/reports) → /my-reports/[id] (Timeline, Before/After, Đánh giá)
├── /citizen/notifications (Phân trang + Lọc Đọc/Chưa đọc + Loại) → /reports/[code]
└── /citizen/profile (alias: /citizen/settings) → Hồ sơ + Cài đặt (Sáng/Tối, A-/A/A+, High Contrast, SMS/Zalo)
```

---

## 4. Volunteer Workspace Navigation Flow

```text
Volunteer Masthead (Logo · A-/A/A+ · Theme · Trang công dân) + VolunteerNavigation (Nhiệm vụ · Lịch sử xác minh · Cá nhân)
├── /volunteer (alias: /volunteer/tasks)
│   ├── KPI Summary + Active Task Banner + Filter + Phân trang (5/trang)
│   ├── /volunteer/tasks/[id] (Chi tiết, Google Maps, Check-in)
│   └── /volunteer/tasks/[id]/verify (Ảnh, GPS, Kết quả xác minh)
├── /volunteer/history (Thống kê + Lọc + Nhật ký) → /volunteer/tasks/[id]
└── /volunteer/profile (alias: /volunteer/settings) → Hồ sơ + Radar + Cài đặt hiển thị
```

---

## 5. Admin Civic CRM Navigation Flow

```text
Admin Sidebar + Command Bar (Tìm kiếm · Đồng hồ · A-/A/A+ · Theme · Thông báo)
├── /admin (alias: /officer) — Dispatch Center
├── /admin/reports → /admin/reports/[id] (Case 360) → /admin/reports/[id]/resolve (Nghiệm thu)
├── /admin/assignments — Điều phối lực lượng (TNV & Đội công ích)
├── /admin/sla — Giám sát hạn mức SLA
├── /admin/volunteers — Quản lý tình nguyện viên
├── /admin/citizens — Quản lý công dân (bảo vệ PII)
├── /admin/map — Bản đồ điều hành toàn màn hình
├── /admin/analytics — Phân tích & Thống kê 4 khu phố
├── /admin/audit — Nhật ký kiểm toán (Audit Log)
└── /admin/settings — Cấu hình hệ thống
```

---

## 6. Redirect Aliases (Verified No Loops)

| Alias Route | Target Route |
| :--- | :--- |
| `/citizen/reports` | `/my-reports` |
| `/citizen/settings` | `/citizen/profile` |
| `/volunteer/tasks` | `/volunteer` |
| `/volunteer/settings` | `/volunteer/profile` |
| `/officer` | `/admin` |
