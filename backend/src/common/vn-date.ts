/** Ngày theo múi giờ Việt Nam (Asia/Ho_Chi_Minh) */

export function getVietnamYMD(d: Date): { y: number; m: number; d: number } {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts: Record<string, string> = {};
  for (const p of fmt.formatToParts(d)) {
    if (p.type !== 'literal') {
      parts[p.type] = p.value;
    }
  }
  return {
    y: Number(parts.year),
    m: Number(parts.month),
    d: Number(parts.day),
  };
}

/** Ngày mai theo lịch VN (để biết «ngày mai có phải ngày thu tiền không»). */
export function vnTomorrow(now: Date = new Date()) {
  return getVietnamYMD(new Date(now.getTime() + 86400000));
}

/**
 * Hôm nay (VN) có phải đúng «trước ngày thu tiền 1 ngày» không:
 * ngày mai (VN) trùng `rentDay` (1–28).
 */
export function isDayBeforeMonthlyRentDayInVN(
  now: Date,
  rentDay: number | null | undefined,
): boolean {
  if (rentDay == null || rentDay < 1 || rentDay > 28) {
    return false;
  }
  const t = vnTomorrow(now);
  return t.d === rentDay;
}

/** Khoảng [start, endExclusive) UTC tương ứng tháng dương lịch VN (vy, vm). */
export function vnMonthUtcHalfOpenRange(
  vy: number,
  vm: number,
): { start: Date; endExclusive: Date } {
  const pad = (n: number) => String(n).padStart(2, '0');
  const next = vm === 12 ? { y: vy + 1, m: 1 } : { y: vy, m: vm + 1 };
  const start = new Date(`${vy}-${pad(vm)}-01T00:00:00+07:00`);
  const endExclusive = new Date(
    `${next.y}-${pad(next.m)}-01T00:00:00+07:00`,
  );
  return { start, endExclusive };
}
