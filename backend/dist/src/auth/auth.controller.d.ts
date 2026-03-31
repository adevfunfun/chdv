import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
export declare class AuthController {
    private readonly auth;
    constructor(auth: AuthService);
    login(dto: LoginDto): Promise<{
        access_token: string;
        user: {
            id: string;
            email: string;
            name: string;
            roleId: string;
            roleSlug: string;
            roleName: string;
            permissions: import(".prisma/client").$Enums.Permission[];
        };
    }>;
}
