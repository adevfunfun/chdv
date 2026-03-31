"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ImageGallerySlider } from "@/components/image-gallery-slider";
import {
  DEMO_LS_PUBLIC_ROOMS,
  DEMO_PUBLIC_LISTINGS_CHANGED,
  getPublicListingsDemo,
  useMockApi,
} from "@/lib/mock-api";
import { getApiBase } from "@/lib/api-base";

type PublicRoom = {
  id: string;
  roomNumber: string;
  price: number;
  area: number;
  amenities: string[];
  property: { name: string; address: string; ward?: string | null };
  images: { url: string }[];
};

const VND = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

function trieuToVnd(trieu: string): number | null {
  const t = trieu.trim();
  if (t === "") return null;
  const n = Number(t.replace(",", "."));
  if (Number.isNaN(n) || n < 0) return null;
  return Math.round(n * 1_000_000);
}

export default function ListingsPage() {
  const mock = useMockApi();
  const [allRooms, setAllRooms] = useState<PublicRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [ward, setWard] = useState("");
  const [priceMinM, setPriceMinM] = useState("");
  const [priceMaxM, setPriceMaxM] = useState("");

  const load = useCallback(async () => {
    if (mock) {
      setAllRooms(getPublicListingsDemo() as PublicRoom[]);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${getApiBase()}/public/rooms`);
      if (!res.ok) {
        setAllRooms([]);
      } else {
        const data = (await res.json()) as PublicRoom[];
        setAllRooms(Array.isArray(data) ? data : []);
      }
    } catch {
      setAllRooms([]);
    } finally {
      setLoading(false);
    }
  }, [mock]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!mock || typeof window === "undefined") return;
    const onFocus = () => load();
    const onStorage = (e: StorageEvent) => {
      if (e.key === DEMO_LS_PUBLIC_ROOMS) {
        load();
      }
    };
    const onDemoPublic = () => load();
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    window.addEventListener(DEMO_PUBLIC_LISTINGS_CHANGED, onDemoPublic);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(DEMO_PUBLIC_LISTINGS_CHANGED, onDemoPublic);
    };
  }, [mock, load]);

  const priceRangeError = useMemo(() => {
    const minV = trieuToVnd(priceMinM);
    const maxV = trieuToVnd(priceMaxM);
    if (minV != null && maxV != null && minV > maxV) {
      return "Giá tối thiểu không được lớn hơn giá tối đa.";
    }
    return null;
  }, [priceMinM, priceMaxM]);

  const wardsFromListings = useMemo(() => {
    const set = new Set<string>();
    for (const r of allRooms) {
      const w = (r.property.ward ?? "").trim();
      if (w) set.add(w);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "vi"));
  }, [allRooms]);

  useEffect(() => {
    if (ward && !wardsFromListings.includes(ward)) {
      setWard("");
    }
  }, [ward, wardsFromListings]);

  const rooms = useMemo(() => {
    const minV = trieuToVnd(priceMinM);
    const maxV = trieuToVnd(priceMaxM);
    return allRooms.filter((r) => {
      if (ward && (r.property.ward ?? "") !== ward) return false;
      if (minV != null && r.price < minV) return false;
      if (maxV != null && r.price > maxV) return false;
      return true;
    });
  }, [allRooms, ward, priceMinM, priceMaxM]);

  const displayRooms = priceRangeError ? [] : rooms;

  const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "+84901234567";
  const zalo = process.env.NEXT_PUBLIC_ZALO_LINK ?? "https://zalo.me/";

  return (
    <div className="min-h-[100dvh] bg-slate-50 pb-[env(safe-area-inset-bottom,0px)]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 pt-[max(1rem,env(safe-area-inset-top,0px))] sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              CHDV
            </p>
            <h1 className="text-xl font-semibold text-slate-900">
              Phòng đang cho thuê
            </h1>
            {mock && (
              <p className="mt-1 text-xs text-amber-700">
                Chế độ demo — chưa gọi API
              </p>
            )}
          </div>
          <Link
            href="/login"
            className="min-h-[44px] touch-manipulation rounded-lg px-2 text-sm font-medium text-indigo-600 hover:underline sm:inline-flex sm:items-center"
          >
            Đăng nhập nhân viên
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {loading ? (
          <p className="text-center text-slate-500">Đang tải…</p>
        ) : allRooms.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-500">
            Chưa có phòng nào hiển thị công khai. Vào mục «Hiển thị công khai»
            trong bảng điều khiển và bật cho các phòng còn trống.
          </p>
        ) : (
          <>
            <section
              className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              aria-label="Bộ lọc"
            >
              <h2 className="text-sm font-semibold text-slate-900">
                Lọc theo khu vực & giá
              </h2>
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
                <div className="min-w-[200px] flex-1">
                  <label
                    htmlFor="listings-ward"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Phường / xã
                  </label>
                  <select
                    id="listings-ward"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                  >
                    <option value="">Tất cả phường / xã</option>
                    {wardsFromListings.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-full min-w-[140px] sm:w-40">
                  <label
                    htmlFor="listings-min"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Giá từ (triệu/tháng)
                  </label>
                  <input
                    id="listings-min"
                    type="text"
                    inputMode="decimal"
                    placeholder="Ví dụ 5"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    value={priceMinM}
                    onChange={(e) => setPriceMinM(e.target.value)}
                  />
                </div>
                <div className="w-full min-w-[140px] sm:w-40">
                  <label
                    htmlFor="listings-max"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Giá đến (triệu/tháng)
                  </label>
                  <input
                    id="listings-max"
                    type="text"
                    inputMode="decimal"
                    placeholder="Ví dụ 10"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    value={priceMaxM}
                    onChange={(e) => setPriceMaxM(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  onClick={() => {
                    setWard("");
                    setPriceMinM("");
                    setPriceMaxM("");
                  }}
                >
                  Xóa bộ lọc
                </button>
              </div>
              {priceRangeError && (
                <p className="mt-3 text-sm text-rose-600">{priceRangeError}</p>
              )}
              <p className="mt-3 text-xs text-slate-500">
                Hiển thị{" "}
                <span className="font-medium text-slate-700">
                  {displayRooms.length}
                </span>{" "}
                / {allRooms.length} phòng
              </p>
            </section>

            {displayRooms.length === 0 && !priceRangeError ? (
              <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center text-slate-500">
                Không có phòng nào khớp bộ lọc. Thử đổi phường/xã hoặc khoảng
                giá.
              </p>
            ) : priceRangeError ? null : (
              <div className="grid gap-8 md:grid-cols-2">
                {displayRooms.map((r) => (
                  <article
                    key={r.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 hover:shadow-md"
                  >
                    <Link
                      href={`/listings/${encodeURIComponent(r.id)}`}
                      className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                    >
                      <ImageGallerySlider
                        images={r.images?.length ? r.images : []}
                        alt={`${r.property.name} · phòng ${r.roomNumber}`}
                        variant="card"
                      />
                      <div className="space-y-3 p-6">
                        <div>
                          <h2 className="text-lg font-semibold text-slate-900 group-hover:text-indigo-700">
                            {r.property.name} · {r.roomNumber}
                          </h2>
                          <p className="text-sm text-slate-500">
                            {r.property.address}
                          </p>
                          {r.property.ward ? (
                            <p className="mt-1 text-sm font-medium text-slate-700">
                              {r.property.ward}
                            </p>
                          ) : null}
                        </div>
                        <p className="text-2xl font-bold text-slate-900">
                          {VND.format(r.price)}
                          <span className="ml-2 text-sm font-normal text-slate-500">
                            / tháng
                          </span>
                        </p>
                        <p className="text-sm text-slate-600">{r.area} m²</p>
                        <div className="flex flex-wrap gap-2">
                          {r.amenities.slice(0, 5).map((a) => (
                            <span
                              key={a}
                              className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                            >
                              {a}
                            </span>
                          ))}
                          {r.amenities.length > 5 ? (
                            <span className="text-xs text-slate-500">
                              +{r.amenities.length - 5}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-sm font-medium text-indigo-600 group-hover:underline">
                          Xem chi tiết căn hộ →
                        </p>
                      </div>
                    </Link>
                    <div className="flex flex-wrap gap-3 border-t border-slate-100 px-6 pb-6 pt-4">
                      <a
                        href={`tel:${phone.replace(/\s/g, "")}`}
                        className="inline-flex flex-1 items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                      >
                        Gọi điện
                      </a>
                      <a
                        href={zalo}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                      >
                        Chat Zalo
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
