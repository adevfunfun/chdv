"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const vn_date_1 = require("../common/vn-date");
const serialize_1 = require("../common/serialize");
const prisma_service_1 = require("../prisma/prisma.service");
let DashboardService = class DashboardService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async rentCollectionRoomCounts() {
        const roomsWithActive = await this.prisma.room.findMany({
            where: {
                contracts: { some: { status: client_1.ContractStatus.ACTIVE } },
            },
            select: {
                id: true,
                contracts: {
                    where: { status: client_1.ContractStatus.ACTIVE },
                    take: 1,
                    select: {
                        tenantId: true,
                        billings: {
                            where: { paymentStatus: client_1.PaymentStatus.UNPAID },
                            select: {
                                total: true,
                                payments: { select: { amount: true } },
                            },
                        },
                    },
                },
            },
        });
        const roomIds = roomsWithActive.map((r) => r.id);
        if (roomIds.length === 0) {
            return { due: 0, clear: 0 };
        }
        const debts = await this.prisma.debt.findMany({
            where: {
                roomId: { in: roomIds },
                status: { in: [client_1.DebtStatus.OUTSTANDING, client_1.DebtStatus.PARTIAL] },
            },
            select: { roomId: true, tenantId: true, amount: true },
        });
        const debtsByRoom = new Map();
        for (const d of debts) {
            if (!d.roomId)
                continue;
            const arr = debtsByRoom.get(d.roomId) ?? [];
            arr.push(d);
            debtsByRoom.set(d.roomId, arr);
        }
        let due = 0;
        let clear = 0;
        for (const room of roomsWithActive) {
            const c = room.contracts[0];
            if (!c)
                continue;
            const roomDebts = debtsByRoom.get(room.id) ?? [];
            const debtTotal = roomDebts
                .filter((d) => d.tenantId === c.tenantId)
                .reduce((s, d) => s + Number(d.amount), 0);
            const billsTotal = c.billings.reduce((s, b) => {
                const paidSum = b.payments.reduce((x, p) => x + Number(p.amount), 0);
                return s + Math.max(0, Number(b.total) - paidSum);
            }, 0);
            const totalDue = debtTotal + billsTotal;
            if (totalDue < 0.01) {
                clear += 1;
            }
            else {
                due += 1;
            }
        }
        return { due, clear };
    }
    async summary() {
        const [propertyCount, roomStats, activeContracts, unpaidBillings, monthlyPaid, rentRooms,] = await Promise.all([
            this.prisma.property.count(),
            this.prisma.room.groupBy({
                by: ['status'],
                _count: { id: true },
            }),
            this.prisma.contract.count({
                where: { status: client_1.ContractStatus.ACTIVE },
            }),
            this.prisma.billing.findMany({
                where: { paymentStatus: client_1.PaymentStatus.UNPAID },
                include: {
                    room: { include: { property: true } },
                    contract: { include: { tenant: true } },
                },
            }),
            this.paidThisMonthTotal(),
            this.rentCollectionRoomCounts(),
        ]);
        const totalRooms = roomStats.reduce((s, r) => s + r._count.id, 0);
        const occupied = (roomStats.find((r) => r.status === client_1.RoomStatus.OCCUPIED)?._count.id ??
            0) +
            (roomStats.find((r) => r.status === client_1.RoomStatus.RESERVED)?._count.id ??
                0);
        const occupancyRate = totalRooms === 0 ? 0 : Math.round((occupied / totalRooms) * 1000) / 10;
        const [revenueLast6Months, unpaidByProperty] = await Promise.all([
            this.revenueLastNMonths(6),
            this.unpaidByPropertyTop(8),
        ]);
        const roomsNeedingCollection = rentRooms.due;
        const roomsRentPaidUp = rentRooms.clear;
        const activeContractRoomBilling = roomsNeedingCollection + roomsRentPaidUp;
        const collectionRatePercent = activeContractRoomBilling === 0
            ? null
            : Math.round((roomsRentPaidUp / activeContractRoomBilling) * 1000) / 10;
        return (0, serialize_1.serialize)({
            totalProperties: propertyCount,
            totalRooms,
            occupancyRate,
            activeContracts,
            monthlyRevenue: monthlyPaid,
            unpaidBillings,
            roomByStatus: roomStats.map((r) => ({
                status: r.status,
                count: r._count.id,
            })),
            revenueLast6Months,
            unpaidByProperty,
            roomsNeedingCollection,
            activeContractRoomBilling,
            collectionRatePercent,
        });
    }
    async revenueLastNMonths(n) {
        const now = new Date();
        const tasks = Array.from({ length: n }, (_, i) => {
            const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
            const year = d.getFullYear();
            const month = d.getMonth() + 1;
            return this.prisma.billing
                .aggregate({
                where: {
                    paymentStatus: client_1.PaymentStatus.PAID,
                    year,
                    month,
                },
                _sum: { total: true },
            })
                .then((agg) => ({
                year,
                month,
                total: Number(agg._sum.total ?? 0),
            }));
        });
        return Promise.all(tasks);
    }
    async unpaidByPropertyTop(limit) {
        const rows = await this.prisma.billing.findMany({
            where: { paymentStatus: client_1.PaymentStatus.UNPAID },
            select: {
                total: true,
                room: {
                    select: {
                        property: { select: { name: true } },
                    },
                },
            },
        });
        const map = new Map();
        for (const r of rows) {
            const name = r.room.property.name;
            map.set(name, (map.get(name) ?? 0) + Number(r.total));
        }
        return [...map.entries()]
            .map(([propertyName, total]) => ({ propertyName, total }))
            .sort((a, b) => b.total - a.total)
            .slice(0, limit);
    }
    async paidThisMonthTotal() {
        const now = new Date();
        const agg = await this.prisma.billing.aggregate({
            where: {
                paymentStatus: client_1.PaymentStatus.PAID,
                year: now.getFullYear(),
                month: now.getMonth() + 1,
            },
            _sum: { total: true },
        });
        return Number(agg._sum.total ?? 0);
    }
    async meterReadingAlerts() {
        const now = new Date();
        const vn = (0, vn_date_1.getVietnamYMD)(now);
        const { start, endExclusive } = (0, vn_date_1.vnMonthUtcHalfOpenRange)(vn.y, vn.m);
        const properties = await this.prisma.property.findMany({
            where: { rentCollectionDay: { not: null } },
            select: {
                id: true,
                name: true,
                rentCollectionDay: true,
            },
        });
        const items = [];
        for (const p of properties) {
            if (!(0, vn_date_1.isDayBeforeMonthlyRentDayInVN)(now, p.rentCollectionDay)) {
                continue;
            }
            const rentDay = p.rentCollectionDay;
            const rooms = await this.prisma.room.findMany({
                where: {
                    propertyId: p.id,
                    status: client_1.RoomStatus.OCCUPIED,
                    contracts: { some: { status: client_1.ContractStatus.ACTIVE } },
                },
                select: { id: true, roomNumber: true },
            });
            if (rooms.length === 0) {
                continue;
            }
            const roomIds = rooms.map((r) => r.id);
            const readings = await this.prisma.meterReading.findMany({
                where: {
                    roomId: { in: roomIds },
                    readingDate: { gte: start, lt: endExclusive },
                },
                select: { roomId: true, type: true },
            });
            const roomsMissingMeters = [];
            for (const rm of rooms) {
                const hasE = readings.some((r) => r.roomId === rm.id && r.type === client_1.MeterType.ELECTRICITY);
                const hasW = readings.some((r) => r.roomId === rm.id && r.type === client_1.MeterType.WATER);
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
        return (0, serialize_1.serialize)({
            timezone: 'Asia/Ho_Chi_Minh',
            billingYear: vn.y,
            billingMonth: vn.m,
            items,
        });
    }
};
exports.DashboardService = DashboardService;
exports.DashboardService = DashboardService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], DashboardService);
//# sourceMappingURL=dashboard.service.js.map