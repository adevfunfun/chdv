# Requirements — Hệ thống quản lý cho thuê phòng / căn hộ dịch vụ (CHDV)

Tài liệu mô tả phạm vi chức năng và phi chức năng để xây dựng website vận hành nội bộ kèm trang công khai giới thiệu phòng trống. Nội dung phản ánh ứng dụng monorepo `backend` (NestJS + PostgreSQL + Prisma) và `frontend` (Next.js 14).

---

## 1. Mục tiêu sản phẩm

- **Đối tượng:** chủ nhà / đội vận hành nhiều tòa, nhiều phòng cho thuê ngắn hạn hoặc căn hộ dịch vụ.
- **Giá trị:** theo dõi tòa — phòng — khách — hợp đồng — hóa đơn kỳ — thu tiền — công nợ — điện nước — bảo trì — nhắc việc; có dashboard tổng quan và trang public để khách xem phòng đăng tải.
- **Ngôn ngữ giao diện:** tiếng Việt (nhãn, trạng thái, thông báo).

---

## 2. Kiến trúc kỹ thuật

| Thành phần | Công nghệ |
|------------|-----------|
| API | NestJS, REST, JWT |
| CSDL | PostgreSQL |
| ORM / migration | Prisma |
| Web app | Next.js 14 (App Router), React |
| Auth | Bearer JWT sau đăng nhập |

- **Biến môi trường:** `DATABASE_URL` (backend), URL API (frontend), tùy chọn `NEXT_PUBLIC_USE_MOCK=true` để chạy demo không cần backend.

---

## 3. Người dùng, vai trò và quyền (RBAC)

### 3.1 Đăng nhập

- Email + mật khẩu; mật khẩu lưu dạng hash (bcrypt).
- JWT dùng cho mọi endpoint bảo vệ; một số route public (xem mục 12).

### 3.2 Quyền hệ thống (`Permission`)

| Quyền | Ý nghĩa |
|-------|---------|
| `VIEW_ROOMS` | Xem tòa, phòng, sơ đồ, hợp đồng (đọc), khách, nhắc nhở, bảo trì (đọc), v.v. |
| `EDIT_ROOMS` | Tạo/sửa/xóa tòa, phòng, ghi điện nước, sửa hợp đồng/khách, CRUD nhắc nhở & phiếu bảo trì |
| `VIEW_FINANCE` | Xem hóa đơn, báo cáo, công nợ, xem trước thu tiền |
| `MANAGE_PAYMENTS` | Ghi nhận thu tiền, tạo/sửa công nợ liên quan thanh toán |
| `MANAGE_USERS` | Quản lý user (trong phạm vi được thiết kế API) |
| `MANAGE_ROLES` | Quản lý vai trò và gán quyền |

### 3.3 Vai trò mặc định (seed)

- **Owner (`slug: owner`):** role hệ thống; user demo `owner@demo.com` dùng role này. Trong seed mẫu, **Admin** mới được gán đủ `Permission`; role Owner cần được gán quyền qua UI/API nếu muốn tương đương (hoặc bổ sung seed).
- **Admin:** tất cả `Permission` (vận hành + tài chính + quản team/vai trò).
- **Sales:** `VIEW_ROOMS`, `EDIT_ROOMS` (không xem/sửa tài chính mặc định).

Vai trò là **động:** tạo role mới và gán tập quyền qua API/UI (trang quản lý vai trò).

---

## 4. Phân hệ: Tòa nhà (Property)

**Yêu cầu chức năng**

- CRUD tòa: tên, địa chỉ, **phường/xã** (lọc marketing), **tọa độ** `lat`/`lng` (bản đồ), số tầng, mô tả.
- **Media tòa:** ảnh bìa, thư viện ảnh (URL), danh sách video (URL).
- **Công tơ tổng tòa:** chỉ số điện/nước tổng, thời điểm ghi, ảnh chụp công tơ (URL / data URL).
- Danh sách tòa dạng thẻ: số phòng, phòng trống, **thống kê thu tiền:** số căn có HĐ active **đã thu đủ** vs **còn phải thu** (theo logic đồng bộ với thu tiền: nợ + phần còn lại hóa đơn UNPAID).
- Link tới sơ đồ phòng theo tòa và trang chi tiết tòa (điện nước tổng, bản đồ nếu có tọa độ).

---

## 5. Phân hệ: Phòng (Room)

**Dữ liệu**

- Thuộc một `propertyId`; `roomNumber` unique trong tòa; tầng; giá; diện tích; trạng thái: `AVAILABLE` | `OCCUPIED` | `RESERVED` | `MAINTENANCE`.
- Cờ **public** (`isPublic`): phòng trống + public mới hiện trên site listings.
- Tiện ích (mảng chuỗi), **video** phòng (URL), **ảnh** phòng (thứ tự).

**Sơ đồ phòng (grid theo tầng)**

- Màu / biến thể ô theo trạng thái và HĐ (trống, đang thuê, sắp hết hạn, bảo trì, giữ chỗ).
- **Góc ô (HĐ active):** “đã thu đủ” / “còn phải thu” theo `totalDue` (nợ đúng khách + phần còn lại hóa đơn).
- **Nút “Thu tiền phòng”** chỉ hiện khi còn khoản phải thu (`paymentClear === false`), không hiện khi đã đủ.
- Lọc theo tiêu chí (trống, đang thuê, hết hạn sắp tới, bảo trì, giữ chỗ, đã thu đủ / còn nợ kỳ).
- Quyền chỉnh sửa: đánh dấu phòng bảo trì/giữ chỗ về trạng thái bình thường khi có quyền.

**Chi tiết phòng**

- Thông tin phòng, gallery, video, hợp đồng (lịch sử + active), chỉ số điện nước gần đây, phiếu bảo trì.
- Cờ `hasRentArrears` **đồng bộ** với grid/thu tiền (nợ theo tenant HĐ active + phần còn lại bill UNPAID).
- Thuê nhanh: tạo khách + HĐ từ màn chi tiết (theo quyền).
- Nút **Thu tiền phòng** trên chi tiết chỉ khi có HĐ active **và** còn phải thu.

---

## 6. Phân hệ: Khách thuê (Tenant) & Hợp đồng (Contract)

**Tenant**

- Họ tên, SĐT, email (tuỳ chọn), ngày sinh (tuỳ chọn), CMND/CCCD, xe, người ở cùng (JSON tuỳ nghiệp vụ).

**Contract**

- Liên kết tenant + room; ngày bắt đầu/kết thúc; cọc; trạng thái `ACTIVE` | `EXPIRED` | `CLOSED`.
- Hóa đơn theo kỳ (tháng/năm) gắn contract + room.
- Giao dịch cọc (hold/deduct/refund) — theo model hiện có.
- Checkout record (khi có checkout): hoàn cọc, khấu trừ, snapshot JSON.

**UI**

- Danh sách / chi tiết hợp đồng; thao tác theo quyền VIEW/EDIT.

---

## 7. Phân hệ: Hóa đơn & thu tiền (Billing / Payment)

**Hóa đơn kỳ**

- Tiền phòng, điện, nước, dịch vụ, tổng; trạng thái `UNPAID` | `PAID`.
- Cho phép nhiều lần thanh toán một hóa đơn (`Payment`); khi đủ tiền cập nhật `PAID`.

**Thu tiền phòng (luồng chính)**

- **Preview:** liệt kê nợ (trừ trước), các kỳ hóa đơn chưa đủ (còn lại sau đã thu), tổng phải thu.
- **Ghi nhận thu:** số tiền khách đưa, hình thức (tiền mặt / chuyển khoản), ghi chú.
- **Thứ tự bù tiền:** trừ **công nợ** theo tenant+phòng (OUTSTANDING/PARTIAL) trước; sau đó các kỳ hóa đơn UNPAID theo thứ tự; hỗ trợ trả một phần.
- Khi không còn phải thu: UI báo đã thu đủ; không cần hiện CTA thu tiền ở sơ đồ/chi tiết.

**Đọc số tiền bằng chữ (UI)**

- Dưới ô “Số tiền thu được (VNĐ)” hiển thị nhãn **Số tiền thu được (bằng chữ)** — đọc số nguyên tiếng Việt + hậu tố `VND` (ví dụ: 5 → Năm VND; 5.000.000 → Năm triệu VND).

**Trang hóa đơn / báo cáo**

- Danh sách hóa đơn, lọc; chi tiết từng bill; báo cáo doanh thu (theo API reports) — quyền `VIEW_FINANCE`.

---

## 8. Phân hệ: Công nợ (Debt)

- Nợ gắn tenant và (tuỳ chọn) phòng; số tiền, lý do, trạng thái OUTSTANDING / PARTIAL / SETTLED.
- Xem theo quyền tài chính; tạo/sửa thanh toán liên quan theo `MANAGE_PAYMENTS`.

---

## 9. Phân hệ: Điện — nước (Meter reading)

**Theo phòng**

- Ghi chỉ số cũ/mới, usage, ngày đọc, ảnh công tơ (URL).
- Lịch sử theo phòng.

**Theo tòa**

- Ghi chỉ số tổng tòa (điện/nước) + ảnh + thời điểm; so sánh với tổng chỉ số các phòng (hiển thị phân tích trên UI chi tiết tòa).

---

## 10. Phân hệ: Bảo trì (Maintenance)

- Phiếu: tiêu đề, mô tả, trạng thái, mức độ ưu tiên; gắn phòng (tuỳ chọn).
- CRUD theo quyền VIEW/EDIT phòng.

---

## 11. Phân hệ: Nhắc nhở (Reminders)

- Loại, nội dung, hạn (`dueDate`), đã gửi hay chưa, tham chiếu thực thể (`entityRef`).
- **Liên hệ:** tên người/bên nhận nhắc, SĐT, email, cách liên hệ (gọi, Zalo, email…).
- CRUD; danh sách và chi tiết.

---

## 12. Phân hệ: Dashboard

- Tổng số tòa, phòng, tỷ lệ lấp đầy (ước lượng theo trạng thái phòng + HĐ).
- Số HĐ active; doanh thu tháng hiện tại (theo hóa đơn đã PAID); biểu đồ vài tháng gần.
- Hóa đơn UNPAID (danh sách có context phòng/tòa/khách); top tòa còn nợ kỳ.
- Quyền: `VIEW_ROOMS` hoặc `VIEW_FINANCE` (theo thiết kế API).

---

## 13. Phân hệ: Team (Users & Roles)

- Quản lý user: email, tên, active, gán role, quan hệ `createdBy` (phân cấp tạo user — theo nghiệp vụ backend).
- Quản lý role: tên, slug, gán danh sách `Permission`.
- Chỉ role có `MANAGE_USERS` / `MANAGE_ROLES` được thao tác tương ứng.

---

## 14. Phân hệ: Cài đặt (Settings)

- Tuỳ chỉnh ứng dụng phía user (theo trang settings hiện có — ví dụ public listing).

---

## 15. Site công khai (Listings)

- **Không cần đăng nhập:** danh sách phòng **AVAILABLE** và `isPublic`; lọc theo phường/xã (danh mục cố định hoặc theo dữ liệu).
- Chi tiết phòng public: ảnh, mô tả, giá, tiện ích, video; API `GET /public/rooms`, `GET /public/rooms/:id`.

---

## 16. Phi chức năng

- **Bảo mật:** JWT; phân quyền theo endpoint; dữ liệu nhạy cảm không log ra client.
- **Hiệu năng:** truy vấn Prisma có chọn field/include hợp lý; grid phòng batch nợ + bill.
- **Migration:** một baseline SQL tạo full schema (mọi cột trong `CREATE TABLE`) để cài mới gọn; môi trường đã migrate từ bản cũ cần baseline thủ công.
- **Demo / QA:** chế độ mock frontend (dữ liệu trong `demo-data` + router mock) với user demo `owner@demo.com`, `admin@demo.com`, `staff@demo.com`.

---

## 17. Ràng buộc nghiệp vụ quan trọng (đồng nhất logic)

1. **“Đã thu đủ” / “Còn phải thu”** trên tòa, sơ đồ phòng, chi tiết phòng và preview thu tiền phải cùng công thức: chỉ HĐ **ACTIVE**; nợ **đúng `tenantId` của HĐ đó** + phòng; cộng **phần còn lại** của các billing `UNPAID` (tổng − sum thanh toán). `totalDue < 0.01` coi như đủ.
2. Phòng **không có HĐ active** không tính vào thống kê “đã thu / chưa thu” trên thẻ tòa.
3. Thu tiền: luôn áp dụng thứ tự nợ → hóa đơn kỳ như mô tả mục 7.

---

## 18. Phạm vi ngoài hoặc tùy chọn tương lai

- Upload file media lên storage (S3, Cloudinary) — hiện tại ứng dụng dùng URL tuyệt đối.
- Thông báo đa kênh (SMS, email tự động) cho nhắc nhở.
- Đa ngôn ngữ ngoài tiếng Việt.
- App mobile native.

---

*Tài liệu này căn cứ implementation trong repo `chdv` (backend + frontend). Khi thêm tính năng, cập nhật song song `schema.prisma`, API và mục tương ứng trong file này.*
