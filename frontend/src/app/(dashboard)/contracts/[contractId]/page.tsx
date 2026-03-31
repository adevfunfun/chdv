"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  viContractStatus,
  viDepositTxType,
  viPaymentStatus,
} from "@/lib/ui-vi";

type ContractDetail = {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  deposit: number;
  tenant: {
    id?: string;
    name: string;
    phone: string;
    email?: string | null;
    idNumber?: string | null;
  };
  room: {
    id?: string;
    roomNumber: string;
    floor?: number;
    property: { id?: string; name: string; address?: string };
  } | null;
  billings: Array<{
    id: string;
    year: number;
    month: number;
    total: number;
    paymentStatus: string;
  }>;
  depositTxs: Array<{
    amount: number;
    type: string;
    createdAt: string;
    notes?: string | null;
  }>;
  checkout?: {
    checkedOutAt?: string;
    notes?: string | null;
    depositRefund?: number;
    deductions?: number;
  } | null;
};

function money(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
}

function ContractDetailInner() {
  const params = useParams();
  const contractId =
    typeof params.contractId === "string"
      ? params.contractId
      : params.contractId?.[0] ?? "";
  const [data, setData] = useState<ContractDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!contractId) return;
    setErr(null);
    api<ContractDetail>(`/contracts/${encodeURIComponent(contractId)}`)
      .then(setData)
      .catch((e: Error) => {
        setErr(e.message);
        setData(null);
      });
  }, [contractId]);

  if (err) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-rose-600">{err}</p>
        <Link href="/contracts" className="text-sm text-indigo-600 hover:underline">
          ← Quay lại danh sách hợp đồng
        </Link>
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Đang tải…</p>;
  }

  const roomId = data.room?.id;

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-12">
      <div>
        <Link
          href="/contracts"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          ← Hợp đồng
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-slate-900">
          Chi tiết hợp đồng
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {data.tenant.name} ·{" "}
          {data.room
            ? `${data.room.property.name} · Phòng ${data.room.roomNumber}`
            : "—"}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Trạng thái</h2>
        <p className="mt-2">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-800">
            {viContractStatus(data.status)}
          </span>
        </p>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase text-slate-500">Bắt đầu</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {data.startDate?.slice(0, 10)}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Kết thúc</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {data.endDate?.slice(0, 10)}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Tiền cọc</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {money(data.deposit)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Khách thuê</h2>
        <ul className="mt-3 space-y-1 text-sm text-slate-700">
          <li>
            <span className="text-slate-500">Họ tên: </span>
            {data.tenant.name}
          </li>
          <li>
            <span className="text-slate-500">Điện thoại: </span>
            {data.tenant.phone}
          </li>
          {data.tenant.email ? (
            <li>
              <span className="text-slate-500">Email: </span>
              {data.tenant.email}
            </li>
          ) : null}
          {data.tenant.idNumber ? (
            <li>
              <span className="text-slate-500">CCCD/CMND: </span>
              {data.tenant.idNumber}
            </li>
          ) : null}
        </ul>
      </div>

      {data.room ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Phòng</h2>
          <p className="mt-2 text-sm text-slate-700">
            {data.room.property.name} · Phòng {data.room.roomNumber}
            {data.room.floor != null ? ` · Tầng ${data.room.floor}` : ""}
          </p>
          {data.room.property.address ? (
            <p className="mt-1 text-xs text-slate-500">
              {data.room.property.address}
            </p>
          ) : null}
          {roomId ? (
            <Link
              href={`/rooms/${encodeURIComponent(roomId)}`}
              className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline"
            >
              Mở trang chi tiết phòng →
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">
          Các kỳ hóa đơn
        </h2>
        {data.billings.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Chưa có hóa đơn</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {data.billings.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/billing/${encodeURIComponent(b.id)}?fromContract=1`}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-slate-50/80 -mx-2 px-2 rounded-lg"
                >
                  <span className="font-medium text-slate-900">
                    Tháng {b.month}/{b.year}
                  </span>
                  <span className="text-slate-600">{money(b.total)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      b.paymentStatus === "PAID"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {viPaymentStatus(b.paymentStatus)}
                  </span>
                  <span className="text-xs text-indigo-600">Xem chi tiết →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-500">
          Bấm một kỳ để xem phân bổ tiền phòng / điện / nước và lịch sử thanh
          toán.
        </p>
      </div>

      {data.depositTxs?.length ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">
            Biến động tiền cọc
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {data.depositTxs.map((tx, i) => (
              <li
                key={i}
                className="flex flex-wrap justify-between gap-2 border-b border-slate-50 pb-2 last:border-0"
              >
                <div>
                  <span className="font-medium text-slate-800">
                    {viDepositTxType(tx.type)}
                  </span>
                  {tx.notes ? (
                    <p className="text-xs text-slate-500">{tx.notes}</p>
                  ) : null}
                  <p className="text-[11px] text-slate-400">
                    {tx.createdAt?.slice(0, 19).replace("T", " ")}
                  </p>
                </div>
                <span className="font-semibold text-slate-900">
                  {money(tx.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.checkout ? (
        <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-6">
          <h2 className="text-sm font-semibold text-amber-950">Đã trả phòng</h2>
          <dl className="mt-2 space-y-1 text-sm text-amber-950">
            {data.checkout.checkedOutAt ? (
              <div>
                Ngày: {data.checkout.checkedOutAt?.slice(0, 10)}
              </div>
            ) : null}
            {data.checkout.deductions != null && data.checkout.deductions > 0 ? (
              <div>Khấu trừ cọc: {money(data.checkout.deductions)}</div>
            ) : null}
            {data.checkout.depositRefund != null &&
            data.checkout.depositRefund > 0 ? (
              <div>Hoàn cọc: {money(data.checkout.depositRefund)}</div>
            ) : null}
            {data.checkout.notes ? (
              <div className="text-xs">Ghi chú: {data.checkout.notes}</div>
            ) : null}
          </dl>
        </div>
      ) : null}
    </div>
  );
}

export default function ContractDetailPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-slate-500">Đang tải hợp đồng…</p>
      }
    >
      <ContractDetailInner />
    </Suspense>
  );
}
