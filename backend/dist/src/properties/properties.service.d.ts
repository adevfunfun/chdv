import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RentCycleService } from '../rent-cycle/rent-cycle.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
export declare class PropertiesService {
    private readonly prisma;
    private readonly rentCycle;
    constructor(prisma: PrismaService, rentCycle: RentCycleService);
    private mapPropertyListRow;
    private computePropertyRentStats;
    private computePropertyOccupantTotals;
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
    private computeMeterSummary;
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
    create(dto: CreatePropertyDto): Prisma.Prisma__PropertyClient<{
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
        mainElectricityReading: Prisma.Decimal | null;
        mainWaterReading: Prisma.Decimal | null;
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
