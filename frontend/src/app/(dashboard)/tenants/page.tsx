"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  TenantFullFormFields,
  emptyTenantFullForm,
  tenantFormValuesToApiBody,
  type TenantFullFormValues,
} from "@/components/tenant-full-form";
import { api, getUser } from "@/lib/api";

type Tenant = {
  id: string;
  name: string;
  phone: string;
  idNumber?: string;
  contracts: {
    room: {
      id: string;
      roomNumber: string;
      property: { id: string; name: string };
    };
  }[];
};

type PropertyForFilter = {
  id: string;
  name: string;
  rooms?: { id: string; roomNumber: string }[];
};

function digitsOnly(s: string) {
  return s.replace(/\D/g, "");
}

function tenantMatchesSearch(t: Tenant, raw: string): boolean {
  const q = raw.trim().toLowerCase();
  if (!q) return true;
  if (t.name.toLowerCase().includes(q)) return true;
  if (t.phone.toLowerCase().includes(q)) return true;
  const qDigits = digitsOnly(q);
  if (qDigits.length >= 2) {
    const phoneD = digitsOnly(t.phone);
    if (phoneD.includes(qDigits)) return true;
    if (t.idNumber) {
      const idD = digitsOnly(t.idNumber);
      if (idD.includes(qDigits)) return true;
    }
  }
  if (t.idNumber && t.idNumber.toLowerCase().includes(q)) return true;
  return false;
}

function tenantMatchesPropertyRoom(
  t: Tenant,
  propertyId: string,
  roomId: string,
): boolean {
  if (!propertyId && !roomId) return true;
  const c = t.contracts[0];
  if (!c?.room?.id) return false;
  if (roomId) return c.room.id === roomId;
  if (propertyId) return c.room.property.id === propertyId;
  return true;
}

export default function TenantsPage() {
  const me = getUser<{ permissions?: string[] }>();
  const canEdit = Boolean(me?.permissions?.includes("EDIT_ROOMS"));

  const [items, setItems] = useState<Tenant[]>([]);
  const [properties, setProperties] = useState<PropertyForFilter[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<TenantFullFormValues>(emptyTenantFullForm());
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("");

  const load = useCallback(() => {
    setErr(null);
    Promise.all([
      api<Tenant[]>("/tenants"),
      api<PropertyForFilter[]>("/properties"),
    ])
      .then(([tenants, props]) => {
        setItems(tenants);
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
      (t) =>
        tenantMatchesSearch(t, search) &&
        tenantMatchesPropertyRoom(t, propertyFilter, roomFilter),
    );
  }, [items, search, propertyFilter, roomFilter]);

  function onPropertyChange(pid: string) {
    setPropertyFilter(pid);
    setRoomFilter("");
  }

  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    setErr(null);
    try {
      const body = tenantFormValuesToApiBody(form, "create");
      await api("/tenants", { method: "POST", body: JSON.stringify(body) });
      setCreateOpen(false);
      setForm(emptyTenantFullForm());
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Lỗi lưu");
    } finally {
      setSaving(false);
    }
  }

  const hasFilters =
    search.trim() !== "" || propertyFilter !== "" || roomFilter !== "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Khách thuê</h1>
          <p className="text-sm text-slate-500">
          Danh bạ · chi tiết & chỉnh sửa đầy đủ trên từng khách
        </p>
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={() => {
              setForm(emptyTenantFullForm());
              setCreateOpen(true);
            }}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Thêm khách
          </button>
        ) : null}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Tìm và lọc
        </p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="min-w-0 flex-1 sm:min-w-[200px]">
            <label className="text-xs font-medium text-slate-600">
              Tìm theo tên, SĐT hoặc CCCD
            </label>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ví dụ: Anh, 090, 079…"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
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
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:mb-0.5"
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
          / {items.length} khách
        </p>
      </div>

      {err && <p className="text-sm text-rose-600">{err}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Họ tên</th>
              <th className="px-4 py-3">Điện thoại</th>
              <th className="px-4 py-3">CCCD/CMND</th>
              <th className="px-4 py-3">Phòng</th>
              <th className="px-4 py-3 w-40">Thao tác</th>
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
                    ? "Chưa có khách thuê."
                    : "Không có khách khớp tìm kiếm hoặc bộ lọc."}
                </td>
              </tr>
            ) : (
              filteredItems.map((t) => {
                const c = t.contracts[0];
                return (
                  <tr key={t.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <Link
                        href={`/tenants/${encodeURIComponent(t.id)}`}
                        className="text-indigo-700 hover:underline"
                      >
                        {t.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{t.phone}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {t.idNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {c
                        ? `${c.room.property.name} · ${c.room.roomNumber}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/tenants/${encodeURIComponent(t.id)}`}
                        className="mr-2 text-xs font-medium text-indigo-600 hover:underline"
                      >
                        Chi tiết
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {createOpen && canEdit ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[min(90vh,720px)] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Thêm khách thuê
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Điền đầy đủ thông tin; sau khi tạo có thể mở chi tiết để chỉnh
              thêm.
            </p>
            <form className="mt-4 space-y-4" onSubmit={submitCreate}>
              <TenantFullFormFields
                values={form}
                onChange={setForm}
                disabled={saving}
              />
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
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
                  {saving ? "Đang lưu…" : "Tạo khách"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
