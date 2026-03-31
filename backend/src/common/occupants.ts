import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

const MAX_ADDITIONAL_OCCUPANTS = 30;

function isLooseEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

/** Tên người ở cùng từ JSON (mảng chuỗi hoặc `{ name: string }`). */
export function parseAdditionalOccupantNames(
  json: Prisma.JsonValue | null | undefined,
): string[] {
  if (json == null) return [];
  if (!Array.isArray(json)) return [];
  const out: string[] = [];
  for (const item of json) {
    if (typeof item === 'string') {
      const t = item.trim();
      if (t) out.push(t);
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      const raw = (item as { name?: unknown }).name;
      if (raw != null) {
        const t = String(raw).trim();
        if (t) out.push(t);
      }
    }
  }
  return out;
}

/**
 * Chuẩn hóa mảng lưu DB: hỗ trợ legacy (chuỗi) hoặc object { name, dateOfBirth?, phone?, email?, idNumber? }.
 * Các trường ngoài tên đều tùy chọn; bỏ qua phần tử không có tên.
 */
export function normalizeAdditionalOccupantsInput(
  raw: unknown,
): Prisma.InputJsonValue {
  if (raw == null) {
    return [];
  }
  if (!Array.isArray(raw)) {
    throw new BadRequestException(
      'additionalOccupants phải là mảng (có thể rỗng).',
    );
  }
  if (raw.length > MAX_ADDITIONAL_OCCUPANTS) {
    throw new BadRequestException(
      `Tối đa ${MAX_ADDITIONAL_OCCUPANTS} người ở cùng mỗi lần khai báo.`,
    );
  }
  const out: Prisma.JsonObject[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const n = item.trim();
      if (n) {
        out.push({ name: n });
      }
      continue;
    }
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      const o = item as Record<string, unknown>;
      const name = o.name != null ? String(o.name).trim() : '';
      if (!name) {
        continue;
      }
      const row: Prisma.JsonObject = { name };
      const dobRaw =
        o.dateOfBirth != null ? String(o.dateOfBirth).trim() : '';
      if (dobRaw) {
        row.dateOfBirth = dobRaw.slice(0, 10);
      }
      const phone = o.phone != null ? String(o.phone).trim() : '';
      if (phone) {
        row.phone = phone;
      }
      const email = o.email != null ? String(o.email).trim() : '';
      if (email) {
        if (!isLooseEmail(email)) {
          throw new BadRequestException(`Email người ở cùng không hợp lệ.`);
        }
        row.email = email;
      }
      const idNumber = o.idNumber != null ? String(o.idNumber).trim() : '';
      if (idNumber) {
        row.idNumber = idNumber;
      }
      out.push(row);
    }
  }
  return out;
}

export function additionalOccupantsCount(
  json: Prisma.JsonValue | null | undefined,
): number {
  return parseAdditionalOccupantNames(json).length;
}

/** 1 (khách ký HĐ) + số người ở cùng trong JSON */
export function tenantOccupantTotal(tenant: {
  additionalOccupants?: Prisma.JsonValue | null;
} | null | undefined): number {
  if (!tenant) return 0;
  return 1 + additionalOccupantsCount(tenant.additionalOccupants);
}
