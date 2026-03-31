# CHDV — Frontend (Next.js)

Giao diện vận hành cho thuê phòng / căn hộ dịch vụ — **toàn bộ nhãn hiển thị tiếng Việt** (`lang="vi"`, bản dịch trạng thái trong `src/lib/ui-vi.ts`).

## Yêu cầu

- **Node.js ≥ 18.17** (Next.js 14). Kiểm tra: `node -v`

## Kết nối web với API (chạy thật)

1. **PostgreSQL** + tạo DB (ví dụ `chdv`), chỉnh `DATABASE_URL` trong `backend/.env`.
2. **Backend** (thư mục `backend/`):

   ```bash
   npm install
   npx prisma migrate deploy
   npx prisma db seed
   npm run start:dev
   ```

   API lắng nghe **cổng 4000**, prefix **`/api`** (ví dụ đăng nhập: `POST http://localhost:4000/api/auth/login`).

3. **Frontend** — copy `env.local.example` → `.env.local` và đặt:

   ```env
   NEXT_PUBLIC_USE_MOCK=false
   ```

   Mặc định `getApiBase()` dùng **`/api`** (proxy qua Next → backend). Không cần `NEXT_PUBLIC_API_URL` trừ khi đổi đường dẫn.

4. **CORS** (`backend/.env`):

   - `FRONTEND_ORIGIN`: danh sách origin (phẩy), ví dụ `http://localhost:3001,http://127.0.0.1:3001`.
   - `CORS_ALLOW_NGROK_TUNNELS=true`: **dev** — cho phép mọi URL dạng `https://*.ngrok-free.app` (không cần sửa `.env` mỗi lần đổi subdomain). **Tắt trên production.**

   Hoặc ghi thẳng URL ngrok vào `FRONTEND_ORIGIN` và không dùng cờ trên.

### Frontend qua ngrok + backend local

Trang mở bằng **HTTPS** (ngrok) không thể gọi `http://localhost:4000` (mixed content). Cấu hình:

1. `next.config.mjs` có **rewrite** `/api/*` → `BACKEND_INTERNAL_URL` (mặc định `http://127.0.0.1:4000/api/*`). Vẫn hỗ trợ `/api-proxy/*` tương thích cũ.
2. Giữ mặc định **`/api`** (không set `NEXT_PUBLIC_API_URL`, hoặc `NEXT_PUBLIC_API_URL=/api`).
3. Backend vẫn chạy local (`npm run start:dev`); thêm URL ngrok vào CORS như trên.
4. Chạy ngrok trỏ vào cổng Next (ví dụ 3000), **không** bắt buộc tunnel riêng cho API.

`src/lib/api-base.ts` (`getApiBase`) + `api.ts` dùng base này cho mọi `fetch`.

5. Chạy Next:

   ```bash
   npm install
   npm run dev
   ```

6. Đăng nhập bằng user sau **seed** (mật khẩu seed: `demo123`):

   - `admin@demo.com` — đủ quyền vận hành + tài chính  
   - `owner@demo.com` — role owner (JWT vẫn có full quyền theo logic auth)  
   - `staff@demo.com` — sales (chỉ phòng, không tài chính)

`src/lib/api.ts` gọi `fetch(getApiBase() + path)` và gửi `Authorization: Bearer` sau khi đăng nhập.

## Chạy local

```bash
npm install
npm run dev
```

Mặc định dev server: [http://localhost:3001](http://localhost:3001) (cổng 3001 trong `package.json`).

## Chế độ demo (không cần API)

Trong `.env.local`:

```env
NEXT_PUBLIC_USE_MOCK=true
```

- Toàn bộ `api()` dùng dữ liệu giả trong `src/lib/demo-data.ts` và router `src/lib/mock-api.ts`.
- Đăng nhập: mật khẩu bất kỳ; email gợi ý:
  - `owner@demo.com` — OWNER (đủ quyền)
  - `admin@demo.com` — ADMIN
  - `staff@demo.com` — STAFF
- Trang **Public listings** (`/listings`) đọc cùng nguồn mock; bật/tắt “public” trong Settings được lưu `localStorage` (`chdv_demo_room_public`) và trang listings tự làm mới (cùng tab nhờ sự kiện `DEMO_PUBLIC_LISTINGS_CHANGED`).

Để dùng lại backend thật: `NEXT_PUBLIC_USE_MOCK=false` và chạy bước **Kết nối web với API** ở trên.

## Cấu trúc chính

| Thư mục / file        | Vai trò                          |
| --------------------- | -------------------------------- |
| `src/lib/demo-data.ts` | Dữ liệu demo phong phú           |
| `src/lib/mock-api.ts`  | Giả lập endpoint REST           |
| `src/lib/api.ts`       | Client HTTP hoặc mock            |
| `src/app/(dashboard)/` | Trang có sidebar (sau đăng nhập) |
| `src/app/listings/`    | Site public phòng trống          |

## Build

```bash
npm run build
npm start
```
