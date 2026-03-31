import { Injectable } from '@nestjs/common';
import {
  ContractStatus,
  DebtStatus,
  MeterType,
  PaymentStatus,
  RoomStatus,
} from '@prisma/client';
import {
  getVietnamYMD,
  isDayBeforeMonthlyRentDayInVN,
  vnMonthUtcHalfOpenRange,
} from '../common/vn-date';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /** Cùng logic thu tiền phòng: nợ + hóa đơn UNPAID còn dư, theo từng phòng có HĐ active. */
  private async rentCollectionRoomCounts(): Promise<{ due: number; clear: number }> {
    const roomsWithActive = await this.prisma.room.findMany({
      where: {
        contracts: { some: { status: ContractStatus.ACTIVE } },
      },
      select: {
        id: true,
        contracts: {
          where: { status: ContractStatus.ACTIVE },
          take: 1,
          select: {
            tenantId: true,
            billings: {
              where: { paymentStatus: PaymentStatus.UNPAID },
              select: {
                total: true,
                payments: { select: { amount: true } },
              },
            },
          },
        },
      },
    });

    const roomIds = roomsWithActive.map((r) => r.id);
    if (roomIds.length === 0) {
      return { due: 0, clear: 0 };
    }

    const debts = await this.prisma.debt.findMany({
      where: {
        roomId: { in: roomIds },
        status: { in: [DebtStatus.OUTSTANDING, DebtStatus.PARTIAL] },
      },
      select: { roomId: true, tenantId: true, amount: true },
    });

    const debtsByRoom = new Map<string, typeof debts>();
    for (const d of debts) {
      if (!d.roomId) continue;
      const arr = debtsByRoom.get(d.roomId) ?? [];
      arr.push(d);
      debtsByRoom.set(d.roomId, arr);
    }

    let due = 0;
    let clear = 0;
    for (const room of roomsWithActive) {
      const c = room.contracts[0];
      if (!c) continue;
      const roomDebts = debtsByRoom.get(room.id) ?? [];
      const debtTotal = roomDebts
        .filter((d) => d.tenantId === c.tenantId)
        .reduce((s, d) => s + Number(d.amount), 0);
      const billsTotal = c.billings.reduce((s, b) => {
        const paidSum = b.payments.reduce((x, p) => x + Number(p.amount), 0);
        return s + Math.max(0, Number(b.total) - paidSum);
      }, 0);
      const totalDue = debtTotal + billsTotal;
      if (totalDue < 0.01) {
        clear += 1;
      } else {
        due += 1;
      }
    }
    return { due, clear };
  }

  async summary() {
    const [
      propertyCount,
      roomStats,
      activeContracts,
      unpaidBillings,
      monthlyPaid,
      rentRooms,
    ] = await Promise.all([
      this.prisma.property.count(),
      this.prisma.room.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      this.prisma.contract.count({
        where: { status: ContractStatus.ACTIVE },
      }),
      this.prisma.billing.findMany({
        where: { paymentStatus: PaymentStatus.UNPAID },
        include: {
          room: { include: { property: true } },
          contract: { include: { tenant: true } },
        },
      }),
      this.paidThisMonthTotal(),
      this.rentCollectionRoomCounts(),
    ]);

    const totalRooms = roomStats.reduce((s, r) => s + r._count.id, 0);
    const occupied =
      (roomStats.find((r) => r.status === RoomStatus.OCCUPIED)?._count.id ??
        0) +
      (roomStats.find((r) => r.status === RoomStatus.RESERVED)?._count.id ??
        0);
    const occupancyRate =
      totalRooms === 0 ? 0 : Math.round((occupied / totalRooms) * 1000) / 10;

    const [revenueLast6Months, unpaidByProperty] = await Promise.all([
      this.revenueLastNMonths(6),
      this.unpaidByPropertyTop(8),
    ]);

    const roomsNeedingCollection = rentRooms.due;
    const roomsRentPaidUp = rentRooms.clear;
    const activeContractRoomBilling = roomsNeedingCollection + roomsRentPaidUp;
    const collectionRatePercent =
      activeContractRoomBilling === 0
        ? null
        : Math.round(
            (roomsRentPaidUp / activeContractRoomBilling) * 1000,
          ) / 10;

    return serialize({
      totalProperties: propertyCount,
      totalRooms,
      occupancyRate,
      activeContracts,
      monthlyRevenue: monthlyPaid,
      unpaidBillings,
      roomByStatus: roomStats.map((r) => ({
        status: r.status,
        count: r._count.id,
      })),
      revenueLast6Months,
      unpaidByProperty,
      roomsNeedingCollection,
      activeContractRoomBilling,
      collectionRatePercent,
    });
  }

  private async revenueLastNMonths(n: number) {
    const now = new Date();
    const tasks = Array.from({ length: n }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      return this.prisma.billing
        .aggregate({
          where: {
            paymentStatus: PaymentStatus.PAID,
            year,
            month,
          },
          _sum: { total: true },
        })
        .then((agg) => ({
          year,
          month,
          total: Number(agg._sum.total ?? 0),
        }));
    });
    return Promise.all(tasks);
  }

  private async unpaidByPropertyTop(limit: number) {
    const rows = await this.prisma.billing.findMany({
      where: { paymentStatus: PaymentStatus.UNPAID },
      select: {
        total: true,
        room: {
          select: {
            property: { select: { name: true } },
          },
        },
      },
    });
    const map = new Map<string, number>();
    for (const r of rows) {
      const name = r.room.property.name;
      map.set(name, (map.get(name) ?? 0) + Number(r.total));
    }
    return [...map.entries()]
      .map(([propertyName, total]) => ({ propertyName, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, limit);
  }

  private async paidThisMonthTotal() {
    const now = new Date();
    const agg = await this.prisma.billing.aggregate({
      where: {
        paymentStatus: PaymentStatus.PAID,
        year: now.getFullYear(),
        month: now.getMonth() + 1,
      },
      _sum: { total: true },
    });
    return Number(agg._sum.total ?? 0);
  }

  /**
   * Trước ngày thu tiền 1 ngày (VN): liệt kê phòng đang thuê (HĐ active) chưa có
   * chỉ số điện và/hoặc nước trong tháng hiện tại (VN).
   */
  async meterReadingAlerts() {
    const now = new Date();
    const vn = getVietnamYMD(now);
    const { start, endExclusive } = vnMonthUtcHalfOpenRange(vn.y, vn.m);

    const properties = await this.prisma.property.findMany({
      where: { rentCollectionDay: { not: null } },
      select: {
        id: true,
        name: true,
        rentCollectionDay: true,
      },
    });

    type MissingRow = {
      roomId: string;
      roomNumber: string;
      missingElectricity: boolean;
      missingWater: boolean;
    };
    const items: {
      propertyId: string;
      propertyName: string;
      rentCollectionDay: number;
      roomsMissingMeters: MissingRow[];
    }[] = [];

    for (const p of properties) {
      if (!isDayBeforeMonthlyRentDayInVN(now, p.rentCollectionDay)) {
        continue;
      }
      const rentDay = p.rentCollectionDay!;
      const rooms = await this.prisma.room.findMany({
        where: {
          propertyId: p.id,
          status: RoomStatus.OCCUPIED,
          contracts: { some: { status: ContractStatus.ACTIVE } },
        },
        select: { id: true, roomNumber: true },
      });
      if (rooms.length === 0) {
        continue;
      }

      const roomIds = rooms.map((r) => r.id);
      const readings = await this.prisma.meterReading.findMany({
        where: {
          roomId: { in: roomIds },
          readingDate: { gte: start, lt: endExclusive },
        },
        select: { roomId: true, type: true },
      });

      const roomsMissingMeters: MissingRow[] = [];
      for (const rm of rooms) {
        const hasE = readings.some(
          (r) => r.roomId === rm.id && r.type === MeterType.ELECTRICITY,
        );
        const hasW = readings.some(
          (r) => r.roomId === rm.id && r.type === MeterType.WATER,
        );
        if (!hasE || !hasW) {
          roomsMissingMeters.push({
            roomId: rm.id,
            roomNumber: rm.roomNumber,
            missingElectricity: !hasE,
            missingWater: !hasW,
          });
        }
      }

      items.push({
        propertyId: p.id,
        propertyName: p.name,
        rentCollectionDay: rentDay,
        roomsMissingMeters,
      });
    }

    return serialize({
      timezone: 'Asia/Ho_Chi_Minh',
      billingYear: vn.y,
      billingMonth: vn.m,
      items,
    });
  }
}
