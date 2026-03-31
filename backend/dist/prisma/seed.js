"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = require("bcrypt");
const prisma = new client_1.PrismaClient();
const DEMO_IMG = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&q=80';
const DEMO_IMG_2 = 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&q=80';
const DEMO_IMG_3 = 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&q=80';
const ROOM_SLIDE_URLS = [
    DEMO_IMG,
    DEMO_IMG_2,
    DEMO_IMG_3,
    'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1200&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&q=80',
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&q=80',
];
const PROPERTY_COVERS = {
    3: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80',
    4: 'https://images.unsplash.com/photo-1448630360428-65456885c650?w=1200&q=80',
    5: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&q=80',
    6: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&q=80',
};
function coverForFloors(floors) {
    const f = Math.min(6, Math.max(3, Math.round(floors)));
    return PROPERTY_COVERS[f] ?? DEMO_IMG;
}
const AMENITY_SETS = [
    ['WiFi', 'Điều hòa', 'Bếp', 'Máy giặt'],
    ['WiFi', 'Điều hòa', 'Bếp', 'Ban công'],
    ['WiFi', 'Điều hòa', 'TV thông minh', 'Bếp từ'],
    ['WiFi', 'Điều hòa', 'Gym', 'Hồ bơi'],
    ['WiFi', 'Điều hòa', 'Bếp', 'Bàn làm việc'],
];
function pickAmenities(seed) {
    return AMENITY_SETS[seed % AMENITY_SETS.length];
}
const TENANT_SEEDS = [
    {
        name: 'Trần Minh Anh',
        phone: '+84 90 123 4567',
        idNumber: '079085001234',
        vehicles: [{ plate: '51A-12345', model: 'Honda Vision' }],
        additionalOccupants: ['Lê Thu Hà'],
    },
    {
        name: 'Nguyễn Hoàng Nam',
        phone: '+84 98 765 4321',
        idNumber: '079012398765',
        vehicles: [],
        additionalOccupants: [],
    },
    {
        name: 'Phạm Quốc Huy',
        phone: '+84 91 222 3344',
        idNumber: '079045678901',
        vehicles: [{ plate: '59X-77889', model: 'Toyota Vios' }],
        additionalOccupants: ['Phạm Minh Khang', 'Phạm Bảo Ngọc'],
    },
    {
        name: 'Lê Thị Mai',
        phone: '+84 93 888 9900',
        vehicles: [{ plate: '51F-55443', model: 'VinFast VF3' }],
        additionalOccupants: [],
    },
    {
        name: 'Hoàng Đức Thịnh',
        phone: '+84 97 111 2233',
        idNumber: '079099887766',
        vehicles: [],
        additionalOccupants: ['Hoàng Lan Anh'],
    },
    {
        name: 'Đỗ Văn Kiệt',
        phone: '+84 96 444 5566',
        vehicles: [{ plate: '43H-10293', model: 'Honda Air Blade' }],
        additionalOccupants: [],
    },
    {
        name: 'Võ Thị Kim Chi',
        phone: '+84 94 333 2211',
        idNumber: '079011122233',
        vehicles: [],
        additionalOccupants: [],
    },
    {
        name: 'Bùi Công Danh',
        phone: '+84 89 777 8899',
        vehicles: [
            { plate: '51G-66778', model: 'Mazda CX-5' },
            { plate: '51G-66779', model: 'Xe máy SH' },
        ],
        additionalOccupants: ['Bùi Thảo My'],
    },
    {
        name: 'Dương Nhật Minh',
        phone: '+84 88 600 7123',
        idNumber: '079055566677',
        vehicles: [],
        additionalOccupants: [],
    },
    {
        name: 'Cao Thị Hương Giang',
        phone: '+84 92 345 6789',
        vehicles: [{ plate: '37B-44556', model: 'Yamaha Janus' }],
        additionalOccupants: [],
    },
    {
        name: 'Lý Hoài Phong',
        phone: '+84 86 234 5678',
        vehicles: [],
        additionalOccupants: ['Lý Gia Bảo', 'Lý An Nhiên'],
    },
    {
        name: 'Mai Thuỳ Linh',
        phone: '+84 91 900 1122',
        idNumber: '079088899900',
        vehicles: [],
        additionalOccupants: [],
    },
];
function addDays(d, days) {
    const x = new Date(d);
    x.setDate(x.getDate() + days);
    return x;
}
function generateRoomRows(props) {
    const rows = [];
    let idx = 0;
    const configs = [
        {
            pid: props.p1,
            floors: 6,
            perFloor: 5,
            priceBase: 8_500_000,
            areaBase: 28,
            prefix: 'S',
            isP1: true,
        },
        {
            pid: props.p2,
            floors: 4,
            perFloor: 4,
            priceBase: 6_200_000,
            areaBase: 24,
            prefix: 'G',
            isP1: false,
        },
        {
            pid: props.p3,
            floors: 5,
            perFloor: 4,
            priceBase: 9_800_000,
            areaBase: 32,
            prefix: 'M',
            isP1: false,
        },
        {
            pid: props.p4,
            floors: 3,
            perFloor: 5,
            priceBase: 5_400_000,
            areaBase: 22,
            prefix: 'P',
            isP1: false,
        },
    ];
    for (const c of configs) {
        for (let f = 1; f <= c.floors; f++) {
            for (let n = 1; n <= c.perFloor; n++) {
                idx += 1;
                const roomNumber = `${c.prefix}-${f}${String(n).padStart(2, '0')}`;
                const r = idx % 11;
                let status = client_1.RoomStatus.AVAILABLE;
                if (r === 0 || r === 1)
                    status = client_1.RoomStatus.OCCUPIED;
                else if (r === 2)
                    status = client_1.RoomStatus.MAINTENANCE;
                else if (r === 3)
                    status = client_1.RoomStatus.RESERVED;
                else if (r === 4 && c.isP1)
                    status = client_1.RoomStatus.OCCUPIED;
                const price = c.priceBase + f * 150_000 + n * 50_000;
                const area = c.areaBase + (n % 4) * 2;
                const slideN = ROOM_SLIDE_URLS.length;
                const imageUrls = Array.from({ length: slideN }, (_, i) => ({
                    url: ROOM_SLIDE_URLS[(idx + i) % slideN],
                })).map((x) => x.url);
                rows.push({
                    propertyId: c.pid,
                    roomNumber,
                    floor: f,
                    price,
                    area,
                    status,
                    isPublic: status === client_1.RoomStatus.AVAILABLE && idx % 2 === 0,
                    amenities: pickAmenities(idx),
                    videoUrls: status === client_1.RoomStatus.AVAILABLE && idx % 7 === 0
                        ? ['https://www.youtube.com/watch?v=LXb3EKWsInQ']
                        : [],
                    imageUrls,
                });
            }
        }
    }
    return rows;
}
async function main() {
    const passwordHash = await bcrypt.hash('demo123', 10);
    await prisma.payment.deleteMany();
    await prisma.billing.deleteMany();
    await prisma.depositTransaction.deleteMany();
    await prisma.checkoutRecord.deleteMany();
    await prisma.contract.deleteMany();
    await prisma.meterReading.deleteMany();
    await prisma.maintenanceTicket.deleteMany();
    await prisma.debt.deleteMany();
    await prisma.tenantHistory.deleteMany();
    await prisma.reminder.deleteMany();
    await prisma.roomImage.deleteMany();
    await prisma.room.deleteMany();
    await prisma.property.deleteMany();
    await prisma.tenant.deleteMany();
    await prisma.user.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.role.deleteMany();
    const allPermissions = [
        client_1.Permission.VIEW_ROOMS,
        client_1.Permission.EDIT_ROOMS,
        client_1.Permission.MANAGE_PAYMENTS,
        client_1.Permission.VIEW_FINANCE,
        client_1.Permission.MANAGE_USERS,
        client_1.Permission.MANAGE_ROLES,
    ];
    const ownerRole = await prisma.role.create({
        data: { name: 'Chủ sở hữu', slug: 'owner', isSystem: true },
    });
    await prisma.rolePermission.createMany({
        data: allPermissions.map((permission) => ({
            roleId: ownerRole.id,
            permission,
        })),
    });
    const adminRole = await prisma.role.create({
        data: { name: 'Quản trị viên', slug: 'admin', isSystem: true },
    });
    await prisma.rolePermission.createMany({
        data: allPermissions.map((permission) => ({
            roleId: adminRole.id,
            permission,
        })),
    });
    const salesRole = await prisma.role.create({
        data: { name: 'Sales', slug: 'sales', isSystem: true },
    });
    await prisma.rolePermission.createMany({
        data: [client_1.Permission.VIEW_ROOMS, client_1.Permission.EDIT_ROOMS].map((permission) => ({
            roleId: salesRole.id,
            permission,
        })),
    });
    const owner = await prisma.user.create({
        data: {
            email: 'owner@demo.com',
            passwordHash,
            name: 'Demo Owner',
            roleId: ownerRole.id,
        },
    });
    const admin = await prisma.user.create({
        data: {
            email: 'admin@demo.com',
            passwordHash,
            name: 'Demo Admin',
            roleId: adminRole.id,
            createdById: owner.id,
        },
    });
    await prisma.user.create({
        data: {
            email: 'staff@demo.com',
            passwordHash,
            name: 'Demo Sales',
            roleId: salesRole.id,
            createdById: admin.id,
        },
    });
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const p1 = await prisma.property.create({
        data: {
            name: 'Căn hộ dịch vụ Sunrise',
            address: '123 Nguyễn Huệ, Q.1, TP.HCM',
            ward: 'Phường Bến Thành',
            numberOfFloors: 6,
            description: 'Căn hộ dịch vụ trung tâm Q.1, thang máy, bảo vệ 24/7, sân thượng view thành phố.',
            coverImageUrl: coverForFloors(6),
            galleryImageUrls: [
                PROPERTY_COVERS[5],
                'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1200&q=80',
            ],
            videoUrls: ['https://www.youtube.com/watch?v=LXb3EKWsInQ'],
            lat: 10.7761,
            lng: 106.7012,
            mainElectricityReading: 485_000,
            mainWaterReading: 48_200,
            mainMeterReadingAt: now,
            rentCollectionDay: 5,
        },
    });
    const p2 = await prisma.property.create({
        data: {
            name: 'Khu trọ Garden View',
            address: '45 Lê Lợi, Q.3, TP.HCM',
            ward: 'Phường Xuân Hòa',
            numberOfFloors: 4,
            lat: 10.7685,
            lng: 106.6925,
            coverImageUrl: coverForFloors(4),
            description: 'Phòng trọ mới, yên tĩnh, gần công viên.',
            rentCollectionDay: 10,
        },
    });
    const p3 = await prisma.property.create({
        data: {
            name: 'Căn hộ The Metro Suites',
            address: '8 Mai Chí Thọ, TP. Thủ Đức, TP.HCM',
            ward: 'Phường Thủ Đức',
            numberOfFloors: 5,
            lat: 10.7231,
            lng: 106.7494,
            coverImageUrl: coverForFloors(5),
            rentCollectionDay: 15,
        },
    });
    const p4 = await prisma.property.create({
        data: {
            name: 'Studio Saigon Pearl',
            address: '92 Nguyễn Cơ Thạch, Q.2, TP.HCM',
            ward: 'Phường An Khánh',
            numberOfFloors: 3,
            lat: 10.7286,
            lng: 106.7184,
            coverImageUrl: coverForFloors(3),
            rentCollectionDay: 20,
        },
    });
    const propIds = { p1: p1.id, p2: p2.id, p3: p3.id, p4: p4.id };
    const roomRows = generateRoomRows(propIds);
    const rooms = await prisma.$transaction(roomRows.map((r) => prisma.room.create({
        data: {
            propertyId: r.propertyId,
            roomNumber: r.roomNumber,
            floor: r.floor,
            price: r.price,
            area: r.area,
            status: r.status,
            isPublic: r.isPublic,
            amenities: r.amenities,
            videoUrls: r.videoUrls,
            images: {
                create: r.imageUrls.map((url, sortOrder) => ({
                    url,
                    sortOrder,
                })),
            },
        },
    })));
    const tenants = await prisma.$transaction(TENANT_SEEDS.map((t) => prisma.tenant.create({
        data: {
            name: t.name,
            phone: t.phone.replace(/\s/g, ''),
            ...(t.idNumber ? { idNumber: t.idNumber } : {}),
            vehicles: t.vehicles.length ? t.vehicles : undefined,
            additionalOccupants: t.additionalOccupants.length
                ? t.additionalOccupants
                : undefined,
        },
    })));
    const leaseRooms = rooms
        .filter((r) => r.status === client_1.RoomStatus.OCCUPIED || r.status === client_1.RoomStatus.RESERVED)
        .slice(0, 18);
    const prevMonth = m === 1 ? 12 : m - 1;
    const prevYear = m === 1 ? y - 1 : y;
    for (let i = 0; i < leaseRooms.length; i++) {
        const room = leaseRooms[i];
        const tenant = tenants[i % tenants.length];
        const expiringSoon = i === 0 || i === 7;
        const endD = expiringSoon
            ? addDays(now, 18)
            : addDays(now, 200 + i * 17);
        const startD = new Date(endD);
        startD.setDate(startD.getDate() - 400);
        const rent = Number(room.price);
        const elec1 = 380_000 + i * 10_000;
        const elec2 = 420_000 + i * 8000;
        const water1 = 95_000;
        const water2 = 110_000;
        const svc = 250_000;
        const total1 = rent + elec1 + water1 + svc;
        const total2 = rent + elec2 + water2 + svc;
        const currentUnpaid = i % 4 === 0;
        const contract = await prisma.contract.create({
            data: {
                tenantId: tenant.id,
                roomId: room.id,
                startDate: startD,
                endDate: endD,
                deposit: Math.round(rent * 1.8),
                status: client_1.ContractStatus.ACTIVE,
            },
        });
        await prisma.depositTransaction.create({
            data: {
                contractId: contract.id,
                amount: Math.round(rent * 1.8),
                type: client_1.DepositTxType.HOLD,
                notes: 'Cọc giữ chỗ / ký HĐ',
            },
        });
        const billPrev = await prisma.billing.create({
            data: {
                contractId: contract.id,
                roomId: room.id,
                year: prevYear,
                month: prevMonth,
                rent,
                electricity: elec1,
                water: water1,
                services: svc,
                total: total1,
                paymentStatus: client_1.PaymentStatus.PAID,
            },
        });
        await prisma.payment.create({
            data: {
                billingId: billPrev.id,
                amount: total1,
                method: client_1.PaymentMethod.BANK_TRANSFER,
                notes: 'Kỳ trước',
            },
        });
        const billCur = await prisma.billing.create({
            data: {
                contractId: contract.id,
                roomId: room.id,
                year: y,
                month: m,
                rent,
                electricity: elec2,
                water: water2,
                services: svc,
                total: total2,
                paymentStatus: currentUnpaid
                    ? client_1.PaymentStatus.UNPAID
                    : client_1.PaymentStatus.PAID,
            },
        });
        if (!currentUnpaid) {
            await prisma.payment.create({
                data: {
                    billingId: billCur.id,
                    amount: total2,
                    method: i % 2 === 0 ? client_1.PaymentMethod.CASH : client_1.PaymentMethod.BANK_TRANSFER,
                    notes: 'Kỳ hiện tại',
                },
            });
        }
        await prisma.tenantHistory.create({
            data: {
                tenantId: tenant.id,
                eventType: 'CONTRACT_SIGNED',
                metadata: { contractId: contract.id, roomId: room.id },
            },
        });
    }
    await prisma.meterReading.createMany({
        data: rooms.flatMap((r, i) => {
            const d = addDays(now, -(i % 14));
            const base = 800 + (i % 120) * 30;
            const wBase = Math.round(base / 10);
            return [
                {
                    roomId: r.id,
                    type: client_1.MeterType.ELECTRICITY,
                    oldReading: base - 100,
                    newReading: base,
                    usage: 100,
                    readingDate: d,
                },
                {
                    roomId: r.id,
                    type: client_1.MeterType.WATER,
                    oldReading: wBase - 5,
                    newReading: wBase,
                    usage: 5,
                    readingDate: d,
                },
            ];
        }),
    });
    const pick = (i) => rooms[i] ?? null;
    await prisma.maintenanceTicket.createMany({
        data: [
            {
                roomId: pick(3)?.id ?? null,
                title: 'Máy lạnh yếu lạnh',
                description: 'Khách báo buổi trưa nhiệt độ không xuống dưới 26°C.',
                status: client_1.TicketStatus.OPEN,
                priority: client_1.TicketPriority.HIGH,
            },
            {
                roomId: pick(12)?.id ?? null,
                title: 'Rò nước lavabo',
                description: 'Kiểm tra van và silicon mép chậu.',
                status: client_1.TicketStatus.IN_PROGRESS,
                priority: client_1.TicketPriority.MEDIUM,
            },
            {
                roomId: null,
                title: 'Bảo trì thang máy tòa Sunrise',
                description: 'Theo lịch hãng thang máy — tầng hầm B1.',
                status: client_1.TicketStatus.OPEN,
                priority: client_1.TicketPriority.HIGH,
            },
            {
                roomId: pick(28)?.id ?? null,
                title: 'Đèn hành lang tầng 3',
                description: 'Thay bóng LED khu vực hành lang.',
                status: client_1.TicketStatus.DONE,
                priority: client_1.TicketPriority.LOW,
            },
            {
                roomId: pick(55)?.id ?? null,
                title: 'Khóa cửa thông minh lỗi pin',
                description: 'Pin CR123 cần thay, đã đặt hàng.',
                status: client_1.TicketStatus.OPEN,
                priority: client_1.TicketPriority.MEDIUM,
            },
            {
                roomId: pick(8)?.id ?? null,
                title: 'Tiếng ồn máy bơm nước',
                description: 'Kiểm tra buồng kỹ thuật tầng 2.',
                status: client_1.TicketStatus.OPEN,
                priority: client_1.TicketPriority.LOW,
            },
        ],
    });
    const t2 = tenants[1];
    const t5 = tenants[4];
    const t8 = tenants[7];
    const p1Room = rooms.find((r) => r.propertyId === p1.id);
    await prisma.debt.createMany({
        data: [
            {
                tenantId: t2.id,
                roomId: p1Room?.id ?? null,
                amount: 550_000,
                reason: 'Phí trễ hạn tháng trước',
                status: client_1.DebtStatus.OUTSTANDING,
            },
            {
                tenantId: t5.id,
                roomId: null,
                amount: 1_200_000,
                reason: 'Điện bù công tơ đợt đối soát',
                status: client_1.DebtStatus.OUTSTANDING,
            },
            {
                tenantId: t8.id,
                roomId: pick(20)?.id ?? null,
                amount: 320_000,
                reason: 'Phí dịch vụ chung Q1',
                status: client_1.DebtStatus.PARTIAL,
            },
        ],
    });
    const firstContract = await prisma.contract.findFirst({
        where: { tenantId: tenants[0].id },
        orderBy: { startDate: 'asc' },
    });
    await prisma.reminder.createMany({
        data: [
            {
                type: 'CONTRACT_RENEWAL',
                message: 'Hợp đồng phòng S-101 sắp hết hạn — liên hệ gia hạn',
                dueDate: addDays(now, 5),
                isSent: false,
                assigneeName: 'Chủ nhà · anh Tuấn',
                contactPhone: '0912345678',
                contactEmail: 'tuan.owner@example.com',
                contactHow: 'Gọi điện trước 20h; nếu không nghe máy nhắn Zalo',
            },
            {
                type: 'PAYMENT',
                message: 'Nhắc thanh toán tiền phòng tháng hiện tại (3 phòng)',
                dueDate: addDays(now, 2),
                isSent: false,
                assigneeName: 'Kế toán · chị Lan',
                contactPhone: '0987654321',
                contactHow: 'Email hóa đơn + nhắc Zalo nhóm kế toán',
            },
            {
                type: 'METER_READING',
                message: 'Lịch ghi chỉ số điện nước block Garden View',
                dueDate: addDays(now, 7),
                isSent: true,
                assigneeName: 'Bảo trì · anh Hùng',
                contactPhone: '0909111222',
                contactEmail: 'baotri@gardenview.demo',
                contactHow: 'Gặp trực tiếp tại lễ tân tòa B, sáng thứ 3–5',
            },
            {
                type: 'INSPECTION',
                message: 'Kiểm tra PCCC định kỳ — The Metro Suites',
                dueDate: addDays(now, 14),
                isSent: false,
                assigneeName: 'Ban quản lý tòa',
                contactPhone: '02837123456',
                contactHow: 'Liên hệ lễ tân đặt lịch; có email xác nhận từ BQL',
            },
            {
                type: 'CONTRACT_RENEWAL',
                message: 'Gửi draft hợp đồng mới cho khách Nguyễn Hoàng Nam',
                dueDate: addDays(now, 21),
                isSent: false,
                assigneeName: 'Khách · Nguyễn Hoàng Nam',
                contactPhone: '0933444555',
                contactEmail: 'nam.nguyen@example.com',
                contactHow: 'Zalo cá nhân; ưu tiên tin nhắn, gọi nếu khẩn',
            },
            ...(firstContract
                ? [
                    {
                        type: 'CONTRACT_RENEWAL',
                        message: `Hợp đồng ${firstContract.id.slice(0, 8)}… sắp hết hạn`,
                        dueDate: addDays(now, 18),
                        isSent: false,
                        entityRef: firstContract.id,
                        assigneeName: 'Sales / chủ nhà',
                        contactPhone: '0901234567',
                        contactEmail: 'owner@demo.com',
                        contactHow: 'Gọi điện hoặc Zalo sau 18h',
                    },
                ]
                : []),
        ],
    });
    console.log(`Seed OK: ${rooms.length} phòng, ${tenants.length} khách, ${leaseRooms.length} HĐ active, 4 tòa.`);
}
main()
    .then(() => prisma.$disconnect())
    .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
});
//# sourceMappingURL=seed.js.map