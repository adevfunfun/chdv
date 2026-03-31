import { PrismaService } from '../prisma/prisma.service';
import { CreateReminderDto } from './dto/create-reminder.dto';
import { UpdateReminderDto } from './dto/update-reminder.dto';
export declare class RemindersService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(): Promise<{
        id: string;
        createdAt: Date;
        type: string;
        entityRef: string | null;
        contactEmail: string | null;
        message: string;
        dueDate: Date;
        isSent: boolean;
        assigneeName: string | null;
        contactPhone: string | null;
        contactHow: string | null;
    }[]>;
    findOne(id: string): Promise<{
        id: string;
        createdAt: Date;
        type: string;
        entityRef: string | null;
        contactEmail: string | null;
        message: string;
        dueDate: Date;
        isSent: boolean;
        assigneeName: string | null;
        contactPhone: string | null;
        contactHow: string | null;
    }>;
    create(dto: CreateReminderDto): Promise<{
        id: string;
        createdAt: Date;
        type: string;
        entityRef: string | null;
        contactEmail: string | null;
        message: string;
        dueDate: Date;
        isSent: boolean;
        assigneeName: string | null;
        contactPhone: string | null;
        contactHow: string | null;
    }>;
    update(id: string, dto: UpdateReminderDto): Promise<{
        id: string;
        createdAt: Date;
        type: string;
        entityRef: string | null;
        contactEmail: string | null;
        message: string;
        dueDate: Date;
        isSent: boolean;
        assigneeName: string | null;
        contactPhone: string | null;
        contactHow: string | null;
    }>;
    remove(id: string): Promise<{
        ok: boolean;
    }>;
    mockSend(id: string): Promise<{
        id: string;
        createdAt: Date;
        type: string;
        entityRef: string | null;
        contactEmail: string | null;
        message: string;
        dueDate: Date;
        isSent: boolean;
        assigneeName: string | null;
        contactPhone: string | null;
        contactHow: string | null;
    }>;
    private ensure;
}
