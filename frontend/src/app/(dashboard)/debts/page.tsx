"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { viDebtStatus } from "@/lib/ui-vi";

type Debt = {
  id: string;
  amount: number;
  reason: string;
  status: string;
  tenant: { name: string };
  room: { id?: string; roomNumber: string } | null;
};

type TenantOpt = { id: string; name: string };
type RoomOpt = {
  id: string;
  roomNumber: string;
  property: { name: string };
};

const emptyForm = { tenantId: "", roomId: "", amount: "", reason: "" };

export default function DebtsPage() {
  const [items, setItems] = useState<Debt[]>([]);
  const [tenants, setTenants] = useState<TenantOpt[]>([]);
  const [rooms, setRooms] = useState<RoomOpt[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setErr(null);
    Promise.all([
      api<Debt[]>("/debts"),
      api<TenantOpt[]>("/tenants"),
      api<RoomOpt[]>("/rooms"),
    ])
      .then(([debts, ten, rm]) => {
        setItems(debts);
        setTenants(ten.map((t) => ({ id: t.id, name: t.name })));
        setRooms(rm);
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createDebt(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      await api("/debts", {
        method: "POST",
        body: JSON.stringify({
          tenantId: form.tenantId,
          roomId: form.roomId || undefined,
          amount: Number(form.amount) || 0,
          reason: form.reason.trim(),
        }),
      });
      setOpen(false);
      setForm(emptyForm);
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không tạo được");
    } finally {
      setSaving(false);
    }
  }

  async function settle(d: Debt) {
    const short =
      d.reason.length > 45 ? `${d.reason.slice(0, 45)}…` : d.reason;
    if (!confirm(`Đánh dấu đã xử lý công nợ «${short}»?`)) {
      return;
    }
    setErr(null);
    try {
      await api(`/debts/${d.id}/settle`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Lỗi cập nhật");
    }
  }

  if (err && items.length === 0 && tenants.length === 0) {
    return (
      <p className="text-rose-600">
        {err}{" "}
        <span className="block text-sm text-slate-500">
          (Cần quyền xem tài chính — đăng nhập tài khoản chủ sở hữu.)
        </span>
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Công nợ</h1>
          <p className="text-sm text-slate-500">
            Ghi nhận khoản phải thu · đánh dấu đã xử lý
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Thêm công nợ
        </button>
      </div>

      {err && <p className="text-sm text-rose-600">{err}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Khách thuê</th>
              <th className="px-4 py-3">Phòng</th>
              <th className="px-4 py-3">Lý do</th>
              <th className="px-4 py-3">Số tiền</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 w-28">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {d.tenant.name}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {d.room?.roomNumber ?? "—"}
                </td>
                <td className="max-w-xs px-4 py-3 text-slate-600">
                  {d.reason}
                </td>
                <td className="px-4 py-3">
                  {new Intl.NumberFormat("vi-VN", {
                    style: "currency",
                    currency: "VND",
                    maximumFractionDigits: 0,
                  }).format(d.amount)}
                </td>
                <td className="px-4 py-3 text-xs font-medium text-slate-600">
                  {viDebtStatus(d.status)}
                </td>
                <td className="px-4 py-3">
                  {d.status === "OUTSTANDING" || d.status === "PARTIAL" ? (
                    <button
                      type="button"
                      onClick={() => void settle(d)}
                      className="text-xs font-medium text-indigo-600 hover:underline"
                    >
                      Đã xử lý
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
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
              Ghi nhận công nợ
            </h2>
            <form className="mt-4 space-y-3" onSubmit={createDebt}>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Khách thuê
                </label>
                <select
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.tenantId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, tenantId: e.target.value }))
                  }
                >
                  <option value="">Chọn…</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Phòng (tuỳ chọn)
                </label>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.roomId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, roomId: e.target.value }))
                  }
                >
                  <option value="">—</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.property.name} · {r.roomNumber}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Số tiền (VNĐ)
                </label>
                <input
                  required
                  type="number"
                  min={1}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.amount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, amount: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Lý do
                </label>
                <input
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.reason}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, reason: e.target.value }))
                  }
                />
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
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Đang lưu…" : "Lưu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
