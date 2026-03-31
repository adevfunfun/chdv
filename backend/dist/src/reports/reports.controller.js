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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const require_permissions_decorator_1 = require("../common/decorators/require-permissions.decorator");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const permissions_guard_1 = require("../common/guards/permissions.guard");
const reports_service_1 = require("./reports.service");
let ReportsController = class ReportsController {
    constructor(reports) {
        this.reports = reports;
    }
    async rooms(res) {
        const csv = await this.reports.roomsCsv();
        res.setHeader('Content-Disposition', 'attachment; filename="rooms.csv"');
        res.send(csv);
    }
    async billings(res) {
        const csv = await this.reports.billingsCsv();
        res.setHeader('Content-Disposition', 'attachment; filename="billings.csv"');
        res.send(csv);
    }
};
exports.ReportsController = ReportsController;
__decorate([
    (0, common_1.Get)('export/rooms'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.VIEW_FINANCE),
    (0, swagger_1.ApiOperation)({ summary: 'Download rooms CSV' }),
    (0, common_1.Header)('Content-Type', 'text/csv'),
    __param(0, (0, common_1.Res)({ passthrough: false })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "rooms", null);
__decorate([
    (0, common_1.Get)('export/billings'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.VIEW_FINANCE),
    (0, swagger_1.ApiOperation)({ summary: 'Download billings CSV' }),
    (0, common_1.Header)('Content-Type', 'text/csv'),
    __param(0, (0, common_1.Res)({ passthrough: false })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "billings", null);
exports.ReportsController = ReportsController = __decorate([
    (0, swagger_1.ApiTags)('reports'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permissions_guard_1.PermissionsGuard),
    (0, common_1.Controller)('reports'),
    __metadata("design:paramtypes", [reports_service_1.ReportsService])
], ReportsController);
//# sourceMappingURL=reports.controller.js.map