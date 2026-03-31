import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ContractStatus,
  DepositTxType,
  RoomStatus,
} from '@prisma/client';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { CheckoutDto } from './dto/checkout.dto';

@Injectable()
export class ContractsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.contract.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        tenant: true,
        room: { include: { property: true } },
      },
    }).then(serialize);
  }

  expiringSoon(days = 30) {
    const now = new Date();
    const until = new Date(now.getTime() + days * 86400000);
    return this.prisma.contract.findMany({
      where: {
        status: ContractStatus.ACTIVE,
        endDate: { gte: now, lte: until },
      },
      include: {
        tenant: true,
        room: { include: { property: true } },
      },
      orderBy: { endDate: 'asc' },
    }).then(serialize);
  }

  async findOne(id: string) {
    const c = await this.prisma.contract.findUnique({
      where: { id },
      include: {
        tenant: true,
        room: { include: { property: true } },
        billings: { orderBy: [{ year: 'desc' }, { month: 'desc' }] },
        depositTxs: { orderBy: { createdAt: 'desc' } },
        checkout: true,
      },
    });
    if (!c) {
      throw new NotFoundException();
    }
    return serialize(c);
  }

  async create(dto: CreateContractDto) {
    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    if (!(end > start)) {
      throw new BadRequestException('endDate must be after startDate');
    }
    const existing = await this.prisma.contract.findFirst({
      where: { roomId: dto.roomId, status: ContractStatus.ACTIVE },
    });
    if (existing) {
      throw new BadRequestException('Room already has an active contract');
    }
    const contract = await this.prisma.$transaction(async (tx) => {
      const c = await tx.contract.create({
        data: {
          tenantId: dto.tenantId,
          roomId: dto.roomId,
          startDate: start,
          endDate: end,
          deposit: dto.deposit,
          status: ContractStatus.ACTIVE,
        },
      });
      await tx.room.update({
        where: { id: dto.roomId },
        data: { status: RoomStatus.OCCUPIED },
      });
      await tx.depositTransaction.create({
        data: {
          contractId: c.id,
          amount: dto.deposit,
          type: DepositTxType.HOLD,
          notes: 'Deposit hold at check-in',
        },
      });
      await tx.tenantHistory.create({
        data: {
          tenantId: dto.tenantId,
          eventType: 'CONTRACT_SIGNED',
          metadata: { contractId: c.id, roomId: dto.roomId },
        },
      });
      return c;
    });
    return this.findOne(contract.id);
  }

  async checkout(id: string, dto: CheckoutDto) {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: { room: true, checkout: true },
    });
    if (!contract) {
      throw new NotFoundException();
    }
    if (contract.status !== ContractStatus.ACTIVE) {
      throw new BadRequestException('Contract is not active');
    }
    if (contract.checkout) {
      throw new BadRequestException('Already checked out');
    }
    const deductions = dto.deductions ?? 0;
    const refund = dto.depositRefund ?? 0;
    await this.prisma.$transaction(async (tx) => {
      await tx.contract.update({
        where: { id },
        data: { status: ContractStatus.CLOSED },
      });
      await tx.room.update({
        where: { id: contract.roomId },
        data: { status: RoomStatus.AVAILABLE },
      });
      await tx.checkoutRecord.create({
        data: {
          contractId: id,
          notes: dto.notes,
          deductions,
          depositRefund: refund,
          snapshot: {
            roomId: contract.roomId,
            tenantId: contract.tenantId,
            closedAt: new Date().toISOString(),
          },
        },
      });
      if (deductions > 0) {
        await tx.depositTransaction.create({
          data: {
            contractId: id,
            amount: deductions,
            type: DepositTxType.DEDUCT,
            notes: dto.notes ?? 'Checkout deduction',
          },
        });
      }
      if (refund > 0) {
        await tx.depositTransaction.create({
          data: {
            contractId: id,
            amount: refund,
            type: DepositTxType.REFUND,
            notes: dto.notes ?? 'Deposit refund',
          },
        });
      }
      await tx.tenantHistory.create({
        data: {
          tenantId: contract.tenantId,
          eventType: 'CHECKOUT',
          metadata: { contractId: id, deductions, refund },
        },
      });
    });
    return this.findOne(id);
  }
}
