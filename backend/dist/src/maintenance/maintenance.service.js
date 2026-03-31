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
exports.MaintenanceService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const serialize_1 = require("../common/serialize");
const prisma_service_1 = require("../prisma/prisma.service");
let MaintenanceService = class MaintenanceService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    findAll(filters) {
        const where = {};
        if (filters?.status) {
            const allowed = Object.values(client_1.TicketStatus);
            if (allowed.includes(filters.status)) {
                where.status = filters.status;
            }
        }
        if (filters?.propertyId) {
            where.room = { propertyId: filters.propertyId };
        }
        return this.prisma.maintenanceTicket
            .findMany({
            where,
            orderBy: { createdAt: 'desc' },
            include: { room: { include: { property: true } } },
        })
            .then(serialize_1.serialize);
    }
    create(dto) {
        return this.prisma.maintenanceTicket
            .create({
            data: {
                roomId: dto.roomId,
                title: dto.title,
                description: dto.description,
                priority: dto.priority,
            },
        })
            .then(serialize_1.serialize);
    }
    async update(id, dto) {
        await this.ensure(id);
        return this.prisma.maintenanceTicket
            .update({ where: { id }, data: dto })
            .then(serialize_1.serialize);
    }
    async ensure(id) {
        const t = await this.prisma.maintenanceTicket.findUnique({ where: { id } });
        if (!t) {
            throw new common_1.NotFoundException();
        }
    }
};
exports.MaintenanceService = MaintenanceService;
exports.MaintenanceService = MaintenanceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], MaintenanceService);
//# sourceMappingURL=maintenance.service.js.map