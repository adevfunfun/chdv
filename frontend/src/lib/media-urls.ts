/** Mỗi dòng một URL — dùng cho textarea ảnh / video trong form */
export function urlsFromMultiline(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function urlsToMultiline(urls: string[] | undefined | null): string {
  return (urls ?? []).join("\n");
}

/** YouTube watch / youtu.be / embed → embed src */
export function youtubeEmbedSrc(url: string): string | null {
  try {
    const u = new URL(url.trim());
    const h = u.hostname.replace(/^www\./, "");
    if (h === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (h === "youtube.com" || h === "m.youtube.com") {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      const m = u.pathname.match(/\/embed\/([^/?]+)/);
      if (m?.[1]) return `https://www.youtube.com/embed/${m[1]}`;
      const s = u.pathname.match(/\/shorts\/([^/?]+)/);
      if (s?.[1]) return `https://www.youtube.com/embed/${s[1]}`;
    }
  } catch {
    /* invalid URL */
  }
  return null;
}

export function vimeoEmbedSrc(url: string): string | null {
  try {
    const u = new URL(url.trim());
    const h = u.hostname.replace(/^www\./, "");
    if (h === "vimeo.com") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function videoIframeSrc(url: string): string | null {
  return youtubeEmbedSrc(url) ?? vimeoEmbedSrc(url);
}

export function isLikelyDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg)(\?|$)/i.test(url.trim());
}
