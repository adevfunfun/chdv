"use client";

import type { AdditionalOccupantDetail } from "@/lib/occupants";
import { parseAdditionalOccupantsDetailed } from "@/lib/occupants";

export type TenantFullFormValues = {
  name: string;
  phone: string;
  email: string;
  idNumber: string;
  dateOfBirth: string;
  vehicles: { plate: string; model: string }[];
  additionalOccupants: AdditionalOccupantDetail[];
};

export function emptyTenantFullForm(): TenantFullFormValues {
  return {
    name: "",
    phone: "",
    email: "",
    idNumber: "",
    dateOfBirth: "",
    vehicles: [],
    additionalOccupants: [],
  };
}

function normalizeVehicles(raw: unknown): { plate: string; model: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((v) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const o = v as Record<string, unknown>;
      return {
        plate: String(o.plate ?? "").trim(),
        model: String(o.model ?? "").trim(),
      };
    }
    return { plate: "", model: "" };
  });
}

export function apiTenantToFormValues(t: {
  name: string;
  phone: string;
  email?: string | null;
  idNumber?: string | null;
  dateOfBirth?: string | null;
  vehicles?: unknown;
  additionalOccupants?: unknown;
}): TenantFullFormValues {
  return {
    name: t.name ?? "",
    phone: t.phone ?? "",
    email: (t.email ?? "").trim(),
    idNumber: (t.idNumber ?? "").trim(),
    dateOfBirth: t.dateOfBirth ? String(t.dateOfBirth).slice(0, 10) : "",
    vehicles: normalizeVehicles(t.vehicles),
    additionalOccupants: parseAdditionalOccupantsDetailed(t.additionalOccupants),
  };
}

/** Payload gửi POST /tenants hoặc PATCH /tenants/:id (đủ trường để đồng bộ form ↔ API). */
export function tenantFormValuesToApiBody(
  f: TenantFullFormValues,
  mode: "create" | "update",
): Record<string, unknown> {
  const vehicles = f.vehicles
    .filter((v) => v.plate.trim() || v.model.trim())
    .map((v) => ({
      plate: v.plate.trim(),
      model: v.model.trim(),
    }));
  const additionalOccupants = f.additionalOccupants
    .filter((o) => o.name.trim())
    .map((o) => {
      const row: Record<string, string> = { name: o.name.trim() };
      if (o.dateOfBirth?.trim()) {
        row.dateOfBirth = o.dateOfBirth.trim().slice(0, 10);
      }
      if (o.phone?.trim()) row.phone = o.phone.trim();
      if (o.email?.trim()) row.email = o.email.trim();
      if (o.idNumber?.trim()) row.idNumber = o.idNumber.trim();
      return row;
    });

  if (mode === "create") {
    return {
      name: f.name.trim(),
      phone: f.phone.trim(),
      ...(f.email.trim() ? { email: f.email.trim() } : {}),
      ...(f.dateOfBirth.trim() ? { dateOfBirth: f.dateOfBirth.trim() } : {}),
      ...(f.idNumber.trim() ? { idNumber: f.idNumber.trim() } : {}),
      ...(vehicles.length ? { vehicles } : {}),
      additionalOccupants,
    };
  }

  return {
    name: f.name.trim(),
    phone: f.phone.trim(),
    email: f.email.trim() ? f.email.trim() : null,
    dateOfBirth: f.dateOfBirth.trim() || null,
    idNumber: f.idNumber.trim() ? f.idNumber.trim() : null,
    vehicles,
    additionalOccupants,
  };
}

type Props = {
  values: TenantFullFormValues;
  onChange: (next: TenantFullFormValues) => void;
  disabled?: boolean;
};

export function TenantFullFormFields({ values, onChange, disabled }: Props) {
  function set<K extends keyof TenantFullFormValues>(
    key: K,
    v: TenantFullFormValues[K],
  ) {
    onChange({ ...values, [key]: v });
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">Họ tên *</label>
          <input
            required
            disabled={disabled}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">
            Điện thoại *
          </label>
          <input
            required
            minLength={5}
            disabled={disabled}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            value={values.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">Email</label>
          <input
            type="email"
            disabled={disabled}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="tu@chon.com"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">
            Ngày sinh
          </label>
          <input
            type="date"
            disabled={disabled}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            value={values.dateOfBirth}
            onChange={(e) => set("dateOfBirth", e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">
            CCCD / CMND
          </label>
          <input
            disabled={disabled}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
            value={values.idNumber}
            onChange={(e) => set("idNumber", e.target.value)}
          />
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-slate-700">
            Xe / phương tiện
          </label>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              set("vehicles", [...values.vehicles, { plate: "", model: "" }])
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            + Thêm xe
          </button>
        </div>
        {values.vehicles.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">Chưa khai báo xe.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {values.vehicles.map((v, i) => (
              <li
                key={i}
                className="flex flex-wrap items-end gap-2 rounded-lg border border-slate-100 bg-slate-50/80 p-3"
              >
                <div className="min-w-[120px] flex-1">
                  <span className="text-[10px] font-medium text-slate-500">
                    Biển số
                  </span>
                  <input
                    disabled={disabled}
                    className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-sm"
                    value={v.plate}
                    onChange={(e) => {
                      const next = [...values.vehicles];
                      next[i] = { ...next[i], plate: e.target.value };
                      set("vehicles", next);
                    }}
                    placeholder="51A-12345"
                  />
                </div>
                <div className="min-w-[140px] flex-1">
                  <span className="text-[10px] font-medium text-slate-500">
                    Loại xe
                  </span>
                  <input
                    disabled={disabled}
                    className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-sm"
                    value={v.model}
                    onChange={(e) => {
                      const next = [...values.vehicles];
                      next[i] = { ...next[i], model: e.target.value };
                      set("vehicles", next);
                    }}
                    placeholder="Honda Vision"
                  />
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    set(
                      "vehicles",
                      values.vehicles.filter((_, j) => j !== i),
                    )
                  }
                  className="shrink-0 rounded px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                >
                  Xóa
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-slate-700">
            Người ở cùng
          </label>
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              set("additionalOccupants", [
                ...values.additionalOccupants,
                {
                  name: "",
                  dateOfBirth: "",
                  phone: "",
                  email: "",
                  idNumber: "",
                },
              ])
            }
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            + Thêm người
          </button>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Mỗi dòng: họ tên (bắt buộc); ngày sinh, SĐT, email, CCCD là tuỳ chọn.
        </p>
        {values.additionalOccupants.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">Chưa khai báo.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {values.additionalOccupants.map((o, i) => (
              <li
                key={i}
                className="rounded-xl border border-slate-100 bg-slate-50/80 p-3"
              >
                <div className="mb-2 flex justify-end">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      set(
                        "additionalOccupants",
                        values.additionalOccupants.filter((_, j) => j !== i),
                      )
                    }
                    className="text-xs text-rose-600 hover:underline disabled:opacity-50"
                  >
                    Xóa dòng
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <span className="text-[10px] font-medium text-slate-500">
                      Họ tên *
                    </span>
                    <input
                      disabled={disabled}
                      className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      value={o.name}
                      onChange={(e) => {
                        const next = [...values.additionalOccupants];
                        next[i] = { ...next[i], name: e.target.value };
                        set("additionalOccupants", next);
                      }}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-slate-500">
                      Ngày sinh
                    </span>
                    <input
                      type="date"
                      disabled={disabled}
                      className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      value={o.dateOfBirth ?? ""}
                      onChange={(e) => {
                        const next = [...values.additionalOccupants];
                        next[i] = { ...next[i], dateOfBirth: e.target.value };
                        set("additionalOccupants", next);
                      }}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-slate-500">
                      Điện thoại
                    </span>
                    <input
                      disabled={disabled}
                      className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      value={o.phone ?? ""}
                      onChange={(e) => {
                        const next = [...values.additionalOccupants];
                        next[i] = { ...next[i], phone: e.target.value };
                        set("additionalOccupants", next);
                      }}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-slate-500">
                      Email
                    </span>
                    <input
                      type="email"
                      disabled={disabled}
                      className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      value={o.email ?? ""}
                      onChange={(e) => {
                        const next = [...values.additionalOccupants];
                        next[i] = { ...next[i], email: e.target.value };
                        set("additionalOccupants", next);
                      }}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-slate-500">
                      CCCD / CMND
                    </span>
                    <input
                      disabled={disabled}
                      className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      value={o.idNumber ?? ""}
                      onChange={(e) => {
                        const next = [...values.additionalOccupants];
                        next[i] = { ...next[i], idNumber: e.target.value };
                        set("additionalOccupants", next);
                      }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
