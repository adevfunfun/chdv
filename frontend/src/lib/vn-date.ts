/** Ngày theo múi giờ Việt Nam — đồng bộ với backend `common/vn-date.ts` */

export function getVietnamYMD(d: Date): { y: number; m: number; d: number } {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts: Record<string, string> = {};
  for (const p of fmt.formatToParts(d)) {
    if (p.type !== "literal") {
      parts[p.type] = p.value;
    }
  }
  return {
    y: Number(parts.year),
    m: Number(parts.month),
    d: Number(parts.day),
  };
}

export function vnTomorrow(now: Date = new Date()) {
  return getVietnamYMD(new Date(now.getTime() + 86400000));
}

export function isDayBeforeMonthlyRentDayInVN(
  now: Date,
  rentDay: number | null | undefined,
): boolean {
  if (rentDay == null || rentDay < 1 || rentDay > 28) {
    return false;
  }
  return vnTomorrow(now).d === rentDay;
}

export function vnMonthUtcHalfOpenRange(
  vy: number,
  vm: number,
): { start: Date; endExclusive: Date } {
  const pad = (n: number) => String(n).padStart(2, "0");
  const next = vm === 12 ? { y: vy + 1, m: 1 } : { y: vy, m: vm + 1 };
  const start = new Date(`${vy}-${pad(vm)}-01T00:00:00+07:00`);
  const endExclusive = new Date(
    `${next.y}-${pad(next.m)}-01T00:00:00+07:00`,
  );
  return { start, endExclusive };
}

export function daysInCalendarMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

/** Từ (ngày thu − 2) đến hết tháng VN; cộng 7 ngày đầu tháng (sang kỳ mới). */
export function isInMainMeterReminderWindowVN(
  now: Date,
  rentDay: number | null | undefined,
): boolean {
  if (rentDay == null || rentDay < 1 || rentDay > 28) {
    return false;
  }
  const { y, m, d } = getVietnamYMD(now);
  const startDay = Math.max(1, rentDay - 2);
  const dim = daysInCalendarMonth(y, m);
  if (d >= startDay && d <= dim) {
    return true;
  }
  if (d <= 7 && d < startDay) {
    return true;
  }
  return false;
}

export function isPastOrOnRentCollectionDayVN(
  now: Date,
  rentDay: number | null | undefined,
): boolean {
  if (rentDay == null || rentDay < 1 || rentDay > 28) {
    return false;
  }
  return getVietnamYMD(now).d >= rentDay;
}

export function propertyNeedsMainMeterThisVNMonth(
  p: {
    mainMeterReadingAt?: string | null;
    mainElectricityReading?: number | null;
    mainWaterReading?: number | null;
  },
  vy: number,
  vm: number,
): boolean {
  if (
    p.mainElectricityReading == null ||
    p.mainWaterReading == null
  ) {
    return true;
  }
  const { start } = vnMonthUtcHalfOpenRange(vy, vm);
  if (!p.mainMeterReadingAt) {
    return true;
  }
  if (new Date(p.mainMeterReadingAt) < start) {
    return true;
  }
  return false;
}
