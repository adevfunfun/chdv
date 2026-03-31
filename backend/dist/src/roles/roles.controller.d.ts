import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RolesService } from './roles.service';
export declare class RolesController {
    private readonly roles;
    constructor(roles: RolesService);
    list(): Promise<{
        id: string;
        name: string;
        slug: string;
        isSystem: boolean;
        userCount: number;
        permissions: import(".prisma/client").$Enums.Permission[];
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    create(dto: CreateRoleDto): Promise<{
        id: string;
        name: string;
        slug: string;
        isSystem: boolean;
        userCount: number;
        permissions: import(".prisma/client").$Enums.Permission[];
        createdAt: Date;
        updatedAt: Date;
    }>;
    update(id: string, dto: UpdateRoleDto): Promise<{
        id: string;
        name: string;
        slug: string;
        isSystem: boolean;
        userCount: number;
        permissions: import(".prisma/client").$Enums.Permission[];
        createdAt: Date;
        updatedAt: Date;
    }>;
    remove(id: string): Promise<{
        ok: boolean;
    }>;
}
