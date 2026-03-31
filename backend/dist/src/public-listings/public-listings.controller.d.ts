import { PublicListingsService } from './public-listings.service';
export declare class PublicListingsController {
    private readonly listings;
    constructor(listings: PublicListingsService);
    rooms(): Promise<({
        property: {
            id: string;
            name: string;
            address: string;
            ward: string | null;
            lat: number | null;
            lng: number | null;
            numberOfFloors: number;
            description: string | null;
            galleryImageUrls: string[];
            videoUrls: string[];
        };
        images: {
            id: string;
            url: string;
            sortOrder: number;
            roomId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        videoUrls: string[];
        propertyId: string;
        roomNumber: string;
        floor: number;
        price: import("@prisma/client/runtime/library").Decimal;
        area: import("@prisma/client/runtime/library").Decimal;
        status: import(".prisma/client").$Enums.RoomStatus;
        isPublic: boolean;
        amenities: string[];
    })[]>;
    roomDetail(id: string): Promise<{
        id: string;
        roomNumber: string;
        floor: number;
        price: number;
        area: number;
        amenities: string[];
        videoUrls: string[];
        images: {
            url: string;
        }[];
        property: {
            id: string;
            name: string;
            address: string;
            ward: string | null;
            lat: number | null;
            lng: number | null;
            numberOfFloors: number;
            description: string | null;
            galleryImageUrls: string[];
            videoUrls: string[];
        };
    }>;
}
