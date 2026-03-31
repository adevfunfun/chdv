import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ContractStatus,
  DebtStatus,
  PaymentStatus,
  Prisma,
} from '@prisma/client';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBillingDto } from './dto/create-billing.dto';
import { RecordPaymentDto } from './dto/record-payment.dto';
import { RecordRoomCollectDto } from './dto/record-room-collect.dto';

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBillingDto) {
    const contract = await this.prisma.contract.findUnique({
      where: { id: dto.contractId },
    });
    if (!contract) {
      throw new NotFoundException('Contract not found');
    }
    const total =
      dto.rent + dto.electricity + dto.water + dto.services;
    try {
      const bill = await this.prisma.billing.create({
        data: {
          contractId: dto.contractId,
          roomId: contract.roomId,
          year: dto.year,
          month: dto.month,
          rent: dto.rent,
          electricity: dto.electricity,
          water: dto.water,
          services: dto.services,
          total,
          paymentStatus: PaymentStatus.UNPAID,
        },
      });
      return serialize(bill);
    } catch {
      throw new BadRequestException('Billing for this month may already exist');
    }
  }

  listByContract(contractId: string) {
    return this.prisma.billing.findMany({
      where: { contractId },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: { payments: true },
    }).then(serialize);
  }

  listFiltered(filters: {
    propertyId?: string;
    paymentStatus?: PaymentStatus;
    contractId?: string;
  }) {
    const where: Prisma.BillingWhereInput = {};
    if (filters.contractId) {
      where.contractId = filters.contractId;
    }
    if (filters.propertyId) {
      where.room = { propertyId: filters.propertyId };
    }
    if (filters.paymentStatus) {
      where.paymentStatus = filters.paymentStatus;
    }
    return this.prisma.billing
      .findMany({
        where,
        orderBy: [{ year: 'desc' }, { month: 'desc' }, { createdAt: 'desc' }],
        include: {
          payments: true,
          contract: {
            include: {
              tenant: { select: { id: true, name: true } },
              room: {
                select: {
                  id: true,
                  roomNumber: true,
                  property: { select: { id: true, name: true, address: true } },
                },
              },
            },
          },
        },
      })
      .then(serialize);
  }

  async findOne(id: string) {
    const b = await this.prisma.billing.findUnique({
      where: { id },
      include: {
        payments: { orderBy: { paidAt: 'desc' } },
        contract: {
          include: {
            tenant: true,
            room: { include: { property: true } },
          },
        },
        room: { include: { property: true } },
      },
    });
    if (!b) {
      throw new NotFoundException('Billing not found');
    }
    return serialize(b);
  }

  async recordPayment(billingId: string, dto: RecordPaymentDto) {
    const bill = await this.prisma.billing.findUnique({
      where: { id: billingId },
      include: { payments: true },
    });
    if (!bill) {
      throw new NotFoundException();
    }
    const paidBefore = bill.payments.reduce(
      (s, p) => s + Number(p.amount),
      0,
    );
    const total = Number(bill.total);
    await this.prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          billingId,
          amount: dto.amount,
          method: dto.method,
          notes: dto.notes,
        },
      });
      const paidAfter = paidBefore + dto.amount;
      await tx.billing.update({
        where: { id: billingId },
        data: {
          paymentStatus:
            paidAfter >= total - 0.01 ? PaymentStatus.PAID : PaymentStatus.UNPAID,
        },
      });
    });
    return this.prisma.billing.findUnique({
      where: { id: billingId },
      include: { payments: true },
    }).then(serialize);
  }

  async collectPreviewForRoom(roomId: string) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      include: {
        property: { select: { id: true, name: true } },
        contracts: {
          where: { status: ContractStatus.ACTIVE },
          take: 1,
          include: {
            tenant: { select: { id: true, name: true, phone: true } },
            billings: {
              where: { paymentStatus: PaymentStatus.UNPAID },
              orderBy: [{ year: 'asc' }, { month: 'asc' }],
              include: { payments: true },
            },
          },
        },
      },
    });
    if (!room) {
      throw new NotFoundException('Room not found');
    }
    const c = room.contracts[0];
    if (!c) {
      return serialize({
        roomId,
        roomNumber: room.roomNumber,
        property: room.property,
        hasActiveContract: false,
        tenant: null,
        contractId: null,
        debts: [],
        unpaidBillings: [],
        totalDue: 0,
        paymentClear: true,
      });
    }
    const debts = await this.prisma.debt.findMany({
      where: {
        tenantId: c.tenantId,
        roomId,
        status: { in: [DebtStatus.OUTSTANDING, DebtStatus.PARTIAL] },
      },
      orderBy: { createdAt: 'asc' },
    });
    const unpaidBillings = c.billings.map((b) => {
      const paidSum = b.payments.reduce((s, p) => s + Number(p.amount), 0);
      const total = Number(b.total);
      return {
        id: b.id,
        year: b.year,
        month: b.month,
        rent: Number(b.rent),
        electricity: Number(b.electricity),
        water: Number(b.water),
        services: Number(b.services),
        total,
        paidSum,
        remaining: Math.max(0, total - paidSum),
      };
    });
    const debtTotal = debts.reduce((s, d) => s + Number(d.amount), 0);
    const billsTotal = unpaidBillings.reduce((s, b) => s + b.remaining, 0);
    const totalDue = debtTotal + billsTotal;
    return serialize({
      roomId,
      roomNumber: room.roomNumber,
      property: room.property,
      hasActiveContract: true,
      tenant: c.tenant,
      contractId: c.id,
      debts: debts.map((d) => ({
        id: d.id,
        amount: Number(d.amount),
        reason: d.reason,
        status: d.status,
      })),
      unpaidBillings,
      totalDue,
      paymentClear: totalDue < 0.01,
    });
  }

  async collectRoomPayment(roomId: string, dto: RecordRoomCollectDto) {
    const previewBefore = (await this.collectPreviewForRoom(roomId)) as {
      hasActiveContract: boolean;
    };
    if (!previewBefore.hasActiveContract && dto.amountReceived > 0.001) {
      throw new BadRequestException(
        'Phòng không có hợp đồng đang hiệu lực — không thể thu tiền',
      );
    }
    if (dto.amountReceived < 0.001) {
      return previewBefore;
    }
    await this.prisma.$transaction(async (tx) => {
      const room = await tx.room.findUnique({
        where: { id: roomId },
        include: {
          contracts: {
            where: { status: ContractStatus.ACTIVE },
            take: 1,
            include: {
              billings: {
                where: { paymentStatus: PaymentStatus.UNPAID },
                orderBy: [{ year: 'asc' }, { month: 'asc' }],
                include: { payments: true },
              },
            },
          },
        },
      });
      const c = room?.contracts[0];
      if (!c) {
        throw new BadRequestException('Phòng không có hợp đồng đang hiệu lực');
      }
      let remaining = dto.amountReceived;
      const debtRows = await tx.debt.findMany({
        where: {
          tenantId: c.tenantId,
          roomId,
          status: { in: [DebtStatus.OUTSTANDING, DebtStatus.PARTIAL] },
        },
        orderBy: { createdAt: 'asc' },
      });
      for (const d of debtRows) {
        if (remaining <= 0) {
          break;
        }
        const amt = Number(d.amount);
        if (amt < 0.01) {
          continue;
        }
        const pay = Math.min(remaining, amt);
        const left = amt - pay;
        await tx.debt.update({
          where: { id: d.id },
          data: {
            amount: left,
            status: left < 0.01 ? DebtStatus.SETTLED : DebtStatus.PARTIAL,
          },
        });
        remaining -= pay;
      }
      const billStates = c.billings.map((b) => ({
        id: b.id,
        total: Number(b.total),
        paid: b.payments.reduce((s, p) => s + Number(p.amount), 0),
      }));
      for (const bs of billStates) {
        if (remaining <= 0) {
          break;
        }
        const need = bs.total - bs.paid;
        if (need < 0.01) {
          continue;
        }
        const pay = Math.min(remaining, need);
        await tx.payment.create({
          data: {
            billingId: bs.id,
            amount: pay,
            method: dto.method,
            notes: dto.notes,
          },
        });
        bs.paid += pay;
        remaining -= pay;
        await tx.billing.update({
          where: { id: bs.id },
          data: {
            paymentStatus:
              bs.paid >= bs.total - 0.01
                ? PaymentStatus.PAID
                : PaymentStatus.UNPAID,
          },
        });
      }
    });
    return this.collectPreviewForRoom(roomId);
  }
}
