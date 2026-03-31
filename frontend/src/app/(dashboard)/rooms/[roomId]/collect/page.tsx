"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api, getUser } from "@/lib/api";
import { vietnameseAmountVndLabel } from "@/lib/vietnamese-amount-words";

type CollectPreview = {
  roomId: string;
  roomNumber: string;
  property: { id: string; name: string } | null;
  hasActiveContract: boolean;
  tenant: { id: string; name: string; phone: string } | null;
  contractId: string | null;
  debts: { id: string; amount: number; reason: string; status: string }[];
  unpaidBillings: {
    id: string;
    year: number;
    month: number;
    rent: number;
    electricity: number;
    water: number;
    services: number;
    total: number;
    paidSum: number;
    remaining: number;
  }[];
  totalDue: number;
  paymentClear: boolean;
};

function money(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
}

function InvoiceHeaderIcon({
  hasContract,
  paymentClear,
}: {
  hasContract: boolean;
  paymentClear: boolean;
}) {
  if (!hasContract) {
    return null;
  }
  if (paymentClear) {
    return (
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-md ring-2 ring-emerald-500/30"
        title="Đã thu đủ"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-7 w-7 text-emerald-600"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M6 12l4 4 8-8" />
        </svg>
      </div>
    );
  }
  return (
    <div
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-md ring-2 ring-amber-500/35"
      title="Còn phải thu"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-7 w-7 text-amber-600"
        fill="none"
        stroke="currentColor"
        aria-hidden
      >
        <circle cx="12" cy="12" r="9" strokeWidth="1.75" />
        <path strokeLinecap="round" strokeWidth="1.85" d="M12 8v5" />
        <circle cx="12" cy="16.25" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    </div>
  );
}

function CollectPageInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const roomId =
    typeof params.roomId === "string"
      ? params.roomId
      : params.roomId?.[0] ?? "";
  const propertyId = searchParams.get("propertyId") ?? "";

  const me = getUser<{ permissions?: string[] }>();
  const perms = me?.permissions ?? [];
  const canView =
    perms.includes("VIEW_FINANCE") || perms.includes("MANAGE_PAYMENTS");
  const canPay = perms.includes("MANAGE_PAYMENTS");

  const [data, setData] = useState<CollectPreview | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [amountStr, setAmountStr] = useState("");
  const [method, setMethod] = useState<"CASH" | "BANK_TRANSFER">("CASH");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    if (!roomId || !canView) {
      return Promise.resolve();
    }
    setErr(null);
    setLoading(true);
    return api<CollectPreview>(
      `/billing/room/${encodeURIComponent(roomId)}/collect-preview`,
    )
      .then(setData)
      .catch((e: Error) => {
        setErr(e.message);
        setData(null);
      })
      .finally(() => setLoading(false));
  }, [roomId, canView]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canPay || !roomId) return;
    const amt = Number(amountStr.replace(/\s/g, "")) || 0;
    setSubmitting(true);
    setErr(null);
    try {
      const next = await api<CollectPreview>(
        `/billing/room/${encodeURIComponent(roomId)}/collect`,
        {
          method: "POST",
          body: JSON.stringify({
            amountReceived: amt,
            method,
            ...(notes.trim() ? { notes: notes.trim() } : {}),
          }),
        },
      );
      setData(next);
      setAmountStr("");
      setNotes("");
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không ghi nhận được");
    } finally {
      setSubmitting(false);
    }
  }

  const backRoom = `/rooms/${encodeURIComponent(roomId)}${
    propertyId ? `?propertyId=${encodeURIComponent(propertyId)}` : ""
  }`;
  const backGrid = propertyId
    ? `/rooms?propertyId=${encodeURIComponent(propertyId)}`
    : "/rooms";

  const amountParsed = useMemo(() => {
    const raw = amountStr.replace(/\s/g, "");
    if (raw === "" || raw === "-") return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return null;
    return Math.floor(n);
  }, [amountStr]);

  const amountInWords = useMemo(
    () =>
      amountParsed !== null && amountParsed <= Number.MAX_SAFE_INTEGER
        ? vietnameseAmountVndLabel(amountParsed)
        : "",
    [amountParsed],
  );

  if (!canView) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <p className="text-sm text-slate-600">
          Bạn không có quyền xem hóa đơn / thu tiền phòng (cần quyền tài chính).
        </p>
        <Link
          href={backGrid}
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          ← Quay lại sơ đồ phòng
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-12">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link
            href={backGrid}
            className="font-medium text-indigo-600 hover:underline"
          >
            ← Sơ đồ phòng
          </Link>
          <Link
            href={backRoom}
            className="font-medium text-indigo-600 hover:underline"
          >
            Chi tiết phòng
          </Link>
        </div>
      </div>

      {err && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{err}</p>
      )}

      {loading && !data ? (
        <p className="text-sm text-slate-500">Đang tải hóa đơn…</p>
      ) : null}

      {data && (
        <>
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="absolute right-4 top-4">
              <InvoiceHeaderIcon
                hasContract={data.hasActiveContract}
                paymentClear={data.paymentClear}
              />
            </div>
            <h1 className="pr-16 text-xl font-semibold text-slate-900">
              Thu tiền phòng
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {data.property?.name ?? "—"} · Phòng{" "}
              <span className="font-medium">{data.roomNumber}</span>
            </p>

            {!data.hasActiveContract ? (
              <p className="mt-6 text-sm text-amber-800">
                Không có hợp đồng đang hiệu lực — không có khoản phải thu qua
                luồng này.
              </p>
            ) : (
              <>
                {data.tenant ? (
                  <p className="mt-4 text-sm text-slate-700">
                    <span className="text-slate-500">Khách thuê: </span>
                    {data.tenant.name} · {data.tenant.phone}
                  </p>
                ) : null}

                <section className="mt-6 space-y-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Công nợ (trừ trước khi vào hóa đơn kỳ)
                  </h2>
                  {data.debts.length === 0 ? (
                    <p className="text-sm text-slate-400">Không có dòng nợ</p>
                  ) : (
                    <ul className="space-y-2 text-sm">
                      {data.debts.map((d) => (
                        <li
                          key={d.id}
                          className="flex justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2"
                        >
                          <span className="text-slate-700">{d.reason}</span>
                          <span className="shrink-0 font-medium text-slate-900">
                            {money(d.amount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="mt-6 space-y-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Hóa đơn chưa đủ
                  </h2>
                  {data.unpaidBillings.length === 0 ? (
                    <p className="text-sm text-slate-400">
                      Không có kỳ nào còn thiếu
                    </p>
                  ) : (
                    <ul className="space-y-3 text-sm">
                      {data.unpaidBillings.map((b) => (
                        <li
                          key={b.id}
                          className="rounded-xl border border-slate-100 bg-slate-50/80 p-3"
                        >
                          <div className="flex justify-between font-medium text-slate-900">
                            <span>
                              Tháng {b.month}/{b.year}
                            </span>
                            <span>{money(b.total)}</span>
                          </div>
                          <ul className="mt-2 space-y-1 text-xs text-slate-600">
                            <li className="flex justify-between">
                              <span>Tiền phòng</span>
                              <span>{money(b.rent)}</span>
                            </li>
                            <li className="flex justify-between">
                              <span>Điện</span>
                              <span>{money(b.electricity)}</span>
                            </li>
                            <li className="flex justify-between">
                              <span>Nước</span>
                              <span>{money(b.water)}</span>
                            </li>
                            <li className="flex justify-between">
                              <span>Dịch vụ</span>
                              <span>{money(b.services)}</span>
                            </li>
                          </ul>
                          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-xs">
                            <span className="text-slate-500">Đã thu</span>
                            <span>{money(b.paidSum)}</span>
                          </div>
                          <div className="flex justify-between text-xs font-semibold text-amber-900">
                            <span>Còn lại</span>
                            <span>{money(b.remaining)}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
                  <span className="text-sm font-semibold text-slate-800">
                    Tổng phải thu
                  </span>
                  <span className="text-lg font-bold text-slate-900">
                    {money(data.totalDue)}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Hệ thống trừ nợ cũ trước, sau đó các kỳ hóa đơn theo thứ tự.
                  Trả thiếu: phần còn lại vẫn là nợ / hóa đơn chưa đủ cho lần
                  thu sau.
                </p>
              </>
            )}
          </div>

          {data.hasActiveContract && canPay && !data.paymentClear ? (
            <form
              onSubmit={submit}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-sm font-semibold text-slate-900">
                Ghi nhận tiền khách đưa
              </h2>
              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-slate-600">
                      Số tiền thu được (VNĐ)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setAmountStr(
                          String(Math.max(0, Math.round(data.totalDue))),
                        )
                      }
                      disabled={
                        submitting ||
                        data.paymentClear ||
                        data.totalDue < 0.01
                      }
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Thu đủ ({money(data.totalDue)})
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    placeholder="VD: 5000000"
                  />
                  <div className="mt-2">
                    <p className="text-xs font-medium text-slate-600">
                      Số tiền thu được (bằng chữ)
                    </p>
                    <p
                      className="mt-0.5 text-sm leading-snug text-slate-800"
                      aria-live="polite"
                    >
                      {amountInWords || (
                        <span className="text-slate-400">
                          Nhập số tiền để hiển thị bằng chữ
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Hình thức
                  </label>
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={method}
                    onChange={(e) =>
                      setMethod(e.target.value as "CASH" | "BANK_TRANSFER")
                    }
                  >
                    <option value="CASH">Tiền mặt</option>
                    <option value="BANK_TRANSFER">Chuyển khoản</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Ghi chú (tuỳ chọn)
                  </label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {submitting ? "Đang lưu…" : "Xác nhận thu"}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void load()}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  Làm mới
                </button>
              </div>
            </form>
          ) : null}

          {data.hasActiveContract && !canPay ? (
            <p className="rounded-xl border border-amber-100 bg-amber-50/80 p-4 text-sm text-amber-900">
              Bạn chỉ xem được hóa đơn. Để ghi nhận thu tiền cần quyền quản lý
              thanh toán.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function RoomCollectPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-slate-500">Đang tải trang thu tiền…</p>
      }
    >
      <CollectPageInner />
    </Suspense>
  );
}
