"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, isMockMode, setSession } from "@/lib/api";
import { viRoleSlug } from "@/lib/ui-vi";

export default function LoginPage() {
  const router = useRouter();
  const mock = isMockMode();
  const [email, setEmail] = useState("owner@demo.com");
  const [password, setPassword] = useState("demo123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api<{
        access_token: string;
        user: Record<string, unknown>;
      }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
        auth: false,
      });
      setSession(res.access_token, res.user);
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đăng nhập thất bại",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-semibold text-slate-900">Đăng nhập</h1>
        <p className="mt-1 text-sm text-slate-500">
          Bảng điều khiển vận hành CHDV
        </p>
        {mock && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Đang dùng <strong>dữ liệu demo</strong> — mật khẩu bất kỳ đều được
            chấp nhận.
          </p>
        )}
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-600">Email</label>
            <input
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none ring-indigo-500 focus:ring-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">
              Mật khẩu
            </label>
            <input
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none ring-indigo-500 focus:ring-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="current-password"
            />
          </div>
          {error && (
            <p className="text-sm text-rose-600" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? "Đang đăng nhập…" : "Tiếp tục"}
          </button>
        </form>
        <div className="mt-6 space-y-1 text-center text-xs text-slate-400">
          <p>Tài khoản thử (chế độ demo):</p>
          <p>
            <code className="text-slate-600">owner@demo.com</code> —{" "}
            {viRoleSlug("owner")}
          </p>
          <p>
            <code className="text-slate-600">admin@demo.com</code> —{" "}
            {viRoleSlug("admin")}
          </p>
          <p>
            <code className="text-slate-600">staff@demo.com</code> —{" "}
            {viRoleSlug("sales")}
          </p>
        </div>
      </div>
    </div>
  );
}
