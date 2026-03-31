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
exports.RoomsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const require_permissions_decorator_1 = require("../common/decorators/require-permissions.decorator");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const permissions_guard_1 = require("../common/guards/permissions.guard");
const create_room_dto_1 = require("./dto/create-room.dto");
const set_public_dto_1 = require("./dto/set-public.dto");
const update_room_dto_1 = require("./dto/update-room.dto");
const rooms_service_1 = require("./rooms.service");
let RoomsController = class RoomsController {
    constructor(rooms) {
        this.rooms = rooms;
    }
    findAll(propertyId, status, paymentStatus) {
        return this.rooms.findAll({ propertyId, status, paymentStatus });
    }
    grid(propertyId) {
        return this.rooms.grid(propertyId);
    }
    detail(id) {
        return this.rooms.detail(id);
    }
    setPublic(id, dto) {
        return this.rooms.setPublic(id, dto.isPublic);
    }
    create(dto) {
        return this.rooms.create(dto);
    }
    update(id, dto) {
        return this.rooms.update(id, dto);
    }
    remove(id) {
        return this.rooms.remove(id);
    }
};
exports.RoomsController = RoomsController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.VIEW_ROOMS),
    (0, swagger_1.ApiOperation)({ summary: 'List rooms with optional filters' }),
    __param(0, (0, common_1.Query)('propertyId')),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('paymentStatus')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('grid/:propertyId'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.VIEW_ROOMS),
    (0, swagger_1.ApiOperation)({ summary: 'Floor grid with layout variants for visualization' }),
    __param(0, (0, common_1.Param)('propertyId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "grid", null);
__decorate([
    (0, common_1.Get)(':id/detail'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.VIEW_ROOMS),
    (0, swagger_1.ApiOperation)({ summary: 'Room detail for modal (tenant, billing, meters, contract)' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "detail", null);
__decorate([
    (0, common_1.Patch)(':id/public'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.EDIT_ROOMS),
    (0, swagger_1.ApiOperation)({ summary: 'Toggle public listing visibility' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, set_public_dto_1.SetPublicDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "setPublic", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.EDIT_ROOMS),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_room_dto_1.CreateRoomDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.EDIT_ROOMS),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_room_dto_1.UpdateRoomDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, require_permissions_decorator_1.RequirePermissions)(client_1.Permission.EDIT_ROOMS),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "remove", null);
exports.RoomsController = RoomsController = __decorate([
    (0, swagger_1.ApiTags)('rooms'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permissions_guard_1.PermissionsGuard),
    (0, common_1.Controller)('rooms'),
    __metadata("design:paramtypes", [rooms_service_1.RoomsService])
], RoomsController);
//# sourceMappingURL=rooms.controller.js.map