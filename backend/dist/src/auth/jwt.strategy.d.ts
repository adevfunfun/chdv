import { ConfigService } from '@nestjs/config';
import { Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
declare const JwtStrategy_base: new (...args: [opt: import("passport-jwt").StrategyOptionsWithRequest] | [opt: import("passport-jwt").StrategyOptionsWithoutRequest]) => Strategy & {
    validate(...args: any[]): unknown;
};
export declare class JwtStrategy extends JwtStrategy_base {
    private readonly prisma;
    constructor(prisma: PrismaService, config: ConfigService);
    validate(payload: {
        sub: string;
    }): Promise<{
        sub: string;
        email: string;
        name: string;
        roleId: string;
        roleSlug: string;
        permissions: import(".prisma/client").$Enums.Permission[];
    }>;
}
export {};
