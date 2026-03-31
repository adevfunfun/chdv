/** Đồng bộ logic với backend `common/occupants` — đếm khách chính + người ở cùng (JSON). */

export type AdditionalOccupantDetail = {
  name: string;
  dateOfBirth?: string;
  phone?: string;
  email?: string;
  idNumber?: string;
};

function str(v: unknown): string {
  if (v == null) return "";
  return String(v).trim();
}

export function parseAdditionalOccupantNames(json: unknown): string[] {
  if (json == null) return [];
  if (!Array.isArray(json)) return [];
  const out: string[] = [];
  for (const item of json) {
    if (typeof item === "string") {
      const t = item.trim();
      if (t) out.push(t);
    } else if (item && typeof item === "object" && !Array.isArray(item)) {
      const raw = (item as { name?: unknown }).name;
      if (raw != null) {
        const t = String(raw).trim();
        if (t) out.push(t);
      }
    }
  }
  return out;
}

/** Đọc đầy đủ từng người ở cùng (legacy: chỉ chuỗi tên). */
export function parseAdditionalOccupantsDetailed(
  json: unknown,
): AdditionalOccupantDetail[] {
  if (json == null) return [];
  if (!Array.isArray(json)) return [];
  const out: AdditionalOccupantDetail[] = [];
  for (const item of json) {
    if (typeof item === "string") {
      const t = item.trim();
      if (t) out.push({ name: t });
      continue;
    }
    if (item && typeof item === "object" && !Array.isArray(item)) {
      const o = item as Record<string, unknown>;
      const name = str(o.name);
      if (!name) continue;
      const row: AdditionalOccupantDetail = { name };
      const dob = str(o.dateOfBirth).slice(0, 10);
      if (dob) row.dateOfBirth = dob;
      const phone = str(o.phone);
      if (phone) row.phone = phone;
      const email = str(o.email);
      if (email) row.email = email;
      const idNumber = str(o.idNumber);
      if (idNumber) row.idNumber = idNumber;
      out.push(row);
    }
  }
  return out;
}

export function additionalOccupantsCount(json: unknown): number {
  return parseAdditionalOccupantNames(json).length;
}

/** Có HĐ active: 1 + số người ở cùng. Không có tenant → 0 */
export function occupantTotalForTenant(additionalOccupants: unknown): number {
  return 1 + additionalOccupantsCount(additionalOccupants);
}
