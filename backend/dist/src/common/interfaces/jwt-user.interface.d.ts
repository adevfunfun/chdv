import { Permission } from '@prisma/client';
export interface JwtUser {
    sub: string;
    email: string;
    name: string;
    roleId: string;
    roleSlug: string;
    permissions: Permission[];
}
