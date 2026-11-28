# NaiSee — Image System Audit (`image-audit.md`)

**Date:** 2026-11-25

---

## 1. Image Sizing & Quality Standards

| Khu vực | Mobile | Desktop | `object-fit` |
| :--- | :--- | :--- | :--- |
| **Homepage Hero Carousel** | `90vw` (`1372×672`) | `min(66vw, calc(66vh * 1372/672))` | `cover` |
| **Incident Carousel (`/`)** | `82%` card width, `16:9` photo | `24%` card width, `16:9` photo | `cover` |
| **Report Lists (`/reports`, `/my-reports`, `/citizen`)** | Full-width top image (`16:9`) | `162px` / `16:9` thumbnail | `cover` |
| **Report Detail (`/reports/[id]`, `/my-reports/[id]`)** | Full container width (`16:9`) + Lightbox | Full column width (`16:9`) + Lightbox | `contain` |
| **Report New Preview (`/report/new`)** | `clamp(210px, 56vw, 320px)` | `clamp(190px, 26vw, 280px)` | `contain` |
| **Volunteer Task & Verify** | Full card width / large camera preview | `16:9` detail preview + Lightbox | `cover` / `contain` |

## 2. Shared Image Components

1. **`IncidentImage` (`src/components/ui/IncidentImage.tsx`):** Ảnh phản ánh chuẩn hóa với `aspect-ratio`, fallback có ngữ cảnh ("Chưa có hình ảnh") khi thiếu hoặc lỗi tải ảnh, hỗ trợ click mở Lightbox.
2. **`ImageLightbox` (`src/components/ui/ImageLightbox.tsx`):** Modal xem ảnh toàn màn hình hỗ trợ phím `Escape` trên Desktop, chạm đóng dễ dàng trên Mobile, và nút đóng `44×44px`.
