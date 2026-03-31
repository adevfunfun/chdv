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
exports.BillingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const require_any_permission_decorator_1 = require("../common/decorators/require-any-permission.decorator");
const require_permissions_decorator_1 = require("../common/decorators/require-permissions.decorator");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const permissions_guard_1 = require("../common/guards/permissions.guard");
const billing_service_1 = require("./billing.service");
const create_billing_dto_1 = require("./dto/create-billing.dto");
const record_payment_dto_1 = require("./dto/record-payment.dto");
const record_room_collect_dto_1 = require("./dto/record-room-collect.dto");
const rent_cycle_service_1 = require("../rent-cycle/rent-cycle.service");
let BillingController = class BillingController {
    constructor(billing, rentCycle) {
        this.billing = billing;
        this.rentCycle = rentCycle;
    }
    listAll(propertyId, paymentStatus, contractId) {
        const ps = paymentStatus === 'PAID' || paymentStatus === 'UNPAID'
            ? paymentStatus
            : undefined;
        return this.billing.listFiltered({
            propertyId: propertyId?.trim() || undefined,
            paymentStatus: ps,
            contractId: contractId?.trim() || undefined,
        });
    }
    create(dto) {
        return this.billing.create(dto);
    }
    listForContract(contractId) {
        return this.billing.listByContract(contractId);
    }
    collectPreview(roomId) {
        return this.billing.collectPreviewForRoom(roomId);
    }
    collectForRoom(roomId, dto) {
        return this.billing.collectRoomPayment(roomId, dto);
    }
    generateMonthlyForProperty(propertyId, yearStr, monthStr) {
        const year = yearStr != null && yearStr !== ''
            ? parseInt(yearStr, 10)
            : undefined;
        const month = monthStr != null && monthStr !== ''
            ? parseInt(monthStr, 10)
            : undefined;
        return this.rentCycle.generateMonthlyBillingsForProperty(propertyId, year, month);
    }
    findOne(id) {
        return this.billing.findOne(id);
    }
    pay(id, dto) {
        return this.billing.recordPayment(id, dto);
    }
};
exports.BillingController = BillingController;
__decorate([
    (0, common_1.Get)(),
    (0, require_any_permission_decorator_1.RequireAnyPermission)(client_1.Permission.MANAGE_PAYMENTS, client_1.Permission.VIEW_FINANCE),
    (0, swagger_1.ApiOperation)({
        summary: 'Danh sách hóa đơn (lọc: propertyId, paymentStatus UNPAID|PAID, contractId)',
    }),
    __param(0, (0, common_1.Query)('propertyId')),
    __param(1, (0, common_1.Query)('paymentStatus')),
    __param(2, (0, common_1.Query)('contractId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "listAll", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.MANAGE_PAYMENTS),
    (0, swagger_1.ApiOperation)({ summary: 'Create monthly billing (total auto-calculated)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_billing_dto_1.CreateBillingDto]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('contract/:contractId'),
    (0, require_any_permission_decorator_1.RequireAnyPermission)(client_1.Permission.MANAGE_PAYMENTS, client_1.Permission.VIEW_FINANCE),
    __param(0, (0, common_1.Param)('contractId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "listForContract", null);
__decorate([
    (0, common_1.Get)('room/:roomId/collect-preview'),
    (0, require_any_permission_decorator_1.RequireAnyPermission)(client_1.Permission.MANAGE_PAYMENTS, client_1.Permission.VIEW_FINANCE),
    (0, swagger_1.ApiOperation)({
        summary: 'Xem trước thu tiền phòng (nợ + các kỳ hóa đơn chưa đủ)',
    }),
    __param(0, (0, common_1.Param)('roomId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "collectPreview", null);
__decorate([
    (0, common_1.Post)('room/:roomId/collect'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.MANAGE_PAYMENTS),
    (0, swagger_1.ApiOperation)({
        summary: 'Thu tiền: trừ nợ (cũ trước), rồi các kỳ hóa đơn chưa đủ; hỗ trợ trả một phần',
    }),
    __param(0, (0, common_1.Param)('roomId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, record_room_collect_dto_1.RecordRoomCollectDto]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "collectForRoom", null);
__decorate([
    (0, common_1.Post)('property/:propertyId/generate-monthly'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.MANAGE_PAYMENTS),
    (0, swagger_1.ApiOperation)({
        summary: 'Tạo hóa đơn kỳ cho các phòng đang thuê chưa có hóa đơn (tiền phòng; điện/nước bổ sung sau)',
    }),
    __param(0, (0, common_1.Param)('propertyId')),
    __param(1, (0, common_1.Query)('year')),
    __param(2, (0, common_1.Query)('month')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "generateMonthlyForProperty", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_any_permission_decorator_1.RequireAnyPermission)(client_1.Permission.MANAGE_PAYMENTS, client_1.Permission.VIEW_FINANCE),
    (0, swagger_1.ApiOperation)({ summary: 'Chi tiết hóa đơn kỳ + lịch sử thanh toán' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "findOne", null);
__decorate([
    (0, common_1.Post)(':id/pay'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.MANAGE_PAYMENTS),
    (0, swagger_1.ApiOperation)({ summary: 'Mark billing paid and append payment history' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, record_payment_dto_1.RecordPaymentDto]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "pay", null);
exports.BillingController = BillingController = __decorate([
    (0, swagger_1.ApiTags)('billing'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permissions_guard_1.PermissionsGuard),
    (0, common_1.Controller)('billing'),
    __metadata("design:paramtypes", [billing_service_1.BillingService,
        rent_cycle_service_1.RentCycleService])
], BillingController);
//# sourceMappingURL=billing.controller.js.map