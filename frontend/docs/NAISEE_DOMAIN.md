# NaiSee — Bối cảnh và nghiệp vụ phản ánh hiện trường

**Đề 2 — Phản ánh hiện trường · Hackathon thành phố Đồng Nai 2026**

NaiSee giúp người dân báo sự cố dân sinh và theo dõi kết quả xử lý ở địa bàn. Cán bộ phường tiếp nhận, phân loại, giao bộ phận phụ trách và công khai kết quả. Đội thanh niên tình nguyện hỗ trợ xác minh tại chỗ khi cần. Địa bàn minh họa là **phường Trấn Biên, Đồng Nai**.

Các mục **Yêu cầu của đề thi** và **Dữ liệu mẫu** tóm tắt đề chính thức. Các mục về luồng, trạng thái và tình huống minh họa cụ thể hóa nghiệp vụ của NaiSee để đội cùng đối chiếu.

## 1. Bối cảnh và vấn đề

Người dân gặp đèn đường hỏng, ổ gà, ngập nước sau mưa hoặc điểm đổ rác tự phát. Họ có thể chưa biết báo cho ai, cần gửi thông tin gì hoặc phản ánh đã được xử lý đến đâu. Ủy ban nhân dân phường cần tiếp nhận tập trung, chuyển phản ánh đến đúng bộ phận và công khai kết quả.

Người dân cần **gửi được phản ánh tại nơi xảy ra sự cố và biết chuyện gì xảy ra sau khi gửi**. Cán bộ cần biết việc nào mới đến, việc nào cần xác minh, ai phụ trách và hạn xử lý ra sao. Đội tình nguyện cần biết phải đến đâu, kiểm tra điều gì và báo lại cho ai.

Trong tài liệu này, **sự cố** là vấn đề xảy ra ngoài thực địa. **Phản ánh** là thông tin người dân gửi về sự cố. **Hồ sơ xử lý** là phần công việc cán bộ theo dõi từ lúc tiếp nhận đến khi công bố kết quả. Một sự cố có thể được nhiều người phản ánh.

## 2. Người dùng và trách nhiệm

| Nhóm người dùng theo đề | Bối cảnh và nhu cầu | Việc thực hiện trong NaiSee |
| --- | --- | --- |
| **Người dân**, gồm người cao tuổi ít dùng công nghệ | Phát hiện vấn đề khi đi lại hoặc sinh hoạt. Cần thao tác ngắn và thông tin tiến độ dễ đọc trên điện thoại. | Chụp ảnh, xác nhận nơi xảy ra, chọn loại và gửi. Xem phản ánh quanh mình, theo dõi hồ sơ đã gửi và đánh giá kết quả. |
| **Cán bộ tiếp nhận của phường** | Cần sắp xếp phản ánh theo địa bàn, loại sự cố, bộ phận phụ trách và thời hạn. | Xem danh sách, tiếp nhận, xác nhận hoặc sửa loại, yêu cầu xác minh nếu cần, giao bộ phận và đặt hạn. Cập nhật và công khai kết quả kèm ảnh. |
| **Đội thanh niên tình nguyện** | Hỗ trợ phường kiểm tra hiện trạng tại địa điểm được giao. Cần vị trí, nội dung cần kiểm tra và cách gửi bằng chứng. | Xem nhiệm vụ, đến hiện trường, ghi nhận tình trạng và gửi ảnh hoặc ghi chú cho cán bộ. |

Bộ phận được giao xử lý thực địa. Cán bộ theo dõi việc thực hiện và công khai kết quả. Người cao tuổi thuộc nhóm người dân. Giao diện cần dùng lời dễ hiểu, thao tác rõ ràng và cách tiếp tục khi người dùng gặp lỗi hoặc không cấp GPS, chẳng hạn đặt ghim bằng tay.

## 3. Yêu cầu của đề thi

Đề 2 thuộc chủ đề **Chính quyền số – Đô thị thông minh**. Đề yêu cầu tối thiểu sáu màn hình, bao phủ các nội dung sau. Mã R01–R06 dùng để đội đối chiếu phạm vi.

| Mã | Nội dung bắt buộc | Thông tin cần thể hiện |
| --- | --- | --- |
| **R01** | Gửi phản ánh trong ba bước | **Chụp ảnh → chọn vị trí trên bản đồ → chọn loại và gửi**. Người dân thấy rõ ảnh, nơi xảy ra và loại sự cố trước khi gửi. |
| **R02** | Theo dõi trạng thái phản ánh của tôi | Người dân xem các phản ánh đã gửi, trạng thái hiện tại và tiến độ xử lý. |
| **R03** | Bản đồ các phản ánh quanh tôi | Xem phản ánh theo vị trí. Mỗi điểm cho biết sự cố gì, ở đâu và đang ở trạng thái nào. |
| **R04** | Màn hình cán bộ tiếp nhận | Có danh sách, phân loại, giao xử lý và hạn xử lý. Cán bộ xem được hồ sơ nào cần thao tác tiếp. |
| **R05** | Cập nhật kết quả kèm ảnh sau xử lý | Có nội dung kết quả và ảnh cho thấy hiện trường sau khi xử lý. |
| **R06** | Người dân đánh giá mức độ hài lòng | Đánh giá gắn với một phản ánh đã có kết quả. Thang 1–5 sao là cách NaiSee thể hiện. |

Đề cho **điểm cộng** với ba tính năng: gợi ý phân loại tự động từ ảnh bằng AI, gộp phản ánh trùng vị trí và chế độ chữ lớn cho người cao tuổi. Luồng gửi vẫn cho phép người dân tự chọn loại. Xác minh của tình nguyện viên phục vụ nghiệp vụ phối hợp và phát sinh khi hồ sơ cần kiểm tra thêm.

## 4. Luồng xử lý trong NaiSee

1. **Gửi phản ánh.** Người dân chụp ảnh, chọn điểm trên bản đồ rồi chọn loại. Thông tin chính gồm ảnh, nơi xảy ra, loại và mô tả cần thiết. Địa chỉ hiện trường là nơi cần xử lý, có thể khác nơi cư trú hoặc địa chỉ liên hệ. Sau khi gửi, người dân nhận mã và biết hồ sơ đang chờ tiếp nhận.
2. **Tiếp nhận và phân loại.** Cán bộ kiểm tra ảnh, vị trí và nội dung, xác nhận hoặc điều chỉnh loại. Nếu đủ thông tin, chuyển sang giao bộ phận. Nếu cần biết sự cố còn tồn tại hoặc vị trí chưa rõ, yêu cầu tình nguyện viên xác minh.
3. **Xác minh khi cần.** Nhiệm vụ ghi địa điểm và điều cần kiểm tra. Tình nguyện viên báo lại hiện trạng, ví dụ sự cố còn tồn tại, đã được khắc phục hoặc thông tin ban đầu chưa chính xác. Cán bộ dùng ảnh và ghi chú để quyết định bước tiếp theo.
4. **Giao và theo dõi xử lý.** Cán bộ giao bộ phận phù hợp kèm hạn. Ví dụ ngập nước có thể giao bộ phận phụ trách thoát nước và đèn hỏng giao bộ phận phụ trách chiếu sáng. Tên đơn vị thực tế tùy địa bàn.
5. **Cập nhật và công khai kết quả.** Cán bộ cập nhật việc đã thực hiện và ảnh sau xử lý. Người dân xem tiến độ và đối chiếu hiện trạng trước–sau. Ảnh xác minh hỗ trợ cán bộ kiểm tra hiện trạng. Ảnh sau xử lý cho thấy kết quả công việc.
6. **Đánh giá.** Người đã gửi chấm mức độ hài lòng và có thể góp ý. Đánh giá thấp là phản hồi để cán bộ xem xét. Nếu sự cố tái phát, phản ánh mới hoặc yêu cầu xem xét lại cần mô tả tình trạng đang xảy ra.

## 5. Trạng thái, thời hạn và thông tin công khai

| Nhãn tiếng Việt đề xuất | Ý nghĩa với người dân |
| --- | --- |
| **Chờ tiếp nhận** | Phản ánh đã gửi và đang chờ cán bộ kiểm tra. |
| **Đã tiếp nhận** | Cán bộ đã ghi nhận hồ sơ và đang xác định cách xử lý. |
| **Đang xác minh** | Phường cần kiểm tra thêm vị trí hoặc hiện trạng. Đây là bước có điều kiện. |
| **Đang xử lý** | Hồ sơ đã giao cho bộ phận phụ trách. Người dân có thể xem tiến độ và hạn dự kiến nếu có. |
| **Đã xử lý** | Kết quả và ảnh sau xử lý đã được cập nhật để người dân xem và đánh giá. |

**Quá hạn xử lý** là thông tin bổ sung khi đã qua hạn và hồ sơ vẫn chưa hoàn thành. Hiển thị cùng trạng thái hiện tại để người dân biết hồ sơ đang ở bước nào. Dùng từ **Hạn xử lý**, **Quá hạn xử lý** và **Thời gian còn lại** khi trình bày thời hạn.

Trang công khai tập trung vào nội dung, vị trí phù hợp để hiển thị, loại, trạng thái và bằng chứng kết quả. Thông tin liên hệ, danh tính người gửi và ghi chú nội bộ được giới hạn cho người có trách nhiệm. **Phản ánh của tôi** dành cho người gửi xem tiến độ hồ sơ của mình và đánh giá sau xử lý.

## 6. Bản đồ và phản ánh trùng

- **Bản đồ khi gửi** dùng để xác nhận điểm xảy ra, chẳng hạn cột đèn hỏng hoặc đoạn đường ngập. GPS có thể giúp tìm điểm ban đầu. Người dùng cần chỉnh ghim nếu đang đứng ở vị trí khác hoặc tọa độ thiếu chính xác.
- **Bản đồ quanh tôi** giúp biết khu vực đã có ai báo cùng vấn đề chưa. Nếu hiển thị khoảng cách trong danh sách, ghi rõ đây là khoảng cách đường chim bay và nêu mốc tính, chẳng hạn “từ vị trí của bạn” hoặc “từ trung tâm phường Trấn Biên”.
- **Một vấn đề có thể được nhiều người ghi nhận.** Khi thấy đúng sự cố đã có, người dân có thể bấm **Tôi cũng gặp**. Nếu gặp sự cố khác ở cùng địa điểm, họ vẫn có thể gửi phản ánh mới. Cùng một đoạn đường có thể vừa ngập vừa có ổ gà.
- **Xác nhận trùng dựa trên hiện trạng.** Vị trí gần là dấu hiệu để kiểm tra thêm loại, mô tả và ảnh. Khi cán bộ xác nhận hai phản ánh là cùng một sự cố, hướng xử lý đề xuất là giữ thông tin của từng lượt gửi, giao xử lý một lần và cho người liên quan theo dõi kết quả chung.

## 7. Dữ liệu mẫu chính thức

Đề dùng **dữ liệu giả lập của phường Trấn Biên, tháng 11/2026** để minh họa.

| Chỉ số | Giá trị |
| --- | ---: |
| Tổng số phản ánh | 64 |
| Đèn đường | 18 |
| Ngập nước | 15 |
| Rác thải | 21 |
| Mặt đường | 10 |
| Đã xử lý | 47 |
| Thời gian xử lý trung bình | 3,2 ngày |

Từ số liệu trên có thể tính **tỷ lệ đã xử lý khoảng 73,4%** (`47/64`). Chỉ số đúng hạn cần hạn xử lý và thời điểm hoàn thành của từng hồ sơ. Đề không cung cấp các dữ liệu đó. Ảnh, mã hồ sơ, địa chỉ và các bộ phận do nhóm bổ sung cần ghi nhận đúng là ví dụ minh họa.

## 8. Tình huống dùng để đối chiếu nghiệp vụ

| Tình huống | Kết quả cần thấy |
| --- | --- |
| Một người lớn tuổi thấy đèn đường hỏng, từ chối cấp GPS. | Vẫn đặt được ghim trên bản đồ, chọn **Đèn đường** và nhận mã sau khi gửi. Họ biết vào đâu để theo dõi. |
| Sau mưa, hai người gặp cùng một điểm ngập. | Người phát hiện sau có thể xem phản ánh đang có và chọn **Tôi cũng gặp**. Hồ sơ xử lý chung giữ thông tin của từng lượt ghi nhận. |
| Cán bộ chưa chắc bãi rác còn tồn tại. | Giao tình nguyện viên xác minh tại điểm đã ghim. Tình nguyện viên gửi hiện trạng và ảnh. Cán bộ xem bằng chứng rồi quyết định giao xử lý. |
| Mặt đường đã được sửa. | Bộ phận phụ trách báo kết quả, cán bộ cập nhật ảnh sau xử lý, người dân thấy hồ sơ **Đã xử lý** và có thể đánh giá. |
| Đã qua hạn mà một hồ sơ vẫn chưa hoàn thành. | Người dân thấy **Quá hạn xử lý** cùng tiến độ hiện tại. Cán bộ vẫn xem được bộ phận phụ trách và hạn đã giao. |

## 9. Danh mục phản ánh

| Danh mục | Mã khi tích hợp | Phạm vi MVP |
| --- | --- | --- |
| Đèn đường | streetlight | Ưu tiên |
| Đường và giao thông | road | Ưu tiên |
| Ngập nước và thoát nước | flooding | Ưu tiên |
| Rác thải và môi trường | waste | Ưu tiên |
| Hạ tầng công cộng | public_infrastructure | Có trong danh mục ban đầu |
| Trật tự đô thị | urban_order | Có trong danh mục ban đầu |
| Vấn đề khác | other | Ưu tiên |

Giữ các mã đã có để tương thích dữ liệu. Hai mã của Hạ tầng công cộng và Trật tự đô thị là đề xuất để đối chiếu với backend khi tích hợp.

Backend cung cấp một danh mục thống nhất cho người dân, cán bộ, tình nguyện viên, AI và bản đồ. Frontend dùng mã, nhãn và thứ tự do backend cung cấp. AI chỉ gợi ý mã hợp lệ trong danh mục hiện hành. Người dân có quyền sửa gợi ý hoặc tự chọn. Khi cán bộ đổi loại để xử lý, hồ sơ giữ loại người dân đã chọn lúc gửi và lưu riêng loại nghiệp vụ hiện tại.

Một danh mục có thể gợi ý nhiều bộ phận. Ví dụ **Ngập nước và thoát nước** có thể gợi ý bộ phận thoát nước và bộ phận hạ tầng. Cán bộ chọn bộ phận và đặt hạn sau khi kiểm tra nội dung. Danh mục, bộ phận và các gợi ý đi kèm có dữ liệu mẫu ở backend. Bộ phận là đối tượng giao việc nghiệp vụ. Tài khoản bộ phận, cổng riêng và màn hình quản trị danh mục nằm ngoài MVP.

## 10. Hồ sơ xử lý và thao tác của cán bộ

- **Phản ánh (Report)** là lượt gửi của người dân, gồm nội dung, ảnh, vị trí và loại do người dân chọn. **Hồ sơ xử lý (Issue)** là công việc cán bộ theo dõi. Một hồ sơ có thể liên kết nhiều phản ánh. Sự gần nhau về vị trí hoặc trùng danh mục chỉ dùng để gợi ý đối chiếu. Người dân có thể chủ động cùng ghi nhận và cán bộ xác nhận khi liên kết các phản ánh đã gửi.
- **Phân công (Assignment)** ghi bộ phận được giao, người giao và hạn. Giao lại giữ lịch sử phân công trước. Đổi hạn ghi người thay đổi, thời điểm và hạn cũ, hạn mới. Quá hạn được tính từ hạn hiện hành và tình trạng hoàn thành.
- **Xác minh (VerificationTask)** ghi việc cần kiểm tra, người thực hiện và tiến độ. Ảnh, ghi chú và kết luận xác minh là bằng chứng để cán bộ ra quyết định. Ảnh sau xử lý ghi lại kết quả công việc.
- **Tiến trình (TimelineEvent)** ghi các mốc tiếp nhận, đổi loại, xác minh, giao việc, đổi hạn, cập nhật và công khai kết quả. Trạng thái xử lý, trạng thái xác minh, phân công, ưu tiên, hạn và quyền công khai là các thông tin độc lập. Người dân thấy các mốc phù hợp với quyền truy cập của mình.

| Màn hình cán bộ | Việc chính | Tuyến hiện có |
| --- | --- | --- |
| Tổng quan công việc | Xem việc cần tiếp nhận, xác minh, giao xử lý và việc sắp hoặc đã quá hạn. | /admin |
| Danh sách hồ sơ | Tìm và lọc hồ sơ theo danh mục, trạng thái, bộ phận và hạn. | /admin/reports |
| Chi tiết hồ sơ | Xem phản ánh gốc và loại nghiệp vụ, yêu cầu xác minh, chọn bộ phận, đặt hạn và xem lịch sử. | /admin/reports/[id] |
| Cập nhật kết quả | Ghi rõ việc đã làm, đính kèm ảnh sau xử lý và xác nhận kết quả để công khai theo quyền. | /admin/reports/[id]/resolve |

## 11. Đối chiếu schema trước khi tích hợp

Ứng dụng React hiện dùng incidentStore trên localStorage cho luồng phản ánh và xử lý. Kho đã có migration Supabase, còn các màn hình trên đang thao tác dữ liệu mô phỏng. Các nhận xét sau áp dụng cho schema trong kho.

| Nghiệp vụ | Hiện có | Điểm cần đối chiếu với backend |
| --- | --- | --- |
| Category, Department, CategoryDepartment | Frontend có mã và nhãn viết sẵn. incidents.category trong migration chỉ nhận bốn mã, còn assigned_unit lưu tên đơn vị dạng chữ. | Dùng danh mục, bộ phận và quan hệ gợi ý sẵn có nếu backend đã có. Bổ sung dữ liệu mẫu cho bảy nhóm và các bộ phận. Kiểm tra tương thích dữ liệu cũ theo mã. |
| Report, Issue | incidents đang kiêm lượt gửi và hồ sơ xử lý. incident_supporters ghi lượt ủng hộ. | Đối chiếu cách biểu diễn nhiều lượt gửi trên một hồ sơ. Giữ một bản gốc cho mỗi phản ánh và lưu riêng loại nghiệp vụ. |
| Assignment | assignments đã có người giao, người hoặc bộ phận nhận, hạn và trạng thái. | Tái sử dụng lịch sử phân công và bổ sung cách ghi hạn cũ, hạn mới khi đổi hạn. |
| VerificationTask | Phân công tình nguyện viên nằm trong assignments. verifications lưu bằng chứng đã gửi và kết quả duyệt. | Kiểm tra khả năng biểu diễn nhiệm vụ đang chờ thực hiện bằng bản phân công và liên kết với bằng chứng. |
| TimelineEvent và công khai | audit_logs ghi thao tác, thời điểm và thay đổi trạng thái. Frontend có publicReview để chọn dữ liệu hiển thị, còn migration cho đọc rộng bảng sự cố và xác minh. | Tái sử dụng nguồn sự kiện sẵn có. Phân quyền công khai ở backend và chỉ trả các trường được phép hiển thị. Đối chiếu thêm các trạng thái tiếp nhận, bổ sung và từ chối đã có trong frontend. |

Thứ tự tích hợp đề xuất là thống nhất nguồn danh mục và bộ phận, bảo toàn phản ánh gốc khi liên kết hồ sơ, sau đó nối các hành động phân công, đổi hạn và công khai kết quả vào bốn tuyến cán bộ hiện có. Đối chiếu schema của backend tích hợp trước khi bổ sung bảng hoặc cột.

## Nguồn đối chiếu

- Ảnh đề chính thức Hackathon thành phố Đồng Nai 2026 do nhóm cung cấp. Trang 3 ghi bối cảnh, ba nhóm người dùng, màn hình bắt buộc, điểm cộng và dữ liệu mẫu của Đề 2. Trang 1 nêu quy định sử dụng dữ liệu giả lập và bảo vệ thông tin cá nhân.
- `DONG_NAI_360_AGENT_CONTEXT.md` là handoff thiết kế ban đầu. Đây là nguồn cho ý tưởng phối hợp ba vai trò, một sự cố có nhiều người ghi nhận và các tình huống minh họa. Tên sản phẩm đã chốt là **NaiSee**.
