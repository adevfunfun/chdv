"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEMO_PUBLIC_LISTINGS_CHANGED,
  getPublicRoomDetailDemo,
  type PublicRoomDetail,
  useMockApi,
} from "@/lib/mock-api";
import { ImageGallerySlider } from "@/components/image-gallery-slider";
import {
  getMapCoords,
  PropertyMapEmbed,
} from "@/components/property-map-embed";
import {
  isLikelyDirectVideoFile,
  videoIframeSrc,
} from "@/lib/media-urls";
import { getApiBase } from "@/lib/api-base";

const VND = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

function overviewParagraph(d: PublicRoomDetail): string {
  const desc = d.property.description?.trim();
  if (desc) {
    return desc;
  }
  const loc = [d.property.ward, d.property.address].filter(Boolean).join(" · ");
  return `Phòng ${d.roomNumber} thuộc ${d.property.name} — không gian khoảng ${d.area} m², tầng ${d.floor}, tòa ${d.property.numberOfFloors} tầng. Vị trí: ${loc}. Căn phù hợp ở một mình hoặc đôi; liên hệ để xem phòng trực tiếp và nhận báo giá chính xác.`;
}

function VideoSection({ urls }: { urls: string[] }) {
  const list = urls.filter(Boolean);
  if (!list.length) return null;
  return (
    <section className="mt-10 border-t border-slate-200 pt-8">
      <h2 className="text-lg font-semibold text-slate-900">Video & clip</h2>
      <div className="mt-4 space-y-6">
        {list.map((url) => {
          const iframe = videoIframeSrc(url);
          if (iframe) {
            return (
              <div
                key={url}
                className="aspect-video w-full overflow-hidden rounded-xl bg-black shadow-sm"
              >
                <iframe
                  title="Video"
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
                className="w-full rounded-xl shadow-sm"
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
  );
}

export default function ListingDetailPage() {
  const params = useParams();
  const mock = useMockApi();
  const id = typeof params.id === "string" ? params.id : params.id?.[0] ?? "";

  const [data, setData] = useState<PublicRoomDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setNotFound(false);
    if (mock) {
      const d = getPublicRoomDetailDemo(id);
      setData(d);
      setNotFound(!d);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `${getApiBase()}/public/rooms/${encodeURIComponent(id)}`,
      );
      if (res.status === 404) {
        setData(null);
        setNotFound(true);
      } else if (!res.ok) {
        setData(null);
        setNotFound(true);
      } else {
        setData((await res.json()) as PublicRoomDetail);
        setNotFound(false);
      }
    } catch {
      setData(null);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [id, mock]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!mock || typeof window === "undefined") return;
    const onDemoPublic = () => load();
    window.addEventListener(DEMO_PUBLIC_LISTINGS_CHANGED, onDemoPublic);
    return () =>
      window.removeEventListener(DEMO_PUBLIC_LISTINGS_CHANGED, onDemoPublic);
  }, [mock, load]);

  const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "+84901234567";
  const zalo = process.env.NEXT_PUBLIC_ZALO_LINK ?? "https://zalo.me/";

  const title = useMemo(() => {
    if (!data) return "Căn hộ";
    return `${data.property.name} · Phòng ${data.roomNumber}`;
  }, [data]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-slate-50 pb-[env(safe-area-inset-bottom,0px)]">
        <DetailChrome />
        <main className="mx-auto max-w-6xl px-4 py-16 text-center text-slate-500 sm:px-6">
          Đang tải…
        </main>
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="min-h-[100dvh] bg-slate-50 pb-[env(safe-area-inset-bottom,0px)]">
        <DetailChrome />
        <main className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
          <h1 className="text-xl font-semibold text-slate-900">
            Không tìm thấy căn hộ
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Phòng có thể đã được cho thuê hoặc ngừng hiển thị công khai.
          </p>
          <Link
            href="/listings"
            className="mt-6 inline-block text-sm font-medium text-indigo-600 hover:underline"
          >
            ← Quay lại danh sách
          </Link>
        </main>
      </div>
    );
  }

  const d = data;

  return (
    <div className="min-h-[100dvh] bg-slate-50 pb-[env(safe-area-inset-bottom,0px)]">
      <DetailChrome />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <nav className="mb-6 text-sm text-slate-500">
          <Link
            href="/listings"
            className="hover:text-indigo-600 hover:underline"
          >
            Phòng cho thuê
          </Link>
          <span className="mx-2">›</span>
          <span className="text-slate-800">{d.property.name}</span>
        </nav>

        <div className="lg:grid lg:grid-cols-3 lg:gap-10">
          <div className="lg:col-span-2">
            <header className="mb-6">
              <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
                {title}
              </h1>
              <p className="mt-2 text-slate-600">
                {d.property.ward ? `${d.property.ward} · ` : null}
                {d.property.address}
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-600">
                <span className="rounded-full bg-white px-3 py-1 shadow-sm ring-1 ring-slate-200">
                  {d.area} m²
                </span>
                <span className="rounded-full bg-white px-3 py-1 shadow-sm ring-1 ring-slate-200">
                  Tầng {d.floor}
                </span>
                <span className="rounded-full bg-white px-3 py-1 shadow-sm ring-1 ring-slate-200">
                  Tòa {d.property.numberOfFloors} tầng
                </span>
              </div>
            </header>

            <ImageGallerySlider
              images={d.images?.length ? d.images : []}
              alt={title}
              variant="hero"
            />

            <VideoSection
              urls={[
                ...(d.videoUrls ?? []),
                ...(d.property.videoUrls ?? []),
              ]}
            />

            {(d.property.galleryImageUrls?.length ?? 0) > 0 && (
              <section className="mt-10 border-t border-slate-200 pt-8">
                <h2 className="text-lg font-semibold text-slate-900">
                  Hình ảnh khu / tòa
                </h2>
                <div className="mt-4">
                  <ImageGallerySlider
                    images={d.property.galleryImageUrls!.map((url) => ({ url }))}
                    alt={`${d.property.name} — khu chung`}
                    variant="default"
                  />
                </div>
              </section>
            )}

            <section className="mt-10 border-t border-slate-200 pt-8">
              <h2 className="text-lg font-semibold text-slate-900">
                Giới thiệu chỗ ở
              </h2>
              <p className="mt-3 leading-relaxed text-slate-700">
                {overviewParagraph(d)}
              </p>
            </section>

            <section className="mt-10 border-t border-slate-200 pt-8">
              <h2 className="text-lg font-semibold text-slate-900">
                Tiện nghi
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {d.amenities.map((a) => (
                  <li
                    key={a}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-xs text-emerald-700"
                      aria-hidden
                    >
                      ✓
                    </span>
                    {a}
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-10 border-t border-slate-200 pt-8">
              <h2 className="text-lg font-semibold text-slate-900">Vị trí</h2>
              <p className="mt-3 text-slate-700">{d.property.address}</p>
              {d.property.ward ? (
                <p className="mt-1 text-sm text-slate-600">{d.property.ward}</p>
              ) : null}
              {(() => {
                const coords = getMapCoords(d.property.lat, d.property.lng);
                if (!coords) {
                  return (
                    <p className="mt-4 text-xs text-slate-500">
                      Bản đồ chi tiết sẽ được gửi khi bạn đặt lịch xem phòng.
                    </p>
                  );
                }
                return (
                  <div className="mt-4">
                    <PropertyMapEmbed
                      lat={coords.lat}
                      lng={coords.lng}
                      title="Bản đồ vị trí tòa nhà"
                    />
                  </div>
                );
              })()}
            </section>

            <section className="mt-10 border-t border-slate-200 pt-8">
              <h2 className="text-lg font-semibold text-slate-900">
                Quy định chung
              </h2>
              <ul className="mt-4 list-inside list-disc space-y-2 text-sm text-slate-600">
                <li>Giờ giấc nghiêm túc sau 22:00 — tránh làm phiền hàng xóm.</li>
                <li>Không hút thuốc trong phòng; nuôi thú cưng xin xác nhận trước.</li>
                <li>Tiền điện nước theo chỉ số công tơ; cọc và hợp đồng khi nhận phòng.</li>
              </ul>
            </section>
          </div>

          <aside className="mt-10 lg:mt-0">
            <div className="lg:sticky lg:top-24">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ring-1 ring-slate-100">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Giá thuê
                </p>
                <p className="mt-1 text-3xl font-bold text-slate-900">
                  {VND.format(d.price)}
                </p>
                <p className="text-sm text-slate-500">mỗi tháng (đã gồm phí quản lý cơ bản nếu có)</p>

                <div className="mt-6 space-y-3">
                  <a
                    href={`tel:${phone.replace(/\s/g, "")}`}
                    className="flex w-full items-center justify-center rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Gọi đặt xem phòng
                  </a>
                  <a
                    href={zalo}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    Chat Zalo
                  </a>
                </div>

                <ul className="mt-6 space-y-2 border-t border-slate-100 pt-6 text-xs text-slate-500">
                  <li className="flex gap-2">
                    <span className="text-emerald-600">●</span>
                    Tư vấn miễn phí, xem phòng thực tế.
                  </li>
                  <li className="flex gap-2">
                    <span className="text-emerald-600">●</span>
                    Không thu phí xem phòng qua CHDV.
                  </li>
                </ul>
              </div>

              <Link
                href="/listings"
                className="mt-4 block text-center text-sm font-medium text-indigo-600 hover:underline"
              >
                ← Xem thêm phòng khác
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function DetailChrome() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top,0px))] sm:px-6 sm:py-4">
        <Link
          href="/listings"
          className="min-h-[44px] touch-manipulation text-sm font-medium text-slate-700 hover:text-slate-900 sm:inline-flex sm:items-center"
        >
          ← Danh sách phòng
        </Link>
        <Link
          href="/login"
          className="min-h-[44px] touch-manipulation text-sm font-medium text-indigo-600 hover:underline sm:inline-flex sm:items-center"
        >
          Đăng nhập nhân viên
        </Link>
      </div>
    </header>
  );
}
