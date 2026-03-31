import { TicketPriority } from '@prisma/client';
export declare class CreateTicketDto {
    roomId?: string;
    title: string;
    description: string;
    priority?: TicketPriority;
}
