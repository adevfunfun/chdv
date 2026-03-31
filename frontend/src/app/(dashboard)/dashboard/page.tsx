"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { DashboardCharts } from "@/components/dashboard-charts";
import { StatCard } from "@/components/stat-card";
import { viMeterType } from "@/lib/ui-vi";

type Summary = {
  totalProperties: number;
  totalRooms: number;
  occupancyRate: number;
  activeContracts: number;
  monthlyRevenue: number;
  /** Phòng có HĐ active còn nợ hoặc hóa đơn UNPAID còn dư (cùng logic thu tiền phòng) */
  roomsNeedingCollection: number;
  /** Tổng phòng có HĐ active (cơ sở tính tỉ lệ thu đủ) */
  activeContractRoomBilling: number;
  /** % phòng đã thu đủ trong số phòng có HĐ active; null nếu không có phòng nào */
  collectionRatePercent: number | null;
  unpaidBillings: {
    id: string;
    total: number;
    month: number;
    year: number;
    room: { roomNumber: string; property: { name: string } };
    contract: { tenant: { name: string } };
  }[];
  roomByStatus?: { status: string; count: number }[];
  revenueLast6Months?: { year: number; month: number; total: number }[];
  unpaidByProperty?: { propertyName: string; total: number }[];
};

type MeterReadingAlerts = {
  timezone: string;
  billingYear: number;
  billingMonth: number;
  items: {
    propertyId: string;
    propertyName: string;
    rentCollectionDay: number;
    roomsMissingMeters: {
      roomId: string;
      roomNumber: string;
      missingElectricity: boolean;
      missingWater: boolean;
    }[];
  }[];
};

export default function DashboardPage() {
  const [data, setData] = useState<Summary | null>(null);
  const [meterAlerts, setMeterAlerts] = useState<MeterReadingAlerts | null>(
    null,
  );
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setErr(null);
    Promise.all([
      api<Summary>("/dashboard/summary"),
      api<MeterReadingAlerts>("/dashboard/meter-reading-alerts"),
    ])
      .then(([s, m]) => {
        setData(s);
        setMeterAlerts(m);
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  if (err) {
    return <p className="text-rose-600">{err}</p>;
  }
  if (!data) {
    return <p className="text-slate-500">Đang tải bảng điều khiển…</p>;
  }

  const rev = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(data.monthlyRevenue);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Tổng quan</h1>
        <p className="text-sm text-slate-500">
          Tình hình tòa nhà, lấp đầy phòng và dòng tiền
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Tòa nhà" value={data.totalProperties} />
        <StatCard title="Phòng" value={data.totalRooms} />
        <StatCard
          title="Tỷ lệ lấp đầy"
          value={`${data.occupancyRate}%`}
          hint={`${data.activeContracts} hợp đồng đang hiệu lực`}
        />
        <StatCard
          title="Doanh thu tháng này"
          value={rev}
          tone="success"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title="Phòng cần thu tiền"
          value={data.roomsNeedingCollection}
          hint={
            data.activeContractRoomBilling > 0
              ? `Trên ${data.activeContractRoomBilling} phòng có hợp đồng đang hiệu lực`
              : "Chưa có phòng nào đang cho thu (HĐ active)"
          }
          tone={data.roomsNeedingCollection > 0 ? "warning" : "default"}
        />
        <StatCard
          title="Tỉ lệ thu đủ (theo phòng)"
          value={
            data.collectionRatePercent == null
              ? "—"
              : `${data.collectionRatePercent}%`
          }
          hint={
            data.activeContractRoomBilling > 0
              ? "Phòng đã thu đủ ÷ phòng có HĐ active (nợ + hóa đơn chưa đủ)"
              : "Không có cơ sở tính khi chưa có phòng cho thu"
          }
          tone={
            data.collectionRatePercent != null &&
            data.collectionRatePercent >= 90
              ? "success"
              : data.collectionRatePercent != null &&
                  data.collectionRatePercent < 70
                ? "warning"
                : "default"
          }
        />
      </div>

      {meterAlerts &&
        meterAlerts.items.some((i) => i.roomsMissingMeters.length > 0) && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-amber-950">
              Nhắc ghi chỉ số điện — nước
            </h2>
            <p className="mt-1 text-xs text-amber-900/90">
              Hôm nay (giờ Việt Nam) là ngày trước «ngày thu tiền» đã cấu hình;
              tháng {meterAlerts.billingMonth}/{meterAlerts.billingYear} các phòng
              sau chưa có đủ chỉ số trong tháng.
            </p>
            <div className="mt-4 space-y-5">
              {meterAlerts.items.map((block) =>
                block.roomsMissingMeters.length === 0 ? null : (
                  <div
                    key={block.propertyId}
                    className="rounded-xl border border-amber-200/80 bg-white/90 p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {block.propertyName}
                        </h3>
                        <p className="text-xs text-slate-600">
                          Ngày thu tiền hàng tháng:{" "}
                          <span className="font-medium">
                            ngày {block.rentCollectionDay}
                          </span>{" "}
                          — ngày mai là ngày thu.
                        </p>
                      </div>
                      <Link
                        href={`/reminders?meterAlert=1&propertyId=${encodeURIComponent(block.propertyId)}&propertyName=${encodeURIComponent(block.propertyName)}`}
                        className="shrink-0 rounded-lg bg-amber-700 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-amber-800"
                      >
                        Nhắc việc ghi điện nước
                      </Link>
                    </div>
                    <ul className="mt-3 divide-y divide-amber-100 text-sm">
                      {block.roomsMissingMeters.map((r) => (
                        <li
                          key={r.roomId}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                        >
                          <div>
                            <span className="font-medium text-slate-900">
                              Phòng {r.roomNumber}
                            </span>
                            <span className="ml-2 text-xs text-rose-700">
                              {r.missingElectricity
                                ? `Thiếu ${viMeterType("ELECTRICITY").toLowerCase()}`
                                : ""}
                              {r.missingElectricity && r.missingWater
                                ? " · "
                                : ""}
                              {r.missingWater
                                ? `Thiếu ${viMeterType("WATER").toLowerCase()}`
                                : ""}
                            </span>
                          </div>
                          <Link
                            href={`/rooms/${encodeURIComponent(r.roomId)}/meters/record?propertyId=${encodeURIComponent(block.propertyId)}`}
                            className="text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            Ghi chỉ số →
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
              )}
            </div>
          </div>
        )}

      <DashboardCharts
        roomByStatus={data.roomByStatus ?? []}
        revenueLast6Months={data.revenueLast6Months ?? []}
        unpaidByProperty={data.unpaidByProperty ?? []}
        occupancyRate={data.occupancyRate}
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Hóa đơn chưa thanh toán
          </h2>
          <Link
            href="/billing"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Xem tất cả
          </Link>
        </div>
        <ul className="mt-4 divide-y divide-slate-100">
          {data.unpaidBillings.length === 0 && (
            <li className="py-6 text-center text-sm text-slate-500">
              Không có khoản nợ chờ thu
            </li>
          )}
          {data.unpaidBillings.map((b) => (
            <li key={b.id} className="p-0">
              <Link
                href={`/billing/${encodeURIComponent(b.id)}`}
                className="flex min-h-[52px] flex-wrap items-center justify-between gap-2 rounded-lg py-3 text-sm text-inherit no-underline transition hover:bg-slate-50/90 active:bg-slate-100/80"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {b.room.property.name} · {b.room.roomNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {b.contract.tenant.name} · tháng {b.month}/{b.year}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-indigo-600">
                    Xem chi tiết →
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-amber-700">
                  {new Intl.NumberFormat("vi-VN", {
                    style: "currency",
                    currency: "VND",
                    maximumFractionDigits: 0,
                  }).format(b.total)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
