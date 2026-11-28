# CHẠM PHỐ — KIẾN TRÚC HỆ THỐNG BA PHÂN HỆ VÀ VÒNG ĐỜI SỰ CỐ ĐÔ THỊ
## (Three-Role Architecture, Shared Incident Lifecycle & Civic CRM Blueprint)

> **Dự án:** Nền tảng Phản ánh & Xử lý Hiện trường Đô thị Thông minh (Smart City Incident Reporting Platform)  
> **Địa bàn:** Phường Trấn Biên, TP. Biên Hòa, Tỉnh Đồng Nai  
> **Kiến trúc cốt lõi:** *Một Nền Tảng — Ba Trải Nghiệm — Một Vòng Đời Sự Cố Đồng Nhất*  
> **Tác giả:** Ban Kiến Trúc Công Nghệ & Trải Nghiệm Người Dùng Chạm Phố  
> **Ngày lập:** 24/11/2026  

---

## 1. TỔNG QUAN HIỆN TRẠNG KIẾN TRÚC (EXISTING ARCHITECTURE AUDIT)

### 1.1. Cấu trúc mã nguồn hiện tại
- **Framework:** Next.js 16.3.5 (App Router, Turbopack) + React 19 + TypeScript 5.
- **Styling & Design Tokens:** Tailwind CSS v4, Radix UI Primitives, Lucide Icons, tw-animate-css.
- **Cartography & Không gian:** Leaflet 1.9.4 với bản đồ tọa độ Phường Trấn Biên (10.9574° N, 106.8427° E), tập dữ liệu 64 sự cố mẫu (`DEMO_INCIDENTS`) bao gồm 4 nhóm: Rác thải (21), Đèn chiếu sáng (18), Ngập úng (15), Mặt đường (10).
- **Trải nghiệm thị giác & Craft:** 
  - Boot sequence lấy cảm hứng từ Ordin (`CityBootSequence`).
  - Hệ thống bản đồ Leaflet có GIS marker tương tác (`CityMapSection`).
  - Trình diễn hội tụ 50m chống trùng lặp (`IntelligencePipeline`).
  - Thanh so sánh trước/sau (`BeforeAfterSection`).
  - Cổng dữ liệu mở minh bạch (`/transparency`).

### 1.2. Khoảng trống kiến trúc (Gaps & Broken Flows Identified)
1. **Thiếu sự tách biệt ba vai trò thực tế:**
   - Ứng dụng mới chỉ có trang chủ công cộng (`/`), trang gửi phản ánh đơn giản (`/report/new`), trang minh bạch (`/transparency`), và một trang cán bộ sơ khai (`/officer`).
   - Chưa có phân hệ chuyên biệt cho **Tình nguyện viên hiện trường (Volunteer)**.
   - Phân hệ Cán bộ (`/officer`) chỉ là danh sách cơ bản, chưa phải là một **Civic CRM** chuyên nghiệp (thiếu Case 360, điều phối đơn vị, giám sát SLA đếm ngược, kiểm duyệt nghiệm thu Before/After, nhật ký kiểm toán).
2. **Mô hình định danh & Xác thực (Auth Model):**
   - Người dân chưa có cơ chế lưu phiên ẩn danh an toàn (Guest Session Token / Local Vault) hoặc OTP tra cứu hồ sơ đa thiết bị.
   - Chưa có phân quyền server-side (RBAC / Row Level Security).
3. **Tính đồng nhất dữ liệu vòng đời (Lifecycle Synchronization):**
   - Báo cáo gửi tại `/report/new` chưa đồng bộ thời gian thực sang bảng điều phối của Cán bộ hoặc danh sách công việc của Tình nguyện viên.
   - Trạng thái sự cố bị đơn giản hóa thành 4 nhãn (`new`, `in_progress`, `resolved`, `overdue`), thiếu các giai đoạn quy trình nội bộ (`verification_requested`, `volunteer_assigned`, `department_assigned`, `resolution_submitted`).

---

## 2. QUY TẮC THIẾT KẾ: "ONE PLATFORM, THREE EXPERIENCES"

Hệ thống tuân thủ nguyên tắc cốt lõi: **Không tạo ba ứng dụng rời rạc, không ép ba vai trò vào cùng một giao diện.**

```
                                  CHẠM PHỐ PLATFORM
                      ┌───────────────────────────────────────┐
                      │    Unified Incident Data & Events     │
                      │   (PostGIS + Supabase / Event Bus)    │
                      └──────────────────┬────────────────────┘
                                         │
         ┌───────────────────────────────┼───────────────────────────────┐
         ▼                               ▼                               ▼
 ┌───────────────┐               ┌───────────────┐               ┌───────────────┐
 │    CITIZEN    │               │   VOLUNTEER   │               │    OFFICER    │
 │ (Mobile-First)│               │ (Mobile-First)│               │(Desktop-First)│
 ├───────────────┤               ├───────────────┤               ├───────────────┤
 │• 3-Step Report│               │• Nearby Tasks │               │• Civic CRM    │
 │• AI Vision    │               │• Check-in GPS │               │• Incident 360 │
 │• 50m Dedupe   │               │• Verify Photo │               │• Dispatch SLA │
 │• +1 Support   │               │• Zero Verdict │               │• Inspection   │
 │• Timeline/Rate│               │• Credit Stats │               │• Audit Trail  │
 └───────────────┘               └───────────────┘               └───────────────┘
```

### 2.1. Phân hệ 1: Citizen (Người dân) — Mobile-First Self-Service
- **Mục tiêu:** Tối giản ma sát, không ép buộc mật khẩu, phản ánh tức thì chỉ trong tối đa 3 thao tác chạm.
- **Đặc trưng:**
  - AI Gemini Vision gợi ý danh mục và mức độ nghiêm trọng từ hình ảnh.
  - Tự động định vị GPS + thuật toán quét bán kính 50m để hiển thị sự cố lân cận và nút "+1 Đồng thuận".
  - Chế độ hỗ trợ khi mất mạng (Offline queue qua LocalStorage/IndexedDB).
  - Tra cứu sự cố qua mã công khai và phục hồi danh sách phản ánh qua số điện thoại OTP.
  - Chế độ cỡ chữ lớn (Accessibility Mode) cho người cao tuổi.

### 2.2. Phân hệ 2: Volunteer (Thanh niên tình nguyện) — Mobile-First Field Ops
- **Mục tiêu:** Hỗ trợ lực lượng tình nguyện viên trẻ tại địa bàn tiếp nhận lệnh xác minh hiện trường, di chuyển đến vị trí và nạp bằng chứng thực tế.
- **Đặc trưng:**
  - Giao diện thẻ nhiệm vụ tối ưu khi di chuyển ngoài đường (nút bấm to, độ tương phản cao).
  - Lọc nhiệm vụ theo khoảng cách (GPS Distance sorting).
  - Khóa quyền nhận việc độc quyền (Task Claim Lock) để tránh nhiều tình nguyện viên cùng đi 1 điểm.
  - Biểu mẫu thẩm tra hiện trường: Xác nhận tồn tại (`confirmed`), Đã được dọn/sửa (`already_fixed`), Báo tin sai/không có sự cố (`invalid`).
  - **Giới hạn quyền:** Tình nguyện viên **tuyệt đối không có quyền đóng hoặc công bố hoàn thành sự cố**. Họ chỉ cung cấp bằng chứng thẩm tra để Cán bộ phường phê duyệt.

### 2.3. Phân hệ 3: Officer (Chính quyền đô thị) — Desktop-First Civic CRM
- **Mục tiêu:** Nền tảng điều phối tác chiến đô thị chuyên nghiệp cho Cán bộ UBND Phường Trấn Biên và các Đội chuyên trách.
- **Đặc trưng:**
  - Bố cục Sidebar bên trái, trường tìm kiếm toàn cục, bảng dữ liệu mật độ cao (Information-dense).
  - **Hồ sơ vụ việc 360 (Case 360):** Ảnh ban đầu, kết quả AI phân loại, tọa độ GIS, số lượt đồng thuận, bằng chứng tình nguyện viên thẩm định, đơn vị được giao việc, thời hạn cam kết SLA.
  - **Giám sát SLA:** Đếm ngược thời gian động theo danh mục, cảnh báo nguy cơ trễ hạn.
  - **Hội đồng nghiệm thu (Resolution Review):** Đối soát ảnh Trước/Sau (Before/After), duyệt giải pháp xử lý, công bố lên cổng công khai và thông báo cho người dân.
  - **Nhật ký kiểm toán (Audit Trail):** Ghi vết 100% mọi chuyển dịch trạng thái, người thực hiện, thời điểm và lý do.

---

## 3. CƠ CẤU TUYẾN ĐƯỜNG (ROUTE INVENTORY & ORGANIZATION)

| Nhóm tuyến | Tuyến đường (Route) | Mô tả & Chức năng | Phân quyền truy cập |
|---|---|---|---|
| **Public** | `/` | Trang chủ Chạm Phố, Bản đồ tương tác, Trình diễn 50m, Trước/Sau | Công khai (Public) |
| **Public** | `/transparency` | Cổng dữ liệu mở, chỉ số minh bạch 4 khu phố | Công khai (Public) |
| **Public** | `/reports/[id]` | Chi tiết sự cố an toàn công khai, theo dõi tiến độ, +1 đồng thuận | Công khai (Public-Safe) |
| **Citizen** | `/report/new` | Quy trình báo cáo 3 bước (Ảnh AI, Vị trí 50m, Xác nhận) | Công khai / Phiên ẩn danh |
| **Citizen** | `/report/success/[code]` | Màn hình hoàn thành, cấp mã tra cứu CP-2026-XXXX | Công khai / Người gửi |
| **Citizen** | `/my-reports` | Quản lý danh sách phản ánh cá nhân, đánh giá, mở lại | Citizen Token / Phone OTP |
| **Citizen** | `/citizen/access` | Đăng nhập nhẹ bằng SĐT / Tra cứu phản ánh qua OTP | Công khai |
| **Volunteer** | `/volunteer/login` | Đăng nhập Tình nguyện viên được cấp quyền | Công khai / Demo Switch |
| **Volunteer** | `/volunteer` | Bảng nhiệm vụ hiện trường lân cận, bản đồ tác nghiệp | Role: `volunteer` |
| **Volunteer** | `/volunteer/tasks/[id]` | Chi tiết nhiệm vụ, chỉ đường GPS, check-in | Role: `volunteer` |
| **Volunteer** | `/volunteer/tasks/[id]/verify` | Nạp ảnh hiện trường, tọa độ, kết quả xác minh | Role: `volunteer` |
| **Volunteer** | `/volunteer/history` | Lịch sử nhiệm vụ và số lượt xác minh được ghi nhận | Role: `volunteer` |
| **Volunteer** | `/volunteer/profile` | Hồ sơ tình nguyện, huy hiệu công dân tiêu biểu | Role: `volunteer` |
| **Officer CRM** | `/admin/login` | Cổng đăng nhập cán bộ công quyền | Công khai / Demo Switch |
| **Officer CRM** | `/admin` | 01. Tổng quan tình hình đô thị, SLA, sự cố nóng | Role: `officer` / `admin` |
| **Officer CRM** | `/admin/reports` | 02. Hộp thư sự cố (Incident Inbox), bộ lọc đa chiều | Role: `officer` / `admin` |
| **Officer CRM** | `/admin/reports/[id]` | 03. Case 360 - Toàn cảnh hồ sơ vụ việc | Role: `officer` / `admin` |
| **Officer CRM** | `/admin/map` | 04. Bản đồ tác chiến số, phân bổ GIS, lớp sự cố | Role: `officer` / `admin` |
| **Officer CRM** | `/admin/assignments` | 05. Điều phối công việc: Giao tình nguyện / Đơn vị | Role: `officer` / `admin` |
| **Officer CRM** | `/admin/sla` | 06. Giám sát thời hạn SLA, xử lý quá hạn | Role: `officer` / `admin` |
| **Officer CRM** | `/admin/reports/[id]/resolve` | 07. Nghiệm thu hồ sơ, duyệt ảnh Sau, phát hành | Role: `officer` / `admin` |
| **Officer CRM** | `/admin/analytics` | 08. Báo cáo phân tích hiệu suất theo 4 Khu phố | Role: `officer` / `admin` |
| **Officer CRM** | `/admin/audit` | 09. Nhật ký kiểm toán toàn bộ hoạt động hệ thống | Role: `officer` / `admin` |
| **Officer CRM** | `/admin/settings` | 10. Cấu hình quy tắc SLA, đơn vị trực thuộc | Role: `officer` / `admin` |
| **Legacy** | `/officer` | Chuyển hướng tự động sang `/admin` để bảo toàn liên kết cũ | Role: `officer` |

---

## 4. VÒNG ĐỜI SỰ CỐ & QUẢN LÝ TRẠNG THÁI (INCIDENT LIFECYCLE & STATE MACHINE)

Để bảo đảm trải nghiệm công khai rõ ràng nhưng quy trình nội bộ chính xác, hệ thống tách bạch:
- **Public Status (Trạng thái công khai người dân nhìn thấy):**
  1. `new` (Mới tiếp nhận)
  2. `verifying` (Đang xác minh thực địa)
  3. `in_progress` (Đang xử lý)
  4. `resolved` (Đã hoàn thành)
  5. `reopened` (Mở lại xem xét)
- **Internal Workflow Stage (Giai đoạn quy trình xử lý nội bộ):**
  - `unassigned`: Mới vào hệ thống, chưa phân công.
  - `verification_requested`: Cán bộ yêu cầu Tình nguyện viên ra thẩm tra.
  - `volunteer_assigned`: Tình nguyện viên đã nhận nhiệm vụ (Claimed).
  - `verification_submitted`: Tình nguyện viên đã nộp ảnh và nhận định hiện trường.
  - `department_assigned`: Cán bộ phân bổ đơn vị chuyên trách (Vệ sinh, Điện lực, Thoát nước...).
  - `work_accepted`: Đơn vị chuyên trách xác nhận bắt đầu xử lý tại hiện trường.
  - `resolution_submitted`: Đơn vị tải lên ảnh nghiệm thu ("Sau") và biên bản.
  - `resolution_review`: Cán bộ UBND phường kiểm tra đối soát trước khi công bố.
  - `completed`: Đã hoàn tất và lưu trữ.
  - `reopened`: Người dân phản hồi chưa đạt yêu cầu, chuyển về điều phối lại.

> **Quy tắc về SLA:** `overdue` (Quá hạn) **không phải là trạng thái nghiệp vụ tĩnh**. Nó là một cờ tính toán động (Computed State) dựa trên `deadlineAt < now()` và sự cố chưa ở trạng thái `resolved`.

---

## 5. THIẾT KẾ CƠ SỞ DỮ LIỆU & BẢO MẬT PHÂN QUYỀN (DATA INTEGRITY & SECURITY)

### 5.1. Mô hình Bảng quan hệ (Relational Schema)

```sql
-- 1. PROFILES & ROLES
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('citizen', 'volunteer', 'officer', 'admin')),
  neighborhood TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. INCIDENTS (Shared Case Record)
CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL, -- CP-2026-XXXX
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('waste', 'streetlight', 'flooding', 'road')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'verifying', 'in_progress', 'resolved', 'reopened')),
  stage TEXT NOT NULL DEFAULT 'unassigned',
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  address TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  image_url TEXT,
  resolved_image_url TEXT,
  created_by_session TEXT,
  created_by_user UUID REFERENCES profiles(id),
  assigned_unit TEXT,
  sla_hours INT DEFAULT 72,
  deadline_at TIMESTAMPTZ,
  confirmations_count INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 3. REPORT SUPPORTERS (+1 Community Confirmation)
CREATE TABLE incident_supporters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id),
  session_token TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_incident_supporter UNIQUE (incident_id, session_token)
);

-- 4. VERIFICATIONS (Volunteer Field Evidence)
CREATE TABLE verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
  volunteer_id UUID REFERENCES profiles(id),
  result TEXT NOT NULL CHECK (result IN ('confirmed', 'already_fixed', 'invalid')),
  notes TEXT,
  evidence_image_url TEXT NOT NULL,
  verified_lat DOUBLE PRECISION,
  verified_lng DOUBLE PRECISION,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'approved', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. ASSIGNMENTS HISTORY
CREATE TABLE assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
  assignee_type TEXT NOT NULL CHECK (assignee_type IN ('volunteer', 'department')),
  assignee_id TEXT NOT NULL,
  assignee_name TEXT NOT NULL,
  assigned_by UUID REFERENCES profiles(id),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'accepted', 'completed', 'reassigned')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 6. AUDIT LOGS (Immutable Activity Trace)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. CITIZEN RATINGS & REOPEN REQUESTS
CREATE TABLE incident_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
  rating INT CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  is_reopen_request BOOLEAN DEFAULT FALSE,
  reopen_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 5.2. Chính sách bảo mật hàng (Row Level Security - RLS)
1. **Bảo mật danh tính công dân:**
   - Trường `phone`, `session_token`, và `created_by_user` **không bao giờ được xuất hiện trong truy vấn công khai**.
   - API công khai (`/api/reports/[id]`) chỉ trả về thông tin sự cố an toàn: Mã, tiêu đề, địa chỉ, ảnh, trạng thái, tiến độ và lượt đồng thuận.
2. **Quyền hạn Tình nguyện viên:**
   - Chỉ được xem danh sách sự cố có yêu cầu xác minh (`stage IN ('verification_requested', 'volunteer_assigned')`).
   - Chỉ được tạo bản ghi trong bảng `verifications` khi đã nhận nhiệm vụ.
   - Không được phép sửa trực tiếp cột `status = 'resolved'` của bảng `incidents`.
3. **Quyền hạn Cán bộ:**
   - Được đọc toàn bộ hồ sơ, được cập nhật phân công, duyệt nghiệm thu và ghi nhật ký kiểm toán.

---

## 6. KẾ HOẠCH TRIỂN KHAI THEO CỘT MỐC (MILESTONE DELIVERY PLAN)

- **M1: Nền tảng phân quyền & Trình chuyển vai trò Demo (Role & Auth Engine):**
  - Triển khai `RoleProvider` và cơ chế nhận diện vai trò (Citizen, Volunteer, Officer).
  - Thanh chuyển đổi Demo Role Bar trên thanh công cụ hỗ trợ chấm thi và trình diễn.
- **M2: Trải nghiệm Người dân (Citizen Journey):**
  - Nâng cấp luồng gửi phản ánh 3 bước: Ảnh + AI phân loại, Tọa độ GPS + Quét trùng lặp 50m, Xác nhận.
  - Trang chi tiết sự cố `/reports/[id]` hỗ trợ +1 đồng thuận, đánh giá sao và gửi yêu cầu mở lại.
  - Trang `/my-reports` lưu danh sách phản ánh theo phiên và mã OTP.
- **M3: Trung tâm Quản trị Cán bộ (Officer Civic CRM):**
  - Khởi tạo bố cục Admin chuyên nghiệp với Sidebar 10 mục và Header tìm kiếm.
  - Xây dựng 01 Overview, 02 Incident Inbox đa năng, 03 Case 360 toàn diện.
- **M4: Điều phối & Tác nghiệp Tình nguyện viên (Volunteer Field Ops):**
  - Xây dựng phân hệ `/volunteer` trên di động: Nhiệm vụ lân cận, chỉ đường, chụp ảnh thẩm tra.
  - Chức năng giao việc thẩm tra từ CRM sang Tình nguyện viên.
- **M5: Nghiệm thu, So sánh Trước/Sau & Mở lại vụ việc (Resolution Review):**
  - Phê duyệt bằng chứng xử lý của đội nghiệp vụ, công bố kết quả.
  - Công dân xem Before/After và thực hiện quyền khiếu nại/mở lại nếu chưa sạch đẹp.
- **M6: Giám sát SLA, Phân tích & Nhật ký Kiểm toán (SLA & Audit System):**
  - Bảng đếm ngược SLA theo 4 nhóm sự cố.
  - Báo cáo phân tích theo 4 Khu phố tại Phường Trấn Biên.
  - Dòng thời gian nhật ký kiểm toán (Audit Log) minh bạch 100%.
- **M7: Kiểm thử tổng thể, Rà soát chất lượng & Hoàn thiện (QA & Polish):**
  - Đảm bảo toàn bộ 14 bước quy trình thực tế chạy trơn tru trên 1 kho dữ liệu thống nhất.
  - Chạy `npm run typecheck` và `npm run build` không lỗi.
