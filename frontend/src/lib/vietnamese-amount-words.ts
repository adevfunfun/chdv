/** Đọc số nguyên không âm thành chữ (tiếng Việt), dùng cho hiển thị số tiền VND */

const UNITS = [
  "",
  "một",
  "hai",
  "ba",
  "bốn",
  "năm",
  "sáu",
  "bảy",
  "tám",
  "chín",
];

const SCALES = ["", "ngàn", "triệu", "tỷ"];

function readUnder100(n: number): string {
  if (n < 10) return UNITS[n] ?? "";
  if (n === 10) return "mười";
  if (n < 20) {
    const u = n % 10;
    if (u === 0) return "mười";
    if (u === 5) return "mười lăm";
    return `mười ${UNITS[u]}`;
  }
  const t = Math.floor(n / 10);
  const u = n % 10;
  const head = `${UNITS[t]} mươi`;
  if (u === 0) return head;
  if (u === 1) return `${head} mốt`;
  if (u === 4) return `${head} tư`;
  if (u === 5) return `${head} lăm`;
  return `${head} ${UNITS[u]}`;
}

function readUnder1000(n: number): string {
  if (n === 0) return "";
  const c = Math.floor(n / 100);
  const hi = n % 100;
  const parts: string[] = [];
  if (c > 0) {
    parts.push(c === 1 ? "một trăm" : `${UNITS[c]} trăm`);
  }
  if (hi === 0) return parts.join(" ");
  if (c > 0 && hi < 10) {
    parts.push(`lẻ ${UNITS[hi]}`);
    return parts.join(" ");
  }
  parts.push(readUnder100(hi));
  return parts.join(" ");
}

/**
 * Trả về chuỗi đọc số (chữ thường, không có hậu tố).
 * Ví dụ: 5 → "năm", 5000 → "năm ngàn", 5000000 → "năm triệu"
 */
export function vietnameseIntegerWords(n: number): string {
  if (!Number.isFinite(n) || n < 0 || n > Number.MAX_SAFE_INTEGER) {
    return "";
  }
  const int = Math.floor(n);
  if (int === 0) return "không";

  const chunks: number[] = [];
  let x = int;
  while (x > 0) {
    chunks.push(x % 1000);
    x = Math.floor(x / 1000);
  }

  const segments: string[] = [];
  for (let i = chunks.length - 1; i >= 0; i--) {
    const chunk = chunks[i]!;
    if (chunk === 0) continue;
    const scale = SCALES[i] ?? "tỷ";
    const body = readUnder1000(chunk);
    segments.push(scale ? `${body} ${scale}`.trim() : body);
  }

  return segments.join(" ").replace(/\s+/g, " ").trim();
}

function capitalizeVi(s: string): string {
  if (!s) return s;
  return s.charAt(0).toLocaleUpperCase("vi-VN") + s.slice(1);
}

/**
 * Số tiền VND (nguyên) → "Năm triệu VND" (nhãn đọc tiền).
 */
export function vietnameseAmountVndLabel(amount: number): string {
  const words = vietnameseIntegerWords(amount);
  if (!words) return "";
  return `${capitalizeVi(words)} VND`;
}
