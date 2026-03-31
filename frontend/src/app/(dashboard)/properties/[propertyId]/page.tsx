"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, getUser } from "@/lib/api";
import {
  getMapCoords,
  PropertyMapEmbed,
} from "@/components/property-map-embed";

type PropertyDetail = {
  id: string;
  name: string;
  address: string;
  ward?: string | null;
  lat?: number | null;
  lng?: number | null;
  numberOfFloors: number;
  vacantRooms?: number;
  roomsRentClear?: number;
  roomsRentDue?: number;
  buildingOccupantCount?: number;
  _count: { rooms: number };
  mainElectricityReading?: number | null;
  mainWaterReading?: number | null;
  mainMeterReadingAt?: string | null;
  rentCollectionDay?: number | null;
  meterSummary?: {
    sumRoomsElectricity: number;
    sumRoomsWater: number;
  };
};

export default function PropertyDetailPage() {
  const params = useParams();
  const propertyId =
    typeof params.propertyId === "string"
      ? params.propertyId
      : params.propertyId?.[0] ?? "";

  const me = getUser<{ permissions?: string[] }>();
  const canEdit = Boolean(me?.permissions?.includes("EDIT_ROOMS"));
  const canView = Boolean(me?.permissions?.includes("VIEW_ROOMS"));

  const [data, setData] = useState<PropertyDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!propertyId) return;
    setErr(null);
    api<PropertyDetail>(`/properties/${encodeURIComponent(propertyId)}`)
      .then(setData)
      .catch((e: Error) => {
        setErr(e.message);
        setData(null);
      });
  }, [propertyId]);

  useEffect(() => {
    load();
  }, [load]);

  const roomsHref = `/rooms?propertyId=${encodeURIComponent(propertyId)}`;

  if (!canView) {
    return (
      <div className="p-4">
        <p className="text-sm text-rose-600">Không có quyền xem.</p>
        <Link href="/properties" className="text-indigo-600 hover:underline">
          ← Danh sách tòa
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <Link
        href="/properties"
        className="inline-flex min-h-[44px] items-center text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Danh sách tòa nhà
      </Link>

      {err && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{err}</p>
      )}

      {!data && !err && (
        <p className="text-sm text-slate-500">Đang tải…</p>
      )}

      {data && (
        <>
          <header>
            <h1 className="text-2xl font-semibold text-slate-900">{data.name}</h1>
            <p className="mt-1 text-sm text-slate-600">{data.address}</p>
            {data.ward ? (
              <p className="mt-0.5 text-sm text-slate-500">{data.ward}</p>
            ) : null}
            <p className="mt-2 text-sm text-slate-500">
              {data.numberOfFloors} tầng · {data._count.rooms} phòng
              {data.vacantRooms !== undefined
                ? ` · ${data.vacantRooms} trống`
                : ""}
            </p>
            {data.rentCollectionDay != null && data.rentCollectionDay >= 1 ? (
              <p className="mt-1 text-sm text-slate-600">
                Ngày thu tiền phòng hàng tháng:{" "}
                <span className="font-semibold text-slate-800">
                  ngày {data.rentCollectionDay}
                </span>
                <span className="text-slate-500">
                  {" "}
                  (trước đó 1 ngày sẽ nhắc ghi chỉ số điện nước trên Tổng quan)
                </span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Chưa đặt ngày thu tiền — sửa tòa trong danh sách tòa nhà để bật nhắc
                công tơ.
              </p>
            )}
            {data.roomsRentClear !== undefined &&
            data.roomsRentDue !== undefined ? (
              <p className="mt-1 text-sm text-slate-600">
                <span className="font-medium text-emerald-700">
                  Đã thu đủ: {data.roomsRentClear} căn
                </span>
                {" · "}
                <span className="font-medium text-amber-700">
                  Chưa thu: {data.roomsRentDue} căn
                </span>
                <span className="text-slate-500">
                  {" "}
                  (chỉ tính phòng có hợp đồng đang hiệu lực)
                </span>
              </p>
            ) : null}
            {data.buildingOccupantCount !== undefined ? (
              <p className="mt-1 text-sm text-slate-600">
                <span className="font-medium text-slate-800">
                  {data.buildingOccupantCount} người
                </span>{" "}
                đang ở trong tòa (theo hợp đồng đang hiệu lực)
              </p>
            ) : null}
          </header>

          <div className="flex flex-wrap gap-2">
            <Link
              href={roomsHref}
              className="min-h-[44px] touch-manipulation rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Sơ đồ phòng
            </Link>
            {canEdit ? (
              <Link
                href={`/properties/${encodeURIComponent(propertyId)}/meters/record`}
                className="min-h-[44px] touch-manipulation rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Ghi điện nước tòa
              </Link>
            ) : null}
            <Link
              href={`/properties/${encodeURIComponent(propertyId)}/meters/history`}
              className="min-h-[44px] touch-manipulation rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100"
            >
              Lịch sử điện nước
            </Link>
          </div>

          {(() => {
            const coords = getMapCoords(data.lat, data.lng);
            if (!coords) return null;
            return (
              <section aria-label="Bản đồ vị trí">
                <h2 className="text-sm font-semibold text-slate-900">
                  Vị trí trên bản đồ
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Google Maps (demo) — tọa độ tòa nhà
                </p>
                <div className="mt-3">
                  <PropertyMapEmbed
                    lat={coords.lat}
                    lng={coords.lng}
                    title={`Bản đồ — ${data.name}`}
                  />
                </div>
              </section>
            );
          })()}

          <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
            <h2 className="text-sm font-semibold text-slate-900">
              So sánh chỉ số (tổng các phòng / tòa)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Tổng các phòng = tổng chỉ số mới nhất từng phòng (điện và nước). Chỉ
              số tòa do bạn ghi ở «Ghi điện nước tòa».
            </p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white bg-white p-4 shadow-sm">
                <dt className="text-xs text-slate-500">Điện</dt>
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  {data.meterSummary?.sumRoomsElectricity?.toLocaleString("vi-VN") ?? "—"}{" "}
                  <span className="text-sm font-normal text-slate-500">/ </span>
                  {data.mainElectricityReading != null
                    ? Number(data.mainElectricityReading).toLocaleString("vi-VN")
                    : "—"}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500">
                  Tổng phòng / công tơ tòa
                </p>
              </div>
              <div className="rounded-xl border border-white bg-white p-4 shadow-sm">
                <dt className="text-xs text-slate-500">Nước</dt>
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  {data.meterSummary?.sumRoomsWater?.toLocaleString("vi-VN") ?? "—"}{" "}
                  <span className="text-sm font-normal text-slate-500">/ </span>
                  {data.mainWaterReading != null
                    ? Number(data.mainWaterReading).toLocaleString("vi-VN")
                    : "—"}
                </dd>
                <p className="mt-1 text-[11px] text-slate-500">
                  Tổng phòng / công tơ tòa
                </p>
              </div>
            </dl>
            {data.mainMeterReadingAt ? (
              <p className="mt-3 text-xs text-slate-500">
                Ghi chỉ số tòa lúc:{" "}
                {new Date(data.mainMeterReadingAt).toLocaleString("vi-VN")}
              </p>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
