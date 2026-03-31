"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseAdditionalOccupantNames = parseAdditionalOccupantNames;
exports.normalizeAdditionalOccupantsInput = normalizeAdditionalOccupantsInput;
exports.additionalOccupantsCount = additionalOccupantsCount;
exports.tenantOccupantTotal = tenantOccupantTotal;
const common_1 = require("@nestjs/common");
const MAX_ADDITIONAL_OCCUPANTS = 30;
function isLooseEmail(s) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}
function parseAdditionalOccupantNames(json) {
    if (json == null)
        return [];
    if (!Array.isArray(json))
        return [];
    const out = [];
    for (const item of json) {
        if (typeof item === 'string') {
            const t = item.trim();
            if (t)
                out.push(t);
        }
        else if (item && typeof item === 'object' && !Array.isArray(item)) {
            const raw = item.name;
            if (raw != null) {
                const t = String(raw).trim();
                if (t)
                    out.push(t);
            }
        }
    }
    return out;
}
function normalizeAdditionalOccupantsInput(raw) {
    if (raw == null) {
        return [];
    }
    if (!Array.isArray(raw)) {
        throw new common_1.BadRequestException('additionalOccupants phải là mảng (có thể rỗng).');
    }
    if (raw.length > MAX_ADDITIONAL_OCCUPANTS) {
        throw new common_1.BadRequestException(`Tối đa ${MAX_ADDITIONAL_OCCUPANTS} người ở cùng mỗi lần khai báo.`);
    }
    const out = [];
    for (const item of raw) {
        if (typeof item === 'string') {
            const n = item.trim();
            if (n) {
                out.push({ name: n });
            }
            continue;
        }
        if (item && typeof item === 'object' && !Array.isArray(item)) {
            const o = item;
            const name = o.name != null ? String(o.name).trim() : '';
            if (!name) {
                continue;
            }
            const row = { name };
            const dobRaw = o.dateOfBirth != null ? String(o.dateOfBirth).trim() : '';
            if (dobRaw) {
                row.dateOfBirth = dobRaw.slice(0, 10);
            }
            const phone = o.phone != null ? String(o.phone).trim() : '';
            if (phone) {
                row.phone = phone;
            }
            const email = o.email != null ? String(o.email).trim() : '';
            if (email) {
                if (!isLooseEmail(email)) {
                    throw new common_1.BadRequestException(`Email người ở cùng không hợp lệ.`);
                }
                row.email = email;
            }
            const idNumber = o.idNumber != null ? String(o.idNumber).trim() : '';
            if (idNumber) {
                row.idNumber = idNumber;
            }
            out.push(row);
        }
    }
    return out;
}
function additionalOccupantsCount(json) {
    return parseAdditionalOccupantNames(json).length;
}
function tenantOccupantTotal(tenant) {
    if (!tenant)
        return 0;
    return 1 + additionalOccupantsCount(tenant.additionalOccupants);
}
//# sourceMappingURL=occupants.js.map