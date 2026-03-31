"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { api, getUser } from "@/lib/api";
import { viPaymentMethod, viPaymentStatus } from "@/lib/ui-vi";

type BillingDetail = {
  id: string;
  roomId?: string;
  contractId: string;
  year: number;
  month: number;
  rent: number;
  electricity: number;
  water: number;
  services: number;
  total: number;
  paymentStatus: string;
  payments: Array<{
    id?: string;
    amount: number;
    method: string;
    paidAt: string;
    notes?: string | null;
  }>;
  contract: {
    id: string;
    status: string;
    tenant: { name: string; phone: string };
    room: {
      id?: string;
      roomNumber: string;
      property: { id?: string; name: string };
    } | null;
  };
  room: {
    id?: string;
    roomNumber: string;
    property: { id?: string; name: string };
  } | null;
};

function money(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
}

/** Tách riêng + `key` theo paidSum/total để reset form không cần useEffect sync (tránh cảnh báo khi dev/HotReload). */
function BillingPayBlock({
  billingId,
  remaining,
  canPay,
  collectHref,
  reload,
}: {
  billingId: string;
  remaining: number;
  canPay: boolean;
  collectHref: string | null;
  reload: () => Promise<unknown>;
}) {
  const [payAmountStr, setPayAmountStr] = useState(() =>
    remaining > 0.01 ? String(Math.floor(remaining)) : "",
  );
  const [payMethod, setPayMethod] = useState<"CASH" | "BANK_TRANSFER">(
    "CASH",
  );
  const [payNotes, setPayNotes] = useState("");
  const [paySubmitting, setPaySubmitting] = useState(false);
  const [payErr, setPayErr] = useState<string | null>(null);

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!canPay || !billingId) return;
    const amt = Number(payAmountStr.replace(/\s/g, "")) || 0;
    if (amt < 0.01) {
      setPayErr("Nhập số tiền hợp lệ");
      return;
    }
    setPaySubmitting(true);
    setPayErr(null);
    try {
      await api(`/billing/${encodeURIComponent(billingId)}/pay`, {
        method: "POST",
        body: JSON.stringify({
          amount: amt,
          method: payMethod,
          ...(payNotes.trim() ? { notes: payNotes.trim() } : {}),
        }),
      });
      setPayNotes("");
      setPayAmountStr("");
      await reload();
    } catch (er) {
      setPayErr(
        er instanceof Error ? er.message : "Không ghi nhận được thanh toán",
      );
    } finally {
      setPaySubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-6 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">
        Ghi nhận thanh toán
      </h2>
      <p className="mt-1 text-xs text-slate-600">
        Còn phải thu{" "}
        <span className="font-semibold text-amber-800">{money(remaining)}</span>
        . Có thể thu một phần; khi đủ số tiền hóa đơn, trạng thái chuyển sang đã
        thanh toán.
      </p>
      {payErr ? (
        <p className="mt-2 text-sm text-rose-600">{payErr}</p>
      ) : null}
      {!canPay ? (
        <p className="mt-4 text-sm text-slate-600">
          Bạn chỉ xem được hóa đơn. Để ghi nhận thanh toán cần quyền quản lý thu
          tiền.
        </p>
      ) : (
        <form className="mt-4 space-y-4" onSubmit={submitPayment}>
          <div>
            <label
              htmlFor="pay-amount"
              className="block text-xs font-medium text-slate-600"
            >
              Số tiền (VNĐ)
            </label>
            <input
              id="pay-amount"
              type="text"
              inputMode="numeric"
              value={payAmountStr}
              onChange={(e) => setPayAmountStr(e.target.value)}
              className="mt-1 w-full max-w-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              placeholder={String(Math.floor(remaining))}
            />
          </div>
          <div>
            <label
              htmlFor="pay-method"
              className="block text-xs font-medium text-slate-600"
            >
              Hình thức
            </label>
            <select
              id="pay-method"
              value={payMethod}
              onChange={(e) =>
                setPayMethod(e.target.value as "CASH" | "BANK_TRANSFER")
              }
              className="mt-1 w-full max-w-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="CASH">Tiền mặt</option>
              <option value="BANK_TRANSFER">Chuyển khoản</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="pay-notes"
              className="block text-xs font-medium text-slate-600"
            >
              Ghi chú (tuỳ chọn)
            </label>
            <input
              id="pay-notes"
              type="text"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              className="mt-1 w-full max-w-md rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={paySubmitting}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {paySubmitting ? "Đang lưu…" : "Ghi nhận thanh toán"}
          </button>
        </form>
      )}
      {collectHref ? (
        <p className="mt-4 border-t border-indigo-200/60 pt-4 text-sm">
          <Link
            href={collectHref}
            className="font-medium text-indigo-600 hover:underline"
          >
            Mở trang thu tiền phòng (nợ + tất cả kỳ chưa đủ) →
          </Link>
        </p>
      ) : null}
    </div>
  );
}

function BillingDetailInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const billingId =
    typeof params.billingId === "string"
      ? params.billingId
      : params.billingId?.[0] ?? "";
  const fromContract = searchParams.get("fromContract");
  const [data, setData] = useState<BillingDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const me = getUser<{ permissions?: string[] }>();
  const canPay = Boolean(me?.permissions?.includes("MANAGE_PAYMENTS"));

  const loadDetail = useCallback(() => {
    if (!billingId) return Promise.resolve();
    setErr(null);
    return api<BillingDetail>(`/billing/${encodeURIComponent(billingId)}`)
      .then(setData)
      .catch((e: Error) => {
        setErr(e.message);
        setData(null);
      });
  }, [billingId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const backHref =
    fromContract && data
      ? `/contracts/${encodeURIComponent(data.contractId)}`
      : `/billing`;

  if (err) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-rose-600">{err}</p>
        <Link href="/billing" className="text-sm text-indigo-600 hover:underline">
          ← Quay lại hóa đơn
        </Link>
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Đang tải…</p>;
  }

  const paidSum = data.payments.reduce((s, p) => s + Number(p.amount), 0);
  const remaining = Math.max(0, Number(data.total) - paidSum);
  const showPaySection = remaining > 0.01;

  const collectRoomId = data.roomId ?? data.room?.id ?? data.contract.room?.id;
  const collectPropertyId =
    data.room?.property?.id ?? data.contract.room?.property?.id;

  const collectHref =
    collectRoomId != null && collectRoomId !== ""
      ? `/rooms/${encodeURIComponent(collectRoomId)}/collect${
          collectPropertyId
            ? `?propertyId=${encodeURIComponent(collectPropertyId)}`
            : ""
        }`
      : null;

  return (
    <div className="mx-auto max-w-2xl space-y-8 pb-12">
      <div>
        <Link
          href={backHref}
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          {fromContract ? "← Hợp đồng" : "← Hóa đơn"}
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-slate-900">
          Hóa đơn tháng {data.month}/{data.year}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {data.contract.tenant.name} ·{" "}
          {data.room
            ? `${data.room.property.name} · ${data.room.roomNumber}`
            : data.contract.room
              ? `${data.contract.room.property.name} · ${data.contract.room.roomNumber}`
              : "—"}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Trạng thái</h2>
          <span
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              data.paymentStatus === "PAID"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {viPaymentStatus(data.paymentStatus)}
          </span>
        </div>
        <dl className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Tiền phòng</dt>
            <dd className="font-medium text-slate-900">{money(data.rent)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Điện</dt>
            <dd className="font-medium text-slate-900">
              {money(data.electricity)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Nước</dt>
            <dd className="font-medium text-slate-900">{money(data.water)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Dịch vụ</dt>
            <dd className="font-medium text-slate-900">
              {money(data.services)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-base">
            <dt className="font-semibold text-slate-900">Tổng cộng</dt>
            <dd className="font-bold text-slate-900">{money(data.total)}</dd>
          </div>
          {data.paymentStatus === "UNPAID" && paidSum > 0 ? (
            <>
              <div className="flex justify-between gap-4 text-emerald-800">
                <dt>Đã thu (lũy kế)</dt>
                <dd className="font-semibold">{money(paidSum)}</dd>
              </div>
              <div className="flex justify-between gap-4 text-amber-900">
                <dt>Còn lại</dt>
                <dd className="font-semibold">{money(remaining)}</dd>
              </div>
            </>
          ) : null}
        </dl>
      </div>

      {showPaySection ? (
        <BillingPayBlock
          key={`${billingId}-${paidSum}-${Number(data.total)}`}
          billingId={billingId}
          remaining={remaining}
          canPay={canPay}
          collectHref={collectHref}
          reload={loadDetail}
        />
      ) : null}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">
          Lịch sử thanh toán
        </h2>
        {data.payments.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Chưa có lần thu nào</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {data.payments.map((p, i) => (
              <li key={p.id ?? i} className="py-3 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {money(p.amount)}
                  </span>
                  <span className="text-slate-600">
                    {viPaymentMethod(p.method)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {p.paidAt?.slice(0, 19).replace("T", " ")}
                </p>
                {p.notes ? (
                  <p className="mt-0.5 text-xs text-slate-500">{p.notes}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link
        href={`/contracts/${encodeURIComponent(data.contractId)}`}
        className="inline-block text-sm font-medium text-indigo-600 hover:underline"
      >
        Xem hợp đồng liên quan →
      </Link>
    </div>
  );
}

export default function BillingDetailPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-slate-500">Đang tải hóa đơn…</p>}
    >
      <BillingDetailInner />
    </Suspense>
  );
}
