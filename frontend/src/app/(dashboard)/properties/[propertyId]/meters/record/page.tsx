"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, getUser } from "@/lib/api";
import { fromDatetimeLocalValue, toDatetimeLocalValue } from "@/lib/datetime-local";
import { fileToDataUrl } from "@/lib/file-to-data-url";

type PropertyDetail = {
  id: string;
  name: string;
  mainElectricityReading?: number | null;
  mainWaterReading?: number | null;
};

export default function PropertyMeterRecordPage() {
  const params = useParams();
  const propertyId =
    typeof params.propertyId === "string"
      ? params.propertyId
      : params.propertyId?.[0] ?? "";

  const me = getUser<{ permissions?: string[] }>();
  const canEdit = Boolean(me?.permissions?.includes("EDIT_ROOMS"));

  const detailHref = `/properties/${encodeURIComponent(propertyId)}`;
  const roomsHref = `/rooms?propertyId=${encodeURIComponent(propertyId)}`;

  const [name, setName] = useState("");
  const [mainE, setMainE] = useState("");
  const [mainW, setMainW] = useState("");
  const [readingAt, setReadingAt] = useState(() => toDatetimeLocalValue());
  const [fileE, setFileE] = useState<File | null>(null);
  const [fileW, setFileW] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!propertyId) return;
    setLoading(true);
    setErr(null);
    api<PropertyDetail>(`/properties/${encodeURIComponent(propertyId)}`)
      .then((p) => {
        setName(p.name);
        setMainE(
          p.mainElectricityReading != null
            ? String(p.mainElectricityReading)
            : "",
        );
        setMainW(
          p.mainWaterReading != null ? String(p.mainWaterReading) : "",
        );
        setReadingAt(toDatetimeLocalValue());
      })
      .catch((e: Error) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [propertyId]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !propertyId) return;
    const eNum = Number(mainE);
    const wNum = Number(mainW);
    if (Number.isNaN(eNum) || Number.isNaN(wNum)) {
      setErr("Nhập chỉ số điện và nước tổng tòa (số)");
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
      let photoEu: string | undefined;
      let photoWu: string | undefined;
      if (fileE) photoEu = await fileToDataUrl(fileE);
      if (fileW) photoWu = await fileToDataUrl(fileW);
      await api(`/properties/${encodeURIComponent(propertyId)}`, {
        method: "PATCH",
        body: JSON.stringify({
          mainElectricityReading: eNum,
          mainWaterReading: wNum,
          mainMeterReadingAt: iso,
          ...(photoEu ? { mainElectricityPhotoUrl: photoEu } : {}),
          ...(photoWu ? { mainWaterPhotoUrl: photoWu } : {}),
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
      <div className="mx-auto max-w-lg p-4">
        <p className="text-sm text-rose-600">Không có quyền ghi.</p>
        <Link href={detailHref} className="text-indigo-600 hover:underline">
          ← Chi tiết tòa
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 pb-12">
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
          Ghi chỉ số tổng tòa
        </h1>
        <p className="mt-1 text-sm text-slate-600">{name || "…"}</p>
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
              Ngày giờ ghi
            </label>
            <input
              type="datetime-local"
              required
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              value={readingAt}
              onChange={(e) => setReadingAt(e.target.value)}
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">
              Công tơ điện tổng tòa
            </p>
            <input
              required
              type="number"
              step="0.0001"
              min={0}
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={mainE}
              onChange={(e) => setMainE(e.target.value)}
            />
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="mt-2 w-full text-xs"
              onChange={(e) => setFileE(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">
              Công tơ nước tổng tòa
            </p>
            <input
              required
              type="number"
              step="0.0001"
              min={0}
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={mainW}
              onChange={(e) => setMainW(e.target.value)}
            />
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="mt-2 w-full text-xs"
              onChange={(e) => setFileW(e.target.files?.[0] ?? null)}
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] touch-manipulation rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Đang lưu…" : "Lưu chỉ số tòa"}
          </button>
        </form>
      )}
    </div>
  );
}
