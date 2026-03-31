"use client";

type Props = {
  lat: number;
  lng: number;
  title?: string;
  className?: string;
};

/**
 * Google Maps nhúng (không cần API key) — tọa độ demo.
 */
export function PropertyMapEmbed({
  lat,
  lng,
  title = "Bản đồ vị trí",
  className = "",
}: Props) {
  const src = `https://www.google.com/maps?q=${lat},${lng}&z=15&output=embed`;
  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm ${className}`}
    >
      <iframe
        title={title}
        src={src}
        className="h-64 w-full border-0 sm:h-80"
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}

export function getMapCoords(
  lat: unknown,
  lng: unknown,
): { lat: number; lng: number } | null {
  const la = typeof lat === "number" ? lat : Number(lat);
  const ln = typeof lng === "number" ? lng : Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return null;
  return { lat: la, lng: ln };
}
