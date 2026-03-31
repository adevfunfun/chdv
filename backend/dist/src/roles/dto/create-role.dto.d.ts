import { Permission } from '@prisma/client';
export declare class CreateRoleDto {
    name: string;
    slug?: string;
    permissions: Permission[];
}
