"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { viContractStatus } from "@/lib/ui-vi";

type Contract = {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  deposit: number;
  tenant: { id?: string; name: string; phone: string };
  room: {
    id?: string;
    roomNumber: string;
    property: { id?: string; name: string };
  };
};

type TenantOpt = { id: string; name: string };
type RoomOpt = {
  id: string;
  roomNumber: string;
  property: { name: string };
  status?: string;
};

type PropertyForFilter = {
  id: string;
  name: string;
  rooms?: { id: string; roomNumber: string }[];
};

const CONTRACT_STATUS_FILTERS = ["ACTIVE", "EXPIRED", "CLOSED"] as const;

function digitsOnly(s: string) {
  return s.replace(/\D/g, "");
}

function contractMatchesSearch(c: Contract, raw: string): boolean {
  const q = raw.trim().toLowerCase();
  if (!q) return true;
  if (c.tenant.name.toLowerCase().includes(q)) return true;
  if (c.tenant.phone.toLowerCase().includes(q)) return true;
  const qDigits = digitsOnly(q);
  if (qDigits.length >= 2) {
    if (digitsOnly(c.tenant.phone).includes(qDigits)) return true;
  }
  if (c.room.roomNumber.toLowerCase().includes(q)) return true;
  if (c.room.property.name.toLowerCase().includes(q)) return true;
  return false;
}

function contractMatchesPropertyRoom(
  c: Contract,
  propertyId: string,
  roomId: string,
): boolean {
  if (!propertyId && !roomId) return true;
  if (roomId && c.room.id !== roomId) return false;
  if (propertyId && c.room.property.id !== propertyId) return false;
  return true;
}

function contractMatchesStatus(c: Contract, status: string): boolean {
  if (!status) return true;
  return c.status === status;
}

export default function ContractsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Contract[]>([]);
  const [alerts, setAlerts] = useState<Contract[]>([]);
  const [tenants, setTenants] = useState<TenantOpt[]>([]);
  const [rooms, setRooms] = useState<RoomOpt[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    tenantId: "",
    roomId: "",
    startDate: "",
    endDate: "",
    deposit: "",
  });
  const [search, setSearch] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [properties, setProperties] = useState<PropertyForFilter[]>([]);

  const load = useCallback(() => {
    setErr(null);
    Promise.all([
      api<Contract[]>("/contracts"),
      api<Contract[]>("/contracts/alerts/expiring"),
      api<TenantOpt[]>("/tenants"),
      api<RoomOpt[]>("/rooms?status=AVAILABLE"),
      api<PropertyForFilter[]>("/properties"),
    ])
      .then(([all, exp, ten, rm, props]) => {
        setItems(all);
        setAlerts(exp);
        setTenants(ten.map((t) => ({ id: t.id, name: t.name })));
        setRooms(rm);
        setProperties(props);
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const roomOptions = useMemo(() => {
    if (!properties.length) return [];
    if (propertyFilter) {
      const p = properties.find((x) => x.id === propertyFilter);
      return (p?.rooms ?? []).map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        propertyName: p?.name,
      }));
    }
    return properties.flatMap((p) =>
      (p.rooms ?? []).map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        propertyName: p.name,
      })),
    );
  }, [properties, propertyFilter]);

  const filteredItems = useMemo(() => {
    return items.filter(
      (c) =>
        contractMatchesSearch(c, search) &&
        contractMatchesPropertyRoom(c, propertyFilter, roomFilter) &&
        contractMatchesStatus(c, statusFilter),
    );
  }, [items, search, propertyFilter, roomFilter, statusFilter]);

  function onPropertyChange(pid: string) {
    setPropertyFilter(pid);
    setRoomFilter("");
  }

  const hasFilters =
    search.trim() !== "" ||
    propertyFilter !== "" ||
    roomFilter !== "" ||
    statusFilter !== "";

  async function createContract(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      await api("/contracts", {
        method: "POST",
        body: JSON.stringify({
          tenantId: form.tenantId,
          roomId: form.roomId,
          startDate: form.startDate,
          endDate: form.endDate,
          deposit: Number(form.deposit) || 0,
        }),
      });
      setOpen(false);
      setForm({
        tenantId: "",
        roomId: "",
        startDate: "",
        endDate: "",
        deposit: "",
      });
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không tạo được");
    } finally {
      setSaving(false);
    }
  }

  async function checkout(c: Contract) {
    if (
      !confirm(
        `Trả phòng và kết thúc hợp đồng «${c.tenant.name} · ${c.room.roomNumber}»?`,
      )
    ) {
      return;
    }
    setErr(null);
    try {
      await api(`/contracts/${c.id}/checkout`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Lỗi trả phòng");
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Hợp đồng</h1>
          <p className="text-sm text-slate-500">
            Tạo hợp đồng mới · trả phòng (kết thúc)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Thêm hợp đồng
        </button>
      </div>

      {err && <p className="text-sm text-rose-600">{err}</p>}

      {alerts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="text-sm font-semibold text-amber-900">
            Cảnh báo gia hạn (trong 30 ngày)
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-amber-900">
            {alerts.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/contracts/${encodeURIComponent(c.id)}`)
                  }
                  className="text-left font-medium text-amber-950 underline decoration-amber-600/50 underline-offset-2 hover:decoration-amber-800"
                >
                  {c.tenant.name} · {c.room.property.name}{" "}
                  {c.room.roomNumber} · hết hạn {c.endDate?.slice(0, 10)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Tìm và lọc
        </p>
        <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
          <div className="min-w-0 flex-1 lg:min-w-[220px]">
            <label className="text-xs font-medium text-slate-600">
              Tìm theo khách, SĐT, tòa hoặc số phòng
            </label>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ví dụ: Lan, 090, Sunrise, 302…"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="w-full sm:w-44">
            <label className="text-xs font-medium text-slate-600">
              Trạng thái
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Tất cả</option>
              {CONTRACT_STATUS_FILTERS.map((s) => (
                <option key={s} value={s}>
                  {viContractStatus(s)}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-52">
            <label className="text-xs font-medium text-slate-600">
              Căn hộ / tòa nhà
            </label>
            <select
              value={propertyFilter}
              onChange={(e) => onPropertyChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Tất cả</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-52">
            <label className="text-xs font-medium text-slate-600">Phòng</label>
            <select
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
              disabled={roomOptions.length === 0}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">Tất cả phòng</option>
              {roomOptions.map((r) => (
                <option key={r.id} value={r.id}>
                  {propertyFilter
                    ? r.roomNumber
                    : `${r.propertyName ?? ""} · ${r.roomNumber}`}
                </option>
              ))}
            </select>
          </div>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPropertyFilter("");
                setRoomFilter("");
                setStatusFilter("");
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 lg:mb-0.5"
            >
              Xóa tìm / lọc
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Hiển thị{" "}
          <span className="font-semibold text-slate-700 tabular-nums">
            {filteredItems.length}
          </span>{" "}
          / {items.length} hợp đồng
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Khách thuê</th>
              <th className="px-4 py-3">Phòng</th>
              <th className="px-4 py-3">Thời hạn</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredItems.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  {items.length === 0
                    ? "Chưa có hợp đồng."
                    : "Không có hợp đồng khớp tìm kiếm hoặc bộ lọc."}
                </td>
              </tr>
            ) : (
              filteredItems.map((c) => (
                <tr
                  key={c.id}
                  tabIndex={0}
                  role="button"
                  onClick={() =>
                    router.push(`/contracts/${encodeURIComponent(c.id)}`)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      router.push(`/contracts/${encodeURIComponent(c.id)}`);
                    }
                  }}
                  className="cursor-pointer transition hover:bg-slate-50/90"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">
                      {c.tenant.name}
                    </p>
                    <p className="text-xs text-slate-500">{c.tenant.phone}</p>
                    <p className="mt-0.5 text-[10px] text-indigo-600">
                      Xem chi tiết →
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {c.room.property.name} · {c.room.roomNumber}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {c.startDate?.slice(0, 10)} → {c.endDate?.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {viContractStatus(c.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {c.status === "ACTIVE" ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void checkout(c);
                        }}
                        className="text-xs font-medium text-rose-600 hover:underline"
                      >
                        Trả phòng
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Hợp đồng mới
            </h2>
            <form className="mt-4 space-y-3" onSubmit={createContract}>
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
                  Phòng trống
                </label>
                <select
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.roomId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, roomId: e.target.value }))
                  }
                >
                  <option value="">Chọn…</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.property.name} · {r.roomNumber}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Bắt đầu
                </label>
                <input
                  required
                  type="date"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, startDate: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Kết thúc
                </label>
                <input
                  required
                  type="date"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.endDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, endDate: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Tiền cọc (VNĐ)
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.deposit}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, deposit: e.target.value }))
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
                  {saving ? "Đang tạo…" : "Tạo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
