"use client";

import { useCallback, useEffect, useState } from "react";
import { api, getUser } from "@/lib/api";
import { viRoleSlug } from "@/lib/ui-vi";

type RoleOpt = { id: string; name: string; slug: string };
type UserRow = {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  role: RoleOpt;
};

export default function TeamUsersPage() {
  const me = getUser<{ permissions?: string[] }>();
  const can = me?.permissions?.includes("MANAGE_USERS");

  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleOpt[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    email: "",
    name: "",
    password: "",
    roleId: "",
  });

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [u, r] = await Promise.all([
        api<UserRow[]>("/users"),
        api<
          {
            id: string;
            name: string;
            slug: string;
          }[]
        >("/roles"),
      ]);
      setUsers(u);
      setRoles(r.map((x) => ({ id: x.id, name: x.name, slug: x.slug })));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Lỗi tải dữ liệu");
    }
  }, []);

  useEffect(() => {
    if (can) void load();
  }, [can, load]);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setErr(null);
    try {
      await api("/users", {
        method: "POST",
        body: JSON.stringify({
          email: form.email,
          name: form.name,
          password: form.password,
          roleId: form.roleId,
        }),
      });
      setOpen(false);
      setForm({ email: "", name: "", password: "", roleId: "" });
      await load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không tạo được");
    } finally {
      setCreating(false);
    }
  }

  async function patchUser(
    id: string,
    body: { roleId?: string; isActive?: boolean },
  ) {
    setErr(null);
    try {
      await api(`/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      await load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Cập nhật thất bại");
    }
  }

  if (!can) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Bạn không có quyền quản lý nhân viên (
        <code className="text-xs">MANAGE_USERS</code>).
      </div>
    );
  }

  const assignableRoles = roles.filter((r) => r.slug !== "owner");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Nhân viên</h1>
          <p className="text-sm text-slate-500">
            Tạo tài khoản và gán vai trò (quyền theo vai trò).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Thêm nhân viên
        </button>
      </div>

      {err && <p className="text-sm text-rose-600">{err}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Họ tên</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Vai trò</th>
              <th className="px-4 py-3">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/80">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {u.name}
                </td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3">
                  {u.role.slug === "owner" ? (
                    <span className="text-slate-700">
                      {u.role.name} ({viRoleSlug(u.role.slug)})
                    </span>
                  ) : (
                    <select
                      className="max-w-[220px] rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                      value={u.role.id}
                      onChange={(e) =>
                        void patchUser(u.id, { roleId: e.target.value })
                      }
                    >
                      {assignableRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                <td className="px-4 py-3">
                  {u.role.slug === "owner" ? (
                    <span className="text-slate-400">—</span>
                  ) : (
                    <label className="inline-flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={u.isActive}
                        onChange={(e) =>
                          void patchUser(u.id, { isActive: e.target.checked })
                        }
                        className="rounded border-slate-300"
                      />
                      <span className="text-slate-600">
                        {u.isActive ? "Đang hoạt động" : "Đã khóa"}
                      </span>
                    </label>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Thêm nhân viên
            </h2>
            <form className="mt-4 space-y-3" onSubmit={createUser}>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Email
                </label>
                <input
                  required
                  type="email"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.email}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, email: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Họ tên
                </label>
                <input
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Mật khẩu (≥ 6 ký tự)
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.password}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, password: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Vai trò
                </label>
                <select
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.roleId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, roleId: e.target.value }))
                  }
                >
                  <option value="">Chọn…</option>
                  {assignableRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {creating ? "Đang tạo…" : "Tạo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
