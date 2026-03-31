/**
 * Base URL gọi REST (không có slash cuối).
 *
 * Mặc định `/api` — cùng origin với Next; `next.config.mjs` rewrite sang backend
 * (localhost:4000/api). Tránh gọi thẳng http://localhost:4000 từ trình duyệt
 * (đặc biệt khi UI mở qua HTTPS/ngrok → mixed content).
 *
 * Ghi đè bằng NEXT_PUBLIC_API_URL nếu cần (vd. `/api-proxy` legacy).
 */
export function getApiBase(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw) {
    return "/api";
  }
  return raw.replace(/\/$/, "");
}
