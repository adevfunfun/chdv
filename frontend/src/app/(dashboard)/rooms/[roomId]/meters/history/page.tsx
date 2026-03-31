"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Fragment, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { api, getUser } from "@/lib/api";
import {
  buildMeterReadingTableRows,
  meterCellText,
} from "@/lib/meter-reading-table";
import { viMeterType } from "@/lib/ui-vi";

type MeterRow = {
  id: string;
  type: string;
  oldReading: number;
  newReading: number;
  usage: number;
  readingDate: string;
  photoUrl?: string | null;
};

function HistoryInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const roomId =
    typeof params.roomId === "string"
      ? params.roomId
      : params.roomId?.[0] ?? "";
  const propertyId = searchParams.get("propertyId") ?? "";

  const me = getUser<{ permissions?: string[] }>();
  const canEdit = Boolean(me?.permissions?.includes("EDIT_ROOMS"));
  const canView = Boolean(me?.permissions?.includes("VIEW_ROOMS"));

  const backGrid = propertyId
    ? `/rooms?propertyId=${encodeURIComponent(propertyId)}`
    : "/rooms";
  const detailHref = `/rooms/${encodeURIComponent(roomId)}${propertyId ? `?propertyId=${encodeURIComponent(propertyId)}` : ""}`;

  const [rows, setRows] = useState<MeterRow[]>([]);
  const [title, setTitle] = useState("Phòng");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [editElectric, setEditElectric] = useState("");
  const [editWater, setEditWater] = useState("");
  const [editingLatest, setEditingLatest] = useState(false);
  const [patching, setPatching] = useState(false);

  const load = useCallback(async () => {
    if (!roomId) return;
    setLoading(true);
    setErr(null);
    try {
      const detail = await api<{
        roomNumber: string;
        property: { name: string };
      }>(`/rooms/${roomId}/detail`);
      setTitle(`${detail.property.name} · Phòng ${detail.roomNumber}`);
      const list = await api<MeterRow[]>(
        `/meter-readings/room/${encodeURIComponent(roomId)}`,
      );
      setRows(list);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tải được");
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    void load();
  }, [load]);

  const latestElectric = useMemo(() => {
    const electrics = rows.filter((r) => r.type === "ELECTRICITY");
    if (electrics.length === 0) return undefined;
    return electrics.reduce((a, b) =>
      new Date(a.readingDate) >= new Date(b.readingDate) ? a : b,
    );
  }, [rows]);

  const latestWater = useMemo(() => {
    const waters = rows.filter((r) => r.type === "WATER");
    if (waters.length === 0) return undefined;
    return waters.reduce((a, b) =>
      new Date(a.readingDate) >= new Date(b.readingDate) ? a : b,
    );
  }, [rows]);

  const tableRows = useMemo(
    () => buildMeterReadingTableRows(rows),
    [rows],
  );

  const firstRowHasEditableLatest = useMemo(() => {
    const r0 = tableRows[0];
    if (!r0) return false;
    return (
      (latestElectric != null &&
        r0.electricity?.id === latestElectric.id) ||
      (latestWater != null && r0.water?.id === latestWater.id)
    );
  }, [tableRows, latestElectric, latestWater]);

  function startEditLatest() {
    const r0 = tableRows[0];
    if (!r0 || !canEdit) return;
    setErr(null);
    if (
      latestElectric &&
      r0.electricity?.id === latestElectric.id
    ) {
      setEditElectric(String(latestElectric.newReading));
    } else {
      setEditElectric("");
    }
    if (latestWater && r0.water?.id === latestWater.id) {
      setEditWater(String(latestWater.newReading));
    } else {
      setEditWater("");
    }
    setEditingLatest(true);
  }

  async function saveLatestReadings() {
    const r0 = tableRows[0];
    if (!r0 || !canEdit) return;

    const patchElectric =
      latestElectric && r0.electricity?.id === latestElectric.id;
    const patchWater = latestWater && r0.water?.id === latestWater.id;

    if (!patchElectric && !patchWater) return;

    if (patchElectric) {
      const v = Number(editElectric);
      if (Number.isNaN(v) || v < latestElectric!.oldReading) {
        setErr(
          `Chỉ số điện mới phải ≥ chỉ số cũ (${latestElectric!.oldReading})`,
        );
        return;
      }
    }
    if (patchWater) {
      const v = Number(editWater);
      if (Number.isNaN(v) || v < latestWater!.oldReading) {
        setErr(
          `Chỉ số nước mới phải ≥ chỉ số cũ (${latestWater!.oldReading})`,
        );
        return;
      }
    }

    setPatching(true);
    setErr(null);
    try {
      const calls: Promise<unknown>[] = [];
      if (patchElectric) {
        calls.push(
          api(`/meter-readings/${latestElectric!.id}`, {
            method: "PATCH",
            body: JSON.stringify({
              newReading: Number(editElectric),
            }),
          }),
        );
      }
      if (patchWater) {
        calls.push(
          api(`/meter-readings/${latestWater!.id}`, {
            method: "PATCH",
            body: JSON.stringify({
              newReading: Number(editWater),
            }),
          }),
        );
      }
      await Promise.all(calls);
      setEditingLatest(false);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không cập nhật được");
    } finally {
      setPatching(false);
    }
  }

  if (!canView) {
    return (
      <div className="mx-auto max-w-lg p-4">
        <p className="text-sm text-rose-600">Không có quyền xem.</p>
        <Link href="/rooms" className="text-indigo-600 hover:underline">
          ← Sơ đồ phòng
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-12">
      <div className="flex flex-wrap gap-2">
        <Link
          href={backGrid}
          className="min-h-[44px] touch-manipulation text-sm font-medium text-indigo-600 hover:underline"
        >
          ← Sơ đồ phòng
        </Link>
        <span className="text-slate-300">·</span>
        <Link
          href={detailHref}
          className="min-h-[44px] touch-manipulation text-sm font-medium text-indigo-600 hover:underline"
        >
          Chi tiết phòng hiện tại
        </Link>
      </div>

      <header>
        <h1 className="text-xl font-semibold text-slate-900">
          Lịch sử điện nước
        </h1>
        <p className="mt-1 text-sm text-slate-600">{title}</p>
      </header>

      {err && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{err}</p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Đang tải…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-500">Chưa có lần ghi nào.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
                <th className="whitespace-nowrap px-3 py-2.5">
                  Thời gian ghi
                </th>
                <th className="min-w-[140px] px-3 py-2.5">
                  {viMeterType("ELECTRICITY")}
                </th>
                <th className="min-w-[140px] px-3 py-2.5">
                  {viMeterType("WATER")}
                </th>
                <th className="w-24 whitespace-nowrap px-3 py-2.5 text-right sm:w-28">
                  {/* thao tác */}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {tableRows.map((row, i) => {
                const e = row.electricity;
                const w = row.water;
                const r0 = tableRows[0];
                const showSuaButton =
                  i === 0 &&
                  canEdit &&
                  !editingLatest &&
                  firstRowHasEditableLatest;
                const showEditPanel =
                  i === 0 && editingLatest && canEdit && firstRowHasEditableLatest;
                const hasPhoto = Boolean(e?.photoUrl || w?.photoUrl);
                return (
                  <Fragment key={`${row.sortTs}-${i}`}>
                    <tr>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-800 sm:text-sm">
                        {row.timeLabel}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs tabular-nums sm:text-sm">
                        {meterCellText(e)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs tabular-nums sm:text-sm">
                        {meterCellText(w)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right align-middle">
                        {showSuaButton ? (
                          <button
                            type="button"
                            onClick={startEditLatest}
                            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50 sm:text-sm"
                          >
                            Sửa
                          </button>
                        ) : null}
                      </td>
                    </tr>
                    {showEditPanel && r0 ? (
                      <tr className="bg-amber-50/60">
                        <td colSpan={4} className="px-3 py-3">
                          <p className="text-xs font-medium text-amber-900">
                            Sửa chỉ số (chỉ bản ghi mới nhất từng loại trên dòng
                            này). Chỉ số mới không được nhỏ hơn chỉ số cũ.
                          </p>
                          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                            {latestElectric &&
                            r0.electricity?.id === latestElectric.id ? (
                              <div className="min-w-[160px] flex-1">
                                <label className="text-xs text-slate-600">
                                  {viMeterType("ELECTRICITY")} — chỉ số mới (từ{" "}
                                  {latestElectric.oldReading})
                                </label>
                                <input
                                  type="number"
                                  step="0.0001"
                                  min={latestElectric.oldReading}
                                  className="mt-1 w-full max-w-[220px] rounded-lg border border-slate-200 px-3 py-2 text-sm"
                                  value={editElectric}
                                  onChange={(ev) =>
                                    setEditElectric(ev.target.value)
                                  }
                                />
                              </div>
                            ) : null}
                            {latestWater &&
                            r0.water?.id === latestWater.id ? (
                              <div className="min-w-[160px] flex-1">
                                <label className="text-xs text-slate-600">
                                  {viMeterType("WATER")} — chỉ số mới (từ{" "}
                                  {latestWater.oldReading})
                                </label>
                                <input
                                  type="number"
                                  step="0.0001"
                                  min={latestWater.oldReading}
                                  className="mt-1 w-full max-w-[220px] rounded-lg border border-slate-200 px-3 py-2 text-sm"
                                  value={editWater}
                                  onChange={(ev) =>
                                    setEditWater(ev.target.value)
                                  }
                                />
                              </div>
                            ) : null}
                            <div className="flex flex-wrap gap-2 pt-1">
                              <button
                                type="button"
                                disabled={patching}
                                onClick={() => void saveLatestReadings()}
                                className="min-h-[44px] touch-manipulation rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                              >
                                {patching ? "Đang lưu…" : "Lưu"}
                              </button>
                              <button
                                type="button"
                                disabled={patching}
                                onClick={() => {
                                  setEditingLatest(false);
                                  setErr(null);
                                }}
                                className="min-h-[44px] touch-manipulation rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                              >
                                Hủy
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                    {hasPhoto ? (
                      <tr className="bg-slate-50/80">
                        <td colSpan={4} className="px-3 py-2">
                          <div className="flex flex-wrap gap-3">
                            {e?.photoUrl ? (
                              <div className="max-h-40 max-w-[min(100%,280px)] overflow-hidden rounded-lg bg-slate-100">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={e.photoUrl}
                                  alt="Ảnh công tơ điện"
                                  className="max-h-40 w-full object-contain"
                                />
                              </div>
                            ) : null}
                            {w?.photoUrl ? (
                              <div className="max-h-40 max-w-[min(100%,280px)] overflow-hidden rounded-lg bg-slate-100">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={w.photoUrl}
                                  alt="Ảnh công tơ nước"
                                  className="max-h-40 w-full object-contain"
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

export default function RoomMeterHistoryPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Đang tải…</p>}>
      <HistoryInner />
    </Suspense>
  );
}
