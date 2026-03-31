"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { viReminderType } from "@/lib/ui-vi";

type Reminder = {
  id: string;
  type: string;
  message: string;
  dueDate: string;
  isSent: boolean;
  entityRef?: string | null;
  assigneeName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  contactHow?: string | null;
};

const TYPES = [
  "PAYMENT",
  "CONTRACT_RENEWAL",
  "METER_READING",
  "INSPECTION",
] as const;

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(local: string): string {
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function freshForm() {
  return {
    type: "PAYMENT" as (typeof TYPES)[number],
    message: "",
    dueLocal: toLocalInput(new Date().toISOString()),
    assigneeName: "",
    contactPhone: "",
    contactEmail: "",
    contactHow: "",
    entityRef: "",
  };
}

export default function RemindersPage() {
  const [items, setItems] = useState<Reminder[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [modal, setModal] = useState<"create" | Reminder | null>(null);
  const [form, setForm] = useState(freshForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setErr(null);
    api<Reminder[]>("/reminders")
      .then(setItems)
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search);
    if (q.get("meterAlert") !== "1") return;
    const pid = q.get("propertyId") ?? "";
    const pname = q.get("propertyName") ?? "";
    const decodedName = pname
      ? decodeURIComponent(pname.replace(/\+/g, " "))
      : "tòa nhà";
    setForm({
      ...freshForm(),
      type: "METER_READING",
      message: `Ghi chỉ số điện và nước các phòng thuộc «${decodedName}» trước ngày thu tiền.`,
      entityRef: pid ? `property:${pid}` : "",
    });
    setModal("create");
    const url = new URL(window.location.href);
    url.searchParams.delete("meterAlert");
    url.searchParams.delete("propertyId");
    url.searchParams.delete("propertyName");
    window.history.replaceState(
      {},
      "",
      `${url.pathname}${url.search}`,
    );
  }, []);

  function openEdit(r: Reminder) {
    setForm({
      type: r.type as (typeof TYPES)[number],
      message: r.message,
      dueLocal: toLocalInput(r.dueDate),
      assigneeName: r.assigneeName?.trim() ?? "",
      contactPhone: r.contactPhone?.trim() ?? "",
      contactEmail: r.contactEmail?.trim() ?? "",
      contactHow: r.contactHow?.trim() ?? "",
      entityRef: r.entityRef?.trim() ?? "",
    });
    setModal(r);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const dueDate = fromLocalInput(form.dueLocal);
      const assigneeName = form.assigneeName.trim();
      if (!assigneeName) {
        setErr("Vui lòng nhập «Nhắc ai».");
        setSaving(false);
        return;
      }
      const payload = {
        type: form.type,
        message: form.message.trim(),
        dueDate,
        assigneeName,
        contactPhone: form.contactPhone.trim() || undefined,
        contactEmail: form.contactEmail.trim() || undefined,
        contactHow: form.contactHow.trim() || undefined,
        entityRef: form.entityRef.trim() || undefined,
      };
      if (modal === "create") {
        await api("/reminders", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } else if (modal) {
        await api(`/reminders/${modal.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      }
      setModal(null);
      setForm(freshForm());
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Lỗi lưu");
    } finally {
      setSaving(false);
    }
  }

  async function remove(r: Reminder) {
    if (!confirm("Xóa nhắc việc này?")) return;
    setErr(null);
    try {
      await api(`/reminders/${r.id}`, { method: "DELETE" });
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không xóa được");
    }
  }

  async function mockSend(id: string) {
    setErr(null);
    try {
      await api(`/reminders/${id}/mock-send`, { method: "POST" });
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Lỗi gửi thử");
    }
  }

  if (err && items.length === 0) {
    return <p className="text-rose-600">{err}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Nhắc việc</h1>
          <p className="text-sm text-slate-500">
            Nhắc ai · cách liên hệ · bấm dòng để xem chi tiết · demo gửi thử chỉ
            đổi trạng thái đã gửi
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(freshForm());
            setModal("create");
          }}
          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Thêm nhắc việc
        </button>
      </div>

      {err && <p className="text-sm text-rose-600">{err}</p>}

      <div className="space-y-3">
        {items.map((r) => (
          <div
            key={r.id}
            className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-stretch sm:justify-between"
          >
            <Link
              href={`/reminders/${r.id}`}
              className="group min-w-0 flex-1 rounded-xl py-1 pr-2 text-left transition-colors hover:bg-slate-50 sm:px-2 sm:py-2"
            >
              <p className="text-xs font-semibold uppercase text-indigo-600">
                {viReminderType(r.type)}
              </p>
              <p className="mt-0.5 text-sm text-slate-900">{r.message}</p>
              <p className="mt-1 text-xs text-slate-600">
                <span className="font-medium text-slate-700">Nhắc: </span>
                {r.assigneeName?.trim() || "—"}
              </p>
              {r.contactHow?.trim() && (
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                  Liên hệ: {r.contactHow.trim()}
                </p>
              )}
              <p className="mt-1 text-xs text-slate-500">
                Hạn {new Date(r.dueDate).toLocaleString("vi-VN")} ·{" "}
                {r.isSent ? "Đã gửi (giả lập)" : "Chờ gửi"}
              </p>
              <p className="mt-1 text-xs font-medium text-indigo-600 group-hover:underline">
                Xem chi tiết →
              </p>
            </Link>
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-100 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
              <button
                type="button"
                onClick={() => openEdit(r)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Sửa
              </button>
              <button
                type="button"
                onClick={() => void remove(r)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                Xóa
              </button>
              {!r.isSent && (
                <button
                  type="button"
                  onClick={() => void mockSend(r.id)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Gửi thử
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              {modal === "create" ? "Nhắc việc mới" : "Sửa nhắc việc"}
            </h2>
            <form className="mt-4 space-y-3" onSubmit={submit}>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Loại
                </label>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.type}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      type: e.target.value as (typeof TYPES)[number],
                    }))
                  }
                >
                  {TYPES.map((t) => (
                    <option key={t} value={t}>
                      {viReminderType(t)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Nội dung
                </label>
                <textarea
                  required
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.message}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, message: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Hạn
                </label>
                <input
                  required
                  type="datetime-local"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.dueLocal}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, dueLocal: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Nhắc ai <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="Ví dụ: Chủ nhà · chị Lan"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.assigneeName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, assigneeName: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Số điện thoại (tuỳ chọn)
                </label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, contactPhone: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Email (tuỳ chọn)
                </label>
                <input
                  type="email"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, contactEmail: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Cách liên hệ (tuỳ chọn)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ví dụ: Gọi sau 18h, nhắn Zalo nhóm kế toán…"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.contactHow}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, contactHow: e.target.value }))
                  }
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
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
