"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serialize = serialize;
const client_1 = require("@prisma/client");
function serialize(data) {
    return JSON.parse(JSON.stringify(data, (_, v) => {
        if (v instanceof client_1.Prisma.Decimal) {
            return v.toNumber();
        }
        return v;
    }));
}
//# sourceMappingURL=serialize.js.map