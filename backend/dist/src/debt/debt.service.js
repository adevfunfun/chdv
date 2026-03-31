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
exports.DebtService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const serialize_1 = require("../common/serialize");
const prisma_service_1 = require("../prisma/prisma.service");
let DebtService = class DebtService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    findAll() {
        return this.prisma.debt.findMany({
            orderBy: { createdAt: 'desc' },
            include: { tenant: true, room: true },
        }).then(serialize_1.serialize);
    }
    create(dto) {
        return this.prisma.debt
            .create({
            data: {
                tenantId: dto.tenantId,
                roomId: dto.roomId,
                amount: dto.amount,
                reason: dto.reason,
            },
        })
            .then(serialize_1.serialize);
    }
    async settle(id) {
        const d = await this.prisma.debt.findUnique({ where: { id } });
        if (!d) {
            throw new common_1.NotFoundException();
        }
        return this.prisma.debt
            .update({
            where: { id },
            data: { status: client_1.DebtStatus.SETTLED },
        })
            .then(serialize_1.serialize);
    }
};
exports.DebtService = DebtService;
exports.DebtService = DebtService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], DebtService);
//# sourceMappingURL=debt.service.js.map