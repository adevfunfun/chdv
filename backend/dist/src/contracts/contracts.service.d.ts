import { PrismaService } from '../prisma/prisma.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { CheckoutDto } from './dto/checkout.dto';
export declare class ContractsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(): Promise<({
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
        tenant: {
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
    })[]>;
    expiringSoon(days?: number): Promise<({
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
        tenant: {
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
    })[]>;
    findOne(id: string): Promise<{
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
        billings: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            roomId: string;
            contractId: string;
            year: number;
            month: number;
            rent: import("@prisma/client/runtime/library").Decimal;
            electricity: import("@prisma/client/runtime/library").Decimal;
            water: import("@prisma/client/runtime/library").Decimal;
            services: import("@prisma/client/runtime/library").Decimal;
            total: import("@prisma/client/runtime/library").Decimal;
            paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
        }[];
        tenant: {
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
        };
        depositTxs: {
            id: string;
            createdAt: Date;
            amount: import("@prisma/client/runtime/library").Decimal;
            type: import(".prisma/client").$Enums.DepositTxType;
            notes: string | null;
            contractId: string;
        }[];
        checkout: {
            id: string;
            notes: string | null;
            contractId: string;
            deductions: import("@prisma/client/runtime/library").Decimal | null;
            depositRefund: import("@prisma/client/runtime/library").Decimal | null;
            checkedOutAt: Date;
            snapshot: import("@prisma/client/runtime/library").JsonValue | null;
        } | null;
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
    }>;
    create(dto: CreateContractDto): Promise<{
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
        billings: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            roomId: string;
            contractId: string;
            year: number;
            month: number;
            rent: import("@prisma/client/runtime/library").Decimal;
            electricity: import("@prisma/client/runtime/library").Decimal;
            water: import("@prisma/client/runtime/library").Decimal;
            services: import("@prisma/client/runtime/library").Decimal;
            total: import("@prisma/client/runtime/library").Decimal;
            paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
        }[];
        tenant: {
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
        };
        depositTxs: {
            id: string;
            createdAt: Date;
            amount: import("@prisma/client/runtime/library").Decimal;
            type: import(".prisma/client").$Enums.DepositTxType;
            notes: string | null;
            contractId: string;
        }[];
        checkout: {
            id: string;
            notes: string | null;
            contractId: string;
            deductions: import("@prisma/client/runtime/library").Decimal | null;
            depositRefund: import("@prisma/client/runtime/library").Decimal | null;
            checkedOutAt: Date;
            snapshot: import("@prisma/client/runtime/library").JsonValue | null;
        } | null;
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
    }>;
    checkout(id: string, dto: CheckoutDto): Promise<{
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
        billings: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            roomId: string;
            contractId: string;
            year: number;
            month: number;
            rent: import("@prisma/client/runtime/library").Decimal;
            electricity: import("@prisma/client/runtime/library").Decimal;
            water: import("@prisma/client/runtime/library").Decimal;
            services: import("@prisma/client/runtime/library").Decimal;
            total: import("@prisma/client/runtime/library").Decimal;
            paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
        }[];
        tenant: {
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
        };
        depositTxs: {
            id: string;
            createdAt: Date;
            amount: import("@prisma/client/runtime/library").Decimal;
            type: import(".prisma/client").$Enums.DepositTxType;
            notes: string | null;
            contractId: string;
        }[];
        checkout: {
            id: string;
            notes: string | null;
            contractId: string;
            deductions: import("@prisma/client/runtime/library").Decimal | null;
            depositRefund: import("@prisma/client/runtime/library").Decimal | null;
            checkedOutAt: Date;
            snapshot: import("@prisma/client/runtime/library").JsonValue | null;
        } | null;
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
    }>;
}
