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
exports.PropertiesService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const occupants_1 = require("../common/occupants");
const serialize_1 = require("../common/serialize");
const vn_date_1 = require("../common/vn-date");
const prisma_service_1 = require("../prisma/prisma.service");
const rent_cycle_service_1 = require("../rent-cycle/rent-cycle.service");
let PropertiesService = class PropertiesService {
    constructor(prisma, rentCycle) {
        this.prisma = prisma;
        this.rentCycle = rentCycle;
    }
    mapPropertyListRow(row) {
        const { rooms, _count, ...rest } = row;
        const vacantRooms = rooms.filter((r) => r.status === 'AVAILABLE').length;
        const fromRoom = rooms.map((r) => r.images[0]?.url).find(Boolean) ?? null;
        const coverImageUrl = rest.coverImageUrl ?? fromRoom;
        return {
            ...rest,
            _count,
            vacantRooms,
            coverImageUrl,
            coverImageStored: rest.coverImageUrl ?? null,
            rooms: rooms.map((r) => ({ id: r.id, roomNumber: r.roomNumber })),
        };
    }
    async computePropertyRentStats(propertyIds) {
        const map = new Map();
        for (const id of propertyIds) {
            map.set(id, { roomsRentClear: 0, roomsRentDue: 0 });
        }
        if (propertyIds.length === 0) {
            return map;
        }
        const roomsWithActive = await this.prisma.room.findMany({
            where: {
                propertyId: { in: propertyIds },
                contracts: { some: { status: client_1.ContractStatus.ACTIVE } },
            },
            select: {
                id: true,
                propertyId: true,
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
            return map;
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
            const entry = map.get(room.propertyId);
            if (!entry)
                continue;
            if (totalDue < 0.01) {
                entry.roomsRentClear += 1;
            }
            else {
                entry.roomsRentDue += 1;
            }
        }
        return map;
    }
    async computePropertyOccupantTotals(propertyIds) {
        const map = new Map();
        for (const id of propertyIds) {
            map.set(id, 0);
        }
        if (propertyIds.length === 0) {
            return map;
        }
        const rows = await this.prisma.room.findMany({
            where: {
                propertyId: { in: propertyIds },
                contracts: { some: { status: client_1.ContractStatus.ACTIVE } },
            },
            select: {
                propertyId: true,
                contracts: {
                    where: { status: client_1.ContractStatus.ACTIVE },
                    take: 1,
                    select: {
                        tenant: { select: { additionalOccupants: true } },
                    },
                },
            },
        });
        for (const r of rows) {
            const c = r.contracts[0];
            if (!c?.tenant) {
                continue;
            }
            const n = (0, occupants_1.tenantOccupantTotal)(c.tenant);
            map.set(r.propertyId, (map.get(r.propertyId) ?? 0) + n);
        }
        return map;
    }
    async findAll() {
        const rows = await this.prisma.property.findMany({
            orderBy: { name: 'asc' },
            include: {
                _count: { select: { rooms: true } },
                rooms: {
                    orderBy: { roomNumber: 'asc' },
                    select: {
                        id: true,
                        status: true,
                        roomNumber: true,
                        images: {
                            orderBy: { sortOrder: 'asc' },
                            take: 1,
                            select: { url: true },
                        },
                    },
                },
            },
        });
        const ids = rows.map((r) => r.id);
        const now = new Date();
        const vn = (0, vn_date_1.getVietnamYMD)(now);
        const [stats, occ, missingBilling] = await Promise.all([
            this.computePropertyRentStats(ids),
            this.computePropertyOccupantTotals(ids),
            this.rentCycle.mapPropertyHasOccupiedMissingBilling(ids, vn.y, vn.m),
        ]);
        const cycleScalars = rows.map((r) => ({
            id: r.id,
            name: r.name,
            rentCollectionDay: r.rentCollectionDay,
            mainMeterReadingAt: r.mainMeterReadingAt,
            mainElectricityReading: r.mainElectricityReading,
            mainWaterReading: r.mainWaterReading,
        }));
        await this.rentCycle.syncMainMeterRemindersForProperties(cycleScalars, now);
        const cycleById = new Map(cycleScalars.map((c) => [c.id, c]));
        return rows.map((r) => {
            const base = this.mapPropertyListRow(r);
            const s = stats.get(r.id) ?? { roomsRentClear: 0, roomsRentDue: 0 };
            const buildingOccupantCount = occ.get(r.id) ?? 0;
            const cycleRow = cycleById.get(r.id);
            const rentCycle = this.rentCycle.computeUiFlags(cycleRow, now, missingBilling.get(r.id) ?? false);
            return (0, serialize_1.serialize)({ ...base, ...s, buildingOccupantCount, rentCycle });
        });
    }
    async computeMeterSummary(propertyId) {
        const roomIds = (await this.prisma.room.findMany({
            where: { propertyId },
            select: { id: true },
        })).map((r) => r.id);
        let sumRoomsElectricity = 0;
        let sumRoomsWater = 0;
        for (const rid of roomIds) {
            const e = await this.prisma.meterReading.findFirst({
                where: { roomId: rid, type: client_1.MeterType.ELECTRICITY },
                orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
            });
            if (e) {
                sumRoomsElectricity += Number(e.newReading);
            }
            const w = await this.prisma.meterReading.findFirst({
                where: { roomId: rid, type: client_1.MeterType.WATER },
                orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
            });
            if (w) {
                sumRoomsWater += Number(w.newReading);
            }
        }
        return { sumRoomsElectricity, sumRoomsWater };
    }
    async findOne(id) {
        const p = await this.prisma.property.findUnique({
            where: { id },
            include: {
                _count: { select: { rooms: true } },
                rooms: {
                    orderBy: { roomNumber: 'asc' },
                    select: {
                        id: true,
                        status: true,
                        roomNumber: true,
                        images: {
                            orderBy: { sortOrder: 'asc' },
                            take: 1,
                            select: { url: true },
                        },
                    },
                },
            },
        });
        if (!p)
            throw new common_1.NotFoundException();
        const row = this.mapPropertyListRow(p);
        const [meterSummary, rentStats, occMap] = await Promise.all([
            this.computeMeterSummary(id),
            this.computePropertyRentStats([id]),
            this.computePropertyOccupantTotals([id]),
        ]);
        const s = rentStats.get(id) ?? { roomsRentClear: 0, roomsRentDue: 0 };
        const buildingOccupantCount = occMap.get(id) ?? 0;
        return (0, serialize_1.serialize)({
            ...row,
            ...s,
            buildingOccupantCount,
            meterSummary,
        });
    }
    create(dto) {
        return this.prisma.property.create({ data: dto });
    }
    async update(id, dto) {
        await this.findOne(id);
        const { mainMeterReadingAt: mra, ...rest } = dto;
        const data = { ...rest };
        if (mra !== undefined) {
            data.mainMeterReadingAt = mra ? new Date(mra) : null;
        }
        await this.prisma.property.update({ where: { id }, data });
        return this.findOne(id);
    }
    async remove(id) {
        await this.findOne(id);
        await this.prisma.property.delete({ where: { id } });
        return { ok: true };
    }
};
exports.PropertiesService = PropertiesService;
exports.PropertiesService = PropertiesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        rent_cycle_service_1.RentCycleService])
], PropertiesService);
//# sourceMappingURL=properties.service.js.map