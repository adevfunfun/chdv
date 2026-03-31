import { Permission } from '@prisma/client';
export declare class UpdateRoleDto {
    name?: string;
    permissions?: Permission[];
}
