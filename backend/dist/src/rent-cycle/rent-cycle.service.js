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
exports.RentCycleService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const vn_date_1 = require("../common/vn-date");
const rent_cycle_vn_1 = require("../common/rent-cycle-vn");
const prisma_service_1 = require("../prisma/prisma.service");
const METER_MAIN_TYPE = 'METER_MAIN_BUILDING';
let RentCycleService = class RentCycleService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async mapPropertyHasOccupiedMissingBilling(propertyIds, year, month) {
        const map = new Map();
        for (const id of propertyIds) {
            map.set(id, false);
        }
        if (propertyIds.length === 0) {
            return map;
        }
        const rooms = await this.prisma.room.findMany({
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
                        billings: {
                            where: { year, month },
                            take: 1,
                            select: { id: true },
                        },
                    },
                },
            },
        });
        for (const r of rooms) {
            const c = r.contracts[0];
            if (!c)
                continue;
            if (c.billings.length === 0) {
                map.set(r.propertyId, true);
            }
        }
        return map;
    }
    computeUiFlags(p, now, hasOccupiedMissingBilling) {
        const vn = (0, vn_date_1.getVietnamYMD)(now);
        const inWin = (0, rent_cycle_vn_1.isInMainMeterReminderWindowVN)(now, p.rentCollectionDay);
        const needsMeter = (0, rent_cycle_vn_1.propertyNeedsMainMeterThisVNMonth)(p, vn.y, vn.m);
        const pastRent = (0, rent_cycle_vn_1.isPastOrOnRentCollectionDayVN)(now, p.rentCollectionDay);
        const showGenerateMonthlyBilling = Boolean(p.rentCollectionDay != null &&
            p.rentCollectionDay >= 1 &&
            p.rentCollectionDay <= 28 &&
            hasOccupiedMissingBilling &&
            (inWin || pastRent));
        return {
            needsMainMeter: needsMeter,
            inMeterReminderWindow: inWin,
            showGenerateMonthlyBilling,
            billingYear: vn.y,
            billingMonth: vn.m,
        };
    }
    async syncMainMeterRemindersForProperties(props, now = new Date()) {
        const vn = (0, vn_date_1.getVietnamYMD)(now);
        const cycleKeySuffix = `${vn.y}-${String(vn.m).padStart(2, '0')}`;
        for (const p of props) {
            if (!(0, rent_cycle_vn_1.isInMainMeterReminderWindowVN)(now, p.rentCollectionDay)) {
                continue;
            }
            if (!(0, rent_cycle_vn_1.propertyNeedsMainMeterThisVNMonth)(p, vn.y, vn.m)) {
                continue;
            }
            const entityRef = `${p.id}:${cycleKeySuffix}`;
            const dup = await this.prisma.reminder.findFirst({
                where: { type: METER_MAIN_TYPE, entityRef },
            });
            if (dup) {
                continue;
            }
            await this.prisma.reminder.create({
                data: {
                    type: METER_MAIN_TYPE,
                    message: `Ghi chỉ số công tơ tổng tòa «${p.name}» (điện + nước) — kỳ thu tháng ${vn.m}/${vn.y}.`,
                    dueDate: now,
                    entityRef,
                    assigneeName: 'Ban quản lý',
                },
            });
        }
    }
    async generateMonthlyBillingsForProperty(propertyId, year, month) {
        const p = await this.prisma.property.findUnique({
            where: { id: propertyId },
            select: { id: true },
        });
        if (!p) {
            throw new common_1.NotFoundException('Property not found');
        }
        const now = new Date();
        const vn = (0, vn_date_1.getVietnamYMD)(now);
        let y = year ?? vn.y;
        let m = month ?? vn.m;
        if (year != null) {
            if (!Number.isFinite(year) || year < 2000 || year > 2100) {
                throw new common_1.BadRequestException('year không hợp lệ');
            }
            y = Math.floor(year);
        }
        if (month != null) {
            if (!Number.isFinite(month) || month < 1 || month > 12) {
                throw new common_1.BadRequestException('month không hợp lệ');
            }
            m = Math.floor(month);
        }
        const rooms = await this.prisma.room.findMany({
            where: {
                propertyId,
                contracts: { some: { status: client_1.ContractStatus.ACTIVE } },
            },
            include: {
                contracts: {
                    where: { status: client_1.ContractStatus.ACTIVE },
                    take: 1,
                },
            },
        });
        let created = 0;
        let skipped = 0;
        for (const room of rooms) {
            const c = room.contracts[0];
            if (!c) {
                skipped += 1;
                continue;
            }
            const exists = await this.prisma.billing.findFirst({
                where: { contractId: c.id, year: y, month: m },
            });
            if (exists) {
                skipped += 1;
                continue;
            }
            const rent = Number(room.price);
            const electricity = 0;
            const water = 0;
            const services = 0;
            const total = rent + electricity + water + services;
            try {
                await this.prisma.billing.create({
                    data: {
                        contractId: c.id,
                        roomId: room.id,
                        year: y,
                        month: m,
                        rent,
                        electricity,
                        water,
                        services,
                        total,
                        paymentStatus: client_1.PaymentStatus.UNPAID,
                    },
                });
                created += 1;
            }
            catch {
                skipped += 1;
            }
        }
        return { created, skipped, year: y, month: m };
    }
    async ensureMonthlyBillingsAfterRoomMeterReading(propertyId) {
        const vn = (0, vn_date_1.getVietnamYMD)(new Date());
        await this.generateMonthlyBillingsForProperty(propertyId, vn.y, vn.m);
    }
};
exports.RentCycleService = RentCycleService;
exports.RentCycleService = RentCycleService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RentCycleService);
//# sourceMappingURL=rent-cycle.service.js.map