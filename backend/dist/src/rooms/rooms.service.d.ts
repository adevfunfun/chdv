import { PaymentStatus, Prisma, RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
export type GridVariant = 'occupied' | 'available' | 'expiring' | 'maintenance' | 'reserved';
export declare class RoomsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private gridVariant;
    findAll(filters: {
        propertyId?: string;
        status?: RoomStatus;
        paymentStatus?: PaymentStatus;
    }): Promise<{
        occupantCount: number;
        property: {
            id: string;
            name: string;
        };
        images: {
            url: string;
            sortOrder: number;
        }[];
        contracts: ({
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
        })[];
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
    }[]>;
    grid(propertyId: string): Promise<{
        propertyId: string;
        floors: {
            floor: number;
            rooms: {
                id: string;
                roomNumber: string;
                floor: number;
                price: Prisma.Decimal;
                area: Prisma.Decimal;
                status: import(".prisma/client").$Enums.RoomStatus;
                isPublic: boolean;
                amenities: string[];
                gridVariant: GridVariant;
                activeContract: {
                    billings: ({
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
                    })[];
                    tenant: {
                        id: string;
                        name: string;
                        phone: string;
                        additionalOccupants: Prisma.JsonValue;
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
                recentMeters: {
                    id: string;
                    createdAt: Date;
                    roomId: string;
                    type: import(".prisma/client").$Enums.MeterType;
                    oldReading: Prisma.Decimal;
                    newReading: Prisma.Decimal;
                    usage: Prisma.Decimal;
                    readingDate: Date;
                    photoUrl: string | null;
                }[];
                hasActiveContract: boolean;
                occupantCount: number;
                totalDue: number;
                paymentClear: boolean;
            }[];
        }[];
    }>;
    detail(id: string): Promise<{
        hasRentArrears: boolean;
        occupantCount: number;
        additionalOccupantNames: string[];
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
        images: {
            id: string;
            url: string;
            sortOrder: number;
            roomId: string;
        }[];
        contracts: ({
            billings: ({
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
            })[];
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
            depositTxs: {
                id: string;
                createdAt: Date;
                amount: Prisma.Decimal;
                type: import(".prisma/client").$Enums.DepositTxType;
                notes: string | null;
                contractId: string;
            }[];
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
        })[];
        meterReadings: {
            id: string;
            createdAt: Date;
            roomId: string;
            type: import(".prisma/client").$Enums.MeterType;
            oldReading: Prisma.Decimal;
            newReading: Prisma.Decimal;
            usage: Prisma.Decimal;
            readingDate: Date;
            photoUrl: string | null;
        }[];
        maintenanceTickets: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            description: string;
            status: import(".prisma/client").$Enums.TicketStatus;
            roomId: string | null;
            title: string;
            priority: import(".prisma/client").$Enums.TicketPriority;
        }[];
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
    }>;
    create(dto: CreateRoomDto): Promise<{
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
        price: Prisma.Decimal;
        area: Prisma.Decimal;
        status: import(".prisma/client").$Enums.RoomStatus;
        isPublic: boolean;
        amenities: string[];
    }>;
    private assertRoomStatusCompatibleWithActiveContract;
    update(id: string, dto: UpdateRoomDto): Promise<{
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
        price: Prisma.Decimal;
        area: Prisma.Decimal;
        status: import(".prisma/client").$Enums.RoomStatus;
        isPublic: boolean;
        amenities: string[];
    }>;
    setPublic(id: string, isPublic: boolean): Promise<{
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
    }>;
    remove(id: string): Promise<{
        ok: boolean;
    }>;
    private findOneRaw;
    private ensureProperty;
}
