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
exports.DebtController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const require_permissions_decorator_1 = require("../common/decorators/require-permissions.decorator");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const permissions_guard_1 = require("../common/guards/permissions.guard");
const create_debt_dto_1 = require("./dto/create-debt.dto");
const debt_service_1 = require("./debt.service");
let DebtController = class DebtController {
    constructor(debt) {
        this.debt = debt;
    }
    findAll() {
        return this.debt.findAll();
    }
    create(dto) {
        return this.debt.create(dto);
    }
    settle(id) {
        return this.debt.settle(id);
    }
};
exports.DebtController = DebtController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.VIEW_FINANCE),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], DebtController.prototype, "findAll", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.VIEW_FINANCE),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_debt_dto_1.CreateDebtDto]),
    __metadata("design:returntype", void 0)
], DebtController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id/settle'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.MANAGE_PAYMENTS),
    (0, swagger_1.ApiOperation)({ summary: 'Mark debt as settled' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], DebtController.prototype, "settle", null);
exports.DebtController = DebtController = __decorate([
    (0, swagger_1.ApiTags)('debt'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permissions_guard_1.PermissionsGuard),
    (0, common_1.Controller)('debts'),
    __metadata("design:paramtypes", [debt_service_1.DebtService])
], DebtController);
//# sourceMappingURL=debt.controller.js.map