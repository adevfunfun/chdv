import { PrismaService } from '../prisma/prisma.service';
import { CreateDebtDto } from './dto/create-debt.dto';
export declare class DebtService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(): Promise<({
        room: {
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
        } | null;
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
        status: import(".prisma/client").$Enums.DebtStatus;
        tenantId: string;
        roomId: string | null;
        amount: import("@prisma/client/runtime/library").Decimal;
        reason: string;
    })[]>;
    create(dto: CreateDebtDto): Promise<{
        id: string;
        createdAt: Date;
        status: import(".prisma/client").$Enums.DebtStatus;
        tenantId: string;
        roomId: string | null;
        amount: import("@prisma/client/runtime/library").Decimal;
        reason: string;
    }>;
    settle(id: string): Promise<{
        id: string;
        createdAt: Date;
        status: import(".prisma/client").$Enums.DebtStatus;
        tenantId: string;
        roomId: string | null;
        amount: import("@prisma/client/runtime/library").Decimal;
        reason: string;
    }>;
}
