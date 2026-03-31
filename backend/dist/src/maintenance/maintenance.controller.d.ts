import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { MaintenanceService } from './maintenance.service';
export declare class MaintenanceController {
    private readonly maintenance;
    constructor(maintenance: MaintenanceService);
    findAll(status?: string, propertyId?: string): Promise<({
        room: ({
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
        }) | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        status: import(".prisma/client").$Enums.TicketStatus;
        roomId: string | null;
        title: string;
        priority: import(".prisma/client").$Enums.TicketPriority;
    })[]>;
    create(dto: CreateTicketDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        status: import(".prisma/client").$Enums.TicketStatus;
        roomId: string | null;
        title: string;
        priority: import(".prisma/client").$Enums.TicketPriority;
    }>;
    update(id: string, dto: UpdateTicketDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        status: import(".prisma/client").$Enums.TicketStatus;
        roomId: string | null;
        title: string;
        priority: import(".prisma/client").$Enums.TicketPriority;
    }>;
}
