"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api, getUser } from "@/lib/api";
import {
  RoomFloorGrid,
  type GridRoom,
} from "@/components/room-floor-grid";
import { urlsFromMultiline, urlsToMultiline } from "@/lib/media-urls";
import { viRoomStatus } from "@/lib/ui-vi";

type Property = { id: string; name: string };

type GridResponse = {
  propertyId: string;
  floors: { floor: number; rooms: GridRoom[] }[];
};

type ListRoom = {
  id: string;
  roomNumber: string;
  floor: number;
  price: number;
  area: number;
  status: string;
  isPublic?: boolean;
  amenities?: string[];
  images?: { url: string; sortOrder?: number }[];
  videoUrls?: string[];
  /** Khách HĐ active + người ở cùng */
  occupantCount?: number;
};

const ROOM_STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "RESERVED",
  "MAINTENANCE",
] as const;

function emptyRoomForm() {
  return {
    roomNumber: "",
    floor: "1",
    price: "",
    area: "",
    status: "AVAILABLE" as (typeof ROOM_STATUSES)[number],
    isPublic: false,
    amenitiesText: "WiFi, Điều hòa",
    imagesText: "",
    videosText: "",
  };
}

function RoomsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const paramPid = searchParams.get("propertyId");

  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState<string>("");
  const [grid, setGrid] = useState<GridResponse | null>(null);
  const [roomRows, setRoomRows] = useState<ListRoom[]>([]);
  const [formModal, setFormModal] = useState<"create" | ListRoom | null>(null);
  const [form, setForm] = useState(() => emptyRoomForm());
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [markNormalBusyId, setMarkNormalBusyId] = useState<string | null>(null);

  const me = getUser<{ permissions?: string[] }>();
  const canEdit = Boolean(me?.permissions?.includes("EDIT_ROOMS"));
  const canOpenCollect = Boolean(
    me?.permissions?.includes("VIEW_FINANCE") ||
      me?.permissions?.includes("MANAGE_PAYMENTS"),
  );

  const loadGrid = useCallback((pid: string) => {
    if (!pid) return Promise.resolve();
    return api<GridResponse>(`/rooms/grid/${pid}`).then(setGrid);
  }, []);

  const loadRoomList = useCallback((pid: string) => {
    if (!pid) return Promise.resolve();
    return api<ListRoom[]>(`/rooms?propertyId=${encodeURIComponent(pid)}`).then(
      setRoomRows,
    );
  }, []);

  const refreshRooms = useCallback(
    (pid: string) => {
      setErr(null);
      Promise.all([loadGrid(pid), loadRoomList(pid)]).catch((e: Error) =>
        setErr(e.message),
      );
    },
    [loadGrid, loadRoomList],
  );

  useEffect(() => {
    api<Property[]>("/properties")
      .then(setProperties)
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    if (!properties.length) return;
    if (paramPid && properties.some((p) => p.id === paramPid)) {
      setPropertyId(paramPid);
    } else {
      setPropertyId(properties[0]!.id);
    }
  }, [properties, paramPid]);

  useEffect(() => {
    if (!propertyId) return;
    refreshRooms(propertyId);
  }, [propertyId, refreshRooms]);

  function openEdit(r: ListRoom) {
    const sortedImgs = [...(r.images ?? [])].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    );
    const hasTenant = (r.occupantCount ?? 0) > 0;
    let status = r.status as (typeof ROOM_STATUSES)[number];
    if (
      hasTenant &&
      (status === "AVAILABLE" || status === "RESERVED")
    ) {
      status = "OCCUPIED";
    }
    setForm({
      roomNumber: r.roomNumber,
      floor: String(r.floor),
      price: String(r.price),
      area: String(r.area),
      status,
      isPublic: Boolean(r.isPublic),
      amenitiesText: (r.amenities ?? []).join(", "),
      imagesText: urlsToMultiline(sortedImgs.map((i) => i.url)),
      videosText: urlsToMultiline(r.videoUrls),
    });
    setFormModal(r);
  }

  async function submitRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!propertyId) return;
    setSaving(true);
    setErr(null);
    try {
      const amenities = form.amenitiesText
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const imageUrls = urlsFromMultiline(form.imagesText);
      const videoUrls = urlsFromMultiline(form.videosText);
      const body = {
        roomNumber: form.roomNumber.trim(),
        floor: Number(form.floor) || 0,
        price: Number(form.price) || 0,
        area: Number(form.area) || 0,
        status: form.status,
        isPublic: form.isPublic,
        amenities,
        imageUrls,
        videoUrls,
      };
      if (formModal === "create") {
        await api("/rooms", {
          method: "POST",
          body: JSON.stringify({ ...body, propertyId }),
        });
      } else if (formModal) {
        await api(`/rooms/${formModal.id}`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
      }
      setFormModal(null);
      setForm(emptyRoomForm());
      refreshRooms(propertyId);
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Lỗi lưu phòng");
    } finally {
      setSaving(false);
    }
  }

  async function removeRoom(r: ListRoom) {
    if (!confirm(`Xóa phòng «${r.roomNumber}»?`)) return;
    if (!propertyId) return;
    setErr(null);
    try {
      await api(`/rooms/${r.id}`, { method: "DELETE" });
      refreshRooms(propertyId);
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không xóa được");
    }
  }

  async function markRoomNormalById(roomId: string) {
    if (!canEdit || !propertyId) return;
    const r = roomRows.find((x) => x.id === roomId);
    if (!r) return;
    if ((r.occupantCount ?? 0) > 0) return;
    if (r.status !== "MAINTENANCE" && r.status !== "RESERVED") return;
    setMarkNormalBusyId(roomId);
    setErr(null);
    try {
      await api(`/rooms/${roomId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "AVAILABLE" }),
      });
      refreshRooms(propertyId);
    } catch (er) {
      setErr(er instanceof Error ? er.message : "Không đổi trạng thái được");
    } finally {
      setMarkNormalBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Sơ đồ phòng theo tầng
          </h1>
          <p className="text-sm text-slate-500">
            Còn trống: xanh hi vọng · giữ chỗ: tím · lọc theo màu & thu tiền phía
            trên lưới · bấm phòng để xem chi tiết
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div>
            <label className="text-xs font-medium text-slate-600">Tòa nhà</label>
            <select
              className="mt-1 block w-full min-w-[220px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              value={propertyId}
              onChange={(e) => {
                const id = e.target.value;
                setPropertyId(id);
                router.replace(
                  `${pathname}?propertyId=${encodeURIComponent(id)}`,
                );
              }}
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={!propertyId}
            onClick={() => {
              setForm(emptyRoomForm());
              setFormModal("create");
            }}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            Thêm phòng
          </button>
        </div>
      </div>
      {err && <p className="text-rose-600">{err}</p>}
      {grid && (
        <RoomFloorGrid
          floors={grid.floors}
          onRoomClick={(id) =>
            router.push(
              `/rooms/${encodeURIComponent(id)}?propertyId=${encodeURIComponent(propertyId)}`,
            )
          }
          canEdit={canEdit}
          markBusyRoomId={markNormalBusyId}
          onMarkRoomNormal={canEdit ? markRoomNormalById : undefined}
          propertyId={propertyId}
          canOpenCollect={canOpenCollect}
        />
      )}

      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Danh sách phòng (tòa đang chọn)
        </h2>
        <p className="text-sm text-slate-500">
          Theo schema: số phòng, tầng, giá, diện tích, trạng thái, hiển thị công khai,
          tiện ích, danh sách ảnh (URL), video tour · không xóa khi còn hợp đồng hiệu
          lực
        </p>
        <div className="mt-4 -mx-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm sm:mx-0">
          <table className="min-w-[720px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Phòng</th>
                <th className="px-4 py-3">Tầng</th>
                <th className="px-4 py-3">Giá</th>
                <th className="px-4 py-3">Diện tích</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Người ở</th>
                <th className="px-4 py-3">Ảnh / video</th>
                <th className="px-4 py-3 w-32">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roomRows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <Link
                      href={`/rooms/${encodeURIComponent(r.id)}?propertyId=${encodeURIComponent(propertyId)}`}
                      className="text-indigo-600 hover:underline"
                    >
                      {r.roomNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{r.floor}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {new Intl.NumberFormat("vi-VN", {
                      style: "currency",
                      currency: "VND",
                      maximumFractionDigits: 0,
                    }).format(r.price)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{r.area} m²</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {viRoomStatus(r.status)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {r.occupantCount != null && r.occupantCount > 0
                      ? `${r.occupantCount} người`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {r.images?.length ?? 0} ảnh
                    {(r.videoUrls?.length ?? 0) > 0
                      ? ` · ${r.videoUrls!.length} clip`
                      : ""}
                    {r.isPublic ? (
                      <span className="ml-1 text-emerald-600">· Public</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start gap-2">
                      <div className="flex flex-wrap gap-x-2">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="min-h-[40px] touch-manipulation rounded px-1 text-xs font-medium text-indigo-600 hover:underline active:text-indigo-800"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeRoom(r)}
                          className="min-h-[40px] touch-manipulation rounded px-1 text-xs font-medium text-rose-600 hover:underline active:text-rose-800"
                        >
                          Xóa
                        </button>
                      </div>
                      {canEdit &&
                      (r.occupantCount ?? 0) === 0 &&
                      (r.status === "MAINTENANCE" ||
                        r.status === "RESERVED") ? (
                        <button
                          type="button"
                          disabled={markNormalBusyId === r.id}
                          onClick={() => void markRoomNormalById(r.id)}
                          className="min-h-[36px] touch-manipulation rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                        >
                          {markNormalBusyId === r.id
                            ? "Đang lưu…"
                            : "Xong"}
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {formModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4">
          <div className="max-h-[min(92dvh,100%)] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:max-h-[90vh] sm:rounded-2xl sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900">
              {formModal === "create" ? "Thêm phòng" : "Sửa phòng"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Ảnh lưu qua bảng <code className="rounded bg-slate-100 px-1">RoomImage</code>{" "}
              (URL); video lưu mảng URL trên phòng. Upload file cần storage — hiện nhập
              link.
            </p>
            <form className="mt-4 space-y-5" onSubmit={submitRoom}>
              <fieldset className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <legend className="px-1 text-xs font-semibold uppercase text-slate-500">
                  Cơ bản
                </legend>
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
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Giá thuê (VNĐ/tháng)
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
                    {(formModal !== "create" &&
                    formModal != null &&
                    (formModal.occupantCount ?? 0) > 0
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
                  {formModal !== "create" &&
                  formModal != null &&
                  (formModal.occupantCount ?? 0) > 0 ? (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Phòng đang có khách (hợp đồng hiệu lực) — không chọn «Trống»
                      hay «Giữ chỗ».
                    </p>
                  ) : null}
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="rounded border-slate-300"
                    checked={form.isPublic}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, isPublic: e.target.checked }))
                    }
                  />
                  Hiển thị công khai trên trang cho thuê (khi phòng còn trống)
                </label>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Tiện ích
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Phân tách bằng dấu phẩy hoặc xuống dòng (WiFi, Điều hòa, …).
                  </p>
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    value={form.amenitiesText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, amenitiesText: e.target.value }))
                    }
                  />
                </div>
              </fieldset>

              <fieldset className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <legend className="px-1 text-xs font-semibold uppercase text-slate-500">
                  Ảnh & video phòng
                </legend>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Ảnh phòng (URL)
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Mỗi dòng một URL — thứ tự = thứ tự album. Để trống khi thêm mới →
                    hệ thống gán ảnh mặc định.
                  </p>
                  <textarea
                    rows={4}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    placeholder="https://…"
                    value={form.imagesText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, imagesText: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    Video tour / clip
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    YouTube, Vimeo hoặc file .mp4 — mỗi dòng một link.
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
                  onClick={() => setFormModal(null)}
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

export default function RoomsPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-slate-500">Đang tải sơ đồ phòng…</div>
      }
    >
      <RoomsPageContent />
    </Suspense>
  );
}
