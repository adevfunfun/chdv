"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";

export type GalleryImage = { url: string };

/**
 * Slider ảnh kiểu Booking: ảnh lớn, nút trái/phải, chấm chỉ số, dải thumbnail (tuỳ variant).
 */
export function ImageGallerySlider({
  images,
  alt,
  variant = "default",
  className = "",
}: {
  images: GalleryImage[];
  alt: string;
  variant?: "default" | "hero" | "card";
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const count = images.filter((x) => x.url?.trim()).length;
  const list = images.filter((x) => x.url?.trim());
  const index = count ? Math.min(Math.max(0, active), count - 1) : 0;
  const touchStartX = useRef<number | null>(null);

  const go = useCallback(
    (dir: -1 | 1, e?: React.MouseEvent) => {
      e?.preventDefault();
      e?.stopPropagation();
      if (!count) return;
      setActive((i) => (i + dir + count) % count);
    },
    [count],
  );

  const pick = useCallback((i: number, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setActive(i);
  }, []);

  if (!count) {
    const emptyAspect =
      variant === "card"
        ? "aspect-[16/10]"
        : variant === "hero"
          ? "aspect-[16/9] lg:aspect-[21/9]"
          : "aspect-[16/9]";
    return (
      <div
        className={`flex items-center justify-center rounded-xl bg-slate-200 text-slate-500 ${emptyAspect} ${className}`}
      >
        Chưa có ảnh
      </div>
    );
  }

  const aspect =
    variant === "card"
      ? "aspect-[16/10]"
      : variant === "hero"
        ? "aspect-[16/9] lg:aspect-[21/9]"
        : "aspect-[16/9]";

  const rounded =
    variant === "card" ? "rounded-t-2xl" : "rounded-xl";

  return (
    <div className={`space-y-3 ${className}`}>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={alt}
        tabIndex={0}
        className={`relative w-full overflow-hidden bg-slate-100 outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-indigo-500 ${aspect} ${rounded}`}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(-1);
          }
          if (e.key === "ArrowRight") {
            e.preventDefault();
            go(1);
          }
        }}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const start = touchStartX.current;
          touchStartX.current = null;
          if (start == null || count < 2) return;
          const end = e.changedTouches[0]?.clientX ?? start;
          const d = end - start;
          if (d > 50) go(-1);
          else if (d < -50) go(1);
        }}
      >
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{
              width: `${count * 100}%`,
              transform: `translateX(-${(index * 100) / count}%)`,
            }}
          >
            {list.map((img, i) => (
              <div
                key={`${img.url}-${i}`}
                className="relative h-full shrink-0"
                style={{ width: `${100 / count}%` }}
              >
                <Image
                  src={img.url}
                  alt={`${alt} — ${i + 1}/${count}`}
                  fill
                  className="object-cover"
                  sizes={
                    variant === "card"
                      ? "(max-width: 768px) 100vw, 50vw"
                      : "(max-width: 1024px) 100vw, 66vw"
                  }
                  unoptimized
                  priority={i === 0}
                />
              </div>
            ))}
          </div>
        </div>
        {count > 1 ? (
          <>
            <button
              type="button"
              aria-label="Ảnh trước"
              className="absolute left-1 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full bg-white/95 text-xl font-bold text-slate-800 shadow-md ring-1 ring-slate-200/80 active:scale-95 sm:left-2 sm:h-10 sm:w-10 sm:text-lg"
              onClick={(e) => go(-1, e)}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Ảnh sau"
              className="absolute right-1 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full bg-white/95 text-xl font-bold text-slate-800 shadow-md ring-1 ring-slate-200/80 active:scale-95 sm:right-2 sm:h-10 sm:w-10 sm:text-lg"
              onClick={(e) => go(1, e)}
            >
              ›
            </button>
            <div className="pointer-events-none absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 px-4">
              <div className="pointer-events-auto flex max-w-full gap-1.5 overflow-x-auto rounded-full bg-black/35 px-2 py-1.5 backdrop-blur-sm">
                {list.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Xem ảnh ${i + 1}`}
                    aria-current={i === index}
                    className={`min-h-[10px] min-w-[10px] shrink-0 rounded-full transition-all touch-manipulation ${
                      i === index
                        ? "h-2.5 w-7 bg-white"
                        : "h-2 w-2 bg-white/55 active:bg-white/90"
                    }`}
                    onClick={(e) => pick(i, e)}
                  />
                ))}
              </div>
            </div>
            <div className="pointer-events-none absolute right-3 top-3 rounded-md bg-black/50 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
              {index + 1} / {count}
            </div>
          </>
        ) : null}
      </div>
      {count > 1 && variant !== "card" ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {list.map((img, i) => (
            <button
              key={`${img.url}-${i}`}
              type="button"
              onClick={(e) => pick(i, e)}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg ring-2 ring-offset-2 transition ${
                i === index
                  ? "ring-indigo-600"
                  : "ring-transparent opacity-75 hover:opacity-100"
              }`}
            >
              <Image
                src={img.url}
                alt=""
                fill
                className="object-cover"
                sizes="96px"
                unoptimized
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
