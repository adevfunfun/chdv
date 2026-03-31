export declare function getVietnamYMD(d: Date): {
    y: number;
    m: number;
    d: number;
};
export declare function vnTomorrow(now?: Date): {
    y: number;
    m: number;
    d: number;
};
export declare function isDayBeforeMonthlyRentDayInVN(now: Date, rentDay: number | null | undefined): boolean;
export declare function vnMonthUtcHalfOpenRange(vy: number, vm: number): {
    start: Date;
    endExclusive: Date;
};
