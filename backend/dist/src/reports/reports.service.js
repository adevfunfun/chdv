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
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
let ReportsService = class ReportsService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async roomsCsv() {
        const rows = await this.prisma.room.findMany({
            orderBy: [{ propertyId: 'asc' }, { floor: 'asc' }, { roomNumber: 'asc' }],
            include: { property: true },
        });
        const header = [
            'property',
            'room',
            'floor',
            'status',
            'price',
            'area',
            'public',
        ].join(',');
        const lines = rows.map((r) => [
            `"${r.property.name.replace(/"/g, '""')}"`,
            r.roomNumber,
            r.floor,
            r.status,
            r.price.toString(),
            r.area.toString(),
            r.isPublic ? 'yes' : 'no',
        ].join(','));
        return [header, ...lines].join('\n');
    }
    async billingsCsv() {
        const rows = await this.prisma.billing.findMany({
            orderBy: [{ year: 'desc' }, { month: 'desc' }],
            include: {
                contract: { include: { tenant: true } },
                room: { include: { property: true } },
            },
        });
        const header = [
            'year',
            'month',
            'property',
            'room',
            'tenant',
            'total',
            'status',
        ].join(',');
        const lines = rows.map((b) => [
            b.year,
            b.month,
            `"${b.room.property.name.replace(/"/g, '""')}"`,
            b.room.roomNumber,
            `"${b.contract.tenant.name.replace(/"/g, '""')}"`,
            b.total.toString(),
            b.paymentStatus,
        ].join(','));
        return [header, ...lines].join('\n');
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ReportsService);
//# sourceMappingURL=reports.service.js.map