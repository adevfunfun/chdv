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
exports.PublicListingsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const public_decorator_1 = require("../common/decorators/public.decorator");
const public_listings_service_1 = require("./public-listings.service");
let PublicListingsController = class PublicListingsController {
    constructor(listings) {
        this.listings = listings;
    }
    rooms() {
        return this.listings.list();
    }
    roomDetail(id) {
        return this.listings.roomById(id);
    }
};
exports.PublicListingsController = PublicListingsController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('rooms'),
    (0, swagger_1.ApiOperation)({ summary: 'Marketing site: available & public rooms' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PublicListingsController.prototype, "rooms", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('rooms/:id'),
    (0, swagger_1.ApiOperation)({ summary: 'Marketing site: one public room (detail page)' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PublicListingsController.prototype, "roomDetail", null);
exports.PublicListingsController = PublicListingsController = __decorate([
    (0, swagger_1.ApiTags)('public'),
    (0, common_1.Controller)('public'),
    __metadata("design:paramtypes", [public_listings_service_1.PublicListingsService])
], PublicListingsController);
//# sourceMappingURL=public-listings.controller.js.map