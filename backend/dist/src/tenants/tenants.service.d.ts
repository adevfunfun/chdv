import { PrismaService } from '../prisma/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
export declare class TenantsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(): Promise<({
        contracts: ({
            room: {
                property: {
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
                };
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
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.ContractStatus;
            startDate: Date;
            endDate: Date;
            deposit: import("@prisma/client/runtime/library").Decimal;
            tenantId: string;
            roomId: string;
        })[];
    } & {
        idNumber: string | null;
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        phone: string;
        dateOfBirth: Date | null;
        vehicles: import("@prisma/client/runtime/library").JsonValue | null;
        additionalOccupants: import("@prisma/client/runtime/library").JsonValue | null;
    })[]>;
    findOne(id: string): Promise<{
        contracts: ({
            room: {
                property: {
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
                };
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
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.ContractStatus;
            startDate: Date;
            endDate: Date;
            deposit: import("@prisma/client/runtime/library").Decimal;
            tenantId: string;
            roomId: string;
        })[];
        debts: {
            id: string;
            createdAt: Date;
            status: import(".prisma/client").$Enums.DebtStatus;
            tenantId: string;
            roomId: string | null;
            amount: import("@prisma/client/runtime/library").Decimal;
            reason: string;
        }[];
    } & {
        idNumber: string | null;
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        phone: string;
        dateOfBirth: Date | null;
        vehicles: import("@prisma/client/runtime/library").JsonValue | null;
        additionalOccupants: import("@prisma/client/runtime/library").JsonValue | null;
    }>;
    create(dto: CreateTenantDto): Promise<{
        idNumber: string | null;
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        phone: string;
        dateOfBirth: Date | null;
        vehicles: import("@prisma/client/runtime/library").JsonValue | null;
        additionalOccupants: import("@prisma/client/runtime/library").JsonValue | null;
    }>;
    update(id: string, dto: UpdateTenantDto): Promise<{
        idNumber: string | null;
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        email: string | null;
        phone: string;
        dateOfBirth: Date | null;
        vehicles: import("@prisma/client/runtime/library").JsonValue | null;
        additionalOccupants: import("@prisma/client/runtime/library").JsonValue | null;
    }>;
    remove(id: string): Promise<{
        ok: boolean;
    }>;
    history(id: string): Promise<{
        id: string;
        createdAt: Date;
        tenantId: string;
        eventType: string;
        metadata: import("@prisma/client/runtime/library").JsonValue | null;
    }[]>;
    private ensure;
}
