import { PaymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBillingDto } from './dto/create-billing.dto';
import { RecordPaymentDto } from './dto/record-payment.dto';
import { RecordRoomCollectDto } from './dto/record-room-collect.dto';
export declare class BillingService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(dto: CreateBillingDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        roomId: string;
        contractId: string;
        year: number;
        month: number;
        rent: Prisma.Decimal;
        electricity: Prisma.Decimal;
        water: Prisma.Decimal;
        services: Prisma.Decimal;
        total: Prisma.Decimal;
        paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
    }>;
    listByContract(contractId: string): Promise<({
        payments: {
            id: string;
            amount: Prisma.Decimal;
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
        rent: Prisma.Decimal;
        electricity: Prisma.Decimal;
        water: Prisma.Decimal;
        services: Prisma.Decimal;
        total: Prisma.Decimal;
        paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
    })[]>;
    listFiltered(filters: {
        propertyId?: string;
        paymentStatus?: PaymentStatus;
        contractId?: string;
    }): Promise<({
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
            deposit: Prisma.Decimal;
            tenantId: string;
            roomId: string;
        };
        payments: {
            id: string;
            amount: Prisma.Decimal;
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
        rent: Prisma.Decimal;
        electricity: Prisma.Decimal;
        water: Prisma.Decimal;
        services: Prisma.Decimal;
        total: Prisma.Decimal;
        paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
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
                mainElectricityReading: Prisma.Decimal | null;
                mainWaterReading: Prisma.Decimal | null;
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
            price: Prisma.Decimal;
            area: Prisma.Decimal;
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
                    mainElectricityReading: Prisma.Decimal | null;
                    mainWaterReading: Prisma.Decimal | null;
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
                price: Prisma.Decimal;
                area: Prisma.Decimal;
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
                vehicles: Prisma.JsonValue | null;
                additionalOccupants: Prisma.JsonValue | null;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import(".prisma/client").$Enums.ContractStatus;
            startDate: Date;
            endDate: Date;
            deposit: Prisma.Decimal;
            tenantId: string;
            roomId: string;
        };
        payments: {
            id: string;
            amount: Prisma.Decimal;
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
        rent: Prisma.Decimal;
        electricity: Prisma.Decimal;
        water: Prisma.Decimal;
        services: Prisma.Decimal;
        total: Prisma.Decimal;
        paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
    }>;
    recordPayment(billingId: string, dto: RecordPaymentDto): Promise<({
        payments: {
            id: string;
            amount: Prisma.Decimal;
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
        rent: Prisma.Decimal;
        electricity: Prisma.Decimal;
        water: Prisma.Decimal;
        services: Prisma.Decimal;
        total: Prisma.Decimal;
        paymentStatus: import(".prisma/client").$Enums.PaymentStatus;
    }) | null>;
    collectPreviewForRoom(roomId: string): Promise<{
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
    collectRoomPayment(roomId: string, dto: RecordRoomCollectDto): Promise<{
        hasActiveContract: boolean;
    }>;
}
