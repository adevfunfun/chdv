"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { viPaymentStatus } from "@/lib/ui-vi";

type PropertyOption = { id: string; name: string };

type Contract = {
  id: string;
  tenant: { name: string };
  room: {
    roomNumber: string;
    property: { id: string; name: string };
  } | null;
};

type BillingRow = {
  id: string;
  year: number;
  month: number;
  total: number;
  paymentStatus: string;
  contractId: string;
  contract?: {
    tenant?: { name?: string } | null;
    room?: {
      roomNumber: string;
      property?: { id?: string; name?: string } | null;
    } | null;
  };
};

const emptyBill = {
  year: new Date().getFullYear(),
  month: new Date().getMonth() + 1,
  rent: "",
  electricity: "",
  water: "",
  services: "",
};

function money(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
}

function billingListPath(filters: {
  propertyId: string;
  paymentStatus: "all" | "UNPAID" | "PAID";
  contractId: string;
}) {
  const q = new URLSearchParams();
  if (filters.propertyId) q.set("propertyId", filters.propertyId);
  if (filters.paymentStatus !== "all") {
    q.set("paymentStatus", filters.paymentStatus);
  }
  if (filters.contractId) q.set("contractId", filters.contractId);
  const s = q.toString();
  return s ? `/billing?${s}` : "/billing";
}

export default function BillingPage() {
  const router = useRouter();
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [filterPropertyId, setFilterPropertyId] = useState("");
  const [filterPayment, setFilterPayment] = useState<"all" | "UNPAID" | "PAID">(
    "UNPAID",
  );
  const [filterContractId, setFilterContractId] = useState("");
  const [createContractId, setCreateContractId] = useState("");
  const [rows, setRows] = useState<BillingRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyBill);
  const [saving, setSaving] = useState(false);

  const contractsForProperty = useMemo(() => {
    if (!filterPropertyId) return contracts;
    return contracts.filter(
      (c) => c.room?.property?.id === filterPropertyId,
    );
  }, [contracts, filterPropertyId]);

  const loadProperties = useCallback(() => {
    return api<PropertyOption[]>("/properties")
      .then((list) =>
        setProperties(
          list.map((p) => ({ id: p.id, name: p.name })),
        ),
      )
      .catch(() => setProperties([]));
  }, []);

  const loadContracts = useCallback(() => {
    setErr(null);
    return api<Contract[]>("/contracts")
      .then((c) => {
        setContracts(c);
        return c;
      })
      .catch((e: Error) => {
        setErr(e.message);
        throw e;
      });
  }, []);

  const loadBillings = useCallback(() => {
    setErr(null);
    return api<BillingRow[]>(
      billingListPath({
        propertyId: filterPropertyId,
        paymentStatus: filterPayment,
        contractId: filterContractId,
      }),
    )
      .then(setRows)
      .catch((e: Error) => setErr(e.message));
  }, [filterPropertyId, filterPayment, filterContractId]);

  useEffect(() => {
    void loadProperties();
    void loadContracts();
  }, [loadContracts, loadProperties]);

  useEffect(() => {
    void loadBillings();
  }, [loadBillings]);

  useEffect(() => {
    if (
      filterContractId &&
      !contractsForProperty.some((c) => c.id === filterContractId)
    ) {
      setFilterContractId("");
    }
  }, [contractsForProperty, filterContractId]);

  async function createBill(e: React.FormEvent) {
    e.preventDefault();
    if (!createContractId) return;
    setSaving(true);
    setErr(null);
    try {
      await api("/billing", {
        method: "POST",
        body: JSON.stringify({
          contractId: createContractId,
          year: Number(form.year),
          month: Number(form.month),
          rent: Number(form.rent) || 0,
          electricity: Number(form.electricity) || 0,
          water: Number(form.water) || 0,
          services: Number(form.services) || 0,
        }),
      });
      setOpen(false);
      setForm(emptyBill);
      await loadBillings();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không tạo được kỳ");
    } finally {
      setSaving(false);
    }
  }

  async function pay(b: BillingRow) {
    if (!confirm(`Ghi nhận đã thanh toán kỳ tháng ${b.month}/${b.year}?`)) {
      return;
    }
    setErr(null);
    try {
      await api(`/billing/${b.id}/pay`, {
        method: "POST",
        body: JSON.stringify({ amount: b.total, method: "CASH" }),
      });
      await loadBillings();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Lỗi thanh toán");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Hóa đơn</h1>
          <p className="text-sm text-slate-500">
            Lọc theo tòa · trạng thái thanh toán · hợp đồng · tạo kỳ & ghi nhận
            thu
          </p>
        </div>
        <button
          type="button"
          disabled={contractsForProperty.length === 0}
          onClick={() => {
            const pick =
              filterContractId &&
              contractsForProperty.some((c) => c.id === filterContractId)
                ? filterContractId
                : (contractsForProperty[0]?.id ?? "");
            setCreateContractId(pick);
            setOpen(true);
          }}
          className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Thêm kỳ hóa đơn
        </button>
      </div>

      {err && <p className="text-sm text-rose-600">{err}</p>}

      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="text-xs font-medium text-slate-600">Tòa nhà</label>
          <select
            className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            value={filterPropertyId}
            onChange={(e) => setFilterPropertyId(e.target.value)}
          >
            <option value="">Tất cả tòa</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">
            Trạng thái thanh toán
          </label>
          <select
            className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            value={filterPayment}
            onChange={(e) =>
              setFilterPayment(e.target.value as "all" | "UNPAID" | "PAID")
            }
          >
            <option value="all">Tất cả</option>
            <option value="UNPAID">Chưa thanh toán</option>
            <option value="PAID">Đã thanh toán</option>
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-2">
          <label className="text-xs font-medium text-slate-600">Hợp đồng</label>
          <select
            className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            value={filterContractId}
            onChange={(e) => setFilterContractId(e.target.value)}
          >
            <option value="">Tất cả hợp đồng</option>
            {contractsForProperty.length === 0 && (
              <option value="" disabled>
                Không có hợp đồng phù hợp
              </option>
            )}
            {contractsForProperty.map((c) => (
              <option key={c.id} value={c.id}>
                {c.tenant.name} ·{" "}
                {c.room?.property.name ?? "—"} {c.room?.roomNumber ?? ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Kỳ</th>
              <th className="px-4 py-3">Tòa</th>
              <th className="px-4 py-3">Phòng</th>
              <th className="px-4 py-3">Khách thuê</th>
              <th className="px-4 py-3">Tổng cộng</th>
              <th className="px-4 py-3">Thanh toán</th>
              <th className="w-36 px-4 py-3">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  Không có hóa đơn phù hợp bộ lọc
                </td>
              </tr>
            ) : (
              rows.map((b) => {
                const propName = b.contract?.room?.property?.name ?? "—";
                const roomNo = b.contract?.room?.roomNumber ?? "—";
                const tenantName = b.contract?.tenant?.name ?? "—";
                return (
                  <tr
                    key={b.id}
                    tabIndex={0}
                    role="button"
                    onClick={() =>
                      router.push(`/billing/${encodeURIComponent(b.id)}`)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(`/billing/${encodeURIComponent(b.id)}`);
                      }
                    }}
                    className="cursor-pointer transition hover:bg-slate-50/90"
                  >
                    <td className="px-4 py-3 text-slate-900">
                      <span className="font-medium">
                        Tháng {b.month}/{b.year}
                      </span>
                      <p className="mt-0.5 text-[10px] text-indigo-600">
                        Xem chi tiết →
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-800">{propName}</td>
                    <td className="px-4 py-3 text-slate-800">{roomNo}</td>
                    <td className="px-4 py-3 text-slate-800">{tenantName}</td>
                    <td className="px-4 py-3 font-medium tabular-nums">
                      {money(b.total)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          b.paymentStatus === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {viPaymentStatus(b.paymentStatus)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {b.paymentStatus === "UNPAID" ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void pay(b);
                          }}
                          className="text-xs font-medium text-indigo-600 hover:underline"
                        >
                          Ghi nhận thanh toán
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Kỳ hóa đơn mới
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Chọn hợp đồng và nhập kỳ cùng các khoản tiền.
            </p>
            <form className="mt-4 grid grid-cols-2 gap-3" onSubmit={createBill}>
              <div className="col-span-2">
                <label className="text-xs font-medium text-slate-600">
                  Hợp đồng
                </label>
                <select
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  value={createContractId}
                  onChange={(e) => setCreateContractId(e.target.value)}
                >
                  {contractsForProperty.length === 0 ? (
                    <option value="">Không có hợp đồng (chọn tòa hoặc thêm HĐ)</option>
                  ) : null}
                  {contractsForProperty.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.tenant.name} · {c.room?.property.name ?? "—"}{" "}
                      {c.room?.roomNumber ?? ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Năm
                </label>
                <input
                  required
                  type="number"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.year}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, year: Number(e.target.value) }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Tháng
                </label>
                <input
                  required
                  type="number"
                  min={1}
                  max={12}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.month}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, month: Number(e.target.value) }))
                  }
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium text-slate-600">
                  Tiền phòng
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.rent}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, rent: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Điện
                </label>
                <input
                  type="number"
                  min={0}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.electricity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, electricity: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Nước
                </label>
                <input
                  type="number"
                  min={0}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.water}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, water: e.target.value }))
                  }
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium text-slate-600">
                  Dịch vụ khác
                </label>
                <input
                  type="number"
                  min={0}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  value={form.services}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, services: e.target.value }))
                  }
                />
              </div>
              <div className="col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving || !createContractId}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Đang lưu…" : "Tạo kỳ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
