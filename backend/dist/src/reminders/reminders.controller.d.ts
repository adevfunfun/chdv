import { CreateReminderDto } from './dto/create-reminder.dto';
import { UpdateReminderDto } from './dto/update-reminder.dto';
import { RemindersService } from './reminders.service';
export declare class RemindersController {
    private readonly reminders;
    constructor(reminders: RemindersService);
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
}
