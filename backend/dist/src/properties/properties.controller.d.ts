import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { PropertiesService } from './properties.service';
export declare class PropertiesController {
    private readonly properties;
    constructor(properties: PropertiesService);
    findAll(): Promise<{
        buildingOccupantCount: number;
        rentCycle: import("../rent-cycle/rent-cycle.service").PropertyRentCycleUi;
        roomsRentClear: number;
        roomsRentDue: number;
        _count: {
            rooms: number;
        };
        vacantRooms: number;
        coverImageUrl: string | null;
        coverImageStored: string | null;
        rooms: {
            id: string;
            roomNumber: string;
        }[];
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
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    findOne(id: string): Promise<{
        buildingOccupantCount: number;
        meterSummary: {
            sumRoomsElectricity: number;
            sumRoomsWater: number;
        };
        roomsRentClear: number;
        roomsRentDue: number;
        _count: {
            rooms: number;
        };
        vacantRooms: number;
        coverImageUrl: string | null;
        coverImageStored: string | null;
        rooms: {
            id: string;
            roomNumber: string;
        }[];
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
        createdAt: Date;
        updatedAt: Date;
    }>;
    create(dto: CreatePropertyDto): import(".prisma/client").Prisma.Prisma__PropertyClient<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        address: string;
        ward: string | null;
        lat: number | null;
        lng: number | null;
        numberOfFloors: number;
        description: string | null;
        coverImageUrl: string | null;
        galleryImageUrls: string[];
        videoUrls: string[];
        rentCollectionDay: number | null;
        mainElectricityReading: import("@prisma/client/runtime/library").Decimal | null;
        mainWaterReading: import("@prisma/client/runtime/library").Decimal | null;
        mainMeterReadingAt: Date | null;
        mainElectricityPhotoUrl: string | null;
        mainWaterPhotoUrl: string | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    update(id: string, dto: UpdatePropertyDto): Promise<{
        buildingOccupantCount: number;
        meterSummary: {
            sumRoomsElectricity: number;
            sumRoomsWater: number;
        };
        roomsRentClear: number;
        roomsRentDue: number;
        _count: {
            rooms: number;
        };
        vacantRooms: number;
        coverImageUrl: string | null;
        coverImageStored: string | null;
        rooms: {
            id: string;
            roomNumber: string;
        }[];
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
        createdAt: Date;
        updatedAt: Date;
    }>;
    remove(id: string): Promise<{
        ok: boolean;
    }>;
}
