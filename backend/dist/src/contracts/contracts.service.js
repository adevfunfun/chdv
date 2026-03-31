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
exports.ContractsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const serialize_1 = require("../common/serialize");
const prisma_service_1 = require("../prisma/prisma.service");
let ContractsService = class ContractsService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    findAll() {
        return this.prisma.contract.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                tenant: true,
                room: { include: { property: true } },
            },
        }).then(serialize_1.serialize);
    }
    expiringSoon(days = 30) {
        const now = new Date();
        const until = new Date(now.getTime() + days * 86400000);
        return this.prisma.contract.findMany({
            where: {
                status: client_1.ContractStatus.ACTIVE,
                endDate: { gte: now, lte: until },
            },
            include: {
                tenant: true,
                room: { include: { property: true } },
            },
            orderBy: { endDate: 'asc' },
        }).then(serialize_1.serialize);
    }
    async findOne(id) {
        const c = await this.prisma.contract.findUnique({
            where: { id },
            include: {
                tenant: true,
                room: { include: { property: true } },
                billings: { orderBy: [{ year: 'desc' }, { month: 'desc' }] },
                depositTxs: { orderBy: { createdAt: 'desc' } },
                checkout: true,
            },
        });
        if (!c) {
            throw new common_1.NotFoundException();
        }
        return (0, serialize_1.serialize)(c);
    }
    async create(dto) {
        const start = new Date(dto.startDate);
        const end = new Date(dto.endDate);
        if (!(end > start)) {
            throw new common_1.BadRequestException('endDate must be after startDate');
        }
        const existing = await this.prisma.contract.findFirst({
            where: { roomId: dto.roomId, status: client_1.ContractStatus.ACTIVE },
        });
        if (existing) {
            throw new common_1.BadRequestException('Room already has an active contract');
        }
        const contract = await this.prisma.$transaction(async (tx) => {
            const c = await tx.contract.create({
                data: {
                    tenantId: dto.tenantId,
                    roomId: dto.roomId,
                    startDate: start,
                    endDate: end,
                    deposit: dto.deposit,
                    status: client_1.ContractStatus.ACTIVE,
                },
            });
            await tx.room.update({
                where: { id: dto.roomId },
                data: { status: client_1.RoomStatus.OCCUPIED },
            });
            await tx.depositTransaction.create({
                data: {
                    contractId: c.id,
                    amount: dto.deposit,
                    type: client_1.DepositTxType.HOLD,
                    notes: 'Deposit hold at check-in',
                },
            });
            await tx.tenantHistory.create({
                data: {
                    tenantId: dto.tenantId,
                    eventType: 'CONTRACT_SIGNED',
                    metadata: { contractId: c.id, roomId: dto.roomId },
                },
            });
            return c;
        });
        return this.findOne(contract.id);
    }
    async checkout(id, dto) {
        const contract = await this.prisma.contract.findUnique({
            where: { id },
            include: { room: true, checkout: true },
        });
        if (!contract) {
            throw new common_1.NotFoundException();
        }
        if (contract.status !== client_1.ContractStatus.ACTIVE) {
            throw new common_1.BadRequestException('Contract is not active');
        }
        if (contract.checkout) {
            throw new common_1.BadRequestException('Already checked out');
        }
        const deductions = dto.deductions ?? 0;
        const refund = dto.depositRefund ?? 0;
        await this.prisma.$transaction(async (tx) => {
            await tx.contract.update({
                where: { id },
                data: { status: client_1.ContractStatus.CLOSED },
            });
            await tx.room.update({
                where: { id: contract.roomId },
                data: { status: client_1.RoomStatus.AVAILABLE },
            });
            await tx.checkoutRecord.create({
                data: {
                    contractId: id,
                    notes: dto.notes,
                    deductions,
                    depositRefund: refund,
                    snapshot: {
                        roomId: contract.roomId,
                        tenantId: contract.tenantId,
                        closedAt: new Date().toISOString(),
                    },
                },
            });
            if (deductions > 0) {
                await tx.depositTransaction.create({
                    data: {
                        contractId: id,
                        amount: deductions,
                        type: client_1.DepositTxType.DEDUCT,
                        notes: dto.notes ?? 'Checkout deduction',
                    },
                });
            }
            if (refund > 0) {
                await tx.depositTransaction.create({
                    data: {
                        contractId: id,
                        amount: refund,
                        type: client_1.DepositTxType.REFUND,
                        notes: dto.notes ?? 'Deposit refund',
                    },
                });
            }
            await tx.tenantHistory.create({
                data: {
                    tenantId: contract.tenantId,
                    eventType: 'CHECKOUT',
                    metadata: { contractId: id, deductions, refund },
                },
            });
        });
        return this.findOne(id);
    }
};
exports.ContractsService = ContractsService;
exports.ContractsService = ContractsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ContractsService);
//# sourceMappingURL=contracts.service.js.map