import { PaymentStatus, RoomStatus } from '@prisma/client';
import { CreateRoomDto } from './dto/create-room.dto';
import { SetPublicDto } from './dto/set-public.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { RoomsService } from './rooms.service';
export declare class RoomsController {
    private readonly rooms;
    constructor(rooms: RoomsService);
    findAll(propertyId?: string, status?: RoomStatus, paymentStatus?: PaymentStatus): Promise<{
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
        })[];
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
    }[]>;
    grid(propertyId: string): Promise<{
        propertyId: string;
        floors: {
            floor: number;
            rooms: {
                id: string;
                roomNumber: string;
                floor: number;
                price: import("@prisma/client/runtime/library").Decimal;
                area: import("@prisma/client/runtime/library").Decimal;
                status: import(".prisma/client").$Enums.RoomStatus;
                isPublic: boolean;
                amenities: string[];
                gridVariant: import("./rooms.service").GridVariant;
                activeContract: {
                    billings: ({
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
                    })[];
                    tenant: {
                        id: string;
                        name: string;
                        phone: string;
                        additionalOccupants: import("@prisma/client/runtime/library").JsonValue;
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
                recentMeters: {
                    id: string;
                    createdAt: Date;
                    roomId: string;
                    type: import(".prisma/client").$Enums.MeterType;
                    oldReading: import("@prisma/client/runtime/library").Decimal;
                    newReading: import("@prisma/client/runtime/library").Decimal;
                    usage: import("@prisma/client/runtime/library").Decimal;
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
            mainElectricityReading: import("@prisma/client/runtime/library").Decimal | null;
            mainWaterReading: import("@prisma/client/runtime/library").Decimal | null;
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
        meterReadings: {
            id: string;
            createdAt: Date;
            roomId: string;
            type: import(".prisma/client").$Enums.MeterType;
            oldReading: import("@prisma/client/runtime/library").Decimal;
            newReading: import("@prisma/client/runtime/library").Decimal;
            usage: import("@prisma/client/runtime/library").Decimal;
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
        price: import("@prisma/client/runtime/library").Decimal;
        area: import("@prisma/client/runtime/library").Decimal;
        status: import(".prisma/client").$Enums.RoomStatus;
        isPublic: boolean;
        amenities: string[];
    }>;
    setPublic(id: string, dto: SetPublicDto): Promise<{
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
            mainElectricityReading: import("@prisma/client/runtime/library").Decimal | null;
            mainWaterReading: import("@prisma/client/runtime/library").Decimal | null;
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
        price: import("@prisma/client/runtime/library").Decimal;
        area: import("@prisma/client/runtime/library").Decimal;
        status: import(".prisma/client").$Enums.RoomStatus;
        isPublic: boolean;
        amenities: string[];
    }>;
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
            mainElectricityReading: import("@prisma/client/runtime/library").Decimal | null;
            mainWaterReading: import("@prisma/client/runtime/library").Decimal | null;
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
        price: import("@prisma/client/runtime/library").Decimal;
        area: import("@prisma/client/runtime/library").Decimal;
        status: import(".prisma/client").$Enums.RoomStatus;
        isPublic: boolean;
        amenities: string[];
    }>;
    remove(id: string): Promise<{
        ok: boolean;
    }>;
}
