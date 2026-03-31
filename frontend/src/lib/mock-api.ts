/**
 * Router mock API — dùng khi NEXT_PUBLIC_USE_MOCK=true
 */

import {
  DEMO_CONTRACTS,
  DEMO_DEBTS,
  DEMO_IMG,
  DEMO_METERS,
  DEMO_ROOM_SLIDE_URLS,
  DEMO_PROPERTIES,
  DEMO_REMINDERS,
  DEMO_ROOMS,
  DEMO_TICKETS,
  DEMO_TENANTS,
  type DemoBilling,
  type DemoContract,
  type DemoProperty,
  type DemoReminder,
  type DemoRoom,
  type DemoTenant,
  type RoomStatus,
  propertyById,
  tenantById,
} from "./demo-data";
import { occupantTotalForTenant, parseAdditionalOccupantNames } from "./occupants";
import {
  getVietnamYMD,
  isDayBeforeMonthlyRentDayInVN,
  isInMainMeterReminderWindowVN,
  isPastOrOnRentCollectionDayVN,
  propertyNeedsMainMeterThisVNMonth,
  vnMonthUtcHalfOpenRange,
} from "./vn-date";

function demoOccupantCountForRoom(roomId: string): number {
  const c = DEMO_CONTRACTS.find(
    (x) => x.roomId === roomId && x.status === "ACTIVE",
  );
  if (!c) return 0;
  const t = tenantById(c.tenantId);
  if (!t) return 0;
  return occupantTotalForTenant(t.additionalOccupants);
}

function mockPropertyBuildingOccupants(propertyId: string): number {
  return DEMO_ROOMS.filter((r) => r.propertyId === propertyId).reduce(
    (s, r) => s + demoOccupantCountForRoom(r.id),
    0,
  );
}

function syncDemoPropertyRoomCounts() {
  DEMO_PROPERTIES.forEach((p) => {
    p._count.rooms = DEMO_ROOMS.filter((r) => r.propertyId === p.id).length;
  });
}

function mockMeterSummaryForProperty(propertyId: string) {
  const roomIds = DEMO_ROOMS.filter((r) => r.propertyId === propertyId).map(
    (r) => r.id,
  );
  let sumRoomsElectricity = 0;
  let sumRoomsWater = 0;
  for (const rid of roomIds) {
    const eList = DEMO_METERS.filter(
      (m) => m.roomId === rid && m.type === "ELECTRICITY",
    ).sort(
      (a, b) =>
        new Date(b.readingDate).getTime() -
        new Date(a.readingDate).getTime(),
    );
    const wList = DEMO_METERS.filter(
      (m) => m.roomId === rid && m.type === "WATER",
    ).sort(
      (a, b) =>
        new Date(b.readingDate).getTime() -
        new Date(a.readingDate).getTime(),
    );
    if (eList[0]) sumRoomsElectricity += eList[0].newReading;
    if (wList[0]) sumRoomsWater += wList[0].newReading;
  }
  return { sumRoomsElectricity, sumRoomsWater };
}

function mockPropertyHasOccupiedMissingBilling(
  pid: string,
  y: number,
  m: number,
): boolean {
  for (const r of DEMO_ROOMS) {
    if (r.propertyId !== pid) continue;
    const c = DEMO_CONTRACTS.find(
      (x) => x.roomId === r.id && x.status === "ACTIVE",
    );
    if (!c) continue;
    if (!c.billings.some((b) => b.year === y && b.month === m)) {
      return true;
    }
  }
  return false;
}

function mockComputeRentCycle(
  p: DemoProperty,
  now: Date,
): {
  needsMainMeter: boolean;
  inMeterReminderWindow: boolean;
  showGenerateMonthlyBilling: boolean;
  billingYear: number;
  billingMonth: number;
} {
  const vn = getVietnamYMD(now);
  const missing = mockPropertyHasOccupiedMissingBilling(p.id, vn.y, vn.m);
  const inWin = isInMainMeterReminderWindowVN(
    now,
    p.rentCollectionDay ?? null,
  );
  const needsMeter = propertyNeedsMainMeterThisVNMonth(
    {
      mainMeterReadingAt: p.mainMeterReadingAt,
      mainElectricityReading: p.mainElectricityReading,
      mainWaterReading: p.mainWaterReading,
    },
    vn.y,
    vn.m,
  );
  const pastRent = isPastOrOnRentCollectionDayVN(
    now,
    p.rentCollectionDay ?? null,
  );
  const rd = p.rentCollectionDay;
  const showGenerateMonthlyBilling = Boolean(
    rd != null && rd >= 1 && rd <= 28 && missing && (inWin || pastRent),
  );
  return {
    needsMainMeter: needsMeter,
    inMeterReminderWindow: inWin,
    showGenerateMonthlyBilling,
    billingYear: vn.y,
    billingMonth: vn.m,
  };
}

function syncMockMainMeterReminders(now: Date) {
  const vn = getVietnamYMD(now);
  const suffix = `${vn.y}-${String(vn.m).padStart(2, "0")}`;
  for (const p of DEMO_PROPERTIES) {
    if (
      !isInMainMeterReminderWindowVN(now, p.rentCollectionDay ?? null)
    ) {
      continue;
    }
    if (
      !propertyNeedsMainMeterThisVNMonth(
        {
          mainMeterReadingAt: p.mainMeterReadingAt,
          mainElectricityReading: p.mainElectricityReading,
          mainWaterReading: p.mainWaterReading,
        },
        vn.y,
        vn.m,
      )
    ) {
      continue;
    }
    const entityRef = `${p.id}:${suffix}`;
    if (
      DEMO_REMINDERS.some(
        (r) =>
          r.type === "METER_MAIN_BUILDING" && r.entityRef === entityRef,
      )
    ) {
      continue;
    }
    DEMO_REMINDERS.push({
      id: `demo-rem-meter-${p.id}-${suffix}`,
      type: "METER_MAIN_BUILDING",
      message: `Ghi chỉ số công tơ tổng tòa «${p.name}» (điện + nước) — kỳ thu tháng ${vn.m}/${vn.y}.`,
      dueDate: now.toISOString(),
      isSent: false,
      assigneeName: "Ban quản lý",
      entityRef,
    });
  }
}

function mockEnsureMonthlyBillingsForProperty(
  propertyId: string,
  year?: number,
  month?: number,
): { created: number; skipped: number; year: number; month: number } {
  const vn = getVietnamYMD(new Date());
  let y = year ?? vn.y;
  let m = month ?? vn.m;
  if (year != null) {
    if (!Number.isFinite(year) || year < 2000 || year > 2100) {
      throw new Error("year không hợp lệ");
    }
    y = Math.floor(year);
  }
  if (month != null) {
    if (!Number.isFinite(month) || month < 1 || month > 12) {
      throw new Error("month không hợp lệ");
    }
    m = Math.floor(month);
  }
  const rooms = DEMO_ROOMS.filter((r) => r.propertyId === propertyId);
  let created = 0;
  let skipped = 0;
  const baseTs = Date.now();
  for (const room of rooms) {
    const c = DEMO_CONTRACTS.find(
      (x) => x.roomId === room.id && x.status === "ACTIVE",
    );
    if (!c) {
      skipped += 1;
      continue;
    }
    if (c.billings.some((b) => b.year === y && b.month === m)) {
      skipped += 1;
      continue;
    }
    const rent = room.price;
    const b: DemoBilling = {
      id: `demo-b-${baseTs}-${room.id}`,
      year: y,
      month: m,
      rent,
      electricity: 0,
      water: 0,
      services: 0,
      total: rent,
      paymentStatus: "UNPAID",
      payments: [],
    };
    c.billings.unshift(b);
    created += 1;
  }
  return { created, skipped, year: y, month: m };
}

function mockPropertyDetailPayload(p: DemoProperty) {
  const rooms = DEMO_ROOMS.filter((r) => r.propertyId === p.id);
  const total = rooms.length;
  const vacantRooms = rooms.filter((r) => r.status === "AVAILABLE").length;
  const fromRoom = rooms
    .slice()
    .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber))
    .flatMap((r) => [...r.images].sort((a, b) => a.sortOrder - b.sortOrder))
    .map((img) => img.url)[0];
  const storedCover = p.coverImageUrl?.trim();
  return {
    ...p,
    _count: { rooms: total },
    vacantRooms,
    ...mockPropertyRentStats(p.id),
    buildingOccupantCount: mockPropertyBuildingOccupants(p.id),
    coverImageUrl: storedCover || fromRoom || DEMO_IMG,
    coverImageStored: storedCover || null,
    description: p.description ?? "",
    galleryImageUrls: p.galleryImageUrls ?? [],
    videoUrls: p.videoUrls ?? [],
    meterSummary: mockMeterSummaryForProperty(p.id),
    mainElectricityReading: p.mainElectricityReading ?? null,
    mainWaterReading: p.mainWaterReading ?? null,
    mainMeterReadingAt: p.mainMeterReadingAt ?? null,
    mainElectricityPhotoUrl: p.mainElectricityPhotoUrl ?? null,
    mainWaterPhotoUrl: p.mainWaterPhotoUrl ?? null,
  };
}

export const DEMO_LS_PUBLIC_ROOMS = "chdv_demo_room_public";
const LS_PUBLIC = DEMO_LS_PUBLIC_ROOMS;

/** Bắn sau khi đổi public phòng (cùng tab có thể listen để refresh /listings) */
export const DEMO_PUBLIC_LISTINGS_CHANGED = "chdv-demo-public-listings-changed";

export function useMockApi(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCK === "true";
}

/** Ghi đè isPublic (bộ nhớ + localStorage trên client) */
const publicOverride: Record<string, boolean> = {};

function loadPublicFromStorage() {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(LS_PUBLIC);
    if (!raw) return;
    const o = JSON.parse(raw) as Record<string, boolean>;
    Object.assign(publicOverride, o);
  } catch {
    /* ignore */
  }
}

function savePublicToStorage() {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_PUBLIC, JSON.stringify(publicOverride));
  window.dispatchEvent(new CustomEvent(DEMO_PUBLIC_LISTINGS_CHANGED));
}

if (typeof window !== "undefined") {
  loadPublicFromStorage();
}

function effectiveIsPublic(room: DemoRoom): boolean {
  if (Object.prototype.hasOwnProperty.call(publicOverride, room.id)) {
    return publicOverride[room.id];
  }
  return room.isPublic;
}

const reminderSentOverride: Record<string, boolean> = {};

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

type GridVariant =
  | "occupied"
  | "available"
  | "expiring"
  | "maintenance"
  | "reserved";

function activeContract(roomId: string): DemoContract | undefined {
  return DEMO_CONTRACTS.find(
    (c) => c.roomId === roomId && c.status === "ACTIVE",
  );
}

/** Tổng phải thu (nợ + hóa đơn UNPAID còn lại) — đồng bộ với collect-preview */
function demoRoomMoneyState(roomId: string): {
  hasActiveContract: boolean;
  totalDue: number;
  paymentClear: boolean;
} {
  const c = activeContract(roomId);
  if (!c) {
    return { hasActiveContract: false, totalDue: 0, paymentClear: true };
  }
  const debts = DEMO_DEBTS.filter(
    (d) =>
      d.tenantId === c.tenantId &&
      d.roomId === roomId &&
      (d.status === "OUTSTANDING" || d.status === "PARTIAL"),
  );
  const debtTotal = debts.reduce((s, d) => s + d.amount, 0);
  const unpaid = c.billings.filter((b) => b.paymentStatus === "UNPAID");
  const billsTotal = unpaid.reduce((s, b) => {
    const paid = b.payments.reduce((x, p) => x + p.amount, 0);
    return s + Math.max(0, b.total - paid);
  }, 0);
  const totalDue = debtTotal + billsTotal;
  return {
    hasActiveContract: true,
    totalDue,
    paymentClear: totalDue < 0.01,
  };
}

/** Đồng bộ backend: căn có HĐ active, đã thu đủ vs còn phải thu */
function mockPropertyRentStats(propertyId: string) {
  let roomsRentClear = 0;
  let roomsRentDue = 0;
  for (const r of DEMO_ROOMS.filter((x) => x.propertyId === propertyId)) {
    const st = demoRoomMoneyState(r.id);
    if (!st.hasActiveContract) continue;
    if (st.paymentClear) roomsRentClear += 1;
    else roomsRentDue += 1;
  }
  return { roomsRentClear, roomsRentDue };
}

function mockDashboardRentCollection(): {
  roomsNeedingCollection: number;
  activeContractRoomBilling: number;
  collectionRatePercent: number | null;
} {
  let due = 0;
  let clear = 0;
  for (const r of DEMO_ROOMS) {
    const st = demoRoomMoneyState(r.id);
    if (!st.hasActiveContract) continue;
    if (st.paymentClear) clear += 1;
    else due += 1;
  }
  const activeContractRoomBilling = due + clear;
  const collectionRatePercent =
    activeContractRoomBilling === 0
      ? null
      : Math.round((clear / activeContractRoomBilling) * 1000) / 10;
  return {
    roomsNeedingCollection: due,
    activeContractRoomBilling,
    collectionRatePercent,
  };
}

function computeMockMeterReadingAlerts() {
  const now = new Date();
  const vn = getVietnamYMD(now);
  const { start, endExclusive } = vnMonthUtcHalfOpenRange(vn.y, vn.m);
  const items: {
    propertyId: string;
    propertyName: string;
    rentCollectionDay: number;
    roomsMissingMeters: {
      roomId: string;
      roomNumber: string;
      missingElectricity: boolean;
      missingWater: boolean;
    }[];
  }[] = [];

  for (const p of DEMO_PROPERTIES) {
    const rentDay = p.rentCollectionDay;
    if (rentDay == null) continue;
    if (!isDayBeforeMonthlyRentDayInVN(now, rentDay)) continue;

    const rooms = DEMO_ROOMS.filter(
      (r) =>
        r.propertyId === p.id &&
        r.status === "OCCUPIED" &&
        DEMO_CONTRACTS.some((c) => c.roomId === r.id && c.status === "ACTIVE"),
    );
    if (!rooms.length) continue;

    const sT = start.getTime();
    const eT = endExclusive.getTime();
    const readings = DEMO_METERS.filter((m) => {
      const t = new Date(m.readingDate).getTime();
      return (
        rooms.some((r) => r.id === m.roomId) && t >= sT && t < eT
      );
    });

    const roomsMissingMeters: {
      roomId: string;
      roomNumber: string;
      missingElectricity: boolean;
      missingWater: boolean;
    }[] = [];
    for (const rm of rooms) {
      const hasE = readings.some(
        (r) => r.roomId === rm.id && r.type === "ELECTRICITY",
      );
      const hasW = readings.some(
        (r) => r.roomId === rm.id && r.type === "WATER",
      );
      if (!hasE || !hasW) {
        roomsMissingMeters.push({
          roomId: rm.id,
          roomNumber: rm.roomNumber,
          missingElectricity: !hasE,
          missingWater: !hasW,
        });
      }
    }

    items.push({
      propertyId: p.id,
      propertyName: p.name,
      rentCollectionDay: rentDay,
      roomsMissingMeters,
    });
  }

  return {
    timezone: "Asia/Ho_Chi_Minh",
    billingYear: vn.y,
    billingMonth: vn.m,
    items,
  };
}

function demoCollectPreviewPayload(roomId: string) {
  const room = DEMO_ROOMS.find((r) => r.id === roomId);
  if (!room) {
    throw new Error("Không tìm thấy phòng");
  }
  const prop = propertyById(room.propertyId);
  const c = activeContract(roomId);
  if (!c) {
    return {
      roomId,
      roomNumber: room.roomNumber,
      property: prop ? { id: prop.id, name: prop.name } : null,
      hasActiveContract: false,
      tenant: null,
      contractId: null,
      debts: [],
      unpaidBillings: [],
      totalDue: 0,
      paymentClear: true,
    };
  }
  const tenant = tenantById(c.tenantId);
  const debts = DEMO_DEBTS.filter(
    (d) =>
      d.tenantId === c.tenantId &&
      d.roomId === roomId &&
      (d.status === "OUTSTANDING" || d.status === "PARTIAL"),
  )
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));
  const unpaidBillings = c.billings
    .filter((b) => b.paymentStatus === "UNPAID")
    .slice()
    .sort((a, b) => a.year - b.year || a.month - b.month)
    .map((b) => {
      const paidSum = b.payments.reduce((s, p) => s + p.amount, 0);
      return {
        id: b.id,
        year: b.year,
        month: b.month,
        rent: b.rent,
        electricity: b.electricity,
        water: b.water,
        services: b.services,
        total: b.total,
        paidSum,
        remaining: Math.max(0, b.total - paidSum),
      };
    });
  const debtTotal = debts.reduce((s, d) => s + d.amount, 0);
  const billsTotal = unpaidBillings.reduce((s, b) => s + b.remaining, 0);
  const totalDue = debtTotal + billsTotal;
  return {
    roomId,
    roomNumber: room.roomNumber,
    property: prop ? { id: prop.id, name: prop.name } : null,
    hasActiveContract: true,
    tenant: tenant
      ? { id: tenant.id, name: tenant.name, phone: tenant.phone }
      : null,
    contractId: c.id,
    debts: debts.map((d) => ({
      id: d.id,
      amount: d.amount,
      reason: d.reason,
      status: d.status,
    })),
    unpaidBillings,
    totalDue,
    paymentClear: totalDue < 0.01,
  };
}

function demoCollectApply(
  roomId: string,
  amountReceived: number,
  method: string,
) {
  const c = activeContract(roomId);
  if (!c) {
    throw new Error("Phòng không có hợp đồng đang hiệu lực");
  }
  let remaining = amountReceived;
  const debtRows = DEMO_DEBTS.filter(
    (d) =>
      d.tenantId === c.tenantId &&
      d.roomId === roomId &&
      (d.status === "OUTSTANDING" || d.status === "PARTIAL"),
  )
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));
  for (const d of debtRows) {
    if (remaining <= 0) {
      break;
    }
    if (d.amount < 0.01) {
      continue;
    }
    const pay = Math.min(remaining, d.amount);
    d.amount -= pay;
    remaining -= pay;
    if (d.amount < 0.01) {
      d.status = "SETTLED";
      d.amount = 0;
    } else {
      d.status = "PARTIAL";
    }
  }
  const unpaidSorted = c.billings
    .filter((b) => b.paymentStatus === "UNPAID")
    .slice()
    .sort((a, b) => a.year - b.year || a.month - b.month);
  for (const b of unpaidSorted) {
    if (remaining <= 0) {
      break;
    }
    const paidBefore = b.payments.reduce((s, p) => s + p.amount, 0);
    const need = b.total - paidBefore;
    if (need < 0.01) {
      continue;
    }
    const pay = Math.min(remaining, need);
    b.payments.push({
      amount: pay,
      method,
      paidAt: new Date().toISOString(),
    });
    remaining -= pay;
    const paidAfter = paidBefore + pay;
    b.paymentStatus =
      paidAfter >= b.total - 0.01 ? "PAID" : "UNPAID";
  }
}

function gridVariant(room: DemoRoom): GridVariant {
  if (room.status === "MAINTENANCE") return "maintenance";
  /** Giữ chỗ = tím trên sơ đồ, kể cả khi seed vẫn gắn HĐ ACTIVE */
  if (room.status === "RESERVED") return "reserved";
  const ac = activeContract(room.id);
  if (ac) {
    const end = new Date(ac.endDate);
    const now = new Date();
    const horizon = new Date(now);
    horizon.setDate(horizon.getDate() + 30);
    if (end <= horizon && end >= now) return "expiring";
    return "occupied";
  }
  if (room.status === "OCCUPIED") return "occupied";
  return "available";
}

function parsePath(path: string) {
  const q = path.indexOf("?");
  const pathname = q >= 0 ? path.slice(0, q) : path;
  const search = q >= 0 ? path.slice(q + 1) : "";
  return { pathname, params: new URLSearchParams(search) };
}

function jsonClone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

export type PublicListingRoom = {
  id: string;
  roomNumber: string;
  price: number;
  area: number;
  amenities: string[];
  property: {
    name: string;
    address: string;
    ward?: string | null;
    lat?: number | null;
    lng?: number | null;
  };
  images: { url: string }[];
  videoUrls?: string[];
};

/** Chi tiết phòng public (trang /listings/[id]) — không chứa hợp đồng / khách thuê */
export type PublicRoomDetail = {
  id: string;
  roomNumber: string;
  floor: number;
  price: number;
  area: number;
  amenities: string[];
  images: { url: string }[];
  videoUrls?: string[];
  property: {
    id: string;
    name: string;
    address: string;
    ward: string | null;
    lat?: number | null;
    lng?: number | null;
    numberOfFloors: number;
    description?: string | null;
    galleryImageUrls?: string[];
    videoUrls?: string[];
  };
};

/** Danh sách phòng public (AVAILABLE + isPublic) — dùng client & có thể gọi sau khi đồng bộ LS */
export function getPublicListingsDemo(): PublicListingRoom[] {
  if (typeof window !== "undefined") {
    loadPublicFromStorage();
  }
  return DEMO_ROOMS.filter(
    (r) => r.status === "AVAILABLE" && effectiveIsPublic(r),
  ).map((r) => {
    const p = propertyById(r.propertyId);
    return {
      id: r.id,
      roomNumber: r.roomNumber,
      price: r.price,
      area: r.area,
      amenities: r.amenities,
      property: {
        name: p?.name ?? "",
        address: p?.address ?? "",
        ward: p?.ward ?? null,
        lat: p?.lat ?? null,
        lng: p?.lng ?? null,
      },
      images: r.images.map((i) => ({ url: i.url })),
      videoUrls: r.videoUrls ?? [],
    };
  });
}

/** Chi tiết một phòng public; `null` nếu không tồn tại hoặc không được hiển thị */
export function getPublicRoomDetailDemo(id: string): PublicRoomDetail | null {
  if (typeof window !== "undefined") {
    loadPublicFromStorage();
  }
  const room = DEMO_ROOMS.find((r) => r.id === id);
  if (!room || room.status !== "AVAILABLE" || !effectiveIsPublic(room)) {
    return null;
  }
  const p = propertyById(room.propertyId);
  if (!p) return null;
  return {
    id: room.id,
    roomNumber: room.roomNumber,
    floor: room.floor,
    price: room.price,
    area: room.area,
    amenities: room.amenities,
    images: room.images.map((i) => ({ url: i.url })),
    videoUrls: room.videoUrls ?? [],
    property: {
      id: p.id,
      name: p.name,
      address: p.address,
      ward: p.ward ?? null,
      lat: p.lat ?? null,
      lng: p.lng ?? null,
      numberOfFloors: p.numberOfFloors,
      description: p.description ?? null,
      galleryImageUrls: p.galleryImageUrls ?? [],
      videoUrls: p.videoUrls ?? [],
    },
  };
}

const MOCK_ALL_PERMS = [
  "VIEW_ROOMS",
  "EDIT_ROOMS",
  "MANAGE_PAYMENTS",
  "VIEW_FINANCE",
  "MANAGE_USERS",
  "MANAGE_ROLES",
] as const;

type MockRoleState = {
  id: string;
  name: string;
  slug: string;
  isSystem: boolean;
  permissions: string[];
};

type MockUserState = {
  id: string;
  email: string;
  name: string;
  roleId: string;
  isActive: boolean;
  createdById: string | null;
  createdAt: string;
};

function initMockRoles(): MockRoleState[] {
  return [
    {
      id: "demo-role-owner",
      name: "Chủ sở hữu",
      slug: "owner",
      isSystem: true,
      permissions: [],
    },
    {
      id: "demo-role-admin",
      name: "Quản trị viên",
      slug: "admin",
      isSystem: true,
      permissions: [...MOCK_ALL_PERMS],
    },
    {
      id: "demo-role-sales",
      name: "Sales",
      slug: "sales",
      isSystem: true,
      permissions: ["VIEW_ROOMS", "EDIT_ROOMS"],
    },
  ];
}

let mockRoleState = initMockRoles();

function mockNowIso() {
  return new Date().toISOString();
}

function initMockUsers(): MockUserState[] {
  const t = mockNowIso();
  return [
    {
      id: "demo-u-owner",
      email: "owner@demo.com",
      name: "Chủ sở hữu Demo",
      roleId: "demo-role-owner",
      isActive: true,
      createdById: null,
      createdAt: t,
    },
    {
      id: "demo-u-admin",
      email: "admin@demo.com",
      name: "Quản trị viên Demo",
      roleId: "demo-role-admin",
      isActive: true,
      createdById: "demo-u-owner",
      createdAt: t,
    },
    {
      id: "demo-u-staff",
      email: "staff@demo.com",
      name: "Demo Sales",
      roleId: "demo-role-sales",
      isActive: true,
      createdById: "demo-u-admin",
      createdAt: t,
    },
  ];
}

let mockUserState = initMockUsers();

function mockSlugify(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "role";
}

function mockLoginPayload(email: string) {
  const e = email.toLowerCase().trim();
  const u = mockUserState.find((x) => x.email === e);
  if (!u || !u.isActive) {
    return {
      id: "demo-u-owner",
      email: e || "owner@demo.com",
      name: "Chủ sở hữu Demo",
      roleId: "demo-role-owner",
      roleSlug: "owner",
      roleName: "Chủ sở hữu",
      permissions: [...MOCK_ALL_PERMS],
    };
  }
  const role = mockRoleState.find((r) => r.id === u.roleId)!;
  const permissions =
    role.slug === "owner" ? [...MOCK_ALL_PERMS] : [...role.permissions];
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    roleId: role.id,
    roleSlug: role.slug,
    roleName: role.name,
    permissions,
  };
}

export async function mockApi<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  await delay(35);
  const method = (init.method ?? "GET").toUpperCase();
  const { pathname, params } = parsePath(path);
  const bodyStr =
    typeof init.body === "string" ? init.body : undefined;
  let bodyJson: Record<string, unknown> = {};
  if (bodyStr) {
    try {
      bodyJson = JSON.parse(bodyStr) as Record<string, unknown>;
    } catch {
      /* empty */
    }
  }

  if (method === "POST" && pathname === "/auth/login") {
    const email = String(bodyJson.email ?? "");
    const user = mockLoginPayload(email);
    return {
      access_token: "demo-mock-token",
      user,
    } as T;
  }

  if (method === "GET" && pathname === "/roles") {
    const list = mockRoleState.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      isSystem: r.isSystem,
      userCount: mockUserState.filter((u) => u.roleId === r.id).length,
      permissions: [...r.permissions],
      createdAt: mockNowIso(),
      updatedAt: mockNowIso(),
    }));
    return jsonClone(list) as T;
  }

  if (method === "POST" && pathname === "/roles") {
    const name = String(bodyJson.name ?? "").trim();
    if (!name) {
      throw new Error("Tên vai trò bắt buộc");
    }
    const slugRaw = String(bodyJson.slug ?? "").trim().toLowerCase();
    const slug = slugRaw || mockSlugify(name);
    if (mockRoleState.some((x) => x.slug === slug)) {
      throw new Error("Slug đã tồn tại");
    }
    const permissions = Array.isArray(bodyJson.permissions)
      ? (bodyJson.permissions as string[])
      : [];
    const nr: MockRoleState = {
      id: `demo-role-${Date.now()}`,
      name,
      slug,
      isSystem: false,
      permissions: [...permissions],
    };
    mockRoleState = [...mockRoleState, nr];
    return jsonClone({
      id: nr.id,
      name: nr.name,
      slug: nr.slug,
      isSystem: nr.isSystem,
      userCount: 0,
      permissions: [...nr.permissions],
      createdAt: mockNowIso(),
      updatedAt: mockNowIso(),
    }) as T;
  }

  const mockRolePath = pathname.match(/^\/roles\/([^/]+)$/);
  if (method === "PATCH" && mockRolePath) {
    const id = mockRolePath[1];
    const r = mockRoleState.find((x) => x.id === id);
    if (!r) {
      throw new Error("Không tìm thấy vai trò");
    }
    if (r.slug === "owner") {
      throw new Error("Không chỉnh sửa vai trò chủ sở hữu");
    }
    if (typeof bodyJson.name === "string" && bodyJson.name.trim()) {
      r.name = bodyJson.name.trim();
    }
    if (Array.isArray(bodyJson.permissions)) {
      r.permissions = [...(bodyJson.permissions as string[])];
    }
    return jsonClone({
      id: r.id,
      name: r.name,
      slug: r.slug,
      isSystem: r.isSystem,
      userCount: mockUserState.filter((u) => u.roleId === r.id).length,
      permissions: [...r.permissions],
      createdAt: mockNowIso(),
      updatedAt: mockNowIso(),
    }) as T;
  }

  if (method === "DELETE" && mockRolePath) {
    const id = mockRolePath[1];
    const r = mockRoleState.find((x) => x.id === id);
    if (!r) {
      throw new Error("Không tìm thấy vai trò");
    }
    if (r.isSystem) {
      throw new Error("Không xóa vai trò hệ thống");
    }
    if (mockUserState.some((u) => u.roleId === id)) {
      throw new Error("Còn nhân viên đang dùng vai trò này");
    }
    mockRoleState = mockRoleState.filter((x) => x.id !== id);
    return { ok: true } as T;
  }

  if (method === "GET" && pathname === "/users") {
    const list = mockUserState.map((u) => {
      const role = mockRoleState.find((x) => x.id === u.roleId)!;
      return {
        id: u.id,
        email: u.email,
        name: u.name,
        isActive: u.isActive,
        createdAt: u.createdAt,
        createdById: u.createdById,
        role: { id: role.id, name: role.name, slug: role.slug },
      };
    });
    return jsonClone(list) as T;
  }

  if (method === "POST" && pathname === "/users") {
    const email = String(bodyJson.email ?? "").toLowerCase().trim();
    const name = String(bodyJson.name ?? "").trim();
    const password = String(bodyJson.password ?? "");
    const roleId = String(bodyJson.roleId ?? "");
    if (!email || !name || password.length < 6 || !roleId) {
      throw new Error("Thiếu thông tin hoặc mật khẩu ngắn");
    }
    if (mockUserState.some((u) => u.email === email)) {
      throw new Error("Email đã tồn tại");
    }
    const role = mockRoleState.find((x) => x.id === roleId);
    if (!role) {
      throw new Error("Vai trò không hợp lệ");
    }
    if (role.slug === "owner") {
      throw new Error("Không gán vai trò chủ sở hữu");
    }
    const nu: MockUserState = {
      id: `demo-u-${Date.now()}`,
      email,
      name,
      roleId,
      isActive: true,
      createdById: "demo-u-owner",
      createdAt: mockNowIso(),
    };
    mockUserState = [...mockUserState, nu];
    return jsonClone({
      id: nu.id,
      email: nu.email,
      name: nu.name,
      isActive: nu.isActive,
      role: { id: role.id, name: role.name, slug: role.slug },
    }) as T;
  }

  const mockUserPath = pathname.match(/^\/users\/([^/]+)$/);
  if (method === "PATCH" && mockUserPath) {
    const id = mockUserPath[1];
    const u = mockUserState.find((x) => x.id === id);
    if (!u) {
      throw new Error("Không tìm thấy nhân viên");
    }
    const curRole = mockRoleState.find((x) => x.id === u.roleId)!;
    if (curRole.slug === "owner") {
      throw new Error("Không đổi tài khoản chủ sở hữu");
    }
    if (typeof bodyJson.roleId === "string" && bodyJson.roleId) {
      const nr = mockRoleState.find((x) => x.id === bodyJson.roleId);
      if (!nr || nr.slug === "owner") {
        throw new Error("Vai trò không hợp lệ");
      }
      u.roleId = bodyJson.roleId;
    }
    if (typeof bodyJson.isActive === "boolean") {
      u.isActive = bodyJson.isActive;
    }
    const role = mockRoleState.find((x) => x.id === u.roleId)!;
    return jsonClone({
      id: u.id,
      email: u.email,
      name: u.name,
      isActive: u.isActive,
      role: { id: role.id, name: role.name, slug: role.slug },
    }) as T;
  }

  const publicRoomDetailMatch = pathname.match(/^\/public\/rooms\/([^/]+)$/);
  if (method === "GET" && publicRoomDetailMatch) {
    const d = getPublicRoomDetailDemo(publicRoomDetailMatch[1]);
    if (!d) {
      throw new Error("Không tìm thấy phòng");
    }
    return jsonClone(d) as T;
  }

  if (method === "GET" && pathname === "/properties") {
    const now = new Date();
    syncMockMainMeterReminders(now);
    const list = DEMO_PROPERTIES.map((p) => {
      const rooms = DEMO_ROOMS.filter((r) => r.propertyId === p.id);
      const vacantRooms = rooms.filter((r) => r.status === "AVAILABLE").length;
      const total = rooms.length;
      const fromRoom = rooms
        .slice()
        .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber))
        .flatMap((r) => [...r.images].sort((a, b) => a.sortOrder - b.sortOrder))
        .map((img) => img.url)[0];
      const storedCover = p.coverImageUrl?.trim();
      const resolvedCover = storedCover || fromRoom || DEMO_IMG;
      const roomsSummary = rooms
        .slice()
        .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber))
        .map((r) => ({ id: r.id, roomNumber: r.roomNumber }));
      return {
        ...p,
        _count: { rooms: total },
        vacantRooms,
        rooms: roomsSummary,
        ...mockPropertyRentStats(p.id),
        buildingOccupantCount: mockPropertyBuildingOccupants(p.id),
        coverImageUrl: resolvedCover,
        coverImageStored: storedCover || null,
        description: p.description ?? "",
        galleryImageUrls: p.galleryImageUrls ?? [],
        videoUrls: p.videoUrls ?? [],
        rentCycle: mockComputeRentCycle(p, now),
      };
    });
    return jsonClone(list) as T;
  }

  if (method === "POST" && pathname === "/properties") {
    const gallery = Array.isArray(bodyJson.galleryImageUrls)
      ? (bodyJson.galleryImageUrls as unknown[])
          .map((u) => String(u).trim())
          .filter(Boolean)
      : [];
    const propVideos = Array.isArray(bodyJson.videoUrls)
      ? (bodyJson.videoUrls as unknown[])
          .map((u) => String(u).trim())
          .filter(Boolean)
      : [];
    const coverRaw = bodyJson.coverImageUrl
      ? String(bodyJson.coverImageUrl).trim()
      : "";
    const latRaw = bodyJson.lat;
    const lngRaw = bodyJson.lng;
    const p: DemoProperty = {
      id: `demo-p-${Date.now()}`,
      name: String(bodyJson.name ?? "").trim(),
      address: String(bodyJson.address ?? "").trim(),
      ward: bodyJson.ward ? String(bodyJson.ward) : undefined,
      lat: (() => {
        if (latRaw === undefined || latRaw === null || latRaw === "") {
          return undefined;
        }
        const n = Number(latRaw);
        return Number.isFinite(n) ? n : undefined;
      })(),
      lng: (() => {
        if (lngRaw === undefined || lngRaw === null || lngRaw === "") {
          return undefined;
        }
        const n = Number(lngRaw);
        return Number.isFinite(n) ? n : undefined;
      })(),
      numberOfFloors: Math.max(1, Number(bodyJson.numberOfFloors) || 1),
      _count: { rooms: 0 },
      description: bodyJson.description
        ? String(bodyJson.description).trim()
        : undefined,
      coverImageUrl: coverRaw || undefined,
      galleryImageUrls: gallery,
      videoUrls: propVideos,
      ...(() => {
        const rc = bodyJson.rentCollectionDay;
        if (rc === undefined || rc === null || rc === "") return {};
        const n = Number(rc);
        if (!Number.isFinite(n) || n < 1 || n > 28) return {};
        return { rentCollectionDay: Math.round(n) };
      })(),
    };
    DEMO_PROPERTIES.push(p);
    syncDemoPropertyRoomCounts();
    const resolvedCover = p.coverImageUrl || DEMO_IMG;
    return jsonClone({
      ...p,
      vacantRooms: 0,
      roomsRentClear: 0,
      roomsRentDue: 0,
      buildingOccupantCount: 0,
      coverImageUrl: resolvedCover,
      coverImageStored: p.coverImageUrl ?? null,
      description: p.description ?? "",
      galleryImageUrls: p.galleryImageUrls ?? [],
      videoUrls: p.videoUrls ?? [],
    }) as T;
  }

  const propertyIdPath = pathname.match(/^\/properties\/([^/]+)$/);
  if (method === "GET" && propertyIdPath) {
    const p = DEMO_PROPERTIES.find((x) => x.id === propertyIdPath[1]);
    if (!p) throw new Error("Không tìm thấy tòa nhà");
    return jsonClone(mockPropertyDetailPayload(p)) as T;
  }

  if (method === "PATCH" && propertyIdPath) {
    const p = DEMO_PROPERTIES.find((x) => x.id === propertyIdPath[1]);
    if (!p) throw new Error("Không tìm thấy tòa nhà");
    if (typeof bodyJson.name === "string" && bodyJson.name.trim()) {
      p.name = bodyJson.name.trim();
    }
    if (typeof bodyJson.address === "string" && bodyJson.address.trim()) {
      p.address = bodyJson.address.trim();
    }
    if (bodyJson.ward !== undefined) {
      p.ward = bodyJson.ward ? String(bodyJson.ward) : undefined;
    }
    if (bodyJson.numberOfFloors !== undefined) {
      p.numberOfFloors = Math.max(1, Number(bodyJson.numberOfFloors) || 1);
    }
    if (bodyJson.description !== undefined) {
      const d = String(bodyJson.description).trim();
      p.description = d || undefined;
    }
    if (bodyJson.coverImageUrl !== undefined) {
      const c = String(bodyJson.coverImageUrl).trim();
      p.coverImageUrl = c || undefined;
    }
    if (bodyJson.galleryImageUrls !== undefined) {
      p.galleryImageUrls = Array.isArray(bodyJson.galleryImageUrls)
        ? (bodyJson.galleryImageUrls as unknown[])
            .map((u) => String(u).trim())
            .filter(Boolean)
        : [];
    }
    if (bodyJson.videoUrls !== undefined) {
      p.videoUrls = Array.isArray(bodyJson.videoUrls)
        ? (bodyJson.videoUrls as unknown[])
            .map((u) => String(u).trim())
            .filter(Boolean)
        : [];
    }
    if (bodyJson.lat !== undefined) {
      const v = bodyJson.lat;
      p.lat =
        v === null || v === ""
          ? undefined
          : Number.isFinite(Number(v))
            ? Number(v)
            : undefined;
    }
    if (bodyJson.lng !== undefined) {
      const v = bodyJson.lng;
      p.lng =
        v === null || v === ""
          ? undefined
          : Number.isFinite(Number(v))
            ? Number(v)
            : undefined;
    }
    if (bodyJson.mainElectricityReading !== undefined) {
      p.mainElectricityReading = Number(bodyJson.mainElectricityReading) || 0;
    }
    if (bodyJson.mainWaterReading !== undefined) {
      p.mainWaterReading = Number(bodyJson.mainWaterReading) || 0;
    }
    if (bodyJson.mainMeterReadingAt !== undefined) {
      p.mainMeterReadingAt = bodyJson.mainMeterReadingAt
        ? String(bodyJson.mainMeterReadingAt)
        : undefined;
    }
    if (bodyJson.mainElectricityPhotoUrl !== undefined) {
      const s = String(bodyJson.mainElectricityPhotoUrl ?? "").trim();
      p.mainElectricityPhotoUrl = s || undefined;
    }
    if (bodyJson.mainWaterPhotoUrl !== undefined) {
      const s = String(bodyJson.mainWaterPhotoUrl ?? "").trim();
      p.mainWaterPhotoUrl = s || undefined;
    }
    if (bodyJson.rentCollectionDay !== undefined) {
      const v = bodyJson.rentCollectionDay;
      if (v === null || v === "") {
        p.rentCollectionDay = undefined;
      } else {
        const n = Number(v);
        if (Number.isFinite(n) && n >= 1 && n <= 28) {
          p.rentCollectionDay = Math.round(n);
        }
      }
    }
    return jsonClone(mockPropertyDetailPayload(p)) as T;
  }

  if (method === "DELETE" && propertyIdPath) {
    const id = propertyIdPath[1];
    const idx = DEMO_PROPERTIES.findIndex((x) => x.id === id);
    if (idx < 0) throw new Error("Không tìm thấy tòa nhà");
    const roomIds = DEMO_ROOMS.filter((r) => r.propertyId === id).map(
      (r) => r.id,
    );
    for (let i = DEMO_CONTRACTS.length - 1; i >= 0; i--) {
      if (roomIds.includes(DEMO_CONTRACTS[i].roomId)) {
        DEMO_CONTRACTS.splice(i, 1);
      }
    }
    for (let i = DEMO_ROOMS.length - 1; i >= 0; i--) {
      if (DEMO_ROOMS[i].propertyId === id) DEMO_ROOMS.splice(i, 1);
    }
    DEMO_PROPERTIES.splice(idx, 1);
    syncDemoPropertyRoomCounts();
    return { ok: true } as T;
  }

  const meterPropertyPath = pathname.match(/^\/meter-readings\/property\/([^/]+)$/);
  if (method === "GET" && meterPropertyPath) {
    const pid = meterPropertyPath[1];
    const roomIds = new Set(
      DEMO_ROOMS.filter((r) => r.propertyId === pid).map((r) => r.id),
    );
    const rows = DEMO_METERS.filter((m) => roomIds.has(m.roomId))
      .map((m) => ({
        ...m,
        roomNumber:
          DEMO_ROOMS.find((r) => r.id === m.roomId)?.roomNumber ?? "",
      }))
      .sort(
        (a, b) =>
          new Date(b.readingDate).getTime() -
          new Date(a.readingDate).getTime(),
      );
    return jsonClone(rows) as T;
  }

  const meterRoomPath = pathname.match(/^\/meter-readings\/room\/([^/]+)$/);
  if (method === "GET" && meterRoomPath) {
    const rid = meterRoomPath[1];
    const rows = DEMO_METERS.filter((m) => m.roomId === rid).sort(
      (a, b) =>
        new Date(b.readingDate).getTime() -
          new Date(a.readingDate).getTime() || b.id.localeCompare(a.id),
    );
    return jsonClone(rows) as T;
  }

  if (method === "POST" && pathname === "/meter-readings") {
    const roomId = String(bodyJson.roomId ?? "");
    const room = DEMO_ROOMS.find((r) => r.id === roomId);
    if (!room) throw new Error("Không tìm thấy phòng");
    const type = String(bodyJson.type ?? "");
    const oldReading = Number(bodyJson.oldReading) || 0;
    const newReading = Number(bodyJson.newReading) || 0;
    if (newReading < oldReading) {
      throw new Error("Chỉ số mới phải ≥ chỉ số cũ");
    }
    const row = {
      id: `demo-m-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      roomId,
      type,
      oldReading,
      newReading,
      usage: newReading - oldReading,
      readingDate: bodyJson.readingDate
        ? String(bodyJson.readingDate)
        : new Date().toISOString(),
      photoUrl: bodyJson.photoUrl
        ? String(bodyJson.photoUrl)
        : undefined,
    };
    DEMO_METERS.push(row);
    mockEnsureMonthlyBillingsForProperty(room.propertyId);
    return jsonClone(row) as T;
  }

  const meterPatchPath = pathname.match(/^\/meter-readings\/([^/]+)$/);
  if (method === "PATCH" && meterPatchPath) {
    const mid = meterPatchPath[1];
    const m = DEMO_METERS.find((x) => x.id === mid);
    if (!m) throw new Error("Không tìm thấy bản ghi");
    if (m.type !== "ELECTRICITY") {
      throw new Error("Chỉ sửa được bản ghi điện");
    }
    const roomE = DEMO_METERS.filter(
      (x) => x.roomId === m.roomId && x.type === "ELECTRICITY",
    ).sort(
      (a, b) =>
        new Date(b.readingDate).getTime() -
        new Date(a.readingDate).getTime() ||
        b.id.localeCompare(a.id),
    );
    if (roomE[0]?.id !== m.id) {
      throw new Error("Chỉ sửa được lần ghi điện mới nhất của phòng");
    }
    const nr = Number(bodyJson.newReading);
    if (Number.isNaN(nr) || nr < m.oldReading) {
      throw new Error("Chỉ số mới không hợp lệ");
    }
    m.newReading = nr;
    m.usage = nr - m.oldReading;
    return jsonClone(m) as T;
  }

  if (method === "GET" && pathname === "/rooms") {
    let list = DEMO_ROOMS.filter((r) => {
      const pid = params.get("propertyId");
      if (pid && r.propertyId !== pid) return false;
      const st = params.get("status") as RoomStatus | null;
      if (st && r.status !== st) return false;
      if (params.get("paymentStatus")) {
        const want = params.get("paymentStatus");
        const c = activeContract(r.id);
        if (!c) return false;
        const has = c.billings.some((b) => b.paymentStatus === want);
        if (!has) return false;
      }
      return true;
    });
    list = list.map((r) => ({
      ...r,
      isPublic: effectiveIsPublic(r),
    }));
    const withProp = list.map((r) => ({
      ...r,
      property: propertyById(r.propertyId),
      contracts: DEMO_CONTRACTS.filter(
        (c) => c.roomId === r.id && c.status === "ACTIVE",
      ).map((c) => ({
        ...c,
        tenant: tenantById(c.tenantId),
      })),
    }));
    return jsonClone(withProp) as T;
  }

  const gridMatch = pathname.match(/^\/rooms\/grid\/([^/]+)$/);
  if (method === "GET" && gridMatch) {
    const propertyId = gridMatch[1];
    const rooms = DEMO_ROOMS.filter((r) => r.propertyId === propertyId);
    const floorMap = new Map<number, DemoRoom[]>();
    for (const r of rooms) {
      const arr = floorMap.get(r.floor) ?? [];
      arr.push(r);
      floorMap.set(r.floor, arr);
    }
    const floors = Array.from(floorMap.keys())
      .sort((a, b) => b - a)
      .map((floor) => ({
        floor,
        rooms: (floorMap.get(floor) ?? [])
          .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber))
          .map((r) => {
            const st = demoRoomMoneyState(r.id);
            return {
              id: r.id,
              roomNumber: r.roomNumber,
              floor: r.floor,
              price: r.price,
              area: r.area,
              status: r.status,
              isPublic: effectiveIsPublic(r),
              amenities: r.amenities,
              gridVariant: gridVariant(r),
              hasActiveContract: st.hasActiveContract,
              occupantCount: demoOccupantCountForRoom(r.id),
              totalDue: st.totalDue,
              paymentClear: st.paymentClear,
            };
          }),
      }));
    return { propertyId, floors } as T;
  }

  const genMonthlyMatch = pathname.match(
    /^\/billing\/property\/([^/]+)\/generate-monthly$/,
  );
  if (method === "POST" && genMonthlyMatch) {
    const pid = genMonthlyMatch[1];
    if (!propertyById(pid)) {
      throw new Error("Không tìm thấy tòa nhà");
    }
    const yearStr = params.get("year");
    const monthStr = params.get("month");
    const yearParsed =
      yearStr != null && yearStr !== ""
        ? parseInt(yearStr, 10)
        : undefined;
    const monthParsed =
      monthStr != null && monthStr !== ""
        ? parseInt(monthStr, 10)
        : undefined;
    return jsonClone(
      mockEnsureMonthlyBillingsForProperty(
        pid,
        yearParsed,
        monthParsed,
      ),
    ) as T;
  }

  const collectPrev = pathname.match(
    /^\/billing\/room\/([^/]+)\/collect-preview$/,
  );
  if (method === "GET" && collectPrev) {
    return jsonClone(demoCollectPreviewPayload(collectPrev[1])) as T;
  }

  const collectPost = pathname.match(/^\/billing\/room\/([^/]+)\/collect$/);
  if (method === "POST" && collectPost) {
    const rid = collectPost[1];
    const amountReceived = Number(bodyJson.amountReceived) || 0;
    const methodPm = String(bodyJson.method ?? "CASH");
    const preview = demoCollectPreviewPayload(rid);
    if (!preview.hasActiveContract && amountReceived > 0.001) {
      throw new Error(
        "Phòng không có hợp đồng đang hiệu lực — không thể thu tiền",
      );
    }
    if (amountReceived < 0.001) {
      return jsonClone(preview) as T;
    }
    demoCollectApply(rid, amountReceived, methodPm);
    return jsonClone(demoCollectPreviewPayload(rid)) as T;
  }

  const detailMatch = pathname.match(/^\/rooms\/([^/]+)\/detail$/);
  if (method === "GET" && detailMatch && detailMatch[1] !== "grid") {
    const id = detailMatch[1];
    const room = DEMO_ROOMS.find((r) => r.id === id);
    if (!room) {
      throw new Error("Không tìm thấy phòng");
    }
    const prop = propertyById(room.propertyId);
    const contracts = DEMO_CONTRACTS.filter((c) => c.roomId === id).map(
      (c) => ({
        ...c,
        tenant: tenantById(c.tenantId)!,
      }),
    );
    const meterReadings = DEMO_METERS.filter((m) => m.roomId === id).sort(
      (a, b) =>
        new Date(b.readingDate).getTime() -
          new Date(a.readingDate).getTime() || b.id.localeCompare(a.id),
    );
    const st = demoRoomMoneyState(id);
    const hasRentArrears = st.hasActiveContract && !st.paymentClear;
    const activeC = contracts.find((c) => c.status === "ACTIVE");
    const tenant = activeC?.tenant;
    const occupantCount = tenant
      ? occupantTotalForTenant(tenant.additionalOccupants)
      : 0;
    const additionalOccupantNames = tenant
      ? parseAdditionalOccupantNames(tenant.additionalOccupants)
      : [];
    return {
      ...room,
      isPublic: effectiveIsPublic(room),
      property: prop!,
      images: room.images,
      contracts,
      meterReadings,
      maintenanceTickets: [],
      hasRentArrears,
      occupantCount,
      additionalOccupantNames,
    } as T;
  }

  const publicPatch = pathname.match(/^\/rooms\/([^/]+)\/public$/);
  if (method === "PATCH" && publicPatch) {
    const id = publicPatch[1];
    publicOverride[id] = Boolean(bodyJson.isPublic);
    savePublicToStorage();
    const room = DEMO_ROOMS.find((r) => r.id === id);
    if (!room) throw new Error("Không tìm thấy phòng");
    return { ...room, isPublic: effectiveIsPublic(room) } as T;
  }

  if (method === "POST" && pathname === "/rooms") {
    const pid = String(bodyJson.propertyId ?? "");
    if (!propertyById(pid)) throw new Error("Tòa nhà không tồn tại");
    let imageRows: { url: string; sortOrder: number }[] = [];
    if (Array.isArray(bodyJson.imageUrls)) {
      imageRows = (bodyJson.imageUrls as unknown[])
        .map((u) => String(u).trim())
        .filter(Boolean)
        .map((url, i) => ({ url, sortOrder: i }));
    } else if (Array.isArray(bodyJson.images)) {
      imageRows = (bodyJson.images as { url?: string }[])
        .map((x, i) => ({
          url: String(x?.url ?? "").trim(),
          sortOrder: i,
        }))
        .filter((x) => x.url);
    }
    if (imageRows.length === 0) {
      imageRows = DEMO_ROOM_SLIDE_URLS.map((url, i) => ({
        url,
        sortOrder: i,
      }));
    }
    const vidList = Array.isArray(bodyJson.videoUrls)
      ? (bodyJson.videoUrls as unknown[])
          .map((v) => String(v).trim())
          .filter(Boolean)
      : [];
    const newRoom: DemoRoom = {
      id: `demo-r-${Date.now()}`,
      propertyId: pid,
      roomNumber: String(bodyJson.roomNumber ?? "").trim(),
      floor: Number(bodyJson.floor) ?? 0,
      price: Number(bodyJson.price) || 0,
      area: Number(bodyJson.area) || 0,
      status: (bodyJson.status as RoomStatus) || "AVAILABLE",
      isPublic: Boolean(bodyJson.isPublic),
      amenities: Array.isArray(bodyJson.amenities)
        ? (bodyJson.amenities as string[])
        : ["WiFi"],
      images: imageRows,
      videoUrls: vidList,
    };
    DEMO_ROOMS.push(newRoom);
    syncDemoPropertyRoomCounts();
    return jsonClone({ ...newRoom, isPublic: effectiveIsPublic(newRoom) }) as T;
  }

  const roomCrudPath = pathname.match(/^\/rooms\/([^/]+)$/);
  if (
    method === "PATCH" &&
    roomCrudPath &&
    roomCrudPath[1] !== "grid" &&
    !pathname.endsWith("/detail") &&
    !pathname.endsWith("/public")
  ) {
    const rid = roomCrudPath[1];
    const room = DEMO_ROOMS.find((r) => r.id === rid);
    if (!room) throw new Error("Không tìm thấy phòng");
    if (bodyJson.roomNumber !== undefined) {
      room.roomNumber = String(bodyJson.roomNumber);
    }
    if (bodyJson.floor !== undefined) room.floor = Number(bodyJson.floor);
    if (bodyJson.price !== undefined) room.price = Number(bodyJson.price);
    if (bodyJson.area !== undefined) room.area = Number(bodyJson.area);
    if (bodyJson.status !== undefined) {
      room.status = bodyJson.status as RoomStatus;
    }
    if (bodyJson.isPublic !== undefined) {
      publicOverride[rid] = Boolean(bodyJson.isPublic);
      savePublicToStorage();
    }
    if (Array.isArray(bodyJson.amenities)) {
      room.amenities = bodyJson.amenities as string[];
    }
    if (bodyJson.imageUrls !== undefined || bodyJson.images !== undefined) {
      let imageRows: { url: string; sortOrder: number }[] = [];
      if (Array.isArray(bodyJson.imageUrls)) {
        imageRows = (bodyJson.imageUrls as unknown[])
          .map((u) => String(u).trim())
          .filter(Boolean)
          .map((url, i) => ({ url, sortOrder: i }));
      } else if (Array.isArray(bodyJson.images)) {
        imageRows = (bodyJson.images as { url?: string }[])
          .map((x, i) => ({
            url: String(x?.url ?? "").trim(),
            sortOrder: i,
          }))
          .filter((x) => x.url);
      }
      room.images =
        imageRows.length > 0 ? imageRows : [{ url: DEMO_IMG, sortOrder: 0 }];
    }
    if (bodyJson.videoUrls !== undefined) {
      room.videoUrls = Array.isArray(bodyJson.videoUrls)
        ? (bodyJson.videoUrls as unknown[])
            .map((v) => String(v).trim())
            .filter(Boolean)
        : [];
    }
    syncDemoPropertyRoomCounts();
    return jsonClone({ ...room, isPublic: effectiveIsPublic(room) }) as T;
  }

  if (method === "DELETE" && roomCrudPath && roomCrudPath[1] !== "grid") {
    const rid = roomCrudPath[1];
    const ix = DEMO_ROOMS.findIndex((r) => r.id === rid);
    if (ix < 0) throw new Error("Không tìm thấy phòng");
    const hasActive = DEMO_CONTRACTS.some(
      (c) => c.roomId === rid && c.status === "ACTIVE",
    );
    if (hasActive) {
      throw new Error("Còn hợp đồng hiệu lực — không xóa phòng");
    }
    for (let i = DEMO_CONTRACTS.length - 1; i >= 0; i--) {
      if (DEMO_CONTRACTS[i].roomId === rid) {
        DEMO_CONTRACTS.splice(i, 1);
      }
    }
    DEMO_ROOMS.splice(ix, 1);
    syncDemoPropertyRoomCounts();
    return { ok: true } as T;
  }

  if (method === "GET" && pathname === "/dashboard/summary") {
    const totalRooms = DEMO_ROOMS.length;
    const occupied = DEMO_ROOMS.filter(
      (r) => r.status === "OCCUPIED" || r.status === "RESERVED",
    ).length;
    const activeContracts = DEMO_CONTRACTS.filter(
      (c) => c.status === "ACTIVE",
    ).length;
    const now = new Date();
    const y = now.getFullYear();
    const mo = now.getMonth() + 1;
    let monthlyRevenue = 0;
    const unpaidBillings: Array<{
      id: string;
      total: number;
      month: number;
      year: number;
      room: { roomNumber: string; property: { name: string } };
      contract: { tenant: { name: string } };
    }> = [];

    for (const c of DEMO_CONTRACTS) {
      for (const b of c.billings) {
        if (b.paymentStatus === "PAID" && b.year === y && b.month === mo) {
          monthlyRevenue += b.total;
        }
        if (b.paymentStatus === "UNPAID") {
          const room = DEMO_ROOMS.find((r) => r.id === c.roomId);
          const tenant = tenantById(c.tenantId);
          if (room && tenant) {
            unpaidBillings.push({
              id: b.id,
              total: b.total,
              month: b.month,
              year: b.year,
              room: {
                roomNumber: room.roomNumber,
                property: { name: propertyById(room.propertyId)?.name ?? "" },
              },
              contract: { tenant: { name: tenant.name } },
            });
          }
        }
      }
    }

    const roomByStatusMap: Record<string, number> = {};
    for (const r of DEMO_ROOMS) {
      roomByStatusMap[r.status] = (roomByStatusMap[r.status] ?? 0) + 1;
    }
    const roomByStatus = Object.entries(roomByStatusMap).map(
      ([status, count]) => ({ status, count }),
    );

    const revenueLast6Months: { year: number; month: number; total: number }[] =
      [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const yy = d.getFullYear();
      const mm = d.getMonth() + 1;
      let monthTotal = 0;
      for (const c of DEMO_CONTRACTS) {
        for (const b of c.billings) {
          if (b.paymentStatus === "PAID" && b.year === yy && b.month === mm) {
            monthTotal += b.total;
          }
        }
      }
      revenueLast6Months.push({ year: yy, month: mm, total: monthTotal });
    }

    const unpaidByPropMap = new Map<string, number>();
    for (const row of unpaidBillings) {
      const name = row.room.property.name;
      unpaidByPropMap.set(name, (unpaidByPropMap.get(name) ?? 0) + row.total);
    }
    const unpaidByProperty = Array.from(unpaidByPropMap.entries())
      .map(([propertyName, total]) => ({ propertyName, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    const rentCol = mockDashboardRentCollection();

    return {
      totalProperties: DEMO_PROPERTIES.length,
      totalRooms,
      occupancyRate:
        totalRooms === 0
          ? 0
          : Math.round((occupied / totalRooms) * 1000) / 10,
      activeContracts,
      monthlyRevenue,
      unpaidBillings: unpaidBillings.slice(0, 12),
      roomByStatus,
      revenueLast6Months,
      unpaidByProperty,
      ...rentCol,
    } as T;
  }

  if (method === "GET" && pathname === "/dashboard/meter-reading-alerts") {
    return jsonClone(computeMockMeterReadingAlerts()) as T;
  }

  if (method === "GET" && pathname === "/tenants") {
    const rows = DEMO_TENANTS.map((t) => {
      const active = DEMO_CONTRACTS.find(
        (c) => c.tenantId === t.id && c.status === "ACTIVE",
      );
      const room = active
        ? DEMO_ROOMS.find((r) => r.id === active.roomId)
        : undefined;
      return {
        ...t,
        contracts: active
          ? [
              {
                room: {
                  id: room?.id ?? "",
                  roomNumber: room?.roomNumber ?? "",
                  property: {
                    id: room?.propertyId ?? "",
                    name: propertyById(room?.propertyId ?? "")?.name ?? "",
                  },
                },
              },
            ]
          : [],
      };
    });
    return jsonClone(rows) as T;
  }

  if (method === "GET" && pathname === "/contracts") {
    const rows = DEMO_CONTRACTS.map((c) => ({
      ...c,
      tenant: tenantById(c.tenantId),
      room: (() => {
        const room = DEMO_ROOMS.find((r) => r.id === c.roomId);
        return {
          ...room,
          property: propertyById(room?.propertyId ?? ""),
        };
      })(),
    }));
    return jsonClone(rows) as T;
  }

  if (method === "GET" && pathname === "/contracts/alerts/expiring") {
    const now = new Date();
    const horizon = new Date(now);
    horizon.setDate(horizon.getDate() + 30);
    const rows = DEMO_CONTRACTS.filter((c) => {
      if (c.status !== "ACTIVE") return false;
      const end = new Date(c.endDate);
      return end >= now && end <= horizon;
    }).map((c) => ({
      ...c,
      tenant: tenantById(c.tenantId),
      room: (() => {
        const room = DEMO_ROOMS.find((r) => r.id === c.roomId);
        return {
          ...room,
          property: propertyById(room?.propertyId ?? ""),
        };
      })(),
    }));
    return jsonClone(rows) as T;
  }

  const contractOneMatch = pathname.match(/^\/contracts\/([^/]+)$/);
  if (method === "GET" && contractOneMatch) {
    const id = contractOneMatch[1];
    const c = DEMO_CONTRACTS.find((x) => x.id === id);
    if (!c) {
      throw new Error("Không tìm thấy hợp đồng");
    }
    const room = DEMO_ROOMS.find((r) => r.id === c.roomId);
    return jsonClone({
      ...c,
      tenant: tenantById(c.tenantId),
      room: room
        ? { ...room, property: propertyById(room.propertyId) }
        : null,
      checkout: null,
    }) as T;
  }

  if (method === "GET" && pathname === "/billing") {
    const contractId = params.get("contractId")?.trim();
    const propertyId = params.get("propertyId")?.trim();
    const paymentStatus = params.get("paymentStatus")?.trim();
    type BillRow = DemoBilling & {
      contractId: string;
      contract: {
        id: string;
        tenant: ReturnType<typeof tenantById>;
        room: {
          id: string;
          roomNumber: string;
          property: DemoProperty | undefined;
        } | null;
      };
    };
    const rows: BillRow[] = [];
    for (const c of DEMO_CONTRACTS) {
      if (contractId && c.id !== contractId) continue;
      const room = DEMO_ROOMS.find((r) => r.id === c.roomId);
      if (propertyId && room?.propertyId !== propertyId) continue;
      const prop = room ? propertyById(room.propertyId) : undefined;
      for (const b of c.billings) {
        if (paymentStatus && b.paymentStatus !== paymentStatus) continue;
        rows.push({
          ...b,
          contractId: c.id,
          contract: {
            id: c.id,
            tenant: tenantById(c.tenantId),
            room: room
              ? {
                  id: room.id,
                  roomNumber: room.roomNumber,
                  property: prop,
                }
              : null,
          },
        });
      }
    }
    rows.sort((a, b) => b.year - a.year || b.month - a.month);
    return jsonClone(rows) as T;
  }

  const billMatch = pathname.match(/^\/billing\/contract\/([^/]+)$/);
  if (method === "GET" && billMatch) {
    const cid = billMatch[1];
    const c = DEMO_CONTRACTS.find((x) => x.id === cid);
    if (!c) return [] as T;
    return jsonClone(c.billings) as T;
  }

  const billingOneMatch = pathname.match(/^\/billing\/([^/]+)$/);
  if (method === "GET" && billingOneMatch) {
    const bid = billingOneMatch[1];
    let found: DemoBilling | null = null;
    let contract: DemoContract | null = null;
    for (const c of DEMO_CONTRACTS) {
      const b = c.billings.find((x) => x.id === bid);
      if (b) {
        found = b;
        contract = c;
        break;
      }
    }
    if (!found || !contract) {
      throw new Error("Không tìm thấy hóa đơn");
    }
    const room = DEMO_ROOMS.find((r) => r.id === contract.roomId);
    const prop = room ? propertyById(room.propertyId) : undefined;
    return jsonClone({
      ...found,
      roomId: contract.roomId,
      contractId: contract.id,
      contract: {
        id: contract.id,
        status: contract.status,
        tenant: tenantById(contract.tenantId),
        room: room
          ? {
              id: room.id,
              roomNumber: room.roomNumber,
              property: {
                id: prop?.id ?? room.propertyId,
                name: prop?.name ?? "",
              },
            }
          : null,
      },
      room: room
        ? {
            id: room.id,
            roomNumber: room.roomNumber,
            property: {
              id: prop?.id ?? room.propertyId,
              name: prop?.name ?? "",
            },
          }
        : null,
    }) as T;
  }

  if (method === "GET" && pathname === "/maintenance") {
    const stFilter = params.get("status")?.trim();
    const propFilter = params.get("propertyId")?.trim();
    let rows = DEMO_TICKETS.map((t) => {
      const room = t.roomId
        ? DEMO_ROOMS.find((r) => r.id === t.roomId)
        : undefined;
      return {
        ...t,
        room: room
          ? {
              roomNumber: room.roomNumber,
              property: propertyById(room.propertyId),
            }
          : null,
      };
    });
    if (stFilter) {
      rows = rows.filter((t) => t.status === stFilter);
    }
    if (propFilter) {
      rows = rows.filter((t) => {
        if (!t.roomId) {
          return false;
        }
        const room = DEMO_ROOMS.find((r) => r.id === t.roomId);
        return room?.propertyId === propFilter;
      });
    }
    return jsonClone(rows) as T;
  }

  if (method === "GET" && pathname === "/debts") {
    const rows = DEMO_DEBTS.map((d) => ({
      ...d,
      tenant: tenantById(d.tenantId),
      room: d.roomId
        ? DEMO_ROOMS.find((r) => r.id === d.roomId) ?? null
        : null,
    }));
    return jsonClone(rows) as T;
  }

  if (method === "GET" && pathname === "/reminders") {
    const rows = DEMO_REMINDERS.map((r) => ({
      ...r,
      isSent:
        Object.prototype.hasOwnProperty.call(reminderSentOverride, r.id)
          ? reminderSentOverride[r.id]
          : r.isSent,
    }));
    return jsonClone(rows) as T;
  }

  const reminderOnePath = pathname.match(/^\/reminders\/([^/]+)$/);
  if (method === "GET" && reminderOnePath) {
    const r = DEMO_REMINDERS.find((x) => x.id === reminderOnePath[1]);
    if (!r) throw new Error("Không tìm thấy nhắc việc");
    const isSent = Object.prototype.hasOwnProperty.call(
      reminderSentOverride,
      r.id,
    )
      ? reminderSentOverride[r.id]
      : r.isSent;
    return jsonClone({ ...r, isSent }) as T;
  }

  if (method === "POST" && pathname === "/tenants") {
    const t: DemoTenant = {
      id: `demo-t-${Date.now()}`,
      name: String(bodyJson.name ?? "").trim(),
      phone: String(bodyJson.phone ?? "").trim(),
      email: bodyJson.email
        ? String(bodyJson.email).trim() || undefined
        : undefined,
      dateOfBirth: bodyJson.dateOfBirth
        ? String(bodyJson.dateOfBirth).slice(0, 10)
        : undefined,
      idNumber: bodyJson.idNumber ? String(bodyJson.idNumber) : undefined,
      vehicles: bodyJson.vehicles as DemoTenant["vehicles"],
      additionalOccupants:
        bodyJson.additionalOccupants as DemoTenant["additionalOccupants"],
    };
    DEMO_TENANTS.push(t);
    return jsonClone(t) as T;
  }

  const tenantHistoryPath = pathname.match(/^\/tenants\/([^/]+)\/history$/);
  if (method === "GET" && tenantHistoryPath) {
    return jsonClone([]) as T;
  }

  const tenantPath = pathname.match(/^\/tenants\/([^/]+)$/);
  if (method === "GET" && tenantPath) {
    const t = DEMO_TENANTS.find((x) => x.id === tenantPath[1]);
    if (!t) throw new Error("Không tìm thấy khách");
    const contracts = DEMO_CONTRACTS.filter((c) => c.tenantId === t.id)
      .slice()
      .sort(
        (a, b) =>
          new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
      )
      .map((c) => {
        const room = DEMO_ROOMS.find((r) => r.id === c.roomId);
        const prop = room ? propertyById(room.propertyId) : undefined;
        return {
          id: c.id,
          status: c.status,
          startDate: c.startDate,
          endDate: c.endDate,
          deposit: c.deposit,
          room: room
            ? {
                id: room.id,
                roomNumber: room.roomNumber,
                property: {
                  id: room.propertyId,
                  name: prop?.name ?? "",
                },
              }
            : null,
        };
      });
    const debts = DEMO_DEBTS.filter((d) => d.tenantId === t.id);
    return jsonClone({ ...t, contracts, debts }) as T;
  }

  if (method === "PATCH" && tenantPath) {
    const t = DEMO_TENANTS.find((x) => x.id === tenantPath[1]);
    if (!t) throw new Error("Không tìm thấy khách");
    if (bodyJson.name !== undefined) t.name = String(bodyJson.name);
    if (bodyJson.phone !== undefined) t.phone = String(bodyJson.phone);
    if (bodyJson.idNumber !== undefined) {
      t.idNumber = bodyJson.idNumber
        ? String(bodyJson.idNumber).trim() || undefined
        : undefined;
    }
    if (bodyJson.email !== undefined) {
      t.email = bodyJson.email
        ? String(bodyJson.email).trim() || undefined
        : undefined;
    }
    if (bodyJson.dateOfBirth !== undefined) {
      t.dateOfBirth = bodyJson.dateOfBirth
        ? String(bodyJson.dateOfBirth).slice(0, 10)
        : undefined;
    }
    if (bodyJson.additionalOccupants !== undefined) {
      t.additionalOccupants = bodyJson.additionalOccupants as DemoTenant["additionalOccupants"];
    }
    if (bodyJson.vehicles !== undefined) {
      t.vehicles = bodyJson.vehicles as DemoTenant["vehicles"];
    }
    return jsonClone(t) as T;
  }

  if (method === "DELETE" && tenantPath) {
    const has = DEMO_CONTRACTS.some(
      (c) => c.tenantId === tenantPath[1] && c.status === "ACTIVE",
    );
    if (has) throw new Error("Còn hợp đồng — không xóa khách");
    const ix = DEMO_TENANTS.findIndex((x) => x.id === tenantPath[1]);
    if (ix < 0) throw new Error("Không tìm thấy khách");
    DEMO_TENANTS.splice(ix, 1);
    return { ok: true } as T;
  }

  if (method === "POST" && pathname === "/contracts") {
    const roomId = String(bodyJson.roomId ?? "");
    const tenantId = String(bodyJson.tenantId ?? "");
    const room = DEMO_ROOMS.find((r) => r.id === roomId);
    if (!room) throw new Error("Phòng không tồn tại");
    if (!tenantById(tenantId)) throw new Error("Khách không tồn tại");
    if (room.status !== "AVAILABLE") {
      throw new Error("Phòng không còn trống");
    }
    const c: DemoContract = {
      id: `demo-c-${Date.now()}`,
      tenantId,
      roomId,
      startDate: String(bodyJson.startDate ?? "").slice(0, 10),
      endDate: String(bodyJson.endDate ?? "").slice(0, 10),
      deposit: Number(bodyJson.deposit) || 0,
      status: "ACTIVE",
      billings: [],
      depositTxs: [
        {
          amount: Number(bodyJson.deposit) || 0,
          type: "HOLD",
          createdAt: new Date().toISOString(),
        },
      ],
    };
    DEMO_CONTRACTS.push(c);
    room.status = "OCCUPIED";
    syncDemoPropertyRoomCounts();
    return jsonClone({
      ...c,
      tenant: tenantById(tenantId),
      room: { ...room, property: propertyById(room.propertyId) },
    }) as T;
  }

  const contractCheckout = pathname.match(/^\/contracts\/([^/]+)\/checkout$/);
  if (method === "POST" && contractCheckout) {
    const c = DEMO_CONTRACTS.find((x) => x.id === contractCheckout[1]);
    if (!c) throw new Error("Không tìm thấy hợp đồng");
    c.status = "CLOSED";
    const room = DEMO_ROOMS.find((r) => r.id === c.roomId);
    if (room) room.status = "AVAILABLE";
    syncDemoPropertyRoomCounts();
    return jsonClone(c) as T;
  }

  if (method === "POST" && pathname === "/billing") {
    const cid = String(bodyJson.contractId ?? "");
    const c = DEMO_CONTRACTS.find((x) => x.id === cid);
    if (!c) throw new Error("Hợp đồng không tồn tại");
    const rent = Number(bodyJson.rent) || 0;
    const electricity = Number(bodyJson.electricity) || 0;
    const water = Number(bodyJson.water) || 0;
    const services = Number(bodyJson.services) || 0;
    const b: DemoBilling = {
      id: `demo-bill-${Date.now()}`,
      year: Number(bodyJson.year) || new Date().getFullYear(),
      month: Number(bodyJson.month) || 1,
      rent,
      electricity,
      water,
      services,
      total: rent + electricity + water + services,
      paymentStatus: "UNPAID",
      payments: [],
    };
    c.billings.unshift(b);
    return jsonClone(b) as T;
  }

  const billingPay = pathname.match(/^\/billing\/([^/]+)\/pay$/);
  if (method === "POST" && billingPay) {
    const bid = billingPay[1];
    for (const c of DEMO_CONTRACTS) {
      const b = c.billings.find((x) => x.id === bid);
      if (b) {
        const add = Number(bodyJson.amount) || 0;
        const payAmt = add > 0 ? add : b.total;
        b.payments.push({
          amount: payAmt,
          method: String(bodyJson.method ?? "CASH"),
          paidAt: new Date().toISOString(),
        });
        const paidSum = b.payments.reduce((s, p) => s + p.amount, 0);
        b.paymentStatus =
          paidSum >= b.total - 0.01 ? "PAID" : "UNPAID";
        return jsonClone(b) as T;
      }
    }
    throw new Error("Không tìm thấy hóa đơn");
  }

  if (method === "POST" && pathname === "/maintenance") {
    const tk = {
      id: `demo-tk-${Date.now()}`,
      roomId: bodyJson.roomId ? String(bodyJson.roomId) : null,
      title: String(bodyJson.title ?? "").trim(),
      description: String(bodyJson.description ?? "").trim(),
      status: "OPEN",
      priority: String(bodyJson.priority ?? "MEDIUM"),
    };
    DEMO_TICKETS.push(tk);
    return jsonClone(tk) as T;
  }

  const maintPath = pathname.match(/^\/maintenance\/([^/]+)$/);
  if (method === "PATCH" && maintPath) {
    const t = DEMO_TICKETS.find((x) => x.id === maintPath[1]);
    if (!t) throw new Error("Không tìm thấy phiếu");
    if (bodyJson.status !== undefined) t.status = String(bodyJson.status);
    return jsonClone(t) as T;
  }

  if (method === "POST" && pathname === "/debts") {
    const d = {
      id: `demo-d-${Date.now()}`,
      tenantId: String(bodyJson.tenantId ?? ""),
      roomId: bodyJson.roomId ? String(bodyJson.roomId) : null,
      amount: Number(bodyJson.amount) || 0,
      reason: String(bodyJson.reason ?? "").trim(),
      status: "OUTSTANDING",
    };
    if (!tenantById(d.tenantId)) throw new Error("Khách không tồn tại");
    DEMO_DEBTS.push(d);
    return jsonClone(d) as T;
  }

  const debtSettle = pathname.match(/^\/debts\/([^/]+)\/settle$/);
  if (method === "PATCH" && debtSettle) {
    const d = DEMO_DEBTS.find((x) => x.id === debtSettle[1]);
    if (!d) throw new Error("Không tìm thấy công nợ");
    d.status = "SETTLED";
    return jsonClone(d) as T;
  }

  if (method === "POST" && pathname === "/reminders") {
    const r: DemoReminder = {
      id: `demo-rem-${Date.now()}`,
      type: String(bodyJson.type ?? "PAYMENT"),
      message: String(bodyJson.message ?? "").trim(),
      dueDate: String(bodyJson.dueDate ?? new Date().toISOString()),
      isSent: false,
      entityRef: bodyJson.entityRef
        ? String(bodyJson.entityRef).trim() || undefined
        : undefined,
      assigneeName: String(bodyJson.assigneeName ?? "Chưa gán").trim(),
      contactPhone: bodyJson.contactPhone
        ? String(bodyJson.contactPhone).trim() || undefined
        : undefined,
      contactEmail: bodyJson.contactEmail
        ? String(bodyJson.contactEmail).trim() || undefined
        : undefined,
      contactHow: bodyJson.contactHow
        ? String(bodyJson.contactHow).trim() || undefined
        : undefined,
    };
    DEMO_REMINDERS.push(r);
    return jsonClone(r) as T;
  }

  const reminderPath = pathname.match(/^\/reminders\/([^/]+)$/);
  if (method === "PATCH" && reminderPath) {
    const r = DEMO_REMINDERS.find((x) => x.id === reminderPath[1]);
    if (!r) throw new Error("Không tìm thấy nhắc việc");
    if (bodyJson.type !== undefined) r.type = String(bodyJson.type);
    if (bodyJson.message !== undefined) r.message = String(bodyJson.message);
    if (bodyJson.dueDate !== undefined) r.dueDate = String(bodyJson.dueDate);
    if (bodyJson.isSent !== undefined) r.isSent = Boolean(bodyJson.isSent);
    if (bodyJson.assigneeName !== undefined) {
      r.assigneeName = String(bodyJson.assigneeName).trim();
    }
    if (bodyJson.contactPhone !== undefined) {
      r.contactPhone = bodyJson.contactPhone
        ? String(bodyJson.contactPhone).trim() || undefined
        : undefined;
    }
    if (bodyJson.contactEmail !== undefined) {
      r.contactEmail = bodyJson.contactEmail
        ? String(bodyJson.contactEmail).trim() || undefined
        : undefined;
    }
    if (bodyJson.contactHow !== undefined) {
      r.contactHow = bodyJson.contactHow
        ? String(bodyJson.contactHow).trim() || undefined
        : undefined;
    }
    if (bodyJson.entityRef !== undefined) {
      r.entityRef = bodyJson.entityRef
        ? String(bodyJson.entityRef).trim() || undefined
        : undefined;
    }
    return jsonClone(r) as T;
  }

  if (method === "DELETE" && reminderPath) {
    const ix = DEMO_REMINDERS.findIndex((x) => x.id === reminderPath[1]);
    if (ix < 0) throw new Error("Không tìm thấy nhắc việc");
    DEMO_REMINDERS.splice(ix, 1);
    delete reminderSentOverride[reminderPath[1]];
    return { ok: true } as T;
  }

  const remSend = pathname.match(/^\/reminders\/([^/]+)\/mock-send$/);
  if (method === "POST" && remSend) {
    const r = DEMO_REMINDERS.find((x) => x.id === remSend[1]);
    if (!r) throw new Error("Không tìm thấy nhắc việc");
    reminderSentOverride[remSend[1]] = true;
    return jsonClone({ ...r, isSent: true }) as T;
  }

  throw new Error(`Mock API: không hỗ trợ ${method} ${pathname}`);
}
