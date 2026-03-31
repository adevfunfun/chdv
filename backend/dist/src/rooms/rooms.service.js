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
exports.RoomsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const occupants_1 = require("../common/occupants");
const serialize_1 = require("../common/serialize");
const prisma_service_1 = require("../prisma/prisma.service");
const MS_PER_DAY = 86400000;
let RoomsService = class RoomsService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    gridVariant(room, now, horizon) {
        if (room.status === client_1.RoomStatus.MAINTENANCE) {
            return 'maintenance';
        }
        if (room.status === client_1.RoomStatus.RESERVED) {
            return 'reserved';
        }
        const active = room.contracts.find((c) => c.status === client_1.ContractStatus.ACTIVE);
        if (active) {
            if (active.endDate <= horizon && active.endDate >= now) {
                return 'expiring';
            }
            return 'occupied';
        }
        if (room.status === client_1.RoomStatus.OCCUPIED) {
            return 'occupied';
        }
        return 'available';
    }
    async findAll(filters) {
        const where = {};
        if (filters.propertyId) {
            where.propertyId = filters.propertyId;
        }
        if (filters.status) {
            where.status = filters.status;
        }
        if (filters.paymentStatus) {
            where.contracts = {
                some: {
                    status: client_1.ContractStatus.ACTIVE,
                    billings: { some: { paymentStatus: filters.paymentStatus } },
                },
            };
        }
        const rooms = await this.prisma.room.findMany({
            where,
            orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
            include: {
                property: { select: { id: true, name: true } },
                images: { orderBy: { sortOrder: 'asc' }, select: { url: true, sortOrder: true } },
                contracts: {
                    where: { status: client_1.ContractStatus.ACTIVE },
                    take: 1,
                    include: { tenant: true },
                },
            },
        });
        return rooms.map((room) => {
            const active = room.contracts[0];
            const occupantCount = active?.tenant
                ? (0, occupants_1.tenantOccupantTotal)(active.tenant)
                : 0;
            return (0, serialize_1.serialize)({ ...room, occupantCount });
        });
    }
    async grid(propertyId) {
        await this.ensureProperty(propertyId);
        const now = new Date();
        const horizon = new Date(now.getTime() + 30 * MS_PER_DAY);
        const rooms = await this.prisma.room.findMany({
            where: { propertyId },
            orderBy: [{ floor: 'desc' }, { roomNumber: 'asc' }],
            include: {
                contracts: {
                    where: { status: client_1.ContractStatus.ACTIVE },
                    include: {
                        tenant: {
                            select: {
                                id: true,
                                name: true,
                                phone: true,
                                additionalOccupants: true,
                            },
                        },
                        billings: {
                            where: { paymentStatus: client_1.PaymentStatus.UNPAID },
                            orderBy: [{ year: 'asc' }, { month: 'asc' }],
                            include: { payments: true },
                        },
                    },
                },
                meterReadings: { orderBy: { readingDate: 'desc' }, take: 2 },
            },
        });
        const roomIds = rooms.map((r) => r.id);
        const allDebts = roomIds.length === 0
            ? []
            : await this.prisma.debt.findMany({
                where: {
                    roomId: { in: roomIds },
                    status: { in: [client_1.DebtStatus.OUTSTANDING, client_1.DebtStatus.PARTIAL] },
                },
            });
        const debtsByRoom = new Map();
        for (const d of allDebts) {
            if (!d.roomId) {
                continue;
            }
            const list = debtsByRoom.get(d.roomId) ?? [];
            list.push(d);
            debtsByRoom.set(d.roomId, list);
        }
        const floors = new Map();
        for (const r of rooms) {
            const list = floors.get(r.floor) ?? [];
            list.push(r);
            floors.set(r.floor, list);
        }
        const floorKeys = [...floors.keys()].sort((a, b) => b - a);
        return (0, serialize_1.serialize)({
            propertyId,
            floors: floorKeys.map((floor) => ({
                floor,
                rooms: (floors.get(floor) ?? []).map((room) => {
                    const active = room.contracts[0];
                    let totalDue = 0;
                    let paymentClear = true;
                    const hasActiveContract = Boolean(active);
                    const occupantCount = active?.tenant
                        ? (0, occupants_1.tenantOccupantTotal)(active.tenant)
                        : 0;
                    if (active) {
                        const debts = (debtsByRoom.get(room.id) ?? []).filter((d) => d.tenantId === active.tenantId);
                        const debtTotal = debts.reduce((s, d) => s + Number(d.amount), 0);
                        const billsTotal = active.billings.reduce((s, b) => {
                            const paid = b.payments.reduce((x, p) => x + Number(p.amount), 0);
                            return s + Math.max(0, Number(b.total) - paid);
                        }, 0);
                        totalDue = debtTotal + billsTotal;
                        paymentClear = totalDue < 0.01;
                    }
                    return {
                        id: room.id,
                        roomNumber: room.roomNumber,
                        floor: room.floor,
                        price: room.price,
                        area: room.area,
                        status: room.status,
                        isPublic: room.isPublic,
                        amenities: room.amenities,
                        gridVariant: this.gridVariant(room, now, horizon),
                        activeContract: active ?? null,
                        recentMeters: room.meterReadings,
                        hasActiveContract,
                        occupantCount,
                        totalDue,
                        paymentClear,
                    };
                }),
            })),
        });
    }
    async detail(id) {
        const room = await this.prisma.room.findUnique({
            where: { id },
            include: {
                property: true,
                images: { orderBy: { sortOrder: 'asc' } },
                contracts: {
                    orderBy: { startDate: 'desc' },
                    include: {
                        tenant: true,
                        billings: {
                            orderBy: [{ year: 'desc' }, { month: 'desc' }],
                            include: { payments: true },
                        },
                        depositTxs: { orderBy: { createdAt: 'desc' } },
                    },
                },
                meterReadings: { orderBy: { readingDate: 'desc' }, take: 12 },
                maintenanceTickets: { orderBy: { createdAt: 'desc' }, take: 10 },
            },
        });
        if (!room) {
            throw new common_1.NotFoundException();
        }
        const serialized = (0, serialize_1.serialize)(room);
        const activeContract = room.contracts.find((c) => c.status === client_1.ContractStatus.ACTIVE);
        let hasRentArrears = false;
        if (activeContract) {
            const debts = await this.prisma.debt.findMany({
                where: {
                    roomId: id,
                    tenantId: activeContract.tenantId,
                    status: { in: [client_1.DebtStatus.OUTSTANDING, client_1.DebtStatus.PARTIAL] },
                },
                select: { amount: true },
            });
            const debtTotal = debts.reduce((s, d) => s + Number(d.amount), 0);
            const unpaidBillings = activeContract.billings.filter((b) => b.paymentStatus === client_1.PaymentStatus.UNPAID);
            const billsTotal = unpaidBillings.reduce((s, b) => {
                const paid = b.payments.reduce((x, p) => x + Number(p.amount), 0);
                return s + Math.max(0, Number(b.total) - paid);
            }, 0);
            const totalDue = debtTotal + billsTotal;
            hasRentArrears = totalDue >= 0.01;
        }
        const occupantCount = activeContract?.tenant
            ? (0, occupants_1.tenantOccupantTotal)(activeContract.tenant)
            : 0;
        const additionalOccupantNames = activeContract?.tenant
            ? (0, occupants_1.parseAdditionalOccupantNames)(activeContract.tenant.additionalOccupants)
            : [];
        return {
            ...serialized,
            hasRentArrears,
            occupantCount,
            additionalOccupantNames,
        };
    }
    async create(dto) {
        await this.ensureProperty(dto.propertyId);
        const hasImages = dto.imageUrls && dto.imageUrls.length > 0;
        return (0, serialize_1.serialize)(await this.prisma.room.create({
            data: {
                propertyId: dto.propertyId,
                roomNumber: dto.roomNumber,
                floor: dto.floor,
                price: dto.price,
                area: dto.area,
                status: dto.status ?? client_1.RoomStatus.AVAILABLE,
                isPublic: dto.isPublic ?? false,
                amenities: dto.amenities ?? [],
                videoUrls: dto.videoUrls ?? [],
                ...(hasImages
                    ? {
                        images: {
                            create: dto.imageUrls.map((url, i) => ({
                                url,
                                sortOrder: i,
                            })),
                        },
                    }
                    : {}),
            },
            include: { images: true, property: true },
        }));
    }
    async assertRoomStatusCompatibleWithActiveContract(roomId, nextStatus) {
        if (nextStatus !== client_1.RoomStatus.AVAILABLE &&
            nextStatus !== client_1.RoomStatus.RESERVED) {
            return;
        }
        const active = await this.prisma.contract.findFirst({
            where: { roomId, status: client_1.ContractStatus.ACTIVE },
        });
        if (active) {
            throw new common_1.BadRequestException('Phòng đang có hợp đồng thuê hiệu lực; không thể đặt trạng thái Trống hoặc Giữ chỗ.');
        }
    }
    async update(id, dto) {
        await this.findOneRaw(id);
        if (dto.status !== undefined) {
            await this.assertRoomStatusCompatibleWithActiveContract(id, dto.status);
        }
        const data = {};
        if (dto.roomNumber !== undefined) {
            data.roomNumber = dto.roomNumber;
        }
        if (dto.floor !== undefined) {
            data.floor = dto.floor;
        }
        if (dto.price !== undefined) {
            data.price = dto.price;
        }
        if (dto.area !== undefined) {
            data.area = dto.area;
        }
        if (dto.status !== undefined) {
            data.status = dto.status;
        }
        if (dto.isPublic !== undefined) {
            data.isPublic = dto.isPublic;
        }
        if (dto.amenities !== undefined) {
            data.amenities = dto.amenities;
        }
        if (dto.videoUrls !== undefined) {
            data.videoUrls = dto.videoUrls;
        }
        if (dto.imageUrls !== undefined) {
            await this.prisma.roomImage.deleteMany({ where: { roomId: id } });
            data.images = {
                create: dto.imageUrls.map((url, i) => ({ url, sortOrder: i })),
            };
        }
        return (0, serialize_1.serialize)(await this.prisma.room.update({
            where: { id },
            data,
            include: { images: true, property: true },
        }));
    }
    async setPublic(id, isPublic) {
        await this.findOneRaw(id);
        return (0, serialize_1.serialize)(await this.prisma.room.update({
            where: { id },
            data: { isPublic },
        }));
    }
    async remove(id) {
        await this.findOneRaw(id);
        await this.prisma.room.delete({ where: { id } });
        return { ok: true };
    }
    async findOneRaw(id) {
        const r = await this.prisma.room.findUnique({ where: { id } });
        if (!r) {
            throw new common_1.NotFoundException();
        }
        return r;
    }
    async ensureProperty(id) {
        const p = await this.prisma.property.findUnique({ where: { id } });
        if (!p) {
            throw new common_1.NotFoundException('Property not found');
        }
    }
};
exports.RoomsService = RoomsService;
exports.RoomsService = RoomsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RoomsService);
//# sourceMappingURL=rooms.service.js.map