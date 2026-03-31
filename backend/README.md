# CHDV — Backend (NestJS + Prisma + PostgreSQL)

## Tạo các bảng trong database (cách chuẩn)

Bảng được định nghĩa trong **`prisma/schema.prisma`**. Script SQL tạo enum + bảng + index + khóa ngoại nằm trong **`prisma/migrations/`** (migration baseline: `20250320120000_init/migration.sql`).

1. Cài PostgreSQL, tạo database (ví dụ `chdv`).

2. Trong thư mục `backend/`, tạo `.env` từ `.env.example` và chỉnh **`DATABASE_URL`** cho đúng user/password/host/db.

3. Cài dependency và áp migration lên DB (lệnh này **chạy file SQL migration** → tạo toàn bộ bảng):

   ```bash
   cd backend
   npm install
   npx prisma migrate deploy
   ```

4. (Tuỳ chọn) Nạp dữ liệu mẫu + user đăng nhập:

   ```bash
   npx prisma db seed
   ```

5. Sinh lại Prisma Client sau khi đổi schema (nếu có):

   ```bash
   npx prisma generate
   ```

6. Chạy API:

   ```bash
   npm run start:dev
   ```

API mặc định: `http://localhost:4000/api`, Swagger: `http://localhost:4000/docs`.

---

## Khi đang phát triển (đổi schema)

- Sửa `prisma/schema.prisma`, rồi tạo migration mới:

  ```bash
  npx prisma migrate dev --name mieu_ta_thay_doi
  ```

- Chỉ đẩy schema lên DB **không** sinh file migration (thích hợp prototype local, không khuyến nghị production):

  ```bash
  npx prisma db push
  ```

---

## Biến môi trường chính

| Biến | Ý nghĩa |
|------|---------|
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL |
| `JWT_SECRET` | Ký JWT |
| `PORT` | Cổng HTTP (mặc định 4000) |
| `FRONTEND_ORIGIN` | CORS: danh sách origin (phẩy), ví dụ `http://localhost:3001,http://127.0.0.1:3001` |
| `CORS_ALLOW_NGROK_TUNNELS` | `true` = dev: cho phép mọi `https://*.ngrok-free.app` (và vài hậu tố ngrok khác). **Tắt trên production.** |

---

## Kiểm tra nhanh

- Studio xem bảng: `npx prisma studio`
- Trạng thái migration: `npx prisma migrate status`
