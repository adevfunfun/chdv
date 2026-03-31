import { Injectable, NotFoundException } from '@nestjs/common';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReminderDto } from './dto/create-reminder.dto';
import { UpdateReminderDto } from './dto/update-reminder.dto';

@Injectable()
export class RemindersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.reminder
      .findMany({
        orderBy: { dueDate: 'asc' },
      })
      .then(serialize);
  }

  findOne(id: string) {
    return this.prisma.reminder
      .findUnique({ where: { id } })
      .then((r) => {
        if (!r) {
          throw new NotFoundException();
        }
        return serialize(r);
      });
  }

  create(dto: CreateReminderDto) {
    return this.prisma.reminder
      .create({
        data: {
          type: dto.type,
          message: dto.message,
          dueDate: new Date(dto.dueDate),
          entityRef: dto.entityRef,
          assigneeName: dto.assigneeName,
          contactPhone: dto.contactPhone,
          contactEmail: dto.contactEmail,
          contactHow: dto.contactHow,
        },
      })
      .then(serialize);
  }

  async update(id: string, dto: UpdateReminderDto) {
    await this.ensure(id);
    const data: Record<string, unknown> = {};
    if (dto.type !== undefined) data.type = dto.type;
    if (dto.message !== undefined) data.message = dto.message;
    if (dto.dueDate !== undefined) data.dueDate = new Date(dto.dueDate);
    if (dto.entityRef !== undefined) {
      data.entityRef = dto.entityRef?.trim() || null;
    }
    if (dto.isSent !== undefined) data.isSent = dto.isSent;
    if (dto.assigneeName !== undefined) data.assigneeName = dto.assigneeName;
    if (dto.contactPhone !== undefined) data.contactPhone = dto.contactPhone;
    if (dto.contactEmail !== undefined) data.contactEmail = dto.contactEmail;
    if (dto.contactHow !== undefined) data.contactHow = dto.contactHow;
    return this.prisma.reminder
      .update({ where: { id }, data })
      .then(serialize);
  }

  async remove(id: string) {
    await this.ensure(id);
    await this.prisma.reminder.delete({ where: { id } });
    return { ok: true };
  }

  /** Mock: creates DB row; in production would enqueue notification job */
  async mockSend(id: string) {
    await this.ensure(id);
    return this.prisma.reminder
      .update({
        where: { id },
        data: { isSent: true },
      })
      .then(serialize);
  }

  private async ensure(id: string) {
    const r = await this.prisma.reminder.findUnique({ where: { id } });
    if (!r) throw new NotFoundException();
  }
}
