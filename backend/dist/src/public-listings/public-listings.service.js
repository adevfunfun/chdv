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
exports.PublicListingsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const serialize_1 = require("../common/serialize");
const prisma_service_1 = require("../prisma/prisma.service");
let PublicListingsService = class PublicListingsService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    list() {
        return this.prisma.room
            .findMany({
            where: {
                status: client_1.RoomStatus.AVAILABLE,
                isPublic: true,
            },
            orderBy: [{ price: 'asc' }],
            include: {
                property: {
                    select: {
                        id: true,
                        name: true,
                        address: true,
                        ward: true,
                        lat: true,
                        lng: true,
                        numberOfFloors: true,
                        description: true,
                        galleryImageUrls: true,
                        videoUrls: true,
                    },
                },
                images: { orderBy: { sortOrder: 'asc' } },
            },
        })
            .then(serialize_1.serialize);
    }
    async roomById(id) {
        const room = await this.prisma.room.findFirst({
            where: {
                id,
                status: client_1.RoomStatus.AVAILABLE,
                isPublic: true,
            },
            include: {
                property: {
                    select: {
                        id: true,
                        name: true,
                        address: true,
                        ward: true,
                        numberOfFloors: true,
                        description: true,
                        galleryImageUrls: true,
                        videoUrls: true,
                    },
                },
                images: { orderBy: { sortOrder: 'asc' } },
            },
        });
        if (!room) {
            throw new common_1.NotFoundException();
        }
        const s = (0, serialize_1.serialize)(room);
        return {
            id: s.id,
            roomNumber: s.roomNumber,
            floor: s.floor,
            price: s.price,
            area: s.area,
            amenities: s.amenities,
            videoUrls: s.videoUrls ?? [],
            images: s.images.map((i) => ({ url: i.url })),
            property: {
                id: s.property.id,
                name: s.property.name,
                address: s.property.address,
                ward: s.property.ward ?? null,
                lat: s.property.lat != null ? Number(s.property.lat) : null,
                lng: s.property.lng != null ? Number(s.property.lng) : null,
                numberOfFloors: s.property.numberOfFloors,
                description: s.property.description ?? null,
                galleryImageUrls: s.property.galleryImageUrls ?? [],
                videoUrls: s.property.videoUrls ?? [],
            },
        };
    }
};
exports.PublicListingsService = PublicListingsService;
exports.PublicListingsService = PublicListingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], PublicListingsService);
//# sourceMappingURL=public-listings.service.js.map