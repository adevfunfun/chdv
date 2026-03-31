import { getVietnamYMD, vnMonthUtcHalfOpenRange } from './vn-date';

/** Số ngày trong tháng dương lịch (tháng 1–12). */
export function daysInCalendarMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

/**
 * Cửa sổ nhắc ghi công tơ tổng tòa (VN):
 * từ (ngày thu − 2) đến hết tháng; cộng 7 ngày đầu tháng (kỳ sang tháng mới).
 */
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

/** Chưa ghi đủ chỉ số tổng tòa trong tháng dương lịch VN (vy, vm). */
export function propertyNeedsMainMeterThisVNMonth(
  p: {
    mainMeterReadingAt: Date | null;
    mainElectricityReading: unknown;
    mainWaterReading: unknown;
  },
  vy: number,
  vm: number,
): boolean {
  const num = (v: unknown): number | null => {
    if (v == null) return null;
    if (typeof v === 'number') return v;
    if (typeof v === 'object' && 'toNumber' in v && typeof v.toNumber === 'function') {
      return (v as { toNumber: () => number }).toNumber();
    }
    return null;
  };
  if (num(p.mainElectricityReading) == null || num(p.mainWaterReading) == null) {
    return true;
  }
  const { start } = vnMonthUtcHalfOpenRange(vy, vm);
  if (p.mainMeterReadingAt == null || p.mainMeterReadingAt < start) {
    return true;
  }
  return false;
}
