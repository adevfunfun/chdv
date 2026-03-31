import { MeterType } from '@prisma/client';
export declare class CreateMeterReadingDto {
    roomId: string;
    type: MeterType;
    oldReading: number;
    newReading: number;
    readingDate?: string;
    photoUrl?: string;
}
