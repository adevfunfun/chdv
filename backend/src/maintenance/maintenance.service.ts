import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TicketStatus } from '@prisma/client';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';

@Injectable()
export class MaintenanceService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(filters?: { status?: string; propertyId?: string }) {
    const where: Prisma.MaintenanceTicketWhereInput = {};
    if (filters?.status) {
      const allowed = Object.values(TicketStatus) as string[];
      if (allowed.includes(filters.status)) {
        where.status = filters.status as TicketStatus;
      }
    }
    if (filters?.propertyId) {
      where.room = { propertyId: filters.propertyId };
    }
    return this.prisma.maintenanceTicket
      .findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: { room: { include: { property: true } } },
      })
      .then(serialize);
  }

  create(dto: CreateTicketDto) {
    return this.prisma.maintenanceTicket
      .create({
        data: {
          roomId: dto.roomId,
          title: dto.title,
          description: dto.description,
          priority: dto.priority,
        },
      })
      .then(serialize);
  }

  async update(id: string, dto: UpdateTicketDto) {
    await this.ensure(id);
    return this.prisma.maintenanceTicket
      .update({ where: { id }, data: dto })
      .then(serialize);
  }

  private async ensure(id: string) {
    const t = await this.prisma.maintenanceTicket.findUnique({ where: { id } });
    if (!t) {
      throw new NotFoundException();
    }
  }
}
