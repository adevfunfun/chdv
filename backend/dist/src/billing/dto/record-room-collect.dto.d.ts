import { PaymentMethod } from '@prisma/client';
export declare class RecordRoomCollectDto {
    amountReceived: number;
    method: PaymentMethod;
    notes?: string;
}
