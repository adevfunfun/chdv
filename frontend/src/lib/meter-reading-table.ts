/** Dữ liệu tối thiểu để gom điện/nước cùng hàng theo phút ghi (local). */
export type MeterReadingTableSource = {
  id?: string;
  type: string;
  oldReading: number;
  newReading: number;
  usage: number;
  readingDate: string;
  photoUrl?: string | null;
};

export type MeterReadingTableRow = {
  timeLabel: string;
  sortTs: number;
  electricity?: MeterReadingTableSource;
  water?: MeterReadingTableSource;
};

export type PropertyMeterReadingTableRow = MeterReadingTableRow & {
  roomId: string;
  roomNumber: string;
};

export function formatMeterDateTimeVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function minuteBucketKey(readingDate: string): { key: string; ts: number } {
  const d = new Date(readingDate);
  const ts = d.getTime();
  if (Number.isNaN(ts)) {
    return { key: readingDate, ts: NaN };
  }
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return { key: `${y}-${mo}-${day} ${h}:${min}`, ts };
}

/** Gom điện + nước cùng một hàng theo phút ghi (local). */
export function buildMeterReadingTableRows(
  readings: readonly MeterReadingTableSource[],
): MeterReadingTableRow[] {
  const buckets = new Map<
    string,
    { sortTs: number; electricity?: MeterReadingTableSource; water?: MeterReadingTableSource }
  >();

  for (const m of readings) {
    const { key, ts } = minuteBucketKey(m.readingDate);
    const cur = buckets.get(key) ?? { sortTs: ts };
    if (!Number.isNaN(ts) && ts > cur.sortTs) {
      cur.sortTs = ts;
    }

    if (m.type === "ELECTRICITY") {
      const prev = cur.electricity;
      if (
        !prev ||
        new Date(m.readingDate).getTime() > new Date(prev.readingDate).getTime()
      ) {
        cur.electricity = m;
      }
    }
    if (m.type === "WATER") {
      const prev = cur.water;
      if (
        !prev ||
        new Date(m.readingDate).getTime() > new Date(prev.readingDate).getTime()
      ) {
        cur.water = m;
      }
    }
    buckets.set(key, cur);
  }

  return Array.from(buckets.values())
    .map((v) => {
      const ref = v.electricity ?? v.water;
      return {
        timeLabel: ref ? formatMeterDateTimeVi(ref.readingDate) : "",
        sortTs: v.sortTs,
        electricity: v.electricity,
        water: v.water,
      };
    })
    .filter((r) => r.electricity || r.water)
    .sort((a, b) => b.sortTs - a.sortTs);
}

export type PropertyMeterReadingSource = MeterReadingTableSource & {
  roomId: string;
  roomNumber: string;
};

/** Gom theo phòng + phút ghi; dùng cho lịch sử toàn tòa. */
export function buildPropertyMeterReadingTableRows(
  readings: readonly PropertyMeterReadingSource[],
): PropertyMeterReadingTableRow[] {
  const buckets = new Map<
    string,
    {
      sortTs: number;
      roomId: string;
      roomNumber: string;
      electricity?: MeterReadingTableSource;
      water?: MeterReadingTableSource;
    }
  >();

  for (const m of readings) {
    const { key: timeKey, ts } = minuteBucketKey(m.readingDate);
    const key = `${m.roomId}\t${timeKey}`;
    const cur =
      buckets.get(key) ?? {
        sortTs: ts,
        roomId: m.roomId,
        roomNumber: m.roomNumber,
      };
    if (!Number.isNaN(ts) && ts > cur.sortTs) {
      cur.sortTs = ts;
    }
    cur.roomNumber = m.roomNumber;

    if (m.type === "ELECTRICITY") {
      const prev = cur.electricity;
      if (
        !prev ||
        new Date(m.readingDate).getTime() > new Date(prev.readingDate).getTime()
      ) {
        cur.electricity = m;
      }
    }
    if (m.type === "WATER") {
      const prev = cur.water;
      if (
        !prev ||
        new Date(m.readingDate).getTime() > new Date(prev.readingDate).getTime()
      ) {
        cur.water = m;
      }
    }
    buckets.set(key, cur);
  }

  return Array.from(buckets.values())
    .map((v) => {
      const ref = v.electricity ?? v.water;
      return {
        roomId: v.roomId,
        roomNumber: v.roomNumber,
        timeLabel: ref ? formatMeterDateTimeVi(ref.readingDate) : "",
        sortTs: v.sortTs,
        electricity: v.electricity,
        water: v.water,
      };
    })
    .filter((r) => r.electricity || r.water)
    .sort((a, b) => b.sortTs - a.sortTs);
}

export function meterCellText(m?: MeterReadingTableSource): string {
  if (!m) return "—";
  return `${m.oldReading} → ${m.newReading} · +${m.usage}`;
}
