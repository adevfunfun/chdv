"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { viTicketPriority, viTicketStatus } from "@/lib/ui-vi";

type Ticket = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  room: { roomNumber: string; property: { name: string } } | null;
};

type RoomOpt = {
  id: string;
  roomNumber: string;
  property: { name: string };
};

type PropertyOpt = { id: string; name: string };

const STATUSES = ["OPEN", "IN_PROGRESS", "DONE", "CANCELLED"] as const;
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

const emptyForm = {
  title: "",
  description: "",
  roomId: "",
  priority: "MEDIUM" as (typeof PRIORITIES)[number],
};

export default function MaintenancePage() {
  const [items, setItems] = useState<Ticket[]>([]);
  const [rooms, setRooms] = useState<RoomOpt[]>([]);
  const [properties, setProperties] = useState<PropertyOpt[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterPropertyId, setFilterPropertyId] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setErr(null);
    const q = new URLSearchParams();
    if (filterStatus) {
      q.set("status", filterStatus);
    }
    if (filterPropertyId) {
      q.set("propertyId", filterPropertyId);
    }
    const qs = q.toString();
    const maintenancePath = qs ? `/maintenance?${qs}` : "/maintenance";
    Promise.all([
      api<Ticket[]>(maintenancePath),
      api<RoomOpt[]>("/rooms"),
      api<PropertyOpt[]>("/properties"),
    ])
      .then(([tickets, rm, props]) => {
        setItems(tickets);
        setRooms(rm);
        setProperties(props);
      })
      .catch((e: Error) => setErr(e.message));
  }, [filterStatus, filterPropertyId]);

  useEffect(() => {
    load();
  }, [load]);

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      await api("/maintenance", {
        method: "POST",
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          priority: form.priority,
          roomId: form.roomId || undefined,
        }),
      });
      setOpen(false);
      setForm(emptyForm);
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không tạo được phiếu");
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(id: string, status: string) {
    setErr(null);
    try {
      await api(`/maintenance/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không cập nhật được");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Bảo trì</h1>
          <p className="text-sm text-slate-500">
            Tạo phiếu · đổi trạng thái xử lý
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Thêm phiếu
        </button>
      </div>

      {err && <p className="text-sm text-rose-600">{err}</p>}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-[180px] flex-1">
          <label className="text-xs font-medium text-slate-600">
            Trạng thái
          </label>
          <select
            className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Tất cả</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {viTicketStatus(s)}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-[200px] flex-1">
          <label className="text-xs font-medium text-slate-600">
            Tòa nhà
          </label>
          <select
            className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            value={filterPropertyId}
            onChange={(e) => setFilterPropertyId(e.target.value)}
          >
            <option value="">Tất cả</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        {(filterStatus || filterPropertyId) && (
          <button
            type="button"
            onClick={() => {
              setFilterStatus("");
              setFilterPropertyId("");
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Xóa lọc
          </button>
        )}
      </div>

      <div className="grid gap-4">
        {items.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-8 text-center text-sm text-slate-500">
            Không có phiếu bảo trì khớp bộ lọc.
          </p>
        )}
        {items.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-semibold text-slate-900">{t.title}</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {viTicketStatus(t.status)}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">{t.description}</p>
            <p className="mt-3 text-xs text-slate-500">
              {t.room
                ? `${t.room.property.name} · ${t.room.roomNumber}`
                : "Chưa gán phòng"}{" "}
              · Ưu tiên {viTicketPriority(t.priority)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Trạng thái:</span>
              <select
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                value={t.status}
                onChange={(e) => void setStatus(t.id, e.target.value)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {viTicketStatus(s)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Phiếu bảo trì mới
            </h2>
            <form className="mt-4 space-y-3" onSubmit={createTicket}>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Tiêu đề
                </label>
                <input
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Mô tả
                </label>
                <textarea
                  required
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                />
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
                  <option value="">— Không gán —</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.property.name} · {r.roomNumber}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Ưu tiên
                </label>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.priority}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      priority: e.target.value as (typeof PRIORITIES)[number],
                    }))
                  }
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {viTicketPriority(p)}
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
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Đang lưu…" : "Tạo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
