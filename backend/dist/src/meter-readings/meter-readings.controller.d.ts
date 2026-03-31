import { CreateMeterReadingDto } from './dto/create-meter-reading.dto';
import { UpdateMeterReadingDto } from './dto/update-meter-reading.dto';
import { MeterReadingsService } from './meter-readings.service';
export declare class MeterReadingsController {
    private readonly meters;
    constructor(meters: MeterReadingsService);
    create(dto: CreateMeterReadingDto): Promise<{
        id: string;
        createdAt: Date;
        roomId: string;
        type: import(".prisma/client").$Enums.MeterType;
        oldReading: import("@prisma/client/runtime/library").Decimal;
        newReading: import("@prisma/client/runtime/library").Decimal;
        usage: import("@prisma/client/runtime/library").Decimal;
        readingDate: Date;
        photoUrl: string | null;
    }>;
    update(id: string, dto: UpdateMeterReadingDto): Promise<{
        id: string;
        createdAt: Date;
        roomId: string;
        type: import(".prisma/client").$Enums.MeterType;
        oldReading: import("@prisma/client/runtime/library").Decimal;
        newReading: import("@prisma/client/runtime/library").Decimal;
        usage: import("@prisma/client/runtime/library").Decimal;
        readingDate: Date;
        photoUrl: string | null;
    }>;
    byProperty(propertyId: string): Promise<{
        roomNumber: string;
        id: string;
        createdAt: Date;
        roomId: string;
        type: import(".prisma/client").$Enums.MeterType;
        oldReading: import("@prisma/client/runtime/library").Decimal;
        newReading: import("@prisma/client/runtime/library").Decimal;
        usage: import("@prisma/client/runtime/library").Decimal;
        readingDate: Date;
        photoUrl: string | null;
    }[]>;
    byRoom(roomId: string): Promise<{
        id: string;
        createdAt: Date;
        roomId: string;
        type: import(".prisma/client").$Enums.MeterType;
        oldReading: import("@prisma/client/runtime/library").Decimal;
        newReading: import("@prisma/client/runtime/library").Decimal;
        usage: import("@prisma/client/runtime/library").Decimal;
        readingDate: Date;
        photoUrl: string | null;
    }[]>;
}
