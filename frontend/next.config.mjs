/** @type {import('next').NextConfig} */
const nextConfig = {
  /**
   * CSP: `next dev` / Fast Refresh dùng eval — cần `script-src ... 'unsafe-eval'`.
   * Nếu vẫn báo chặn eval: thường do **một CSP khác** (ngrok, Cloudflare, nginx).
   * Trình duyệt áp dụng **tất cả** header CSP (giao trùng), không thể nới lỏng bằng
   * cách thêm header thứ hai. Sửa hoặc gỡ CSP ở proxy, hoặc thêm 'unsafe-eval' tại đó.
   *
   * Production: mặc định không gửi CSP từ Next. Bật eval (rủi ro bảo mật) nếu cần:
   * `CSP_ALLOW_UNSAFE_EVAL=true`
   */
  async headers() {
    const dev = process.env.NODE_ENV === "development";
    const allowEvalProd =
      process.env.CSP_ALLOW_UNSAFE_EVAL === "1" ||
      process.env.CSP_ALLOW_UNSAFE_EVAL === "true";
    if (!dev && !allowEvalProd) {
      return [];
    }
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' 'wasm-unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' ws: wss: http://127.0.0.1:* http://localhost:* https:",
      "frame-src 'self'",
      "base-uri 'self'",
    ].join("; ");
    return [
      {
        source: "/:path*",
        headers: [{ key: "Content-Security-Policy", value: csp }],
      },
    ];
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
  /**
   * API reverse proxy (server-side only — trình duyệt chỉ thấy cùng origin với Next).
   *
   * Mục đích:
   * - Chạy frontend qua HTTPS (ngrok) trong khi backend chỉ lắng nghe localhost:4000.
   * - Tránh mixed content: trang https không được gọi http://localhost:4000 trực tiếp.
   *
   * Cách dùng:
   * - Đặt NEXT_PUBLIC_API_URL=/api (hoặc để mặc định trong code) để fetch gọi /api/...
   * - Next rewrite chuyển /api/... → backend Nest (mặc định http://127.0.0.1:4000/api/...).
   *
   * BACKEND_INTERNAL_URL: URL đích phía server Node (không lộ ra client), ví dụ khi đổi cổng backend.
   *
   * Giữ /api-proxy cho tương thích .env cũ; có thể bỏ khi đã chuyển hết sang /api.
   */
  async rewrites() {
    const internal =
      process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:4000/api";
    const base = internal.replace(/\/$/, "");
    return [
      {
        source: "/api/:path*",
        destination: `${base}/:path*`,
      },
      {
        source: "/api-proxy/:path*",
        destination: `${base}/:path*`,
      },
    ];
  },
};

export default nextConfig;
