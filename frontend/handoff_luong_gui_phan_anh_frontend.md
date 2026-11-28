# Frontend Handoff — Luồng Gửi Phản Ánh Hiện Trường (R01 & R02)

Tài liệu bàn giao hợp đồng API (Endpoints, Request/Response DTO, Thứ tự gọi và Xử lý lỗi) cho **luồng Người dân gửi phản ánh 3 bước, ghi nhận trùng ("Tôi cũng gặp") và theo dõi phản ánh cá nhân**, trích xuất trực tiếp từ `naisee_backend` và bộ SDK tham chiếu tại `naisee_frontend`.

- **Base URL:** `http://localhost:3001/api/v1` (`NEXT_PUBLIC_API_URL`)
- **OpenAPI JSON (để sync type tự động):** `http://localhost:3001/docs/openapi.json` (`npm run sync:types` trong `naisee_frontend`)
- **File SDK tham chiếu (không UI):**
  - [api-client.ts](../naisee_frontend/src/shared/api-client.ts)
  - [auth/api.ts](../naisee_frontend/src/features/auth/api.ts)
  - [master-data/api.ts](../naisee_frontend/src/features/master-data/api.ts)
  - [media/api.ts](../naisee_frontend/src/features/media/api.ts)
  - [ai/api.ts](../naisee_frontend/src/features/ai/api.ts)
  - [issues/api.ts](../naisee_frontend/src/features/issues/api.ts)
  - [domain.adapter.ts](../naisee_frontend/src/adapters/domain.adapter.ts) & [issue.adapter.ts](../naisee_frontend/src/adapters/issue.adapter.ts)

---

## 1. Sơ đồ luồng gọi API (3 bước + Lưu nháp trước xác thực)

> **Quy tắc UX quan trọng:** Người dân **được phép bắt đầu Bước 1 & Bước 2 trước khi đăng nhập**. FE chính giữ state nháp (`localStorage`) trong quá trình điền, chỉ yêu cầu đăng nhập / `demo-switch` (nhận JWT token) trước khi bấm gửi `POST /issues` hoặc `POST /issues/:publicId/me-too`.

```mermaid
sequenceDiagram
    actor U as Người dân (Mobile-First)
    participant FE as Frontend (Draft State)
    participant BE as naisee_backend (/api/v1)

    Note over FE,BE: Khởi tạo màn hình (Public)
    FE->>BE: GET /categories
    BE-->>FE: CategoryDto[] (publicId, code, name, slaHours)

    Note over U,BE: Bước 1 — Chụp / Tải ảnh & AI gợi ý (Không cần token)
    U->>FE: Chọn ảnh hiện trường
    FE->>BE: POST /media/upload (multipart: file, stage=BEFORE)
    BE-->>FE: { url, stage: "BEFORE" }
    FE->>BE: POST /ai/classify-image { imageUrl: url, hint? }
    BE-->>FE: ClassifyImageResultDto (categoryPublicId, categoryCode, suggestedTitle, suggestedPriority, confidence, isMocked)

    Note over U,BE: Bước 2 — Chọn vị trí & Kiểm tra trùng (Không cần token)
    U->>FE: Lấy GPS hoặc kéo pin trên bản đồ
    FE->>BE: GET /issues/nearby?lat=...&lng=...&radiusMeters=150&forDuplicateCheck=true
    BE-->>FE: NearbyIssueItemDto[] (kèm distanceMeters)

    Note over U,BE: Bước 3 — Xác thực (nếu chưa có token) & Gửi
    alt Chưa có Bearer Token
        FE->>BE: POST /auth/login { phone } hoặc POST /auth/demo-switch { role: "CITIZEN" }
        BE-->>FE: { accessToken, user }
    end

    alt Nhánh A: Chọn vấn đề trùng ("Tôi cũng gặp")
        FE->>BE: POST /issues/:publicIdOrCode/me-too (Bearer Token)
        BE-->>FE: PublicIssueDetailDto (reportCount +1)
    else Nhánh B: Gửi phản ánh mới
        FE->>BE: POST /issues (Bearer Token, CreateIssueDto)
        BE-->>FE: PublicIssueDetailDto (code: HT-2026-xxx, status: PENDING_REVIEW, stage: unassigned)
    end

    Note over U,BE: Màn thành công / Phản ánh của tôi (R02)
    FE->>BE: GET /issues/mine (Bearer Token)
    BE-->>FE: { success: true, data: MyIssueItemDto[], meta }
```

---

## 2. Bảng tổng hợp Endpoints liên quan

| Bước | Method | Endpoint | Auth / Role | Mục đích |
| --- | --- | --- | --- | --- |
| Pre-load | `GET` | `/api/v1/categories` | Public | Lấy danh mục sự cố (`publicId`, `code`, `name`, `slaHours`) |
| Bước 1 | `POST` | `/api/v1/media/upload` | OptionalAuth (`BEFORE` không cần token) | Upload ảnh lên Cloudinary, nhận về `secure_url` |
| Bước 1 | `POST` | `/api/v1/ai/classify-image` | Public | Gợi ý `categoryPublicId`, `categoryCode`, `suggestedTitle`, `suggestedPriority` |
| Bước 2 | `GET` | `/api/v1/issues/nearby` | Public | Tìm sự cố lân cận. **Bắt buộc truyền `forDuplicateCheck=true`** |
| Auth | `POST` | `/api/v1/auth/login` | Public | Đăng nhập bằng SĐT (`0901000001` cho tài khoản demo) |
| Auth | `POST` | `/api/v1/auth/demo-switch` | Public | Đổi nhanh vai trò demo (`CITIZEN` / `VOLUNTEER`) |
| Bước 3A | `POST` | `/api/v1/issues/:publicId/me-too` | `CITIZEN`, `VOLUNTEER` | Ghi nhận *"Tôi cũng gặp"* vào hồ sơ đã có (`publicId` hoặc `code`) |
| Bước 3B | `POST` | `/api/v1/issues` | `CITIZEN`, `VOLUNTEER` | Tạo hồ sơ phản ánh mới |
| R02 | `GET` | `/api/v1/issues/mine` | Authenticated | Danh sách phản ánh tôi đã gửi hoặc bấm *"Tôi cũng gặp"* |
| Chi tiết | `GET` | `/api/v1/issues/:publicId` | Public | Xem chi tiết & tiến độ (theo `publicId` UUID hoặc `code`) |

---

## 3. Chi tiết Request / Response & DTO theo từng bước

### Chuẩn Envelope chung (Mọi Endpoint)

```ts
// Thành công
export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Thất bại (Validation 400, Auth 401, RBAC 403, Trùng 409, NotFound 404...)
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown; // Mảng lỗi field từ class-validator khi 400
  };
}
```

---

### Bước 1A — Lấy danh mục: `GET /api/v1/categories`
**Response `data`:** `CategoryDto[]`
```ts
export interface CategoryDto {
  publicId: string;        // UUID v4
  code: string;            // "ROAD_SURFACE" | "STREET_LIGHT" | "WASTE" | "FLOODING" | "OTHER"
  name: string;            // "Mặt đường / Ổ gà", ...
  defaultPriority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  slaHours: number;        // VD: 72
  icon: string | null;
  defaultDepartment: {
    publicId: string;
    code: string;
    name: string;
  } | null;
}
```

---

### Bước 1B — Upload ảnh hiện trường: `POST /api/v1/media/upload`
- **Content-Type:** `multipart/form-data`
- **Form fields:**
  - `file` *(bắt buộc)*: Binary file ảnh (`image/jpeg`, `image/png`, `image/webp`, `image/gif`, tối đa **5MB**).
  - `stage` *(tùy chọn, mặc định `"BEFORE"`)*: `"BEFORE" | "VERIFICATION" | "AFTER"`.
    - Với luồng gửi phản ánh của người dân luôn gửi `"BEFORE"` (không yêu cầu đăng nhập).
- **Response `data`:**
```ts
export interface UploadMediaResponseDto {
  url: string;   // HTTPS secure_url từ Cloudinary (chỉ lưu URL này)
  stage: 'BEFORE' | 'VERIFICATION' | 'AFTER';
}
```

---

### Bước 1C — AI gợi ý phân loại: `POST /api/v1/ai/classify-image`
- **Request Body (`ClassifyImageDto`):**
```ts
export interface ClassifyImageDto {
  imageUrl: string; // Bắt buộc, không rỗng (URL từ bước 1B)
  hint?: string;    // Tùy chọn: tên file hoặc mô tả ngắn nếu muốn gợi ý thêm
}
```
- **Response `data` (`ClassifyImageResultDto`):**
```ts
export interface ClassifyImageResultDto {
  categoryPublicId: string; // Dùng khớp trực tiếp với CategoryDto.publicId
  categoryCode: string;     // VD: "ROAD_SURFACE" (map qua toUiCategory sang "road")
  categoryName: string;
  confidence: number;       // 0..1
  suggestedTitle: string;
  suggestedPriority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  isMocked: boolean;        // true nếu chạy fallback rule-based khi không có Gemini key
}
```
> **Lưu ý UX:** FE điền sẵn gợi ý AI vào form Bước 3 nhưng **luôn cho phép người dân đổi lại loại sự cố và sửa tiêu đề**.

---

### Bước 2 — Tìm sự cố trùng gần vị trí: `GET /api/v1/issues/nearby`
- **Query Params (`NearbyIssuesQueryDto`):**
```ts
export interface NearbyIssuesParams {
  lat: number;                 // Bắt buộc (-90..90)
  lng: number;                 // Bắt buộc (-180..180)
  radiusMeters?: number;       // Mặc định 500 (10..20000). Khuyên dùng 80..150 cho check trùng
  categoryPublicId?: string;   // Tùy chọn (UUID)
  categoryCode?: string;       // Tùy chọn
  status?: BackendIssueStatus; // Tùy chọn
  forDuplicateCheck?: boolean; // QUAN TRỌNG: Truyền true ở Bước 2 để hiện cả hồ sơ PENDING_REVIEW vừa gửi
  limit?: number;              // Mặc định 30 (1..100)
}
```
> **Tại sao phải truyền `forDuplicateCheck=true`?**
> Mặc định (`false`) API chỉ trả các hồ sơ đã duyệt công khai (`publicReview.verified = true` và `status` là `IN_PROGRESS`/`RESOLVED`) cho bản đồ cộng đồng. Khi truyền `forDuplicateCheck=true`, Backend trả thêm các hồ sơ `PENDING_REVIEW`/`RECEIVED`/`VERIFYING` (chưa duyệt công khai, vẫn ẩn PII) để 2 người dân gửi cùng lúc tại 1 vị trí vẫn thấy nhau và bấm *"Tôi cũng gặp"*.

- **Response `data`:** `NearbyIssueItemDto[]` (mỗi phần tử là `PublicIssueSummaryDto` + `distanceMeters: number`, sắp xếp tăng dần theo `distanceMeters`).

---

### Bước 3A — Nhánh trùng ("Tôi cũng gặp"): `POST /api/v1/issues/:publicId/me-too`
- **Headers:** `Authorization: Bearer <accessToken>` (Role: `CITIZEN` hoặc `VOLUNTEER`)
- **Path Param `:publicId`:** Chấp nhận **UUID (`publicId`)** hoặc **mã tra cứu (`code`, VD: `HT-2026-001`)**.
- **Request Body (`MeTooIssueDto` — mọi trường đều tùy chọn):**
```ts
export interface MeTooIssueDto {
  description?: string;  // Tối đa 1000 ký tự
  latitude?: number;     // -90..90
  longitude?: number;    // -180..180
  addressText?: string;  // Tối đa 500 ký tự
  imageUrls?: string[];  // URL ảnh BEFORE đã upload (nếu dân chụp ảnh trước khi bấm Tôi cũng gặp)
}
```
- **Response `data`:** `PublicIssueDetailDto` (xem mục 4).
- **Lỗi cần xử lý trên UI:**
  - `409 Conflict`: User hiện tại đã gửi hoặc đã bấm *"Tôi cũng gặp"* cho hồ sơ này trước đó → Hiển thị thông báo thân thiện và dẫn sang xem chi tiết hồ sơ.
  - `400 Bad Request`: Hồ sơ đã `RESOLVED` hoặc `REJECTED`, không thể ghi nhận thêm.

---

### Bước 3B — Nhánh gửi mới: `POST /api/v1/issues`
- **Headers:** `Authorization: Bearer <accessToken>` (Role: `CITIZEN` hoặc `VOLUNTEER`)
- **Request Body (`CreateIssueDto`):**
```ts
export interface CreateIssueDto {
  categoryPublicId?: string;          // UUID danh mục (truyền categoryPublicId hoặc categoryCode)
  categoryCode?: string;              // VD: "ROAD_SURFACE" (tùy chọn nếu đã có categoryPublicId)
  title: string;                      // Bắt buộc, tối đa 255 ký tự
  description?: string;               // Tùy chọn, tối đa 2000 ký tự
  latitude: number;                   // Bắt buộc (-90..90)
  longitude: number;                  // Bắt buộc (-180..180)
  addressText: string;                // Bắt buộc, tối đa 500 ký tự
  ward?: string;                      // Tùy chọn, mặc định "Phường Trấn Biên"
  imageUrls: string[];                // Bắt buộc >= 1 URL ảnh (từ POST /media/upload)
  aiSuggestedCategoryPublicId?: string; // Tùy chọn: lưu vết AI gợi ý từ Bước 1
  aiSuggestedCategoryCode?: string;     // Tùy chọn
  aiConfidence?: number;                // Tùy chọn (0..1)
}
```
- **Ví dụ Request JSON:**
```json
{
  "categoryPublicId": "8f1d2c3b-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  "title": "Ổ gà lớn trước cổng trường học",
  "description": "Mặt đường bong tróc sâu khoảng 15cm, ngập nước khi trời mưa.",
  "latitude": 10.9521,
  "longitude": 106.8251,
  "addressText": "Số 88 đường 30 Tháng 4, Phường Trấn Biên",
  "imageUrls": [
    "https://res.cloudinary.com/dbiu6tmkw/image/upload/v1/naisee/before/sample.jpg"
  ],
  "aiSuggestedCategoryPublicId": "8f1d2c3b-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  "aiConfidence": 0.91
}
```
- **Response `data`:** `PublicIssueDetailDto` (khởi tạo với `status: "PENDING_REVIEW"`, `stage: "unassigned"`, mã `code: "HT-2026-xxx"`).

---

### Theo dõi "Phản ánh của tôi" (R02): `GET /api/v1/issues/mine`
- **Headers:** `Authorization: Bearer <accessToken>`
- **Query Params (`QueryMyIssuesDto`):**
```ts
export interface QueryMyIssuesParams {
  page?: number;               // Mặc định 1
  limit?: number;              // Mặc định 20 (1..100)
  status?: BackendIssueStatus; // Lọc theo trạng thái tổng quát
  stage?: BackendWorkflowStage;// Lọc theo bước nghiệp vụ chi tiết
}
```
- **Response:** `{ success: true, data: MyIssueItemDto[], meta: PaginationMeta }`
  - `MyIssueItemDto` = `PublicIssueSummaryDto` + `intakeNote: string | null` + `rejectionReason: string | null` + `myReportTypes: ("INITIAL" | "ME_TOO" | "MERGED")[]`.
  - Giao diện *"Phản ánh của tôi"* ưu tiên đọc `item.stage` (qua `STAGE_LABEL_VI[item.stage]` trong [domain.adapter.ts](../naisee_frontend/src/adapters/domain.adapter.ts)) để hiển thị nhãn bước chính xác.

---

## 4. Chi tiết `PublicIssueSummaryDto` & `PublicIssueDetailDto`

```ts
export type BackendIssueStatus =
  | 'PENDING_REVIEW'
  | 'RECEIVED'
  | 'VERIFYING'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED';

export type BackendWorkflowStage =
  | 'unassigned'
  | 'received'
  | 'needs_information'
  | 'not_accepted'
  | 'verification_requested'
  | 'volunteer_assigned'
  | 'verification_submitted'
  | 'department_assigned'
  | 'work_accepted'
  | 'resolution_submitted'
  | 'resolution_review'
  | 'completed'
  | 'reopened';

export interface PublicIssueSummaryDto {
  publicId: string;
  code: string;                 // VD: "HT-2026-057"
  title: string;
  description: string | null;
  status: BackendIssueStatus;
  stage: BackendWorkflowStage;  // FE ưu tiên đọc stage để hiển thị nhãn chi tiết
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  suggestedPriority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | null;
  latitude: number;
  longitude: number;
  addressText: string;
  ward: string;
  thumbnailUrl: string | null;
  reportCount: number;          // Map sang confirmationsCount ở UI chính
  assignedUnit: string | null;  // Tên bộ phận phụ trách (tiện hiển thị ngay)
  dueAt: string | null;
  deadlineAt: string | null;    // Alias ISO date của dueAt
  resolvedAt: string | null;
  isOverdue: boolean;
  isDuplicate: boolean;
  needsReopenReview: boolean;
  publicReview: {
    verified: boolean;
    approvedAt: string | null;
  };
  category: {
    publicId: string;
    code: string;
    name: string;
    icon: string | null;
    slaHours: number;
  };
  assignedDepartment: {
    publicId: string;
    code: string;
    name: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicIssueDetailDto extends PublicIssueSummaryDto {
  intakeNote: string | null;
  resolutionNote: string | null;
  rejectionReason: string | null;
  aiSuggestedCategoryCode: string | null;
  aiConfidence: number | null;
  media: Array<{
    publicId: string;
    stage: 'BEFORE' | 'VERIFICATION' | 'AFTER';
    url: string;
    caption: string | null;
    createdAt: string;
  }>;
  timeline: Array<{
    publicId: string;
    actionType: string;
    fromStatus: BackendIssueStatus | null;
    toStatus: BackendIssueStatus | null;
    previousStage: BackendWorkflowStage | null;
    newStage: BackendWorkflowStage | null;
    content: string;
    actorRole: 'CITIZEN' | 'STAFF' | 'VOLUNTEER' | 'ADMIN' | null;
    actorLabel: string; // Đã ẩn danh PII (VD: "Người dân", "Cán bộ UBND phường")
    createdAt: string;
    timestamp: string;
  }>;
  feedbackSummary: {
    totalCount: number;
    satisfiedCount: number;
    unsatisfiedCount: number;
    averageRating: number | null;
    items: Array<{
      publicId: string;
      isSatisfied: boolean;
      rating: number | null;
      comment: string | null;
      reviewStatus: 'SUBMITTED' | 'ACKNOWLEDGED' | 'REOPENED';
      createdAt: string;
    }>;
  };
}
```

---

## 5. Tài khoản & Dữ liệu kiểm thử nhanh

- **Tài khoản Citizen demo:** `phone: "0901000001"` (Cô/Chú Minh) — dùng qua `POST /auth/login` hoặc `POST /auth/demo-switch` (`{ "role": "CITIZEN" }`).
- **Hồ sơ mẫu để test "Tôi cũng gặp":** `HT-2026-001` tại tọa độ `lat: 10.9512, lng: 106.8245` (`reportCount = 8`, tài khoản `0901000001` chưa ghi nhận trước đó nên bấm `me-too` sẽ tăng lên `9` và xuất hiện trong `GET /issues/mine`).
- **Reset lại dữ liệu demo sạch:** chạy `npm run seed:reset` trong `naisee_backend`.

