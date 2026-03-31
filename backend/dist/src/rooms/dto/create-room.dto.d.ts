import { RoomStatus } from '@prisma/client';
export declare class CreateRoomDto {
    propertyId: string;
    roomNumber: string;
    floor: number;
    price: number;
    area: number;
    status?: RoomStatus;
    isPublic?: boolean;
    amenities?: string[];
    imageUrls?: string[];
    videoUrls?: string[];
}
