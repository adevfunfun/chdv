import { PrismaService } from '../prisma/prisma.service';
export declare class DashboardService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private rentCollectionRoomCounts;
    summary(): Promise<{
        totalProperties: number;
        totalRooms: number;
        occupancyRate: number;
        activeContracts: number;
        monthlyRevenue: number;
        unpaidBillings: ({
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
        roomByStatus: {
            status: import(".prisma/client").$Enums.RoomStatus;
            count: number;
        }[];
        revenueLast6Months: {
            year: number;
            month: number;
            total: number;
        }[];
        unpaidByProperty: {
            propertyName: string;
            total: number;
        }[];
        roomsNeedingCollection: number;
        activeContractRoomBilling: number;
        collectionRatePercent: number | null;
    }>;
    private revenueLastNMonths;
    private unpaidByPropertyTop;
    private paidThisMonthTotal;
    meterReadingAlerts(): Promise<{
        timezone: string;
        billingYear: number;
        billingMonth: number;
        items: {
            propertyId: string;
            propertyName: string;
            rentCollectionDay: number;
            roomsMissingMeters: {
                roomId: string;
                roomNumber: string;
                missingElectricity: boolean;
                missingWater: boolean;
            }[];
        }[];
    }>;
}
