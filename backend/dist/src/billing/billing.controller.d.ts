import { BillingService } from './billing.service';
import { CreateBillingDto } from './dto/create-billing.dto';
import { RecordPaymentDto } from './dto/record-payment.dto';
import { RecordRoomCollectDto } from './dto/record-room-collect.dto';
import { RentCycleService } from '../rent-cycle/rent-cycle.service';
export declare class BillingController {
    private readonly billing;
    private readonly rentCycle;
    constructor(billing: BillingService, rentCycle: RentCycleService);
    listAll(propertyId?: string, paymentStatus?: string, contractId?: string): Promise<({
        contract: {
            room: {
                id: string;
                property: {
                    id: string;
                    name: string;
                    address: string;
                };
                roomNumber: string;
            };
            tenant: {
                id: string;
                name: string;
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
        };
        payments: {
            id: string;
            amount: import("@prisma/client/runtime/library").Decimal;
            notes: string | null;
            method: import(".prisma/client").$Enums.PaymentMethod;
            paidAt: Date;
            billingId: string;
        }[];
    } & {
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
    })[]>;
    create(dto: CreateBillingDto): Promise<{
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
    }>;
    listForContract(contractId: string): Promise<({
        payments: {
            id: string;
            amount: import("@prisma/client/runtime/library").Decimal;
            notes: string | null;
            method: import(".prisma/client").$Enums.PaymentMethod;
            paidAt: Date;
            billingId: string;
        }[];
    } & {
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
    })[]>;
    collectPreview(roomId: string): Promise<{
        roomId: string;
        roomNumber: string;
        property: {
            id: string;
            name: string;
        };
        hasActiveContract: boolean;
        tenant: null;
        contractId: null;
        debts: never[];
        unpaidBillings: never[];
        totalDue: number;
        paymentClear: boolean;
    } | {
        roomId: string;
        roomNumber: string;
        property: {
            id: string;
            name: string;
        };
        hasActiveContract: boolean;
        tenant: {
            id: string;
            name: string;
            phone: string;
        };
        contractId: string;
        debts: {
            id: string;
            amount: number;
            reason: string;
            status: import(".prisma/client").$Enums.DebtStatus;
        }[];
        unpaidBillings: {
            id: string;
            year: number;
            month: number;
            rent: number;
            electricity: number;
            water: number;
            services: number;
            total: number;
            paidSum: number;
            remaining: number;
        }[];
        totalDue: number;
        paymentClear: boolean;
    }>;
    collectForRoom(roomId: string, dto: RecordRoomCollectDto): Promise<{
        hasActiveContract: boolean;
    }>;
    generateMonthlyForProperty(propertyId: string, yearStr?: string, monthStr?: string): Promise<{
        created: number;
        skipped: number;
        year: number;
        month: number;
    }>;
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
        contract: {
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
        };
        payments: {
            id: string;
            amount: import("@prisma/client/runtime/library").Decimal;
            notes: string | null;
            method: import(".prisma/client").$Enums.PaymentMethod;
            paidAt: Date;
            billingId: string;
        }[];
    } & {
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
    }>;
    pay(id: string, dto: RecordPaymentDto): Promise<({
        payments: {
            id: string;
            amount: import("@prisma/client/runtime/library").Decimal;
            notes: string | null;
            method: import(".prisma/client").$Enums.PaymentMethod;
            paidAt: Date;
            billingId: string;
        }[];
    } & {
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
    }) | null>;
}
