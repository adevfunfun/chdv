"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, getUser } from "@/lib/api";
import { PHUONG_XA_LIST } from "@/lib/phuongxa-wards";
import { urlsFromMultiline, urlsToMultiline } from "@/lib/media-urls";

type Property = {
  id: string;
  name: string;
  address: string;
  numberOfFloors: number;
  ward?: string;
  lat?: number | null;
  lng?: number | null;
  _count: { rooms: number };
  vacantRooms?: number;
  /** Căn có HĐ active, không còn khoản phải thu (nợ + hóa đơn UNPAID còn dư) */
  roomsRentClear?: number;
  /** Căn có HĐ active, còn phải thu */
  roomsRentDue?: number;
  /** Tổng người đang ở (theo HĐ active: khách + người ở cùng) */
  buildingOccupantCount?: number;
  /** Ảnh hiển thị thẻ (đã resolve) */
  coverImageUrl: string;
  /** Ảnh bìa do người nhập; null = tự động lấy từ ảnh phòng */
  coverImageStored?: string | null;
  description?: string;
  galleryImageUrls?: string[];
  videoUrls?: string[];
  /** Ngày thu tiền trong tháng (1–28); chưa cấu hình thì không nhắc ghi công tơ */
  rentCollectionDay?: number | null;
  rentCycle?: {
    needsMainMeter: boolean;
    inMeterReminderWindow: boolean;
    showGenerateMonthlyBilling: boolean;
    billingYear: number;
    billingMonth: number;
  };
};

function vacantLabel(vacant: number, total: number) {
  if (total <= 0) return "Chưa có phòng";
  const pct = Math.round((vacant / total) * 100);
  return `${vacant}/${total} trống (${pct}%)`;
}

function emptyForm() {
  return {
    name: "",
    address: "",
    ward: "",
    lat: "",
    lng: "",
    numberOfFloors: "1",
    description: "",
    coverImageUrl: "",
    galleryText: "",
    videosText: "",
    rentCollectionDay: "",
  };
}

export default function PropertiesPage() {
  const [items, setItems] = useState<Property[]>([]);
  const [wardFilter, setWardFilter] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [modal, setModal] = useState<"create" | Property | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [billingBusyId, setBillingBusyId] = useState<string | null>(null);

  const me = getUser<{ permissions?: string[] }>();
  const canManagePayments = Boolean(
    me?.permissions?.includes("MANAGE_PAYMENTS"),
  );

  const filteredItems = useMemo(() => {
    if (!wardFilter) return items;
    return items.filter((p) => (p.ward ?? "") === wardFilter);
  }, [items, wardFilter]);

  /** Chỉ các phường/xã đang có ít nhất một tòa (theo trường ward). */
  const wardsFromProperties = useMemo(() => {
    const set = new Set<string>();
    for (const p of items) {
      const w = (p.ward ?? "").trim();
      if (w) set.add(w);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "vi"));
  }, [items]);

  useEffect(() => {
    if (wardFilter && !wardsFromProperties.includes(wardFilter)) {
      setWardFilter("");
    }
  }, [wardFilter, wardsFromProperties]);

  const load = useCallback(() => {
    setErr(null);
    api<Property[]>("/properties")
      .then(setItems)
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function generateMonthlyBilling(p: Property) {
    if (!canManagePayments || !p.rentCycle?.showGenerateMonthlyBilling) return;
    setBillingBusyId(p.id);
    setErr(null);
    try {
      await api(
        `/billing/property/${encodeURIComponent(p.id)}/generate-monthly?year=${p.rentCycle.billingYear}&month=${p.rentCycle.billingMonth}`,
        { method: "POST" },
      );
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tạo được hóa đơn");
    } finally {
      setBillingBusyId(null);
    }
  }

  function openCreate() {
    setForm(emptyForm());
    setModal("create");
  }

  function openEdit(p: Property) {
    setForm({
      name: p.name,
      address: p.address,
      ward: p.ward ?? "",
      lat:
        p.lat != null && Number.isFinite(Number(p.lat))
          ? String(p.lat)
          : "",
      lng:
        p.lng != null && Number.isFinite(Number(p.lng))
          ? String(p.lng)
          : "",
      numberOfFloors: String(p.numberOfFloors),
      description: p.description ?? "",
      coverImageUrl: p.coverImageStored ?? "",
      galleryText: urlsToMultiline(p.galleryImageUrls),
      videosText: urlsToMultiline(p.videoUrls),
      rentCollectionDay:
        p.rentCollectionDay != null && p.rentCollectionDay >= 1
          ? String(p.rentCollectionDay)
          : "",
    });
    setModal(p);
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const coverTrim = form.coverImageUrl.trim();
      const latTrim = form.lat.trim();
      const lngTrim = form.lng.trim();
      const latNum = latTrim === "" ? undefined : Number(latTrim);
      const lngNum = lngTrim === "" ? undefined : Number(lngTrim);
      const payload = {
        name: form.name.trim(),
        address: form.address.trim(),
        ward: form.ward.trim() || undefined,
        lat:
          latNum !== undefined && Number.isFinite(latNum) ? latNum : undefined,
        lng:
          lngNum !== undefined && Number.isFinite(lngNum) ? lngNum : undefined,
        numberOfFloors: Math.max(1, parseInt(form.numberOfFloors, 10) || 1),
        description: form.description.trim() || undefined,
        coverImageUrl: coverTrim || undefined,
        galleryImageUrls: urlsFromMultiline(form.galleryText),
        videoUrls: urlsFromMultiline(form.videosText),
      };
      if (form.rentCollectionDay.trim() === "") {
        if (modal !== "create") {
          (payload as { rentCollectionDay?: number | null }).rentCollectionDay =
            null;
        }
      } else {
        const d = parseInt(form.rentCollectionDay, 10);
        if (Number.isFinite(d) && d >= 1 && d <= 28) {
          (payload as { rentCollectionDay?: number }).rentCollectionDay = d;
        }
      }
      if (modal === "create") {
        await api("/properties", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } else if (modal && typeof modal === "object" && "id" in modal) {
        await api(`/properties/${modal.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      }
      setModal(null);
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Lỗi lưu");
    } finally {
      setSaving(false);
    }
  }

  async function removeProperty(p: Property) {
    if (
      !confirm(
        `Xóa tòa «${p.name}»? Toàn bộ phòng thuộc tòa sẽ bị xóa (nếu không còn hợp đồng).`,
      )
    ) {
      return;
    }
    setErr(null);
    try {
      await api(`/properties/${p.id}`, { method: "DELETE" });
      load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không xóa được");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">
            Tòa nhà
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Danh mục tòa — thêm / sửa / xóa · bấm thẻ để mở sơ đồ phòng
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Thêm tòa nhà
        </button>
      </div>

      {err && <p className="text-sm text-rose-600">{err}</p>}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-[200px] max-w-md flex-1">
          <label
            htmlFor="properties-ward-filter"
            className="text-xs font-medium text-slate-600"
          >
            Lọc theo phường / xã
          </label>
          <select
            id="properties-ward-filter"
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
          >
            <option value="">Tất cả</option>
            {wardsFromProperties.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>
        {wardFilter ? (
          <p className="text-xs text-slate-500">
            {filteredItems.length} / {items.length} tòa
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {filteredItems.map((p) => {
          const total = p._count.rooms;
          const href = `/rooms?propertyId=${encodeURIComponent(p.id)}`;
          return (
            <div
              key={p.id}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="absolute right-1.5 top-1.5 z-10 flex gap-0.5">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 shadow ring-1 ring-slate-200/80 hover:bg-white"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => void removeProperty(p)}
                  className="rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 shadow ring-1 ring-slate-200/80 hover:bg-white"
                >
                  Xóa
                </button>
              </div>
              <Link href={href} className="flex min-h-0 flex-1 flex-col">
                <div className="relative h-28 w-full shrink-0 bg-slate-100 sm:h-32">
                  {p.coverImageUrl ? (
                    <Image
                      src={p.coverImageUrl}
                      alt={p.name}
                      fill
                      className="object-cover transition duration-300 group-hover:scale-[1.03]"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[11px] text-slate-400">
                      Chưa có ảnh
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 group-hover:text-indigo-700">
                    {p.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                    {p.address}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500">
                    <span>{p.numberOfFloors} tầng</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-medium text-emerald-700">
                      {p.vacantRooms !== undefined
                        ? vacantLabel(p.vacantRooms, total)
                        : `${total} phòng`}
                    </span>
                  </div>
                  {p.roomsRentClear !== undefined &&
                  p.roomsRentDue !== undefined ? (
                    <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px]">
                      <span className="font-medium text-emerald-700">
                        Đã thu đủ: {p.roomsRentClear} căn
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-medium text-amber-700">
                        Chưa thu: {p.roomsRentDue} căn
                      </span>
                    </div>
                  ) : null}
                  {p.buildingOccupantCount !== undefined ? (
                    <div className="mt-1 text-[10px] font-medium text-slate-600">
                      Đang có {p.buildingOccupantCount} người ở trong tòa
                    </div>
                  ) : null}
                  <div className="mt-auto flex flex-wrap items-center gap-x-2 pt-2 text-[10px] font-medium">
                    <span className="text-sky-600 group-hover:underline">
                      Sơ đồ phòng →
                    </span>
                  </div>
                </div>
              </Link>
              {p.rentCycle?.needsMainMeter &&
              p.rentCycle.inMeterReminderWindow ? (
                <div className="border-t border-transparent px-3 pb-2 pt-0">
                  <div className="rounded-lg border border-amber-200 bg-amber-50/90 px-2 py-1.5 text-[10px] text-amber-900">
                    Chưa ghi chỉ số công tơ tổng tòa tháng{" "}
                    {p.rentCycle.billingMonth}/{p.rentCycle.billingYear}.{" "}
                    <Link
                      href={`/properties/${encodeURIComponent(p.id)}`}
                      className="font-semibold text-amber-950 underline"
                    >
                      Mở chi tiết tòa
                    </Link>
                  </div>
                </div>
              ) : null}
              <div className="border-t border-slate-100 px-3 py-2 space-y-2">
                {canManagePayments &&
                p.rentCycle?.showGenerateMonthlyBilling ? (
                  <button
                    type="button"
                    disabled={billingBusyId === p.id}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      void generateMonthlyBilling(p);
                    }}
                    className="w-full rounded-lg bg-emerald-600 px-2 py-1.5 text-center text-[10px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {billingBusyId === p.id
                      ? "Đang tạo…"
                      : `Tạo hóa đơn tháng ${p.rentCycle.billingMonth}/${p.rentCycle.billingYear}`}
                  </button>
                ) : null}
                <Link
                  href={`/properties/${encodeURIComponent(p.id)}`}
                  onClick={(e) => e.stopPropagation()}
                  className="block text-[10px] font-semibold text-indigo-600 hover:underline"
                >
                  Chi tiết · điện nước →
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              {modal === "create" ? "Thêm tòa nhà" : "Sửa tòa nhà"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Dùng URL tuyệt đối (https://…) cho ảnh và video. Upload file thật cần
              tích hợp storage (S3, Cloudinary…) — form hiện nhập link.
            </p>
            <form className="mt-4 space-y-5" onSubmit={submitForm}>
              <fieldset className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <legend className="px-1 text-xs font-semibold uppercase text-slate-500">
                  Cơ bản
                </legend>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Tên tòa / khu
                  </label>
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Địa chỉ
                  </label>
                  <input
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    value={form.address}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, address: e.target.value }))
                    }
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Phường / xã
                    </label>
                    <select
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={form.ward}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, ward: e.target.value }))
                      }
                    >
                      <option value="">— Chưa chọn —</option>
                      {PHUONG_XA_LIST.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Số tầng
                    </label>
                    <input
                      required
                      type="number"
                      min={1}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={form.numberOfFloors}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          numberOfFloors: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Vĩ độ (lat) — Google Maps
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="10.7761"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm"
                      value={form.lat}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, lat: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Kinh độ (lng) — Google Maps
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="106.7012"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm"
                      value={form.lng}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, lng: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Ngày thu tiền phòng trong tháng (1–28)
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Trước ngày này 1 ngày (giờ VN), hệ thống nhắc các phòng đang
                    thuê chưa ghi chỉ số điện/nước trong tháng. Để trống = tắt
                    nhắc theo tòa.
                  </p>
                  <select
                    className="mt-1 w-full max-w-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    value={form.rentCollectionDay}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        rentCollectionDay: e.target.value,
                      }))
                    }
                  >
                    <option value="">Chưa đặt</option>
                    {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={String(d)}>
                        Ngày {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Giới thiệu / mô tả tòa
                  </label>
                  <textarea
                    rows={4}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    placeholder="Tiện ích chung, bảo vệ, thang máy, vị trí…"
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                  />
                </div>
              </fieldset>

              <fieldset className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <legend className="px-1 text-xs font-semibold uppercase text-slate-500">
                  Ảnh & video
                </legend>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Ảnh bìa (URL)
                  </label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    placeholder="Để trống → dùng ảnh đầu tiên của phòng trong tòa"
                    value={form.coverImageUrl}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, coverImageUrl: e.target.value }))
                    }
                  />
                  {form.coverImageUrl.trim() ? (
                    <div className="relative mt-2 aspect-[16/9] w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      <Image
                        src={form.coverImageUrl.trim()}
                        alt="Xem trước"
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="400px"
                      />
                    </div>
                  ) : null}
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Thư viện ảnh tòa
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Mỗi dòng một URL ảnh (thứ tự hiển thị từ trên xuống).
                  </p>
                  <textarea
                    rows={4}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    placeholder="https://…"
                    value={form.galleryText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, galleryText: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Video / clip giới thiệu tòa
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Link YouTube, Vimeo hoặc file .mp4 trực tiếp — mỗi dòng một
                    URL.
                  </p>
                  <textarea
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    placeholder="https://www.youtube.com/watch?v=…"
                    value={form.videosText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, videosText: e.target.value }))
                    }
                  />
                </div>
              </fieldset>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Đang lưu…" : "Lưu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
