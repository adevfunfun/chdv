import { JwtUser } from '../common/interfaces/jwt-user.interface';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';
export declare class UsersController {
    private readonly users;
    constructor(users: UsersService);
    list(user: JwtUser): Promise<{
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
    create(user: JwtUser, dto: CreateUserDto): Promise<{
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
    patch(user: JwtUser, id: string, dto: UpdateUserDto): Promise<{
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
