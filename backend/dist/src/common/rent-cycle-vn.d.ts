export declare function daysInCalendarMonth(year: number, month1to12: number): number;
export declare function isInMainMeterReminderWindowVN(now: Date, rentDay: number | null | undefined): boolean;
export declare function isPastOrOnRentCollectionDayVN(now: Date, rentDay: number | null | undefined): boolean;
export declare function propertyNeedsMainMeterThisVNMonth(p: {
    mainMeterReadingAt: Date | null;
    mainElectricityReading: unknown;
    mainWaterReading: unknown;
}, vy: number, vm: number): boolean;
