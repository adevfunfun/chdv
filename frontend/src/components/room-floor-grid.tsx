"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type GridVariant =
  | "occupied"
  | "available"
  | "expiring"
  | "maintenance"
  | "reserved";

export type GridRoom = {
  id: string;
  roomNumber: string;
  floor: number;
  price: number;
  area: number;
  status: string;
  gridVariant: GridVariant;
  /** Có hợp đồng ACTIVE — mới có thu tiền / badge công nợ */
  hasActiveContract?: boolean;
  /** Tổng còn phải thu (nợ + hóa đơn chưa đủ) */
  totalDue?: number;
  /** Đã thu đủ (hoặc không có khoản phải thu) */
  paymentClear?: boolean;
  /** Khách chính + người ở cùng (HĐ active); 0 nếu không có HĐ */
  occupantCount?: number;
};

/** Màu ô: còn trống = xanh hi vọng (sky); giữ chỗ = tím (violet) */
const variantStyles: Record<GridVariant, string> = {
  occupied: "bg-emerald-500 text-white ring-emerald-600",
  available: "bg-sky-500 text-white ring-sky-600",
  expiring: "bg-amber-400 text-slate-900 ring-amber-500",
  maintenance: "bg-slate-400 text-white ring-slate-500",
  reserved: "bg-violet-500 text-white ring-violet-600",
};

export type GridFilterId =
  | "occupied"
  | "available"
  | "expiring"
  | "maintenance"
  | "reserved"
  | "paid_full"
  | "owe_money";

const FILTER_CHIPS: {
  id: GridFilterId;
  label: string;
  swatch?: GridVariant;
  kind: "variant" | "payment";
}[] = [
  { id: "occupied", label: "Đang thuê", swatch: "occupied", kind: "variant" },
  { id: "available", label: "Còn trống", swatch: "available", kind: "variant" },
  {
    id: "expiring",
    label: "Sắp hết hạn",
    swatch: "expiring",
    kind: "variant",
  },
  { id: "maintenance", label: "Bảo trì", swatch: "maintenance", kind: "variant" },
  { id: "reserved", label: "Giữ chỗ", swatch: "reserved", kind: "variant" },
  { id: "paid_full", label: "Đã thu đủ", kind: "payment" },
  { id: "owe_money", label: "Còn phải thu", kind: "payment" },
];

function roomMatchesFilter(r: GridRoom, id: GridFilterId): boolean {
  switch (id) {
    case "occupied":
      return r.gridVariant === "occupied";
    case "available":
      return r.gridVariant === "available";
    case "expiring":
      return r.gridVariant === "expiring";
    case "maintenance":
      return r.gridVariant === "maintenance";
    case "reserved":
      return r.gridVariant === "reserved";
    case "paid_full":
      return Boolean(r.hasActiveContract && r.paymentClear !== false);
    case "owe_money":
      return Boolean(r.hasActiveContract && r.paymentClear === false);
    default:
      return false;
  }
}

function roomPassesFilters(r: GridRoom, active: Set<GridFilterId>): boolean {
  if (active.size === 0) {
    return true;
  }
  return Array.from(active).some((id) => roomMatchesFilter(r, id));
}

function canMarkRoomNormal(status: string) {
  return status === "MAINTENANCE" || status === "RESERVED";
}

/** Đã thu đủ: vòng trắng + dấu tích xanh (dễ phân biệt với màu nền ô) */
function CornerBadgePaid() {
  return (
    <span
      className="pointer-events-none absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md ring-1 ring-emerald-500/35"
      title="Đã thu đủ — không còn nợ / hóa đơn thiếu cho kỳ này"
    >
      <svg
        viewBox="0 0 20 20"
        className="h-3.5 w-3.5 text-emerald-600"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M5 10l3 3 7-7" />
      </svg>
    </span>
  );
}

/** Còn phải thu: vòng trắng + chấm than trong viền cam (tránh nhầm với ký hiệu tiền ₫) */
function CornerBadgeOwe() {
  return (
    <span
      className="pointer-events-none absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md ring-1 ring-amber-500/45"
      title="Còn phải thu — còn nợ hoặc hóa đơn chưa đủ"
    >
      <svg
        viewBox="0 0 20 20"
        className="h-3.5 w-3.5 text-amber-600"
        fill="none"
        stroke="currentColor"
        aria-hidden
      >
        <circle cx="10" cy="10" r="7.25" strokeWidth="1.5" />
        <path strokeLinecap="round" strokeWidth="1.65" d="M10 6v4.25" />
        <circle cx="10" cy="14.25" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

function PaymentCornerBadge({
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
    return <CornerBadgePaid />;
  }
  return <CornerBadgeOwe />;
}

function FilterChipSwatch({ variant }: { variant: GridVariant }) {
  return (
    <span
      className={`h-3 w-4 shrink-0 rounded-sm ${variantStyles[variant].split(" ")[0]}`}
      aria-hidden
    />
  );
}

function LegendIconPaid() {
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white shadow ring-1 ring-emerald-500/35">
      <svg
        viewBox="0 0 20 20"
        className="h-3 w-3 text-emerald-600"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M5 10l3 3 7-7" />
      </svg>
    </span>
  );
}

function LegendIconOwe() {
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white shadow ring-1 ring-amber-500/45">
      <svg
        viewBox="0 0 20 20"
        className="h-3 w-3 text-amber-600"
        fill="none"
        stroke="currentColor"
        aria-hidden
      >
        <circle cx="10" cy="10" r="7.25" strokeWidth="1.5" />
        <path strokeLinecap="round" strokeWidth="1.65" d="M10 6v4.25" />
        <circle cx="10" cy="14.25" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

export function RoomFloorGrid({
  floors,
  onRoomClick,
  canEdit,
  onMarkRoomNormal,
  markBusyRoomId,
  propertyId,
  canOpenCollect,
}: {
  floors: { floor: number; rooms: GridRoom[] }[];
  onRoomClick: (id: string) => void;
  /** Quyền EDIT_ROOMS — hiện nút Xong cho phòng bảo trì / giữ chỗ */
  canEdit?: boolean;
  onMarkRoomNormal?: (id: string) => void;
  markBusyRoomId?: string | null;
  /** Để link «Thu tiền» */
  propertyId?: string;
  /** VIEW_FINANCE hoặc MANAGE_PAYMENTS */
  canOpenCollect?: boolean;
}) {
  const [activeFilters, setActiveFilters] = useState<Set<GridFilterId>>(
    () => new Set(),
  );

  const toggleFilter = (id: GridFilterId) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const clearFilters = () => setActiveFilters(new Set());

  const filteredFloors = useMemo(() => {
    if (activeFilters.size === 0) {
      return floors;
    }
    return floors
      .map((fl) => ({
        ...fl,
        rooms: fl.rooms.filter((r) => roomPassesFilters(r, activeFilters)),
      }))
      .filter((fl) => fl.rooms.length > 0);
  }, [floors, activeFilters]);

  const totalFilteredRooms = useMemo(
    () => filteredFloors.reduce((n, fl) => n + fl.rooms.length, 0),
    [filteredFloors],
  );

  const allRooms = useMemo(
    () => floors.flatMap((fl) => fl.rooms),
    [floors],
  );

  const filterCounts = useMemo(() => {
    const next = {} as Record<GridFilterId, number>;
    for (const { id } of FILTER_CHIPS) {
      next[id] = allRooms.filter((r) => roomMatchesFilter(r, id)).length;
    }
    return next;
  }, [allRooms]);

  const pidQ =
    propertyId !== undefined && propertyId !== ""
      ? `?propertyId=${encodeURIComponent(propertyId)}`
      : "";

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Lọc hiển thị
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
              Bấm để chọn nhiều tiêu chí (hiện phòng khớp{" "}
              <span className="font-medium text-slate-700">bất kỳ</span> tiêu
              chí nào). Không chọn gì = hiện tất cả.
            </p>
          </div>
          {activeFilters.size > 0 ? (
            <button
              type="button"
              onClick={clearFilters}
              className="shrink-0 self-start rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Xóa lọc
            </button>
          ) : null}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {FILTER_CHIPS.map(({ id, label, swatch, kind }) => {
            const on = activeFilters.has(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleFilter(id)}
                className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3 py-1.5 text-left text-[11px] font-medium transition touch-manipulation sm:text-xs ${
                  on
                    ? "border-indigo-500 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-400/40"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                }`}
              >
                {kind === "variant" && swatch ? (
                  <FilterChipSwatch variant={swatch} />
                ) : id === "paid_full" ? (
                  <LegendIconPaid />
                ) : (
                  <LegendIconOwe />
                )}
                <span className="tabular-nums">
                  {filterCounts[id]} {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {activeFilters.size > 0 && totalFilteredRooms === 0 ? (
        <p className="rounded-xl border border-amber-100 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
          Không có phòng nào khớp bộ lọc. Thử bỏ bớt tiêu chí hoặc bấm «Xóa lọc».
        </p>
      ) : null}

      {filteredFloors.map((fl) => (
        <div
          key={fl.floor}
          className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Tầng {fl.floor}
            </h3>
            <span className="text-xs text-slate-500">
              {fl.rooms.length} phòng
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-6">
            {fl.rooms.map((r) => {
              const showClear =
                Boolean(
                  canEdit &&
                    onMarkRoomNormal &&
                    canMarkRoomNormal(r.status) &&
                    !r.hasActiveContract,
                );
              const hasContract = Boolean(r.hasActiveContract);
              const clear = r.paymentClear !== false;
              const showCollect =
                Boolean(
                  canOpenCollect &&
                    hasContract &&
                    pidQ !== "" &&
                    !clear,
                );
              return (
                <div
                  key={r.id}
                  className={`flex flex-col overflow-hidden rounded-xl shadow-sm ring-1 ring-inset transition ${variantStyles[r.gridVariant]}`}
                >
                  <div className="relative">
                    <PaymentCornerBadge
                      hasContract={hasContract}
                      paymentClear={clear}
                    />
                    <button
                      type="button"
                      onClick={() => onRoomClick(r.id)}
                      className="min-h-[72px] w-full touch-manipulation px-2 py-3 pr-8 text-left text-sm font-medium transition active:opacity-90 sm:min-h-0 sm:px-3 sm:py-4 sm:pr-9"
                    >
                      <div className="font-semibold">{r.roomNumber}</div>
                      <div className="mt-1 text-[11px] opacity-90">
                        {r.area} m² · {formatMoney(r.price)}
                      </div>
                      {hasContract &&
                      r.occupantCount != null &&
                      r.occupantCount > 0 ? (
                        <div className="mt-0.5 text-[10px] font-medium opacity-95">
                          {r.occupantCount} người đang ở
                        </div>
                      ) : null}
                      {hasContract && !clear && r.totalDue != null ? (
                        <div className="mt-0.5 text-[10px] font-medium opacity-95">
                          Còn: {formatMoney(r.totalDue)}
                        </div>
                      ) : null}
                    </button>
                  </div>
                  {showCollect ? (
                    <Link
                      href={`/rooms/${encodeURIComponent(r.id)}/collect${pidQ}`}
                      onClick={(ev) => ev.stopPropagation()}
                      className="border-t border-white/30 bg-black/10 py-2 text-center text-[11px] font-semibold text-white hover:bg-black/20 touch-manipulation sm:py-1.5"
                    >
                      Thu tiền phòng
                    </Link>
                  ) : null}
                  {showClear ? (
                    <button
                      type="button"
                      disabled={markBusyRoomId === r.id}
                      onClick={() => onMarkRoomNormal!(r.id)}
                      className="border-t border-white/25 py-2 text-center text-[10px] font-semibold uppercase tracking-wide text-white/95 hover:bg-black/15 disabled:opacity-60 touch-manipulation sm:py-1.5"
                    >
                      {markBusyRoomId === r.id ? "Đang lưu…" : "Xong"}
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function formatMoney(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
}
