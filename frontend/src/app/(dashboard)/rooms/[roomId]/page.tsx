"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { api, getUser } from "@/lib/api";
import { ImageGallerySlider } from "@/components/image-gallery-slider";
import {
  isLikelyDirectVideoFile,
  urlsFromMultiline,
  urlsToMultiline,
  videoIframeSrc,
} from "@/lib/media-urls";
import {
  occupantTotalForTenant,
  parseAdditionalOccupantsDetailed,
} from "@/lib/occupants";
import {
  buildMeterReadingTableRows,
  meterCellText,
} from "@/lib/meter-reading-table";
import {
  viContractStatus,
  viMeterType,
  viPaymentStatus,
  viRoomStatus,
} from "@/lib/ui-vi";

type RoomDetail = {
  id: string;
  roomNumber: string;
  floor: number;
  price: number;
  area: number;
  status: string;
  isPublic?: boolean;
  amenities: string[];
  images: { url: string }[];
  videoUrls?: string[];
  /** Hóa đơn chưa thanh toán hoặc công nợ gắn phòng (API chi tiết) */
  hasRentArrears?: boolean;
  /** Khách chính + người ở cùng (HĐ active) */
  occupantCount?: number;
  /** Danh sách tên người ở cùng (không gồm khách ký HĐ) */
  additionalOccupantNames?: string[];
  property: { id: string; name: string; address: string };
  contracts: Array<{
    id: string;
    status: string;
    startDate: string;
    endDate: string;
    deposit: number;
    tenant: {
      id: string;
      name: string;
      phone: string;
      email?: string | null;
      dateOfBirth?: string | null;
      idNumber?: string;
      additionalOccupants?: unknown;
    };
    billings: Array<{
      id: string;
      year: number;
      month: number;
      total: number;
      paymentStatus: string;
    }>;
    depositTxs: { amount: number; type: string; createdAt: string }[];
  }>;
  meterReadings: Array<{
    id?: string;
    type: string;
    oldReading: number;
    newReading: number;
    usage: number;
    readingDate: string;
    photoUrl?: string | null;
  }>;
};

type CoOccupantFormRow = {
  key: string;
  name: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  idNumber: string;
};

function newCoRowKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `co-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function emptyCoOccupantRow(): CoOccupantFormRow {
  return {
    key: newCoRowKey(),
    name: "",
    dateOfBirth: "",
    phone: "",
    email: "",
    idNumber: "",
  };
}

const ROOM_STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "RESERVED",
  "MAINTENANCE",
] as const;

function money(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
}

function localISODate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addYearsToIsoDate(iso: string, years: number) {
  const [y, mo, day] = iso.split("-").map(Number);
  if (!y || !mo || !day) return iso;
  const dt = new Date(y, mo - 1, day);
  dt.setFullYear(dt.getFullYear() + years);
  return localISODate(dt);
}

function formatDateVi(iso?: string | null) {
  if (!iso) return "";
  const d = String(iso).slice(0, 10);
  const [y, m, day] = d.split("-");
  if (!y || !m || !day) return d;
  return `${day}/${m}/${y}`;
}

function hasRentArrearsFromDetail(d: RoomDetail): boolean {
  if (typeof d.hasRentArrears === "boolean") {
    return d.hasRentArrears;
  }
  const ac = d.contracts?.find((c) => c.status === "ACTIVE");
  return ac?.billings?.some((b) => b.paymentStatus === "UNPAID") ?? false;
}

function RoomDetailInner() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomId =
    typeof params.roomId === "string"
      ? params.roomId
      : params.roomId?.[0] ?? "";
  const propertyIdParam = searchParams.get("propertyId") ?? "";

  const me = getUser<{ permissions?: string[] }>();
  const canEdit = Boolean(me?.permissions?.includes("EDIT_ROOMS"));
  const canView = Boolean(me?.permissions?.includes("VIEW_ROOMS"));
  const canOpenCollect = Boolean(
    me?.permissions?.includes("VIEW_FINANCE") ||
      me?.permissions?.includes("MANAGE_PAYMENTS"),
  );

  const [data, setData] = useState<RoomDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    roomNumber: "",
    floor: "",
    price: "",
    area: "",
    status: "AVAILABLE" as (typeof ROOM_STATUSES)[number],
    isPublic: false,
    amenitiesText: "",
    imagesText: "",
    videosText: "",
  });

  const [rentOpen, setRentOpen] = useState(false);
  const [rentSaving, setRentSaving] = useState(false);
  const [markNormalBusy, setMarkNormalBusy] = useState(false);
  const [coOccupantsOpen, setCoOccupantsOpen] = useState(false);
  const [coOccupantsSaving, setCoOccupantsSaving] = useState(false);
  const [coOccupantRows, setCoOccupantRows] = useState<CoOccupantFormRow[]>(
    [],
  );
  const [rentForm, setRentForm] = useState({
    name: "",
    phone: "",
    email: "",
    idNumber: "",
    dateOfBirth: "",
    startDate: "",
    endDate: "",
    deposit: "",
  });

  const load = useCallback(() => {
    if (!roomId) return Promise.resolve();
    setErr(null);
    return api<RoomDetail>(`/rooms/${roomId}/detail`)
      .then((d) => {
        setData(d);
        const activeContract = d.contracts?.find((c) => c.status === "ACTIVE");
        let status = d.status as (typeof ROOM_STATUSES)[number];
        if (
          activeContract &&
          (status === "AVAILABLE" || status === "RESERVED")
        ) {
          status = "OCCUPIED";
        }
        setForm({
          roomNumber: d.roomNumber,
          floor: String(d.floor),
          price: String(d.price),
          area: String(d.area),
          status,
          isPublic: Boolean(d.isPublic),
          amenitiesText: (d.amenities ?? []).join(", "),
          imagesText: urlsToMultiline((d.images ?? []).map((i) => i.url)),
          videosText: urlsToMultiline(d.videoUrls),
        });
      })
      .catch((e: Error) => {
        setErr(e.message);
        setData(null);
      });
  }, [roomId]);

  useEffect(() => {
    void load();
  }, [load]);

  const openRentModal = useCallback(() => {
    if (!data) return;
    const start = localISODate();
    setRentForm({
      name: "",
      phone: "",
      email: "",
      idNumber: "",
      dateOfBirth: "",
      startDate: start,
      endDate: addYearsToIsoDate(start, 1),
      deposit: String(Math.round(data.price)),
    });
    setRentOpen(true);
  }, [data]);

  useEffect(() => {
    if (!rentOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [rentOpen]);

  useEffect(() => {
    if (!coOccupantsOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [coOccupantsOpen]);

  const openCoOccupantsModal = useCallback(() => {
    if (!data) return;
    const ac = data.contracts?.find((c) => c.status === "ACTIVE");
    if (!ac) return;
    const parsed = parseAdditionalOccupantsDetailed(
      ac.tenant.additionalOccupants,
    );
    if (parsed.length === 0) {
      setCoOccupantRows([emptyCoOccupantRow()]);
    } else {
      setCoOccupantRows(
        parsed.map((p) => ({
          key: newCoRowKey(),
          name: p.name,
          dateOfBirth: p.dateOfBirth ?? "",
          phone: p.phone ?? "",
          email: p.email ?? "",
          idNumber: p.idNumber ?? "",
        })),
      );
    }
    setErr(null);
    setCoOccupantsOpen(true);
  }, [data]);

  const backPropertyId = propertyIdParam || data?.property.id || "";
  const backHref = backPropertyId
    ? `/rooms?propertyId=${encodeURIComponent(backPropertyId)}`
    : "/rooms";

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!roomId || !canEdit || !data) return;
    const activeContract = data.contracts?.find((c) => c.status === "ACTIVE");
    if (
      activeContract &&
      (form.status === "AVAILABLE" || form.status === "RESERVED")
    ) {
      setErr(
        "Phòng đang có hợp đồng thuê hiệu lực — không thể đặt Trống hoặc Giữ chỗ.",
      );
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      const amenities = form.amenitiesText
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      await api(`/rooms/${roomId}`, {
        method: "PATCH",
        body: JSON.stringify({
          roomNumber: form.roomNumber.trim(),
          floor: Number(form.floor) || 0,
          price: Number(form.price) || 0,
          area: Number(form.area) || 0,
          status: form.status,
          isPublic: form.isPublic,
          amenities,
          imageUrls: urlsFromMultiline(form.imagesText),
          videoUrls: urlsFromMultiline(form.videosText),
        }),
      });
      setEditOpen(false);
      await load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không lưu được");
    } finally {
      setSaving(false);
    }
  }

  async function markRoomNormalStatus() {
    if (!roomId || !data || !canEdit) return;
    if (data.contracts?.some((c) => c.status === "ACTIVE")) return;
    if (data.status !== "MAINTENANCE" && data.status !== "RESERVED") return;
    setMarkNormalBusy(true);
    setErr(null);
    try {
      await api(`/rooms/${roomId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "AVAILABLE" }),
      });
      await load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không đổi trạng thái được");
    } finally {
      setMarkNormalBusy(false);
    }
  }

  async function submitRent(e: React.FormEvent) {
    e.preventDefault();
    if (!roomId || !data || !canEdit) return;
    setRentSaving(true);
    setErr(null);
    try {
      const tenant = await api<{ id: string }>("/tenants", {
        method: "POST",
        body: JSON.stringify({
          name: rentForm.name.trim(),
          phone: rentForm.phone.trim(),
          ...(rentForm.email.trim()
            ? { email: rentForm.email.trim() }
            : {}),
          ...(rentForm.dateOfBirth
            ? { dateOfBirth: rentForm.dateOfBirth }
            : {}),
          ...(rentForm.idNumber.trim()
            ? { idNumber: rentForm.idNumber.trim() }
            : {}),
        }),
      });
      await api("/contracts", {
        method: "POST",
        body: JSON.stringify({
          tenantId: tenant.id,
          roomId,
          startDate: rentForm.startDate,
          endDate: rentForm.endDate,
          deposit: Number(rentForm.deposit) || 0,
        }),
      });
      setRentOpen(false);
      await load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không tạo được hợp đồng");
    } finally {
      setRentSaving(false);
    }
  }

  async function submitCoOccupants(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !canEdit) return;
    const ac = data.contracts?.find((c) => c.status === "ACTIVE");
    if (!ac?.tenant?.id) return;
    const payload = coOccupantRows
      .filter((r) => r.name.trim())
      .map((r) => {
        const o: Record<string, string> = { name: r.name.trim() };
        const dob = r.dateOfBirth.trim();
        if (dob) o.dateOfBirth = dob.slice(0, 10);
        const phone = r.phone.trim();
        if (phone) o.phone = phone;
        const email = r.email.trim();
        if (email) o.email = email;
        const idNumber = r.idNumber.trim();
        if (idNumber) o.idNumber = idNumber;
        return o;
      });
    setCoOccupantsSaving(true);
    setErr(null);
    try {
      await api(`/tenants/${ac.tenant.id}`, {
        method: "PATCH",
        body: JSON.stringify({ additionalOccupants: payload }),
      });
      setCoOccupantsOpen(false);
      await load();
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không lưu được");
    } finally {
      setCoOccupantsSaving(false);
    }
  }

  async function removeRoom() {
    if (!roomId || !data || !canEdit) return;
    if (
      !confirm(
        `Xóa phòng «${data.roomNumber}»? Hành động không hoàn tác (trừ khi còn hợp đồng hiệu lực — API sẽ từ chối).`,
      )
    ) {
      return;
    }
    setErr(null);
    try {
      await api(`/rooms/${roomId}`, { method: "DELETE" });
      router.replace(backHref);
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không xóa được");
    }
  }

  const active = data?.contracts?.find((c) => c.status === "ACTIVE");
  const rentInArrears = data ? hasRentArrearsFromDetail(data) : false;
  const occupantCountResolved =
    data && active
      ? (data.occupantCount ??
        occupantTotalForTenant(active.tenant.additionalOccupants))
      : 0;
  const coOccupantsDetailed =
    data && active
      ? parseAdditionalOccupantsDetailed(active.tenant.additionalOccupants)
      : [];
  const title = data
    ? `${data.property.name} · Phòng ${data.roomNumber}`
    : "Chi tiết phòng";

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12 sm:space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Link
          href={backHref}
          className="inline-flex min-h-[44px] items-center text-sm font-medium text-indigo-600 touch-manipulation hover:underline active:text-indigo-800"
        >
          ← Sơ đồ phòng
        </Link>
        {data && (canEdit || canView) ? (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
            {canEdit ? (
              <Link
                href={`/rooms/${encodeURIComponent(roomId)}/meters/record?propertyId=${encodeURIComponent(backPropertyId)}`}
                className="inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-lg bg-indigo-600 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-indigo-700 sm:py-1.5"
              >
                Ghi điện nước
              </Link>
            ) : null}
            {canView ? (
              <Link
                href={`/rooms/${encodeURIComponent(roomId)}/meters/history?propertyId=${encodeURIComponent(backPropertyId)}`}
                className="inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-center text-sm font-medium text-indigo-900 hover:bg-indigo-100 sm:py-1.5"
              >
                Lịch sử điện nước
              </Link>
            ) : null}
            {active && canOpenCollect && rentInArrears ? (
              <Link
                href={`/rooms/${encodeURIComponent(roomId)}/collect?propertyId=${encodeURIComponent(backPropertyId)}`}
                className="inline-flex min-h-[44px] touch-manipulation items-center justify-center rounded-lg bg-emerald-600 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-emerald-700 sm:py-1.5"
              >
                Thu tiền phòng
              </Link>
            ) : null}
            {canEdit ? (
              <>
                <button
                  type="button"
                  onClick={() => setEditOpen((o) => !o)}
                  className="min-h-[44px] touch-manipulation rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 active:bg-slate-100 sm:py-1.5"
                >
                  {editOpen ? "Đóng chỉnh sửa" : "Sửa phòng"}
                </button>
                <button
                  type="button"
                  onClick={() => void removeRoom()}
                  className="min-h-[44px] touch-manipulation rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 active:bg-rose-100 sm:py-1.5"
                >
                  Xóa phòng
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      {err && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{err}</p>
      )}

      {!data && !err && (
        <p className="text-sm text-slate-500">Đang tải…</p>
      )}

      {data && (
        <>
          <header>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-2">
              <h1 className="text-2xl font-semibold text-slate-900">
                {title}
              </h1>
              {active || rentInArrears ? (
                <span
                  role="status"
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                    rentInArrears
                      ? "bg-orange-100 text-orange-900 ring-orange-200"
                      : "bg-emerald-50 text-emerald-900 ring-emerald-200"
                  }`}
                >
                  {rentInArrears ? (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="h-4 w-4 shrink-0"
                        aria-hidden
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                        />
                      </svg>
                      Đang nợ tiền phòng
                    </>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="h-4 w-4 shrink-0"
                        aria-hidden
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                        />
                      </svg>
                      Không nợ tiền phòng
                    </>
                  )}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {data.property.address}
            </p>
          </header>

          <section aria-labelledby="room-gallery-heading">
            <h2
              id="room-gallery-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Hình ảnh
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Vuốt trái/phải trên điện thoại hoặc dùng nút · chọn ảnh ở dải bên dưới
            </p>
            <div className="mt-3">
              <ImageGallerySlider
                images={data.images?.length ? data.images : []}
                alt={title}
                variant="hero"
              />
            </div>
          </section>

          {(data.videoUrls?.length ?? 0) > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-slate-900">
                Video / clip
              </h2>
              <div className="mt-3 space-y-4">
                {data.videoUrls!.map((url) => {
                  const iframe = videoIframeSrc(url);
                  if (iframe) {
                    return (
                      <div
                        key={url}
                        className="aspect-video w-full overflow-hidden rounded-xl bg-black"
                      >
                        <iframe
                          title="Video phòng"
                          src={iframe}
                          className="h-full w-full"
                          allowFullScreen
                        />
                      </div>
                    );
                  }
                  if (isLikelyDirectVideoFile(url)) {
                    return (
                      <video
                        key={url}
                        controls
                        className="w-full rounded-xl"
                        src={url}
                      />
                    );
                  }
                  return (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-indigo-600 hover:underline"
                    >
                      Mở video: {url}
                    </a>
                  );
                })}
              </div>
            </section>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">Tầng</p>
              <p className="mt-1 font-semibold text-slate-900">{data.floor}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">Trạng thái</p>
              <p className="mt-1 font-semibold text-slate-900">
                {viRoomStatus(data.status)}
              </p>
              {canEdit &&
              !active &&
              (data.status === "MAINTENANCE" ||
                data.status === "RESERVED") ? (
                <button
                  type="button"
                  disabled={markNormalBusy}
                  onClick={() => void markRoomNormalStatus()}
                  className="mt-3 w-full touch-manipulation rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-60"
                >
                  {markNormalBusy ? "Đang lưu…" : "Xong"}
                </button>
              ) : null}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">Diện tích</p>
              <p className="mt-1 font-semibold text-slate-900">{data.area} m²</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">Giá niêm yết</p>
              <p className="mt-1 font-semibold text-slate-900">
                {money(data.price)}
              </p>
            </div>
          </div>

          {data.amenities?.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-slate-900">
                Tiện ích
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {data.amenities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6">
            <h2 className="text-sm font-semibold text-slate-900">
              Khách thuê & hợp đồng
            </h2>
            {active ? (
              <div className="mt-3 space-y-2 text-sm text-slate-700">
                <p>
                  <span className="text-slate-500">Họ tên: </span>
                  <Link
                    href={`/tenants/${encodeURIComponent(active.tenant.id)}`}
                    className="font-bold text-indigo-700 hover:underline"
                  >
                    {active.tenant.name}
                  </Link>
                </p>
                <p>
                  <span className="text-slate-500">Điện thoại: </span>
                  {active.tenant.phone}
                </p>
                {active.tenant.email ? (
                  <p>
                    <span className="text-slate-500">Email: </span>
                    {active.tenant.email}
                  </p>
                ) : null}
                {active.tenant.dateOfBirth ? (
                  <p>
                    <span className="text-slate-500">Ngày sinh: </span>
                    {formatDateVi(active.tenant.dateOfBirth)}
                  </p>
                ) : null}
                {active.tenant.idNumber ? (
                  <p>
                    <span className="text-slate-500">CCCD/CMND: </span>
                    {active.tenant.idNumber}
                  </p>
                ) : null}
                <p>
                  <span className="text-slate-500">Hợp đồng: </span>
                  {active.startDate?.slice(0, 10)} →{" "}
                  {active.endDate?.slice(0, 10)} (
                  {viContractStatus(active.status)})
                </p>
                <p>
                  <span className="text-slate-500">Tiền cọc: </span>
                  {money(active.deposit)}
                </p>
                <p className="border-t border-slate-200 pt-2 text-slate-800">
                  <span className="text-slate-500">Số người đang ở: </span>
                  <span className="font-semibold">{occupantCountResolved}</span>
                  <span className="text-xs text-slate-500">
                    {" "}
                    (khách ký hợp đồng + người ở cùng)
                  </span>
                </p>
                <div className="border-t border-slate-200 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Người ở cùng
                    </p>
                    {canEdit ? (
                      <button
                        type="button"
                        onClick={() => openCoOccupantsModal()}
                        className="min-h-[36px] text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        {coOccupantsDetailed.length > 0
                          ? "Sửa khai báo"
                          : "Khai báo"}
                      </button>
                    ) : null}
                  </div>
                  {coOccupantsDetailed.length > 0 ? (
                    <ul className="mt-2 space-y-2">
                      {coOccupantsDetailed.map((p, idx) => (
                        <li
                          key={`${idx}-${p.name}`}
                          className="rounded-lg border border-slate-100 bg-white px-3 py-2 text-sm text-slate-800"
                        >
                          <p className="font-semibold text-slate-900">
                            {p.name}
                          </p>
                          <div className="mt-1 space-y-0.5 text-xs text-slate-600">
                            {p.dateOfBirth ? (
                              <p>
                                <span className="text-slate-500">
                                  Ngày sinh:{" "}
                                </span>
                                {formatDateVi(p.dateOfBirth)}
                              </p>
                            ) : null}
                            {p.phone ? (
                              <p>
                                <span className="text-slate-500">
                                  Điện thoại:{" "}
                                </span>
                                {p.phone}
                              </p>
                            ) : null}
                            {p.email ? (
                              <p>
                                <span className="text-slate-500">Email: </span>
                                {p.email}
                              </p>
                            ) : null}
                            {p.idNumber ? (
                              <p>
                                <span className="text-slate-500">
                                  CCCD/CMND:{" "}
                                </span>
                                {p.idNumber}
                              </p>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-500">
                      Chưa có người ở cùng được khai báo.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-slate-500">
                  Không có hợp đồng đang hiệu lực
                </p>
                {canEdit ? (
                  <>
                    {data.status !== "AVAILABLE" ? (
                      <p className="text-xs text-amber-700">
                        Phòng đang «{viRoomStatus(data.status)}». Với dữ liệu
                        demo, chỉ tạo hợp đồng được khi phòng ở trạng thái Trống
                        — hãy «Sửa phòng» nếu cần.
                      </p>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => openRentModal()}
                      className="min-h-[44px] touch-manipulation rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800"
                    >
                      Cho thuê
                    </button>
                  </>
                ) : null}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-sm font-semibold text-slate-900">
              Hóa đơn gần đây
            </h2>
            <ul className="mt-2 space-y-2 text-sm">
              {(active?.billings ?? data.contracts[0]?.billings ?? [])
                .slice(0, 6)
                .map((b) => {
                  const unpaid = b.paymentStatus === "UNPAID";
                  return (
                    <li
                      key={b.id}
                      className={`flex justify-between rounded-lg border border-slate-100 bg-white px-3 py-2 ${
                        unpaid
                          ? "font-bold text-orange-600"
                          : "text-slate-700"
                      }`}
                    >
                      <span>
                        Tháng {b.month}/{b.year} ·{" "}
                        {viPaymentStatus(b.paymentStatus)}
                      </span>
                      <span
                        className={
                          unpaid ? "tabular-nums" : "font-medium tabular-nums"
                        }
                      >
                        {money(b.total)}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-slate-900">
              Chỉ số điện nước
            </h2>
            {data.meterReadings.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">Chưa có lần ghi nào</p>
            ) : (
              <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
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
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {buildMeterReadingTableRows(data.meterReadings)
                      .slice(0, 12)
                      .map((row, i) => (
                        <tr key={`${row.sortTs}-${i}`}>
                          <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-800 sm:text-sm">
                            {row.timeLabel}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs tabular-nums sm:text-sm">
                            {meterCellText(row.electricity)}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs tabular-nums sm:text-sm">
                            {meterCellText(row.water)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
            {data.meterReadings.length > 12 ? (
              <p className="mt-2 text-xs text-slate-500">
                Hiển thị 12 lần ghi gần nhất · xem đầy đủ trong lịch sử.
              </p>
            ) : null}
          </section>

          {rentOpen && canEdit ? (
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4"
              role="presentation"
              onClick={() => setRentOpen(false)}
            >
              <div
                role="dialog"
                aria-labelledby="rent-dialog-title"
                className="max-h-[min(92dvh,100%)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:max-h-[90vh] sm:rounded-2xl sm:p-6"
                onClick={(ev) => ev.stopPropagation()}
              >
                <h2
                  id="rent-dialog-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  Cho thuê phòng
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Tạo khách thuê mới và hợp đồng đang hiệu lực cho phòng này.
                </p>
                <form className="mt-4 space-y-3" onSubmit={submitRent}>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Họ và tên
                    </label>
                    <input
                      required
                      autoComplete="name"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={rentForm.name}
                      onChange={(e) =>
                        setRentForm((f) => ({ ...f, name: e.target.value }))
                      }
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-slate-600">
                        Số điện thoại
                      </label>
                      <input
                        required
                        autoComplete="tel"
                        minLength={5}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                        value={rentForm.phone}
                        onChange={(e) =>
                          setRentForm((f) => ({ ...f, phone: e.target.value }))
                        }
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600">
                        Email
                      </label>
                      <input
                        type="email"
                        autoComplete="email"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                        value={rentForm.email}
                        onChange={(e) =>
                          setRentForm((f) => ({ ...f, email: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-slate-600">
                        Ngày sinh
                      </label>
                      <input
                        type="date"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                        value={rentForm.dateOfBirth}
                        onChange={(e) =>
                          setRentForm((f) => ({
                            ...f,
                            dateOfBirth: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600">
                        Số CCCD / CMND
                      </label>
                      <input
                        required
                        autoComplete="off"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                        value={rentForm.idNumber}
                        onChange={(e) =>
                          setRentForm((f) => ({
                            ...f,
                            idNumber: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-slate-600">
                        Ngày vào thuê
                      </label>
                      <input
                        required
                        type="date"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                        value={rentForm.startDate}
                        onChange={(e) =>
                          setRentForm((f) => ({
                            ...f,
                            startDate: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600">
                        Ngày kết thúc hợp đồng
                      </label>
                      <input
                        required
                        type="date"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                        value={rentForm.endDate}
                        onChange={(e) =>
                          setRentForm((f) => ({
                            ...f,
                            endDate: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Tiền cọc (VNĐ)
                    </label>
                    <input
                      required
                      type="number"
                      min={0}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={rentForm.deposit}
                      onChange={(e) =>
                        setRentForm((f) => ({
                          ...f,
                          deposit: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setRentOpen(false)}
                      className="min-h-[44px] touch-manipulation rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={rentSaving}
                      className="min-h-[44px] touch-manipulation rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      {rentSaving ? "Đang lưu…" : "Tạo hợp đồng"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}

          {coOccupantsOpen && canEdit && active ? (
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4"
              role="presentation"
              onClick={() => setCoOccupantsOpen(false)}
            >
              <div
                role="dialog"
                aria-labelledby="co-occupants-dialog-title"
                className="max-h-[min(92dvh,100%)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:max-h-[90vh] sm:rounded-2xl sm:p-6"
                onClick={(ev) => ev.stopPropagation()}
              >
                <h2
                  id="co-occupants-dialog-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  Khai báo người ở cùng
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Mỗi người cần có họ tên. Ngày sinh, điện thoại, email và
                  CCCD/CMND là tùy chọn.
                </p>
                <form className="mt-4 space-y-4" onSubmit={submitCoOccupants}>
                  {coOccupantRows.map((row, idx) => (
                    <div
                      key={row.key}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700">
                          Người {idx + 1}
                        </span>
                        {coOccupantRows.length > 1 ? (
                          <button
                            type="button"
                            className="text-xs font-medium text-rose-600 hover:underline"
                            onClick={() =>
                              setCoOccupantRows((rows) =>
                                rows.filter((r) => r.key !== row.key),
                              )
                            }
                          >
                            Xóa dòng
                          </button>
                        ) : null}
                      </div>
                      <div className="space-y-2">
                        <div>
                          <label className="text-xs font-medium text-slate-600">
                            Họ và tên
                          </label>
                          <input
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                            value={row.name}
                            placeholder="Bắt buộc để lưu dòng này"
                            onChange={(e) =>
                              setCoOccupantRows((rows) =>
                                rows.map((r) =>
                                  r.key === row.key
                                    ? { ...r, name: e.target.value }
                                    : r,
                                ),
                              )
                            }
                          />
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div>
                            <label className="text-xs font-medium text-slate-600">
                              Ngày sinh
                            </label>
                            <input
                              type="date"
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                              value={row.dateOfBirth}
                              onChange={(e) =>
                                setCoOccupantRows((rows) =>
                                  rows.map((r) =>
                                    r.key === row.key
                                      ? {
                                          ...r,
                                          dateOfBirth: e.target.value,
                                        }
                                      : r,
                                  ),
                                )
                              }
                            />
                          </div>
                          <div>
                            <label className="text-xs font-medium text-slate-600">
                              Điện thoại
                            </label>
                            <input
                              type="tel"
                              autoComplete="tel"
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                              value={row.phone}
                              onChange={(e) =>
                                setCoOccupantRows((rows) =>
                                  rows.map((r) =>
                                    r.key === row.key
                                      ? { ...r, phone: e.target.value }
                                      : r,
                                  ),
                                )
                              }
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-slate-600">
                            Email
                          </label>
                          <input
                            type="email"
                            autoComplete="email"
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                            value={row.email}
                            onChange={(e) =>
                              setCoOccupantRows((rows) =>
                                rows.map((r) =>
                                  r.key === row.key
                                    ? { ...r, email: e.target.value }
                                    : r,
                                ),
                              )
                            }
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-slate-600">
                            CCCD / CMND
                          </label>
                          <input
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                            value={row.idNumber}
                            onChange={(e) =>
                              setCoOccupantRows((rows) =>
                                rows.map((r) =>
                                  r.key === row.key
                                    ? { ...r, idNumber: e.target.value }
                                    : r,
                                ),
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="w-full rounded-lg border border-dashed border-slate-300 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    onClick={() =>
                      setCoOccupantRows((r) => [...r, emptyCoOccupantRow()])
                    }
                  >
                    + Thêm người
                  </button>
                  <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setCoOccupantsOpen(false)}
                      className="min-h-[44px] touch-manipulation rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={coOccupantsSaving}
                      className="min-h-[44px] touch-manipulation rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      {coOccupantsSaving ? "Đang lưu…" : "Lưu khai báo"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}

          {canEdit && editOpen ? (
            <section className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                Chỉnh sửa thông tin phòng
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Quyền EDIT_ROOMS — cập nhật qua API (mock hoặc backend).
              </p>
              <form className="mt-4 space-y-4" onSubmit={saveEdit}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Số phòng
                    </label>
                    <input
                      required
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={form.roomNumber}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, roomNumber: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Tầng
                    </label>
                    <input
                      required
                      type="number"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={form.floor}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, floor: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Giá (VNĐ/tháng)
                    </label>
                    <input
                      required
                      type="number"
                      min={0}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={form.price}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, price: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Diện tích (m²)
                    </label>
                    <input
                      required
                      type="number"
                      min={0}
                      step="0.1"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      value={form.area}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, area: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Trạng thái
                  </label>
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        status: e.target.value as (typeof ROOM_STATUSES)[number],
                      }))
                    }
                  >
                    {(active
                      ? ROOM_STATUSES.filter(
                          (s) => s !== "AVAILABLE" && s !== "RESERVED",
                        )
                      : ROOM_STATUSES
                    ).map((s) => (
                      <option key={s} value={s}>
                        {viRoomStatus(s)}
                      </option>
                    ))}
                  </select>
                  {active ? (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Đang có hợp đồng thuê hiệu lực — không chọn «Trống» hay «Giữ
                      chỗ».
                    </p>
                  ) : null}
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="rounded border-slate-300"
                    checked={form.isPublic}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isPublic: e.target.checked }))
                    }
                  />
                  Hiển thị công khai (listings)
                </label>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Tiện ích (phẩy hoặc xuống dòng)
                  </label>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    value={form.amenitiesText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, amenitiesText: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Ảnh (mỗi dòng một URL)
                  </label>
                  <textarea
                    rows={4}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    value={form.imagesText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, imagesText: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Video (mỗi dòng một URL)
                  </label>
                  <textarea
                    rows={2}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    value={form.videosText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, videosText: e.target.value }))
                    }
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditOpen(false)}
                    className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-white"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {saving ? "Đang lưu…" : "Lưu thay đổi"}
                  </button>
                </div>
              </form>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function RoomDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-slate-500">Đang tải chi tiết phòng…</div>
      }
    >
      <RoomDetailInner />
    </Suspense>
  );
}
