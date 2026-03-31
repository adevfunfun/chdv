import { Permission } from '@prisma/client';
export declare const ANY_PERMISSIONS_KEY = "anyPermissions";
export declare const RequireAnyPermission: (...permissions: Permission[]) => import("@nestjs/common").CustomDecorator<string>;
