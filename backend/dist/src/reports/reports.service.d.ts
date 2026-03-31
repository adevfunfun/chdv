import { PrismaService } from '../prisma/prisma.service';
export declare class ReportsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    roomsCsv(): Promise<string>;
    billingsCsv(): Promise<string>;
}
