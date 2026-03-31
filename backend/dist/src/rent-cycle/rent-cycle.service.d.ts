import { PrismaService } from '../prisma/prisma.service';
export type PropertyRentCycleScalars = {
    id: string;
    name: string;
    rentCollectionDay: number | null;
    mainMeterReadingAt: Date | null;
    mainElectricityReading: unknown;
    mainWaterReading: unknown;
};
export type PropertyRentCycleUi = {
    needsMainMeter: boolean;
    inMeterReminderWindow: boolean;
    showGenerateMonthlyBilling: boolean;
    billingYear: number;
    billingMonth: number;
};
export declare class RentCycleService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    mapPropertyHasOccupiedMissingBilling(propertyIds: string[], year: number, month: number): Promise<Map<string, boolean>>;
    computeUiFlags(p: PropertyRentCycleScalars, now: Date, hasOccupiedMissingBilling: boolean): PropertyRentCycleUi;
    syncMainMeterRemindersForProperties(props: PropertyRentCycleScalars[], now?: Date): Promise<void>;
    generateMonthlyBillingsForProperty(propertyId: string, year?: number, month?: number): Promise<{
        created: number;
        skipped: number;
        year: number;
        month: number;
    }>;
    ensureMonthlyBillingsAfterRoomMeterReading(propertyId: string): Promise<void>;
}
