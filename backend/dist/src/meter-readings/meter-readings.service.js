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
exports.MeterReadingsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const serialize_1 = require("../common/serialize");
const prisma_service_1 = require("../prisma/prisma.service");
const rent_cycle_service_1 = require("../rent-cycle/rent-cycle.service");
let MeterReadingsService = class MeterReadingsService {
    constructor(prisma, rentCycle) {
        this.prisma = prisma;
        this.rentCycle = rentCycle;
    }
    async create(dto) {
        if (dto.newReading < dto.oldReading) {
            throw new common_1.BadRequestException('New reading must be >= old reading');
        }
        const usage = dto.newReading - dto.oldReading;
        const row = await this.prisma.meterReading.create({
            data: {
                roomId: dto.roomId,
                type: dto.type,
                oldReading: dto.oldReading,
                newReading: dto.newReading,
                usage,
                readingDate: dto.readingDate
                    ? new Date(dto.readingDate)
                    : new Date(),
                photoUrl: dto.photoUrl?.trim() || undefined,
            },
        });
        const room = await this.prisma.room.findUnique({
            where: { id: dto.roomId },
            select: { propertyId: true },
        });
        if (room) {
            await this.rentCycle.ensureMonthlyBillingsAfterRoomMeterReading(room.propertyId);
        }
        return (0, serialize_1.serialize)(row);
    }
    async update(id, dto) {
        const row = await this.prisma.meterReading.findUnique({ where: { id } });
        if (!row) {
            throw new common_1.NotFoundException();
        }
        if (row.type !== client_1.MeterType.ELECTRICITY && row.type !== client_1.MeterType.WATER) {
            throw new common_1.BadRequestException('Only electricity or water readings can be edited this way');
        }
        const latest = await this.prisma.meterReading.findFirst({
            where: { roomId: row.roomId, type: row.type },
            orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
        });
        if (!latest || latest.id !== row.id) {
            throw new common_1.BadRequestException('Only the latest reading of this type for this room can be edited');
        }
        const oldNum = Number(row.oldReading);
        if (dto.newReading < oldNum) {
            throw new common_1.BadRequestException('New reading must be >= old reading');
        }
        const usage = dto.newReading - oldNum;
        const updated = await this.prisma.meterReading.update({
            where: { id },
            data: { newReading: dto.newReading, usage },
        });
        return (0, serialize_1.serialize)(updated);
    }
    byRoom(roomId) {
        return this.prisma.meterReading.findMany({
            where: { roomId },
            orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
        }).then(serialize_1.serialize);
    }
    async byProperty(propertyId) {
        const rooms = await this.prisma.room.findMany({
            where: { propertyId },
            select: { id: true, roomNumber: true },
        });
        const roomMap = Object.fromEntries(rooms.map((r) => [r.id, r.roomNumber]));
        const ids = rooms.map((r) => r.id);
        if (ids.length === 0) {
            return [];
        }
        const rows = await this.prisma.meterReading.findMany({
            where: { roomId: { in: ids } },
            orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
        });
        return (0, serialize_1.serialize)(rows.map((r) => ({
            ...r,
            roomNumber: roomMap[r.roomId] ?? '',
        })));
    }
};
exports.MeterReadingsService = MeterReadingsService;
exports.MeterReadingsService = MeterReadingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        rent_cycle_service_1.RentCycleService])
], MeterReadingsService);
//# sourceMappingURL=meter-readings.service.js.map