/**
 * Dữ liệu demo phong phú — chỉ dùng khi NEXT_PUBLIC_USE_MOCK=true
 */

export const DEMO_IMG =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&q=80";
/** Nội thất phòng (thay ảnh cũ đã 404 trên Unsplash) */
export const DEMO_IMG_2 =
  "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&q=80";
export const DEMO_IMG_3 =
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&q=80";

/** Nhiều ảnh nội thất cho slider chi tiết phòng (mock + có thể tái dùng khi tạo phòng không URL) */
export const DEMO_ROOM_SLIDE_URLS: readonly string[] = [
  DEMO_IMG,
  DEMO_IMG_2,
  DEMO_IMG_3,
  "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1200&q=80",
  "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&q=80",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&q=80",
];

/**
 * Ảnh bìa tòa nhà demo — chọn theo số tầng (ngoại thất gợi đúng độ cao).
 * Dùng cho cover + có thể map theo `numberOfFloors`.
 */
export const DEMO_PROPERTY_COVER_BY_FLOORS: Record<number, string> = {
  /** ~3 tầng: nhà phố / nhà ống thấp */
  3: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80",
  /** ~4 tầng: khu trọ / nhà nhiều tầng vừa */
  4: "https://images.unsplash.com/photo-1448630360428-65456885c650?w=1200&q=80",
  /** ~5 tầng: chung cư thấp / block vừa */
  5: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&q=80",
  /** ~6 tầng trở lên: cao ốc / chung cư nhiều tầng */
  6: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&q=80",
};

export function demoPropertyCoverForFloors(floors: number): string {
  const f = Math.min(6, Math.max(3, Math.round(floors)));
  return DEMO_PROPERTY_COVER_BY_FLOORS[f] ?? DEMO_IMG;
}

export type DemoProperty = {
  id: string;
  name: string;
  address: string;
  /** Phường / xã — dùng lọc trang listings */
  ward?: string;
  /** Tọa độ Google Maps (demo) */
  lat?: number;
  lng?: number;
  numberOfFloors: number;
  _count: { rooms: number };
  /** Mô tả / giới thiệu tòa */
  description?: string;
  /** Ảnh bìa do người đặt; nếu không có, API/UI fallback ảnh phòng đầu tiên */
  coverImageUrl?: string;
  /** Thư viện ảnh tòa (URL) */
  galleryImageUrls?: string[];
  /** Video / clip giới thiệu tòa */
  videoUrls?: string[];
  /** Chỉ số công tơ tổng tòa (demo) */
  mainElectricityReading?: number;
  mainWaterReading?: number;
  mainMeterReadingAt?: string;
  /** Ngày thu tiền trong tháng (1–28), demo */
  rentCollectionDay?: number;
  mainElectricityPhotoUrl?: string;
  mainWaterPhotoUrl?: string;
};

export type RoomStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "RESERVED"
  | "MAINTENANCE";

export type DemoRoom = {
  id: string;
  propertyId: string;
  roomNumber: string;
  floor: number;
  price: number;
  area: number;
  status: RoomStatus;
  isPublic: boolean;
  amenities: string[];
  images: { url: string; sortOrder: number }[];
  /** Video tour phòng (YouTube, mp4, …) */
  videoUrls?: string[];
};

export type DemoTenant = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  dateOfBirth?: string;
  idNumber?: string;
  vehicles?: { plate: string; model: string }[];
  /** Mảng tên (legacy) hoặc `{ name, dateOfBirth?, phone?, email?, idNumber? }[]` */
  additionalOccupants?: unknown;
};

export type DemoBilling = {
  id: string;
  year: number;
  month: number;
  rent: number;
  electricity: number;
  water: number;
  services: number;
  total: number;
  paymentStatus: "UNPAID" | "PAID";
  payments: { amount: number; method: string; paidAt: string }[];
};

export type DemoContract = {
  id: string;
  tenantId: string;
  roomId: string;
  startDate: string;
  endDate: string;
  deposit: number;
  status: "ACTIVE" | "EXPIRED" | "CLOSED";
  billings: DemoBilling[];
  depositTxs: { amount: number; type: string; createdAt: string }[];
};

export type DemoMeter = {
  id: string;
  roomId: string;
  type: string;
  oldReading: number;
  newReading: number;
  usage: number;
  readingDate: string;
  photoUrl?: string;
};

export type DemoTicket = {
  id: string;
  roomId: string | null;
  title: string;
  description: string;
  status: string;
  priority: string;
};

export type DemoDebt = {
  id: string;
  tenantId: string;
  roomId: string | null;
  amount: number;
  reason: string;
  status: string;
};

export type DemoReminder = {
  id: string;
  type: string;
  message: string;
  dueDate: string;
  isSent: boolean;
  entityRef?: string | null;
  assigneeName: string;
  contactPhone?: string | null;
  contactEmail?: string | null;
  contactHow?: string | null;
};

function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

const now = new Date();
const y = now.getFullYear();
const m = now.getMonth() + 1;

/** Khách thuê — danh sách dài, đa dạng */
export const DEMO_TENANTS: DemoTenant[] = [
  {
    id: "demo-t1",
    name: "Trần Minh Anh",
    phone: "+84 90 123 4567",
    idNumber: "079085001234",
    vehicles: [{ plate: "51A-12345", model: "Honda Vision" }],
    additionalOccupants: ["Lê Thu Hà"],
  },
  {
    id: "demo-t2",
    name: "Nguyễn Hoàng Nam",
    phone: "+84 98 765 4321",
    idNumber: "079012398765",
    vehicles: [],
    additionalOccupants: [],
  },
  {
    id: "demo-t3",
    name: "Phạm Quốc Huy",
    phone: "+84 91 222 3344",
    idNumber: "079045678901",
    vehicles: [{ plate: "59X-77889", model: "Toyota Vios" }],
    additionalOccupants: ["Phạm Minh Khang", "Phạm Bảo Ngọc"],
  },
  {
    id: "demo-t4",
    name: "Lê Thị Mai",
    phone: "+84 93 888 9900",
    vehicles: [{ plate: "51F-55443", model: "VinFast VF3" }],
    additionalOccupants: [],
  },
  {
    id: "demo-t5",
    name: "Hoàng Đức Thịnh",
    phone: "+84 97 111 2233",
    idNumber: "079099887766",
    vehicles: [],
    additionalOccupants: ["Hoàng Lan Anh"],
  },
  {
    id: "demo-t6",
    name: "Đỗ Văn Kiệt",
    phone: "+84 96 444 5566",
    vehicles: [{ plate: "43H-10293", model: "Honda Air Blade" }],
    additionalOccupants: [],
  },
  {
    id: "demo-t7",
    name: "Võ Thị Kim Chi",
    phone: "+84 94 333 2211",
    idNumber: "079011122233",
    vehicles: [],
    additionalOccupants: [],
  },
  {
    id: "demo-t8",
    name: "Bùi Công Danh",
    phone: "+84 89 777 8899",
    vehicles: [
      { plate: "51G-66778", model: "Mazda CX-5" },
      { plate: "51G-66779", model: "Xe máy SH" },
    ],
    additionalOccupants: ["Bùi Thảo My"],
  },
  {
    id: "demo-t9",
    name: "Dương Nhật Minh",
    phone: "+84 88 600 7123",
    idNumber: "079055566677",
    vehicles: [],
    additionalOccupants: [],
  },
  {
    id: "demo-t10",
    name: "Cao Thị Hương Giang",
    phone: "+84 92 345 6789",
    vehicles: [{ plate: "37B-44556", model: "Yamaha Janus" }],
    additionalOccupants: [],
  },
  {
    id: "demo-t11",
    name: "Lý Hoài Phong",
    phone: "+84 86 234 5678",
    vehicles: [],
    additionalOccupants: ["Lý Gia Bảo", "Lý An Nhiên"],
  },
  {
    id: "demo-t12",
    name: "Mai Thuỳ Linh",
    phone: "+84 91 900 1122",
    idNumber: "079088899900",
    vehicles: [],
    additionalOccupants: [],
  },
];

export const DEMO_PROPERTIES: DemoProperty[] = [
  {
    id: "demo-p1",
    name: "Căn hộ dịch vụ Sunrise",
    address: "123 Nguyễn Huệ, Q.1, TP.HCM",
    ward: "Phường Bến Thành",
    numberOfFloors: 6,
    _count: { rooms: 0 },
    description:
      "Căn hộ dịch vụ trung tâm Q.1, thang máy, bảo vệ 24/7, sân thượng view thành phố.",
    coverImageUrl: demoPropertyCoverForFloors(6),
    galleryImageUrls: [
      DEMO_PROPERTY_COVER_BY_FLOORS[5]!,
      "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1200&q=80",
    ],
    videoUrls: ["https://www.youtube.com/watch?v=LXb3EKWsInQ"],
    mainElectricityReading: 485_000,
    mainWaterReading: 48_200,
    mainMeterReadingAt: now.toISOString(),
    lat: 10.7761,
    lng: 106.7012,
    rentCollectionDay: 5,
  },
  {
    id: "demo-p2",
    name: "Khu trọ Garden View",
    address: "45 Lê Lợi, Q.3, TP.HCM",
    ward: "Phường Xuân Hòa",
    lat: 10.7685,
    lng: 106.6925,
    numberOfFloors: 4,
    _count: { rooms: 0 },
    coverImageUrl: demoPropertyCoverForFloors(4),
    rentCollectionDay: 10,
  },
  {
    id: "demo-p3",
    name: "Căn hộ The Metro Suites",
    address: "8 Mai Chí Thọ, TP. Thủ Đức, TP.HCM",
    ward: "Phường Thủ Đức",
    numberOfFloors: 5,
    _count: { rooms: 0 },
    coverImageUrl: demoPropertyCoverForFloors(5),
    lat: 10.7231,
    lng: 106.7494,
    rentCollectionDay: 15,
  },
  {
    id: "demo-p4",
    name: "Studio Saigon Pearl",
    address: "92 Nguyễn Cơ Thạch, Q.2, TP.HCM",
    ward: "Phường An Khánh",
    lat: 10.7286,
    lng: 106.7184,
    numberOfFloors: 3,
    _count: { rooms: 0 },
    coverImageUrl: demoPropertyCoverForFloors(3),
    rentCollectionDay: 20,
  },
];

const AMENITY_SETS = [
  ["WiFi", "Điều hòa", "Bếp", "Máy giặt"],
  ["WiFi", "Điều hòa", "Bếp", "Ban công"],
  ["WiFi", "Điều hòa", "TV thông minh", "Bếp từ"],
  ["WiFi", "Điều hòa", "Gym", "Hồ bơi"],
  ["WiFi", "Điều hòa", "Bếp", "Bàn làm việc"],
];

function pickAmenities(seed: number): string[] {
  return AMENITY_SETS[seed % AMENITY_SETS.length];
}

/** Sinh phòng theo tòa — nhiều trạng thái */
export function generateRooms(): DemoRoom[] {
  const rooms: DemoRoom[] = [];
  let idx = 0;

  const configs: {
    propertyId: string;
    floors: number;
    perFloor: number;
    priceBase: number;
    areaBase: number;
    prefix: string;
  }[] = [
    { propertyId: "demo-p1", floors: 6, perFloor: 5, priceBase: 8_500_000, areaBase: 28, prefix: "S" },
    { propertyId: "demo-p2", floors: 4, perFloor: 4, priceBase: 6_200_000, areaBase: 24, prefix: "G" },
    { propertyId: "demo-p3", floors: 5, perFloor: 4, priceBase: 9_800_000, areaBase: 32, prefix: "M" },
    { propertyId: "demo-p4", floors: 3, perFloor: 5, priceBase: 5_400_000, areaBase: 22, prefix: "P" },
  ];

  for (const c of configs) {
    for (let f = 1; f <= c.floors; f++) {
      for (let n = 1; n <= c.perFloor; n++) {
        idx += 1;
        const roomNumber = `${c.prefix}-${f}${String(n).padStart(2, "0")}`;
        const id = `demo-r-${c.propertyId}-${f}-${n}`;

        let status: RoomStatus = "AVAILABLE";
        const r = idx % 11;
        if (r === 0 || r === 1) status = "OCCUPIED";
        else if (r === 2) status = "MAINTENANCE";
        else if (r === 3) status = "RESERVED";
        else if (r === 4 && c.propertyId === "demo-p1") status = "OCCUPIED";

        const price = c.priceBase + f * 150_000 + n * 50_000;
        const area = c.areaBase + (n % 4) * 2;
        const slideN = DEMO_ROOM_SLIDE_URLS.length;
        const imgs = Array.from({ length: slideN }, (_, i) => ({
          url: DEMO_ROOM_SLIDE_URLS[(idx + i) % slideN]!,
          sortOrder: i,
        }));

        rooms.push({
          id,
          propertyId: c.propertyId,
          roomNumber,
          floor: f,
          price,
          area,
          status,
          isPublic: status === "AVAILABLE" && idx % 2 === 0,
          amenities: pickAmenities(idx),
          images: imgs,
          videoUrls:
            status === "AVAILABLE" && idx % 7 === 0
              ? ["https://www.youtube.com/watch?v=LXb3EKWsInQ"]
              : [],
        });
      }
    }
  }

  return rooms;
}

export const DEMO_ROOMS = generateRooms();

DEMO_PROPERTIES.forEach((p) => {
  p._count.rooms = DEMO_ROOMS.filter((r) => r.propertyId === p.id).length;
});

/** Hợp đồng gắn phòng đang OCCUPIED / RESERVED */
export function buildContracts(rooms: DemoRoom[]): DemoContract[] {
  const occupied = rooms.filter(
    (r) => r.status === "OCCUPIED" || r.status === "RESERVED",
  );
  const contracts: DemoContract[] = [];
  let bi = 0;

  occupied.slice(0, 18).forEach((room, i) => {
    const tenant = DEMO_TENANTS[i % DEMO_TENANTS.length];
    const expiringSoon = i === 0 || i === 7;
    const endD = new Date(
      expiringSoon
        ? addDays(now.toISOString(), 18)
        : addDays(now.toISOString(), 200 + i * 17),
    );
    const startD = new Date(endD);
    startD.setDate(startD.getDate() - 400);
    const startYmd = startD.toISOString().slice(0, 10);
    const endYmd = endD.toISOString().slice(0, 10);

    const prevMonth = m === 1 ? 12 : m - 1;
    const prevYear = m === 1 ? y - 1 : y;

    const b1: DemoBilling = {
      id: `demo-bill-${bi++}`,
      year: prevYear,
      month: prevMonth,
      rent: room.price,
      electricity: 380_000 + i * 10_000,
      water: 95_000,
      services: 250_000,
      total: room.price + 380_000 + i * 10_000 + 95_000 + 250_000,
      paymentStatus: "PAID",
      payments: [
        {
          amount: room.price + 725_000,
          method: "BANK_TRANSFER",
          paidAt: addDays(now.toISOString(), -10),
        },
      ],
    };

    const b2: DemoBilling = {
      id: `demo-bill-${bi++}`,
      year: y,
      month: m,
      rent: room.price,
      electricity: 420_000 + i * 8000,
      water: 110_000,
      services: 250_000,
      total: room.price + 420_000 + i * 8000 + 110_000 + 250_000,
      paymentStatus: i % 4 === 0 ? "UNPAID" : "PAID",
      payments:
        i % 4 === 0
          ? []
          : [
              {
                amount: room.price + 780_000,
                method: i % 2 === 0 ? "CASH" : "BANK_TRANSFER",
                paidAt: now.toISOString(),
              },
            ],
    };

    contracts.push({
      id: `demo-c-${room.id}`,
      tenantId: tenant.id,
      roomId: room.id,
      startDate: startYmd,
      endDate: endYmd,
      deposit: Math.round(room.price * 1.8),
      status: "ACTIVE",
      billings: [b2, b1],
      depositTxs: [
        {
          amount: Math.round(room.price * 1.8),
          type: "HOLD",
          createdAt: addDays(now.toISOString(), -120),
        },
      ],
    });
  });

  return contracts;
}

export const DEMO_CONTRACTS = buildContracts(DEMO_ROOMS);

export const DEMO_METERS: DemoMeter[] = DEMO_ROOMS.flatMap((r, i) => {
  const d = addDays(now.toISOString(), -(i % 14));
  const base = 800 + (i % 120) * 30;
  const wBase = Math.round(base / 10);
  return [
    {
      id: `demo-me-${i}-el`,
      roomId: r.id,
      type: "ELECTRICITY",
      oldReading: base - 100,
      newReading: base,
      usage: 100,
      readingDate: d,
    },
    {
      id: `demo-me-${i}-wa`,
      roomId: r.id,
      type: "WATER",
      oldReading: wBase - 5,
      newReading: wBase,
      usage: 5,
      readingDate: d,
    },
  ];
});

export const DEMO_TICKETS: DemoTicket[] = [
  {
    id: "demo-tk1",
    roomId: DEMO_ROOMS[3]?.id ?? null,
    title: "Máy lạnh yếu lạnh",
    description: "Khách báo buổi trưa nhiệt độ không xuống dưới 26°C.",
    status: "OPEN",
    priority: "HIGH",
  },
  {
    id: "demo-tk2",
    roomId: DEMO_ROOMS[12]?.id ?? null,
    title: "Rò nước lavabo",
    description: "Kiểm tra van và silicon mép chậu.",
    status: "IN_PROGRESS",
    priority: "MEDIUM",
  },
  {
    id: "demo-tk3",
    roomId: null,
    title: "Bảo trì thang máy tòa Sunrise",
    description: "Theo lịch hãng thang máy — tầng hầm B1.",
    status: "OPEN",
    priority: "HIGH",
  },
  {
    id: "demo-tk4",
    roomId: DEMO_ROOMS[28]?.id ?? null,
    title: "Đèn hành lang tầng 3",
    description: "Thay bóng LED khu vực hành lang.",
    status: "DONE",
    priority: "LOW",
  },
  {
    id: "demo-tk5",
    roomId: DEMO_ROOMS[55]?.id ?? null,
    title: "Khóa cửa thông minh lỗi pin",
    description: "Pin CR123 cần thay, đã đặt hàng.",
    status: "OPEN",
    priority: "MEDIUM",
  },
  {
    id: "demo-tk6",
    roomId: DEMO_ROOMS[8]?.id ?? null,
    title: "Tiếng ồn máy bơm nước",
    description: "Kiểm tra buồng kỹ thuật tầng 2.",
    status: "OPEN",
    priority: "LOW",
  },
];

export const DEMO_DEBTS: DemoDebt[] = [
  {
    id: "demo-d1",
    tenantId: "demo-t2",
    roomId: DEMO_ROOMS.find((r) => r.id.includes("demo-p1"))?.id ?? null,
    amount: 550_000,
    reason: "Phí trễ hạn tháng trước",
    status: "OUTSTANDING",
  },
  {
    id: "demo-d2",
    tenantId: "demo-t5",
    roomId: null,
    amount: 1_200_000,
    reason: "Điện bù công tơ đợt đối soát",
    status: "OUTSTANDING",
  },
  {
    id: "demo-d3",
    tenantId: "demo-t8",
    roomId: DEMO_ROOMS[20]?.id ?? null,
    amount: 320_000,
    reason: "Phí dịch vụ chung Q1",
    status: "PARTIAL",
  },
];

export const DEMO_REMINDERS: DemoReminder[] = [
  {
    id: "demo-rem1",
    type: "CONTRACT_RENEWAL",
    message: "Hợp đồng phòng S-101 sắp hết hạn — liên hệ gia hạn",
    dueDate: addDays(now.toISOString(), 5),
    isSent: false,
    assigneeName: "Chủ nhà · anh Tuấn",
    contactPhone: "0912345678",
    contactEmail: "tuan.owner@example.com",
    contactHow: "Gọi điện trước 20h; nếu không nghe máy nhắn Zalo",
  },
  {
    id: "demo-rem2",
    type: "PAYMENT",
    message: "Nhắc thanh toán tiền phòng tháng hiện tại (3 phòng)",
    dueDate: addDays(now.toISOString(), 2),
    isSent: false,
    assigneeName: "Kế toán · chị Lan",
    contactPhone: "0987654321",
    contactHow: "Email hóa đơn + nhắc Zalo nhóm kế toán",
  },
  {
    id: "demo-rem3",
    type: "METER_READING",
    message: "Lịch ghi chỉ số điện nước block Garden View",
    dueDate: addDays(now.toISOString(), 7),
    isSent: true,
    assigneeName: "Bảo trì · anh Hùng",
    contactPhone: "0909111222",
    contactEmail: "baotri@gardenview.demo",
    contactHow: "Gặp trực tiếp tại lễ tân tòa B, sáng thứ 3–5",
  },
  {
    id: "demo-rem4",
    type: "INSPECTION",
    message: "Kiểm tra PCCC định kỳ — The Metro Suites",
    dueDate: addDays(now.toISOString(), 14),
    isSent: false,
    assigneeName: "Ban quản lý tòa",
    contactPhone: "02837123456",
    contactHow: "Liên hệ lễ tân đặt lịch; có email xác nhận từ BQL",
  },
  {
    id: "demo-rem5",
    type: "CONTRACT_RENEWAL",
    message: "Gửi draft hợp đồng mới cho khách Nguyễn Hoàng Nam",
    dueDate: addDays(now.toISOString(), 21),
    isSent: false,
    assigneeName: "Khách · Nguyễn Hoàng Nam",
    contactPhone: "0933444555",
    contactEmail: "nam.nguyen@example.com",
    contactHow: "Zalo cá nhân; ưu tiên tin nhắn, gọi nếu khẩn",
  },
];

export function tenantById(id: string): DemoTenant | undefined {
  return DEMO_TENANTS.find((t) => t.id === id);
}

export function propertyById(id: string): DemoProperty | undefined {
  return DEMO_PROPERTIES.find((p) => p.id === id);
}
