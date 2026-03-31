"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { api, getUser } from "@/lib/api";
import { fromDatetimeLocalValue, toDatetimeLocalValue } from "@/lib/datetime-local";
import { fileToDataUrl } from "@/lib/file-to-data-url";

type MeterRow = {
  id: string;
  type: string;
  oldReading: number;
  newReading: number;
  usage: number;
  readingDate: string;
};

function RecordInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const roomId =
    typeof params.roomId === "string"
      ? params.roomId
      : params.roomId?.[0] ?? "";
  const propertyId = searchParams.get("propertyId") ?? "";

  const me = getUser<{ permissions?: string[] }>();
  const canEdit = Boolean(me?.permissions?.includes("EDIT_ROOMS"));

  const backGrid = propertyId
    ? `/rooms?propertyId=${encodeURIComponent(propertyId)}`
    : "/rooms";
  const detailHref = `/rooms/${encodeURIComponent(roomId)}${propertyId ? `?propertyId=${encodeURIComponent(propertyId)}` : ""}`;

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("Phòng");
  const [oldE, setOldE] = useState(0);
  const [oldW, setOldW] = useState(0);
  const [newE, setNewE] = useState("");
  const [newW, setNewW] = useState("");
  const [readingAt, setReadingAt] = useState(() => toDatetimeLocalValue());
  const [fileE, setFileE] = useState<File | null>(null);
  const [fileW, setFileW] = useState<File | null>(null);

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
      const rows = await api<MeterRow[]>(
        `/meter-readings/room/${encodeURIComponent(roomId)}`,
      );
      const latestE = rows.find((r) => r.type === "ELECTRICITY");
      const latestW = rows.find((r) => r.type === "WATER");
      setOldE(latestE?.newReading ?? 0);
      setOldW(latestW?.newReading ?? 0);
      setNewE("");
      setNewW("");
      setReadingAt(toDatetimeLocalValue());
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tải được");
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!roomId || !canEdit) return;
    const ne = Number(newE);
    const nw = Number(newW);
    if (Number.isNaN(ne) || Number.isNaN(nw)) {
      setErr("Nhập chỉ số điện và nước (số)");
      return;
    }
    if (ne < oldE || nw < oldW) {
      setErr("Chỉ số mới phải lớn hơn hoặc bằng chỉ số hiện tại");
      return;
    }
    let iso: string;
    try {
      iso = fromDatetimeLocalValue(readingAt);
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Ngày giờ không hợp lệ");
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      let photoE: string | undefined;
      let photoW: string | undefined;
      if (fileE) photoE = await fileToDataUrl(fileE);
      if (fileW) photoW = await fileToDataUrl(fileW);
      await api("/meter-readings", {
        method: "POST",
        body: JSON.stringify({
          roomId,
          type: "ELECTRICITY",
          oldReading: oldE,
          newReading: ne,
          readingDate: iso,
          ...(photoE ? { photoUrl: photoE } : {}),
        }),
      });
      await api("/meter-readings", {
        method: "POST",
        body: JSON.stringify({
          roomId,
          type: "WATER",
          oldReading: oldW,
          newReading: nw,
          readingDate: iso,
          ...(photoW ? { photoUrl: photoW } : {}),
        }),
      });
      setFileE(null);
      setFileW(null);
      await load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không lưu được");
    } finally {
      setSaving(false);
    }
  }

  if (!canEdit) {
    return (
      <div className="mx-auto max-w-lg space-y-4 p-4">
        <p className="text-sm text-rose-600">Bạn không có quyền ghi chỉ số.</p>
        <Link href={detailHref} className="text-indigo-600 hover:underline">
          ← Chi tiết phòng
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 pb-12">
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
        <h1 className="text-xl font-semibold text-slate-900">Ghi điện nước</h1>
        <p className="mt-1 text-sm text-slate-600">{title}</p>
      </header>

      {err && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{err}</p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Đang tải…</p>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <div>
            <label className="text-xs font-medium text-slate-600">
              Ngày giờ ghi (giờ máy bạn)
            </label>
            <input
              type="datetime-local"
              required
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              value={readingAt}
              onChange={(e) => setReadingAt(e.target.value)}
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">Điện</p>
            <p className="mt-1 text-xs text-slate-500">
              Chỉ số hiện tại (cũ): <strong>{oldE}</strong>
            </p>
            <label className="mt-2 block text-xs font-medium text-slate-600">
              Chỉ số điện mới
            </label>
            <input
              required
              type="number"
              step="0.0001"
              min={oldE}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={newE}
              onChange={(e) => setNewE(e.target.value)}
              placeholder={String(oldE)}
            />
            <label className="mt-3 block text-xs font-medium text-slate-600">
              Ảnh chụp công tơ (tuỳ chọn)
            </label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="mt-1 w-full text-xs"
              onChange={(e) => setFileE(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">Nước</p>
            <p className="mt-1 text-xs text-slate-500">
              Chỉ số hiện tại (cũ): <strong>{oldW}</strong>
            </p>
            <label className="mt-2 block text-xs font-medium text-slate-600">
              Chỉ số nước mới
            </label>
            <input
              required
              type="number"
              step="0.0001"
              min={oldW}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={newW}
              onChange={(e) => setNewW(e.target.value)}
              placeholder={String(oldW)}
            />
            <label className="mt-3 block text-xs font-medium text-slate-600">
              Ảnh chụp công tơ (tuỳ chọn)
            </label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="mt-1 w-full text-xs"
              onChange={(e) => setFileW(e.target.files?.[0] ?? null)}
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] touch-manipulation rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Đang lưu…" : "Lưu chỉ số điện & nước"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function RoomMeterRecordPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Đang tải…</p>}>
      <RecordInner />
    </Suspense>
  );
}
