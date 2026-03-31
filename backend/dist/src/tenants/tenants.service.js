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
exports.TenantsService = void 0;
const common_1 = require("@nestjs/common");
const occupants_1 = require("../common/occupants");
const serialize_1 = require("../common/serialize");
const prisma_service_1 = require("../prisma/prisma.service");
let TenantsService = class TenantsService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    findAll() {
        return this.prisma.tenant.findMany({
            orderBy: { name: 'asc' },
            include: {
                contracts: {
                    where: { status: 'ACTIVE' },
                    take: 1,
                    include: { room: { include: { property: true } } },
                },
            },
        }).then(serialize_1.serialize);
    }
    async findOne(id) {
        const t = await this.prisma.tenant.findUnique({
            where: { id },
            include: {
                contracts: {
                    orderBy: { startDate: 'desc' },
                    include: { room: { include: { property: true } } },
                },
                debts: true,
            },
        });
        if (!t) {
            throw new common_1.NotFoundException();
        }
        return (0, serialize_1.serialize)(t);
    }
    create(dto) {
        return this.prisma.tenant
            .create({
            data: {
                name: dto.name,
                phone: dto.phone,
                email: dto.email?.trim() || undefined,
                dateOfBirth: dto.dateOfBirth
                    ? new Date(dto.dateOfBirth)
                    : undefined,
                idNumber: dto.idNumber,
                vehicles: dto.vehicles,
                additionalOccupants: dto.additionalOccupants !== undefined
                    ? (0, occupants_1.normalizeAdditionalOccupantsInput)(dto.additionalOccupants)
                    : undefined,
            },
        })
            .then(serialize_1.serialize);
    }
    async update(id, dto) {
        await this.ensure(id);
        const data = {};
        if (dto.name !== undefined) {
            data.name = dto.name;
        }
        if (dto.phone !== undefined) {
            data.phone = dto.phone;
        }
        if (dto.idNumber !== undefined) {
            data.idNumber =
                dto.idNumber != null && String(dto.idNumber).trim()
                    ? String(dto.idNumber).trim()
                    : null;
        }
        if (dto.email !== undefined) {
            data.email = dto.email?.trim() || null;
        }
        if (dto.dateOfBirth !== undefined) {
            data.dateOfBirth = dto.dateOfBirth
                ? new Date(dto.dateOfBirth)
                : null;
        }
        if (dto.vehicles !== undefined) {
            data.vehicles = dto.vehicles;
        }
        if (dto.additionalOccupants !== undefined) {
            data.additionalOccupants = (0, occupants_1.normalizeAdditionalOccupantsInput)(dto.additionalOccupants);
        }
        return this.prisma.tenant
            .update({ where: { id }, data })
            .then(serialize_1.serialize);
    }
    async remove(id) {
        await this.ensure(id);
        await this.prisma.tenant.delete({ where: { id } });
        return { ok: true };
    }
    history(id) {
        return this.prisma.tenantHistory.findMany({
            where: { tenantId: id },
            orderBy: { createdAt: 'desc' },
        }).then(serialize_1.serialize);
    }
    async ensure(id) {
        const t = await this.prisma.tenant.findUnique({ where: { id } });
        if (!t) {
            throw new common_1.NotFoundException();
        }
    }
};
exports.TenantsService = TenantsService;
exports.TenantsService = TenantsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TenantsService);
//# sourceMappingURL=tenants.service.js.map