"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_APP_PERMISSIONS = void 0;
const client_1 = require("@prisma/client");
exports.ALL_APP_PERMISSIONS = [
    client_1.Permission.VIEW_ROOMS,
    client_1.Permission.EDIT_ROOMS,
    client_1.Permission.MANAGE_PAYMENTS,
    client_1.Permission.VIEW_FINANCE,
    client_1.Permission.MANAGE_USERS,
    client_1.Permission.MANAGE_ROLES,
];
//# sourceMappingURL=permissions.js.map