"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { api, getUser } from "@/lib/api";
import {
  buildPropertyMeterReadingTableRows,
  meterCellText,
} from "@/lib/meter-reading-table";
import { viMeterType } from "@/lib/ui-vi";

type Row = {
  id: string;
  roomId: string;
  roomNumber: string;
  type: string;
  oldReading: number;
  newReading: number;
  usage: number;
  readingDate: string;
  photoUrl?: string | null;
};

export default function PropertyMeterHistoryPage() {
  const params = useParams();
  const propertyId =
    typeof params.propertyId === "string"
      ? params.propertyId
      : params.propertyId?.[0] ?? "";

  const me = getUser<{ permissions?: string[] }>();
  const canView = Boolean(me?.permissions?.includes("VIEW_ROOMS"));

  const detailHref = `/properties/${encodeURIComponent(propertyId)}`;
  const roomsHref = `/rooms?propertyId=${encodeURIComponent(propertyId)}`;

  const [rows, setRows] = useState<Row[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!propertyId) return;
    setLoading(true);
    setErr(null);
    api<Row[]>(
      `/meter-readings/property/${encodeURIComponent(propertyId)}`,
    )
      .then(setRows)
      .catch((e: Error) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [propertyId]);

  useEffect(() => {
    load();
  }, [load]);

  const tableRows = useMemo(
    () => buildPropertyMeterReadingTableRows(rows),
    [rows],
  );

  if (!canView) {
    return (
      <div className="p-4">
        <p className="text-sm text-rose-600">Không có quyền xem.</p>
        <Link href={detailHref} className="text-indigo-600 hover:underline">
          ← Chi tiết tòa
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <div className="flex flex-wrap gap-2">
        <Link
          href={roomsHref}
          className="min-h-[44px] touch-manipulation text-sm font-medium text-indigo-600 hover:underline"
        >
          ← Sơ đồ phòng
        </Link>
        <span className="text-slate-300">·</span>
        <Link
          href={detailHref}
          className="min-h-[44px] touch-manipulation text-sm font-medium text-indigo-600 hover:underline"
        >
          Chi tiết tòa hiện tại
        </Link>
      </div>

      <header>
        <h1 className="text-xl font-semibold text-slate-900">
          Lịch sử chỉ số phòng (toàn tòa)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Gộp tất cả lần ghi điện/nước của từng phòng. Chỉnh sửa chỉ số điện
          (lần mới nhất) thực hiện trong chi tiết từng phòng.
        </p>
      </header>

      {err && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{err}</p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Đang tải…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-500">Chưa có dữ liệu.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
                <th className="whitespace-nowrap px-3 py-2.5">Phòng</th>
                <th className="whitespace-nowrap px-3 py-2.5">
                  Thời gian ghi
                </th>
                <th className="min-w-[120px] px-3 py-2.5">
                  {viMeterType("ELECTRICITY")}
                </th>
                <th className="min-w-[120px] px-3 py-2.5">
                  {viMeterType("WATER")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {tableRows.map((row, i) => {
                const e = row.electricity;
                const w = row.water;
                const hasPhoto = Boolean(e?.photoUrl || w?.photoUrl);
                return (
                  <Fragment key={`${row.roomId}-${row.sortTs}-${i}`}>
                    <tr>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs sm:text-sm">
                        <span className="font-medium text-slate-900">
                          {row.roomNumber}
                        </span>
                        <Link
                          href={`/rooms/${encodeURIComponent(row.roomId)}/meters/history?propertyId=${encodeURIComponent(propertyId)}`}
                          className="ml-2 text-xs font-medium text-indigo-600 hover:underline"
                        >
                          Mở phòng
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-800 sm:text-sm">
                        {row.timeLabel}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs tabular-nums sm:text-sm">
                        {meterCellText(e)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs tabular-nums sm:text-sm">
                        {meterCellText(w)}
                      </td>
                    </tr>
                    {hasPhoto ? (
                      <tr className="bg-slate-50/80">
                        <td colSpan={4} className="px-3 py-2">
                          <div className="flex flex-wrap gap-3">
                            {e?.photoUrl ? (
                              <div className="max-h-36 max-w-[min(100%,240px)] overflow-hidden rounded-lg bg-slate-100">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={e.photoUrl}
                                  alt="Ảnh công tơ điện"
                                  className="max-h-36 w-full object-contain"
                                />
                              </div>
                            ) : null}
                            {w?.photoUrl ? (
                              <div className="max-h-36 max-w-[min(100%,240px)] overflow-hidden rounded-lg bg-slate-100">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={w.photoUrl}
                                  alt="Ảnh công tơ nước"
                                  className="max-h-36 w-full object-contain"
                                />
                              </div>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
