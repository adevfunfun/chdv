"use client";

import { useCallback, useEffect, useState } from "react";
import { api, getUser } from "@/lib/api";
import {
  PERMISSION_OPTIONS,
  viPermission,
  viRoleSlug,
} from "@/lib/ui-vi";

type RoleRow = {
  id: string;
  name: string;
  slug: string;
  isSystem: boolean;
  userCount: number;
  permissions: string[];
};

export default function TeamRolesPage() {
  const me = getUser<{ permissions?: string[] }>();
  const canList = me?.permissions?.some((p) =>
    ["MANAGE_USERS", "MANAGE_ROLES"].includes(p),
  );
  const canEdit = me?.permissions?.includes("MANAGE_ROLES");

  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<RoleRow | null>(null);
  const [permDraft, setPermDraft] = useState<string[]>([]);
  const [nameDraft, setNameDraft] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    slug: "",
    permissions: [] as string[],
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const r = await api<RoleRow[]>("/roles");
      setRoles(r);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Lỗi tải dữ liệu");
    }
  }, []);

  useEffect(() => {
    if (canList) void load();
  }, [canList, load]);

  function togglePerm(list: string[], code: string): string[] {
    return list.includes(code)
      ? list.filter((p) => p !== code)
      : [...list, code];
  }

  async function saveRole(id: string, name: string, permissions: string[]) {
    setSaving(true);
    setErr(null);
    try {
      await api(`/roles/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim() || undefined,
          permissions,
        }),
      });
      setEditing(null);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Lưu thất bại");
    } finally {
      setSaving(false);
    }
  }

  async function removeRole(id: string) {
    if (!confirm("Xóa vai trò này?")) return;
    setErr(null);
    try {
      await api(`/roles/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không xóa được");
    }
  }

  async function createRole(e: React.FormEvent) {
    e.preventDefault();
    if (!createForm.name.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      await api("/roles", {
        method: "POST",
        body: JSON.stringify({
          name: createForm.name.trim(),
          slug: createForm.slug.trim() || undefined,
          permissions: createForm.permissions,
        }),
      });
      setCreateOpen(false);
      setCreateForm({ name: "", slug: "", permissions: [] });
      await load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không tạo được");
    } finally {
      setSaving(false);
    }
  }

  if (!canList) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Bạn không có quyền xem vai trò.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Vai trò</h1>
          <p className="text-sm text-slate-500">
            Mặc định: <strong>Quản trị viên</strong> và <strong>Sales</strong>.
            Thêm vai trò tùy chỉnh và chọn chức năng được phép.
          </p>
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Thêm vai trò
          </button>
        ) : null}
      </div>

      {err && <p className="text-sm text-rose-600">{err}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {roles.map((r) => (
          <div
            key={r.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-slate-900">{r.name}</h2>
                <p className="text-xs text-slate-500">
                  <code>{r.slug}</code>
                  {r.isSystem ? " · Hệ thống" : ""} · {r.userCount} nhân viên
                </p>
              </div>
              {canEdit && r.slug !== "owner" ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(r);
                      setPermDraft([...r.permissions]);
                      setNameDraft(r.name);
                    }}
                    className="text-sm font-medium text-indigo-600 hover:underline"
                  >
                    Sửa quyền
                  </button>
                  {!r.isSystem ? (
                    <button
                      type="button"
                      onClick={() => void removeRole(r.id)}
                      className="text-sm font-medium text-rose-600 hover:underline"
                    >
                      Xóa
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
            <ul className="mt-3 space-y-1 text-sm text-slate-600">
              {r.slug === "owner" ? (
                <li className="text-slate-500">
                  {viRoleSlug("owner")}: toàn quyền hệ thống.
                </li>
              ) : r.permissions.length === 0 ? (
                <li className="text-amber-700">Chưa gán quyền nào.</li>
              ) : (
                r.permissions.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="text-emerald-600">✓</span>
                    {viPermission(p)}
                  </li>
                ))
              )}
            </ul>
          </div>
        ))}
      </div>

      {editing && canEdit ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Sửa vai trò
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Đổi tên hiển thị (slug không đổi) và chọn quyền.
            </p>
            {editing.slug !== "owner" ? (
              <div className="mt-4">
                <label className="text-xs font-medium text-slate-600">
                  Tên hiển thị
                </label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                />
              </div>
            ) : null}
            <div className="mt-4 space-y-2">
              {PERMISSION_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-100 p-2 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={permDraft.includes(opt.value)}
                    onChange={() =>
                      setPermDraft((d) => togglePerm(d, opt.value))
                    }
                    className="mt-1 rounded border-slate-300"
                  />
                  <span className="text-sm text-slate-700">{opt.label}</span>
                </label>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void saveRole(
                    editing.id,
                    editing.slug === "owner" ? editing.name : nameDraft,
                    permDraft,
                  )
                }
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? "Đang lưu…" : "Lưu"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {createOpen && canEdit ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Vai trò mới
            </h2>
            <form className="mt-4 space-y-4" onSubmit={createRole}>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Tên hiển thị
                </label>
                <input
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={createForm.name}
                  onChange={(e) =>
                    setCreateForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="Ví dụ: Kế toán"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Slug (tùy chọn, để trống sẽ tự sinh)
                </label>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={createForm.slug}
                  onChange={(e) =>
                    setCreateForm((f) => ({ ...f, slug: e.target.value }))
                  }
                  placeholder="ke-toan"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600">Quyền</p>
                <div className="mt-2 space-y-2">
                  {PERMISSION_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-100 p-2 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={createForm.permissions.includes(opt.value)}
                        onChange={() =>
                          setCreateForm((f) => ({
                            ...f,
                            permissions: togglePerm(f.permissions, opt.value),
                          }))
                        }
                        className="mt-1 rounded border-slate-300"
                      />
                      <span className="text-sm text-slate-700">
                        {opt.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Đang tạo…" : "Tạo vai trò"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
