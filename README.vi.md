# NaiSee

[English](README.md) · **Tiếng Việt**

**Phản ánh và theo dõi xử lý sự cố hạ tầng đô thị tại Đồng Nai.** NaiSee kết nối người dân, cán bộ và thanh niên tình nguyện từ lúc ghi nhận sự cố đến khi xác minh, công bố kết quả và tiếp nhận đánh giá.

[Bản chạy thử](https://naisee.vercel.app/) · [Tính năng](#tính-năng) · [Quy trình](#một-sự-việc-nhiều-phản-ánh) · [Chạy trên máy](#chạy-trên-máy) · [Hackathon](#hackathon)

[![Trang chủ NaiSee trên Vercel với các lối tắt gửi phản ánh, theo dõi và tra cứu](docs/assets/naisee-live-home.png)](https://naisee.vercel.app/)

## Vì sao xây dựng NaiSee?

Khi đường ngập hoặc đèn đường hỏng, biên nhận cho người dân biết phản ánh đã đến nơi. Họ vẫn cần biết hiện trường ra sao và vấn đề đã được khắc phục chưa. Cán bộ có thể nhận nhiều phản ánh về cùng một điểm ngập trong lúc phải quyết định việc nào cần làm trước. Người dân cũng có thể ngại gửi nếu lo thông tin liên hệ sẽ bị công khai.

Nhóm tham khảo luồng gửi phản ánh và bản đồ công khai của iHanoi, đồng thời xem phản hồi của người dùng để tìm cơ hội cải thiện việc theo dõi hồ sơ, bảo vệ thông tin và tra cứu theo vị trí. Phường Trấn Biên là địa bàn minh họa trong bản dự thi. [Bản đồ iHanoi](https://congdanso.hanoi.gov.vn/ban-do) · [Tài liệu nghiệp vụ Đề 2](frontend/docs/NAISEE_DOMAIN.md)

## Một sự việc, nhiều phản ánh

**Phản ánh** là lượt người dân gửi hoặc bổ sung thông tin. **Sự việc** là hồ sơ chung mà cán bộ dùng để phân công, theo dõi và ghi nhận kết quả. PostgreSQL liên kết nhiều phản ánh với một sự việc. Vị trí gần nhau giúp gợi ý hồ sơ để đối chiếu. Cán bộ có thể gộp hồ sơ sau khi xem nội dung và bằng chứng.

### Ví dụ · Một đoạn đường ngập sau mưa lớn

1. **Người dân báo điểm ngập.** Họ đính kèm ảnh, xác nhận ghim trên bản đồ, rồi kiểm tra loại và mô tả. Người gặp sau có thể chọn **Tôi cũng gặp** hoặc bổ sung bằng chứng vào hồ sơ đã có.
2. **Cán bộ tiếp nhận hồ sơ.** Màn hình tiếp nhận cho biết việc nào cần xử lý. Nếu hiện trạng chưa rõ, cán bộ yêu cầu kiểm tra tại chỗ. Nếu hai hồ sơ cùng mô tả một điểm ngập, cán bộ có thể gộp lại.
3. **Thanh niên tình nguyện xác minh khi cần.** Tình nguyện viên nhận nhiệm vụ và gửi kết luận, ghi chú cùng bằng chứng. Cán bộ dùng kết quả đó để giao bộ phận phụ trách và đặt hạn xử lý.
4. **Cán bộ cập nhật kết quả.** Hồ sơ ghi các mốc tiến độ và có thể kèm ảnh sau xử lý. Người dân theo dõi, đánh giá mức độ hài lòng hoặc đề nghị xem xét lại nếu điểm ngập vẫn còn.

## Tính năng

| Nhóm | Bản thử nghiệm hỗ trợ | Đường dẫn trong app |
| --- | --- | --- |
| **Gửi phản ánh** | Ba bước gồm ảnh hiện trường, vị trí, rồi kiểm tra và gửi. Người dân có thể lấy vị trí từ GPS hoặc đặt ghim thủ công. Khi có cấu hình dịch vụ, ứng dụng gợi ý loại sự cố từ ảnh và hỗ trợ nhập bằng giọng nói. Người gửi có thể chỉnh gợi ý trước khi xác nhận. | `/report/new`, `/report/voice` |
| **Bản đồ và tra cứu** | Xem hồ sơ lân cận trên bản đồ có gom cụm, lọc theo loại và trạng thái, hoặc tra cứu bằng mã. Danh sách và dữ liệu bản đồ công khai áp dụng điều kiện duyệt và trạng thái của hồ sơ. | `/nearby-reports`, `/reports`, `/tra-cuu` |
| **Theo dõi và góp bằng chứng** | Chọn **Tôi cũng gặp**, gửi thêm nội dung hoặc ảnh và theo dõi hồ sơ gắn với tài khoản. Sau khi có kết quả, người dân có thể chấm mức hài lòng hoặc đề nghị mở lại. | `/my-reports`, `/reports/[id]` |
| **Không gian cán bộ** | Có nhóm việc chờ tiếp nhận, chờ duyệt xác minh, chờ phân công, sắp đến hạn và quá hạn. Cán bộ có thể đổi ưu tiên, yêu cầu bổ sung, gộp hồ sơ, giao việc, đăng tiến độ và xem xét yêu cầu mở lại. | `/admin`, `/admin/reports`, `/admin/sla` |
| **Xác minh hiện trường** | Tình nguyện viên xem và nhận nhiệm vụ, gửi ảnh, ghi chú và kết luận như sự cố còn tồn tại, đã xử lý hoặc chưa xác định được. Kết quả được gắn vào hồ sơ để cán bộ xem xét. | `/volunteer/tasks` |
| **Hỗ trợ đọc** | Người dân có thể đổi cỡ chữ ngay trên thanh điều hướng hoặc trong hồ sơ cá nhân. | `/`, `/citizen/profile` |

## Quyết định thiết kế

- **Minh bạch về kết quả.** Tiến trình công khai hiển thị các mốc được phép xem. Ảnh ban đầu ghi nhận vấn đề, ảnh xác minh giúp kiểm tra hiện trạng và ảnh sau xử lý cho thấy công việc đã làm.
- **Giúp cán bộ biết việc cần làm tiếp.** Tổng quan làm nổi bật hồ sơ chờ tiếp nhận, duyệt xác minh hoặc phân công và các hạn cần chú ý. Gợi ý ưu tiên dựa trên mức mặc định theo loại, số lượt ghi nhận và từ khóa, kèm lý do để cán bộ kiểm tra.
- **Dùng vị trí để đối chiếu.** Ghim trên bản đồ giúp người dân tìm hồ sơ đã có và tình nguyện viên biết nơi cần kiểm tra. Vị trí có thể chỉnh trước khi gửi.
- **Giới hạn thông tin người gửi trên kênh công khai.** Dữ liệu danh sách công khai hiển thị thông tin sự việc và không có trường liên hệ riêng của người gửi. Nội dung và ảnh công khai vẫn cần được duyệt. Xác minh số điện thoại hiện dùng luồng mô phỏng.

### Phạm vi bản thử nghiệm

- **Tích hợp ngoài** phụ thuộc cấu hình dịch vụ và trình duyệt. Gợi ý từ ảnh dùng DeepSeek. Route giọng nói có thể dùng DeepSeek và chuyển sang Gemini khi cần. Geoapify hỗ trợ tra cứu địa chỉ và lớp nền bản đồ, còn backend dùng Cloudinary để tải ảnh.
- **Demo và triển khai một phần** gồm xác minh số điện thoại mô phỏng, hồ sơ mẫu và hàng đợi offline trên trình duyệt. Sau khi đăng nhập, người dân có thể gửi lại thủ công. Đồng bộ tự động chạy nền vẫn là việc cần làm.
- **Định hướng phát triển** gồm xác minh số điện thoại thực, gợi ý tuyến đường tránh sự cố, lịch tình nguyện và quy trình hoạt động cộng đồng đầy đủ.

## Kiến trúc

- **Frontend** dùng Next.js App Router và React cho bản đồ công khai và giao diện theo vai trò. Các route phía máy chủ tích hợp AI và tra cứu địa chỉ. [Hướng dẫn frontend](frontend/README.md)
- **Backend** dùng NestJS, TypeORM và PostgreSQL để quản lý vòng đời sự việc, phân quyền, nhiệm vụ xác minh, bảng điều hành và phản hồi. Cloudinary lưu ảnh khi được cấu hình. [Hướng dẫn backend](backend/README.md)
- **Tài liệu nghiệp vụ** ghi lại phạm vi đề thi và bối cảnh sản phẩm. [Tài liệu Đề 2](frontend/docs/NAISEE_DOMAIN.md)

## Chạy trên máy

**Yêu cầu** · Node.js từ phiên bản 24, npm và một cơ sở dữ liệu PostgreSQL local.

Sao chép `backend/.env.example` thành `backend/.env`, điền chuỗi kết nối PostgreSQL và tạo một `JWT_SECRET` riêng. Nếu cần dùng các tích hợp frontend, tạo `frontend/NaiSee/.env.local` từ `frontend/NaiSee/.env.example` rồi điền khóa dịch vụ của bạn.

### Khởi động API

Chạy từ thư mục gốc của repo. Lệnh `seed` tạo schema và nạp dữ liệu mẫu vào cơ sở dữ liệu phát triển.

```sh
cd backend
npm ci
npm run seed
npm run start:dev
```

### Khởi động web app

Mở terminal thứ hai ở thư mục gốc của repo.

```sh
cd frontend
npm ci --prefix NaiSee
npm run dev
```

| Dịch vụ | Địa chỉ local |
| --- | --- |
| Web app | [localhost:3000](http://localhost:3000) |
| Tài liệu API Swagger | [localhost:3001/docs](http://localhost:3001/docs) |

Xem thêm cấu hình và lệnh kiểm tra trong [hướng dẫn frontend](frontend/README.md) và [hướng dẫn backend](backend/README.md).

## Hackathon

Nhóm **Bô Lão Hưởng Lạc** xây dựng NaiSee tại Hackathon Đồng Nai 360, ngày 24–26/11/2026. Nhóm có ba thành viên kỹ thuật và một thành viên phi kỹ thuật, thực hiện Đề 2 về phản ánh hiện trường liên quan đến hạ tầng đô thị qua hai giai đoạn thiết kế UI/UX và phát triển sản phẩm.

Tên NaiSee kết hợp *Nai* trong Đồng Nai và *See* trong tiếng Anh, thể hiện tinh thần chủ động quan sát, phát hiện và cùng xử lý những vấn đề quanh mình.
