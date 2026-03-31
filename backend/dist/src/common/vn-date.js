"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getVietnamYMD = getVietnamYMD;
exports.vnTomorrow = vnTomorrow;
exports.isDayBeforeMonthlyRentDayInVN = isDayBeforeMonthlyRentDayInVN;
exports.vnMonthUtcHalfOpenRange = vnMonthUtcHalfOpenRange;
function getVietnamYMD(d) {
    const fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });
    const parts = {};
    for (const p of fmt.formatToParts(d)) {
        if (p.type !== 'literal') {
            parts[p.type] = p.value;
        }
    }
    return {
        y: Number(parts.year),
        m: Number(parts.month),
        d: Number(parts.day),
    };
}
function vnTomorrow(now = new Date()) {
    return getVietnamYMD(new Date(now.getTime() + 86400000));
}
function isDayBeforeMonthlyRentDayInVN(now, rentDay) {
    if (rentDay == null || rentDay < 1 || rentDay > 28) {
        return false;
    }
    const t = vnTomorrow(now);
    return t.d === rentDay;
}
function vnMonthUtcHalfOpenRange(vy, vm) {
    const pad = (n) => String(n).padStart(2, '0');
    const next = vm === 12 ? { y: vy + 1, m: 1 } : { y: vy, m: vm + 1 };
    const start = new Date(`${vy}-${pad(vm)}-01T00:00:00+07:00`);
    const endExclusive = new Date(`${next.y}-${pad(next.m)}-01T00:00:00+07:00`);
    return { start, endExclusive };
}
//# sourceMappingURL=vn-date.js.map