import { JwtUser } from '../common/interfaces/jwt-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
export declare class UsersService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private actorPermissions;
    private ensureCanGrant;
    private permissionsForRoleId;
    list(actor: JwtUser): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        role: {
            id: string;
            name: string;
            slug: string;
        };
        email: string;
        isActive: boolean;
        createdById: string | null;
    }[]>;
    create(actor: JwtUser, dto: CreateUserDto): Promise<{
        id: string;
        name: string;
        role: {
            id: string;
            name: string;
            slug: string;
        };
        email: string;
        isActive: boolean;
    }>;
    patch(actor: JwtUser, userId: string, dto: UpdateUserDto): Promise<{
        id: string;
        name: string;
        role: {
            id: string;
            name: string;
            slug: string;
        };
        email: string;
        isActive: boolean;
    }>;
}
