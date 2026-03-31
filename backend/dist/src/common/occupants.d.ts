import { Prisma } from '@prisma/client';
export declare function parseAdditionalOccupantNames(json: Prisma.JsonValue | null | undefined): string[];
export declare function normalizeAdditionalOccupantsInput(raw: unknown): Prisma.InputJsonValue;
export declare function additionalOccupantsCount(json: Prisma.JsonValue | null | undefined): number;
export declare function tenantOccupantTotal(tenant: {
    additionalOccupants?: Prisma.JsonValue | null;
} | null | undefined): number;
