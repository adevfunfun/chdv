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
exports.MeterReadingsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const require_permissions_decorator_1 = require("../common/decorators/require-permissions.decorator");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const permissions_guard_1 = require("../common/guards/permissions.guard");
const create_meter_reading_dto_1 = require("./dto/create-meter-reading.dto");
const update_meter_reading_dto_1 = require("./dto/update-meter-reading.dto");
const meter_readings_service_1 = require("./meter-readings.service");
let MeterReadingsController = class MeterReadingsController {
    constructor(meters) {
        this.meters = meters;
    }
    create(dto) {
        return this.meters.create(dto);
    }
    update(id, dto) {
        return this.meters.update(id, dto);
    }
    byProperty(propertyId) {
        return this.meters.byProperty(propertyId);
    }
    byRoom(roomId) {
        return this.meters.byRoom(roomId);
    }
};
exports.MeterReadingsController = MeterReadingsController;
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.EDIT_ROOMS),
    (0, swagger_1.ApiOperation)({ summary: 'Record reading; usage auto-calculated' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_meter_reading_dto_1.CreateMeterReadingDto]),
    __metadata("design:returntype", void 0)
], MeterReadingsController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.EDIT_ROOMS),
    (0, swagger_1.ApiOperation)({ summary: 'Sửa chỉ số mới — chỉ bản ghi điện mới nhất của phòng' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_meter_reading_dto_1.UpdateMeterReadingDto]),
    __metadata("design:returntype", void 0)
], MeterReadingsController.prototype, "update", null);
__decorate([
    (0, common_1.Get)('property/:propertyId'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.VIEW_ROOMS),
    (0, swagger_1.ApiOperation)({ summary: 'Tất cả chỉ số phòng thuộc tòa' }),
    __param(0, (0, common_1.Param)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], MeterReadingsController.prototype, "byProperty", null);
__decorate([
    (0, common_1.Get)('room/:roomId'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.VIEW_ROOMS),
    __param(0, (0, common_1.Param)('roomId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], MeterReadingsController.prototype, "byRoom", null);
exports.MeterReadingsController = MeterReadingsController = __decorate([
    (0, swagger_1.ApiTags)('meter-readings'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permissions_guard_1.PermissionsGuard),
    (0, common_1.Controller)('meter-readings'),
    __metadata("design:paramtypes", [meter_readings_service_1.MeterReadingsService])
], MeterReadingsController);
//# sourceMappingURL=meter-readings.controller.js.map