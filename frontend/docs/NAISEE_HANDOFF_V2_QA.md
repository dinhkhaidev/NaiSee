# Nghiệm thu luồng gửi phản ánh NaiSee v2

Đối chiếu 23 màn hình desktop và 12 màn hình mobile trong `NaiSee_UI_Handoff_v2`. Giữ header và footer của NaiSee. Dùng nút chính xanh theo theme, nút phụ viền hoặc dạng chữ và cảnh báo ảnh nền vàng nhạt. Ảnh kiểm tra được chụp trực tiếp từ web ở màn đối chiếu sớm trên mobile và màn kiểm tra nội dung trên desktop.

## Nguồn dữ liệu và điểm tích hợp

| Phần | Code | Trạng thái |
| --- | --- | --- |
| Form, ảnh, bản nháp | `cham-pho/src/app/report/new/page.tsx` | Kiểm tra và nén ảnh trên trình duyệt. Có bản nháp trong phiên làm việc. |
| Nhận diện ảnh | `cham-pho/src/app/api/reports/classify-image/route.ts` | Gemini đã hoạt động trên local với key phía máy chủ. Có thể trả cùng lúc danh mục và lưu ý ảnh mờ. Các ảnh mẫu trong demo có nhãn minh họa. |
| Bản đồ và địa chỉ | `cham-pho/src/components/map/ReportLocationMap.tsx`, `cham-pho/src/app/api/reports/geocode/route.ts` | Leaflet và định vị trình duyệt. Tìm địa chỉ và tra ngược vị trí qua Geoapify ở cả demo và luồng thường. Các nút chọn vị trí mẫu chỉ có trong demo. |
| Đối chiếu, gửi, theo dõi | `cham-pho/src/lib/incident-store.ts`, `cham-pho/src/app/report/success/[code]/page.tsx` | Demo lưu trên thiết bị. Nhánh cùng ghi nhận lưu ảnh riêng, giữ mã và trạng thái hồ sơ. Cần backend dùng chung để kiểm tra quyền, đồng thời, tải ảnh và duyệt bằng chứng. |
| Xác thực | `cham-pho/src/lib/auth-context.tsx` | OTP mô phỏng dùng trong `next dev` và khi bật `?demo=1`. Chưa có API SMS. |
| Giọng nói | `cham-pho/src/app/report/new/ReportDictation.tsx` | Gọi nhận diện giọng nói của trình duyệt sau khi người dân bấm nút. Văn bản có thể chỉnh trước khi gửi. |

## Kết quả kiểm thử

“Đạt demo” áp dụng cho lưu và xác thực trên thiết bị. “Chặn” là chưa đủ điều kiện nghiệm thu với dịch vụ thật.

| Case | Kỳ vọng | Thực tế | Kết quả | Bằng chứng | Phần còn lại |
| --- | --- | --- | --- | --- | --- |
| T01, T24 | Form trống, mẫu chỉ trong demo | Trang thường bắt đầu trống và phân tích ảnh bằng Gemini. Trang demo hiện ảnh và vị trí mẫu khi người dùng chủ động chọn. Local hiện rõ SMS mô phỏng. | Đạt UI và AI local | So sánh `/report/new` và `/report/new?demo=1` | OTP và lưu thật |
| T02, T03 | Xem ảnh ngay, thay hoặc xóa ảnh, bỏ phản hồi cũ | Ảnh local mở được và đi tiếp ngay. Đổi ảnh hủy request cũ qua `AbortController`. | Một phần | Trình duyệt và rà soát code | Kiểm tra race với Gemini thật |
| T04, T05, T28 | Cảnh báo ảnh khác lỗi AI, đi tiếp được, chưa có loại thì dò ở bước 3 | Gemini phân loại được ảnh rác, trả `document` với ảnh tài liệu giả lập và giữ loại `waste` kèm `blurry` với ảnh rác đã làm mờ. Cảnh báo tài liệu còn thấy sau khi đi tiếp. Ca mô phỏng mất mạng vẫn cho đi tiếp và hiện trạng thái AI chưa khả dụng. | Đạt với các mẫu đã thử | Ba phản hồi Gemini HTTP 200, ảnh tài liệu demo, chế độ mất mạng | Đo phản hồi muộn khi thay ảnh hoặc chuyển bước |
| T06 | GPS gợi ý khi có quyền, vẫn phải xác nhận | Đặt ghim bằng bàn phím và xác nhận vị trí hoạt động. | Một phần | “Đặt ghim ở giữa bản đồ” rồi Enter | GPS cấp quyền và từ chối trên thiết bị thật |
| T07, T08, T09 | Tìm ngoài hồ sơ sẵn có, trả địa chỉ gần ghim, giữ tọa độ khi lỗi | Geoapify trả 5 kết quả cho “Võ Thị Sáu, Trấn Biên, Đồng Nai” và một kết quả khi tra ngược tọa độ. Bản thường và demo đều dùng geocoder. | Một phần | Route geocode, ô tìm địa chỉ và ghim trên web | Kiểm tra dời ghim nhanh và lỗi mạng với provider đang cấu hình |
| T10, T11 | Hiện nguồn gợi ý và dò trùng tự động sớm | Danh mục từ AI được chọn và có nhãn nguồn. Nội dung hiện ngay khi không có ứng viên hoặc đã chọn vấn đề khác. Ca ngập nước có hai ảnh, chú giải ghim, khoảng cách và trạng thái ở bước 2. Không có gợi ý thì mọi danh mục để trống. | Đạt UI và demo | `CP-2026-0811` tại Đồng Khởi, ảnh tài liệu, ảnh rác qua Gemini | Nguồn Issue dùng chung |
| T12, T13, T22, T26 | Cùng ghi nhận dùng lại hồ sơ, thêm ảnh và đếm một lần | Bước 3 giữ `CP-2026-0811`, không mở editor. OTP mẫu đưa tới hồ sơ chung đang xử lý. Gửi lại cùng ảnh giữ nguyên 53 người. | Đạt demo | Hai lượt cùng ghi nhận trong một phiên | Xác minh Issue vừa đóng, bảo mật và đồng thời phía server |
| T14, T27, T29 | Chọn khác giữ bản nháp, thay dữ liệu sẽ kiểm tra lại | Chọn khác không bị hỏi lại ở bước 3. Dời ghim xóa lựa chọn cùng ghi nhận cũ. | Đạt demo | Đổi từ điểm Đồng Khởi sang vị trí mẫu Trấn Biên | Kiểm tra thay ảnh hoặc loại lúc lookup server đang chạy |
| T15, T16 | Tự viết trống và hai bản nháp độc lập | Sửa tiêu đề trong từng chế độ rồi chuyển qua lại giữ đúng hai giá trị. | Đạt demo | Màn kiểm tra ở viewport desktop | Race với phản hồi AI thật |
| T17 | Nhập giọng nói có start/stop và có thể sửa | Điều khiển đã có trên form tự viết. | Chưa xác minh | `ReportDictation.tsx` | Thử micro thực trên trình duyệt hỗ trợ |
| T18, T19 | OTP chỉ xuất hiện khi gửi, mã sai giữ bản nháp | Mã sai bị từ chối. Mã mẫu hợp lệ tiếp tục đúng nhánh ghi nhận, phiên demo đã xác thực gửi mới trực tiếp. | Đạt demo | OTP `000000` rồi OTP mẫu | Gửi lại, hết hạn và rate limit OTP thật |
| T20, T21 | Lỗi giữ bản nháp, gửi mới nhận đúng mã và chờ tiếp nhận | Luồng thường trên local dùng ảnh qua Gemini, sửa gợi ý, xác thực với SMS mô phỏng và lưu hồ sơ mới ở trạng thái “Chờ tiếp nhận”. | Đạt lưu local | Hồ sơ kiểm thử `CP-2026-0889`, liên kết theo dõi đúng mã | Kiểm thử lỗi lưu, retry và idempotency ở backend |
| T23 | Desktop 1440, mobile 390, chữ lớn và bàn phím | Năm ô danh mục hàng ngang trên desktop, hai cột trên mobile. Không tràn ngang ở 390 px và 320 px khi bật chữ lớn. Chọn danh mục bằng Space hoạt động. | Một phần | Kích thước DOM, vùng bấm danh mục tối thiểu 68 px ở viewport đã kiểm tra | Kiểm tra toàn bộ bằng bàn phím, zoom 200% và người dùng thật |
| T25 | Khôi phục sau tải lại nếu có hỗ trợ | Bản nháp hiện nằm trong state, giữ khi chuyển bước hoặc lỗi. | Chưa triển khai P1 | Rà soát code | Cơ chế lưu bản nháp an toàn trên thiết bị |

Kiểm tra kỹ thuật đã chạy gồm `npm run typecheck`, ESLint trên các tệp thay đổi và `git diff --check`.
