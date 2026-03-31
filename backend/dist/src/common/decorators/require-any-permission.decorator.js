"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequireAnyPermission = exports.ANY_PERMISSIONS_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.ANY_PERMISSIONS_KEY = 'anyPermissions';
const RequireAnyPermission = (...permissions) => (0, common_1.SetMetadata)(exports.ANY_PERMISSIONS_KEY, permissions);
exports.RequireAnyPermission = RequireAnyPermission;
//# sourceMappingURL=require-any-permission.decorator.js.map