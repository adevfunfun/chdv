"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.daysInCalendarMonth = daysInCalendarMonth;
exports.isInMainMeterReminderWindowVN = isInMainMeterReminderWindowVN;
exports.isPastOrOnRentCollectionDayVN = isPastOrOnRentCollectionDayVN;
exports.propertyNeedsMainMeterThisVNMonth = propertyNeedsMainMeterThisVNMonth;
const vn_date_1 = require("./vn-date");
function daysInCalendarMonth(year, month1to12) {
    return new Date(year, month1to12, 0).getDate();
}
function isInMainMeterReminderWindowVN(now, rentDay) {
    if (rentDay == null || rentDay < 1 || rentDay > 28) {
        return false;
    }
    const { y, m, d } = (0, vn_date_1.getVietnamYMD)(now);
    const startDay = Math.max(1, rentDay - 2);
    const dim = daysInCalendarMonth(y, m);
    if (d >= startDay && d <= dim) {
        return true;
    }
    if (d <= 7 && d < startDay) {
        return true;
    }
    return false;
}
function isPastOrOnRentCollectionDayVN(now, rentDay) {
    if (rentDay == null || rentDay < 1 || rentDay > 28) {
        return false;
    }
    return (0, vn_date_1.getVietnamYMD)(now).d >= rentDay;
}
function propertyNeedsMainMeterThisVNMonth(p, vy, vm) {
    const num = (v) => {
        if (v == null)
            return null;
        if (typeof v === 'number')
            return v;
        if (typeof v === 'object' && 'toNumber' in v && typeof v.toNumber === 'function') {
            return v.toNumber();
        }
        return null;
    };
    if (num(p.mainElectricityReading) == null || num(p.mainWaterReading) == null) {
        return true;
    }
    const { start } = (0, vn_date_1.vnMonthUtcHalfOpenRange)(vy, vm);
    if (p.mainMeterReadingAt == null || p.mainMeterReadingAt < start) {
        return true;
    }
    return false;
}
//# sourceMappingURL=rent-cycle-vn.js.map