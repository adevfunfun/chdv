import { Injectable, NotFoundException } from '@nestjs/common';
import { DebtStatus } from '@prisma/client';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDebtDto } from './dto/create-debt.dto';

@Injectable()
export class DebtService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.debt.findMany({
      orderBy: { createdAt: 'desc' },
      include: { tenant: true, room: true },
    }).then(serialize);
  }

  create(dto: CreateDebtDto) {
    return this.prisma.debt
      .create({
        data: {
          tenantId: dto.tenantId,
          roomId: dto.roomId,
          amount: dto.amount,
          reason: dto.reason,
        },
      })
      .then(serialize);
  }

  async settle(id: string) {
    const d = await this.prisma.debt.findUnique({ where: { id } });
    if (!d) {
      throw new NotFoundException();
    }
    return this.prisma.debt
      .update({
        where: { id },
        data: { status: DebtStatus.SETTLED },
      })
      .then(serialize);
  }
}
