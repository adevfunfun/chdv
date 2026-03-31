"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, getUser } from "@/lib/api";
import {
  TenantFullFormFields,
  apiTenantToFormValues,
  emptyTenantFullForm,
  tenantFormValuesToApiBody,
  type TenantFullFormValues,
} from "@/components/tenant-full-form";
import { parseAdditionalOccupantsDetailed } from "@/lib/occupants";
import { viContractStatus } from "@/lib/ui-vi";

type ContractRow = {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  deposit?: number;
  room: {
    id: string;
    roomNumber: string;
    property: { id: string; name: string };
  } | null;
};

type DebtRow = {
  id: string;
  amount: number;
  reason: string;
  status: string;
  roomId?: string | null;
};

type HistoryRow = {
  id: string;
  eventType: string;
  metadata?: unknown;
  createdAt: string;
};

type TenantDetail = {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  idNumber?: string | null;
  dateOfBirth?: string | null;
  vehicles?: unknown;
  additionalOccupants?: unknown;
  contracts: ContractRow[];
  debts: DebtRow[];
};

function money(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
}

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return String(iso).slice(0, 10).split("-").reverse().join("/");
}

const debtStatusVi: Record<string, string> = {
  OUTSTANDING: "Còn nợ",
  PARTIAL: "Trả một phần",
  SETTLED: "Đã xử lý",
};

export default function TenantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tenantId =
    typeof params.tenantId === "string"
      ? params.tenantId
      : params.tenantId?.[0] ?? "";

  const me = getUser<{ permissions?: string[] }>();
  const canEdit = Boolean(me?.permissions?.includes("EDIT_ROOMS"));

  const [data, setData] = useState<TenantDetail | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<TenantFullFormValues>(emptyTenantFullForm());
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!tenantId) return Promise.resolve();
    setErr(null);
    return Promise.all([
      api<TenantDetail>(`/tenants/${encodeURIComponent(tenantId)}`),
      api<HistoryRow[]>(
        `/tenants/${encodeURIComponent(tenantId)}/history`,
      ).catch(() => [] as HistoryRow[]),
    ])
      .then(([t, h]) => {
        setData(t);
        setHistory(Array.isArray(h) ? h : []);
        setForm(apiTenantToFormValues(t));
      })
      .catch((e: Error) => {
        setErr(e.message);
        setData(null);
      });
  }, [tenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !tenantId) return;
    setSaving(true);
    setErr(null);
    try {
      const body = tenantFormValuesToApiBody(form, "update");
      await api(`/tenants/${encodeURIComponent(tenantId)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      setEditing(false);
      await load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không lưu được");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!data || !canEdit) return;
    if (!confirm(`Xóa khách «${data.name}» khỏi danh bạ?`)) return;
    setErr(null);
    try {
      await api(`/tenants/${encodeURIComponent(tenantId)}`, {
        method: "DELETE",
      });
      router.push("/tenants");
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không xóa được");
    }
  }

  function cancelEdit() {
    if (data) setForm(apiTenantToFormValues(data));
    setEditing(false);
    setErr(null);
  }

  if (!tenantId) {
    return <p className="text-sm text-rose-600">Thiếu mã khách.</p>;
  }

  if (err && !data) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-rose-600">{err}</p>
        <Link
          href="/tenants"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          ← Danh sách khách thuê
        </Link>
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Đang tải…</p>;
  }

  const occupantsRead = parseAdditionalOccupantsDetailed(
    data.additionalOccupants,
  );

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-12">
      <div>
        <Link
          href="/tenants"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          ← Khách thuê
        </Link>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">
              {data.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {data.phone}
              {data.email ? ` · ${data.email}` : ""}
            </p>
          </div>
          {canEdit ? (
            <div className="flex flex-wrap gap-2">
              {!editing ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Chỉnh sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove()}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-100"
                  >
                    Xóa khách
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {err ? <p className="text-sm text-rose-600">{err}</p> : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">
          Thông tin chi tiết
        </h2>
        {editing && canEdit ? (
          <form className="mt-4 space-y-4" onSubmit={save}>
            <TenantFullFormFields
              values={form}
              onChange={setForm}
              disabled={saving}
            />
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={cancelEdit}
                className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? "Đang lưu…" : "Lưu thay đổi"}
              </button>
            </div>
          </form>
        ) : (
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Họ tên</dt>
              <dd className="font-medium text-slate-900">{data.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Điện thoại</dt>
              <dd className="text-slate-800">{data.phone}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="text-slate-800">{data.email?.trim() || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Ngày sinh</dt>
              <dd className="text-slate-800">
                {formatDate(data.dateOfBirth ?? undefined)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">CCCD / CMND</dt>
              <dd className="text-slate-800">{data.idNumber?.trim() || "—"}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Xe</dt>
              <dd>
                {Array.isArray(data.vehicles) && data.vehicles.length > 0 ? (
                  <ul className="mt-1 space-y-1">
                    {data.vehicles.map((v, i) => {
                      const o =
                        v && typeof v === "object"
                          ? (v as { plate?: string; model?: string })
                          : {};
                      return (
                        <li key={i} className="text-slate-800">
                          <span className="font-medium">{o.plate || "—"}</span>
                          {o.model ? ` · ${o.model}` : ""}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <span className="text-slate-500">—</span>
                )}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Người ở cùng</dt>
              <dd>
                {occupantsRead.length > 0 ? (
                  <ul className="mt-1 space-y-2">
                    {occupantsRead.map((o, i) => (
                        <li
                          key={i}
                          className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-slate-800"
                        >
                          <span className="font-medium">{o.name}</span>
                          <span className="block text-xs text-slate-600">
                            {[
                              o.dateOfBirth
                                ? `Sinh: ${formatDate(o.dateOfBirth)}`
                                : "",
                              o.phone ? `SĐT: ${o.phone}` : "",
                              o.email ? o.email : "",
                              o.idNumber ? `CCCD: ${o.idNumber}` : "",
                            ]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                          </span>
                        </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-slate-500">—</span>
                )}
              </dd>
            </div>
          </dl>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Hợp đồng</h2>
        {data.contracts.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Chưa có hợp đồng.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {data.contracts.map((c) => (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div>
                  <p className="font-medium text-slate-900">
                    {c.room
                      ? `${c.room.property.name} · ${c.room.roomNumber}`
                      : "—"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(c.startDate)} — {formatDate(c.endDate)}
                    {c.deposit != null ? ` · Cọc ${money(Number(c.deposit))}` : ""}
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      c.status === "ACTIVE"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {viContractStatus(c.status)}
                  </span>
                </div>
                <Link
                  href={`/contracts/${encodeURIComponent(c.id)}`}
                  className="shrink-0 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Mở hợp đồng →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {data.debts.length > 0 ? (
        <section className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-amber-950">Công nợ</h2>
          <ul className="mt-3 divide-y divide-amber-100">
            {data.debts.map((d) => (
              <li key={d.id} className="py-2 text-sm">
                <span className="font-semibold text-amber-900">
                  {money(Number(d.amount))}
                </span>
                <span className="ml-2 text-slate-700">{d.reason}</span>
                <span className="ml-2 text-xs text-slate-500">
                  {debtStatusVi[d.status] ?? d.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {history.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Lịch sử sự kiện</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {history.map((h) => (
              <li
                key={h.id}
                className="flex flex-wrap justify-between gap-2 border-b border-slate-50 pb-2 last:border-0"
              >
                <span className="font-medium text-slate-800">{h.eventType}</span>
                <span className="text-xs text-slate-500">
                  {h.createdAt?.slice(0, 19).replace("T", " ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
