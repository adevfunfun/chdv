import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ContractStatus, PaymentStatus } from '@prisma/client';
import { getVietnamYMD } from '../common/vn-date';
import {
  isInMainMeterReminderWindowVN,
  isPastOrOnRentCollectionDayVN,
  propertyNeedsMainMeterThisVNMonth,
} from '../common/rent-cycle-vn';
import { PrismaService } from '../prisma/prisma.service';

const METER_MAIN_TYPE = 'METER_MAIN_BUILDING';

export type PropertyRentCycleScalars = {
  id: string;
  name: string;
  rentCollectionDay: number | null;
  mainMeterReadingAt: Date | null;
  mainElectricityReading: unknown;
  mainWaterReading: unknown;
};

export type PropertyRentCycleUi = {
  needsMainMeter: boolean;
  inMeterReminderWindow: boolean;
  showGenerateMonthlyBilling: boolean;
  billingYear: number;
  billingMonth: number;
};

@Injectable()
export class RentCycleService {
  constructor(private readonly prisma: PrismaService) {}

  /** Phòng có HĐ active nhưng chưa có hóa đơn (year/month) — theo từng tòa. */
  async mapPropertyHasOccupiedMissingBilling(
    propertyIds: string[],
    year: number,
    month: number,
  ): Promise<Map<string, boolean>> {
    const map = new Map<string, boolean>();
    for (const id of propertyIds) {
      map.set(id, false);
    }
    if (propertyIds.length === 0) {
      return map;
    }
    const rooms = await this.prisma.room.findMany({
      where: {
        propertyId: { in: propertyIds },
        contracts: { some: { status: ContractStatus.ACTIVE } },
      },
      select: {
        propertyId: true,
        contracts: {
          where: { status: ContractStatus.ACTIVE },
          take: 1,
          select: {
            billings: {
              where: { year, month },
              take: 1,
              select: { id: true },
            },
          },
        },
      },
    });
    for (const r of rooms) {
      const c = r.contracts[0];
      if (!c) continue;
      if (c.billings.length === 0) {
        map.set(r.propertyId, true);
      }
    }
    return map;
  }

  computeUiFlags(
    p: PropertyRentCycleScalars,
    now: Date,
    hasOccupiedMissingBilling: boolean,
  ): PropertyRentCycleUi {
    const vn = getVietnamYMD(now);
    const inWin = isInMainMeterReminderWindowVN(now, p.rentCollectionDay);
    const needsMeter = propertyNeedsMainMeterThisVNMonth(p, vn.y, vn.m);
    const pastRent = isPastOrOnRentCollectionDayVN(now, p.rentCollectionDay);
    const showGenerateMonthlyBilling = Boolean(
      p.rentCollectionDay != null &&
        p.rentCollectionDay >= 1 &&
        p.rentCollectionDay <= 28 &&
        hasOccupiedMissingBilling &&
        (inWin || pastRent),
    );
    return {
      needsMainMeter: needsMeter,
      inMeterReminderWindow: inWin,
      showGenerateMonthlyBilling,
      billingYear: vn.y,
      billingMonth: vn.m,
    };
  }

  /**
   * Khi load danh sách tòa: trong cửa sổ nhắc & chưa ghi công tơ tổng tháng VN → tạo nhắc việc (dedupe theo tòa + kỳ).
   */
  async syncMainMeterRemindersForProperties(
    props: PropertyRentCycleScalars[],
    now = new Date(),
  ): Promise<void> {
    const vn = getVietnamYMD(now);
    const cycleKeySuffix = `${vn.y}-${String(vn.m).padStart(2, '0')}`;

    for (const p of props) {
      if (!isInMainMeterReminderWindowVN(now, p.rentCollectionDay)) {
        continue;
      }
      if (!propertyNeedsMainMeterThisVNMonth(p, vn.y, vn.m)) {
        continue;
      }
      const entityRef = `${p.id}:${cycleKeySuffix}`;
      const dup = await this.prisma.reminder.findFirst({
        where: { type: METER_MAIN_TYPE, entityRef },
      });
      if (dup) {
        continue;
      }
      await this.prisma.reminder.create({
        data: {
          type: METER_MAIN_TYPE,
          message: `Ghi chỉ số công tơ tổng tòa «${p.name}» (điện + nước) — kỳ thu tháng ${vn.m}/${vn.y}.`,
          dueDate: now,
          entityRef,
          assigneeName: 'Ban quản lý',
        },
      });
    }
  }

  /**
   * Tạo hóa đơn kỳ (tiền phòng, điện/nước/dịch vụ = 0) cho mọi phòng đang có HĐ active chưa có hóa đơn tháng đó.
   */
  async generateMonthlyBillingsForProperty(
    propertyId: string,
    year?: number,
    month?: number,
  ): Promise<{ created: number; skipped: number; year: number; month: number }> {
    const p = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true },
    });
    if (!p) {
      throw new NotFoundException('Property not found');
    }
    const now = new Date();
    const vn = getVietnamYMD(now);
    let y = year ?? vn.y;
    let m = month ?? vn.m;
    if (year != null) {
      if (!Number.isFinite(year) || year < 2000 || year > 2100) {
        throw new BadRequestException('year không hợp lệ');
      }
      y = Math.floor(year);
    }
    if (month != null) {
      if (!Number.isFinite(month) || month < 1 || month > 12) {
        throw new BadRequestException('month không hợp lệ');
      }
      m = Math.floor(month);
    }
    const rooms = await this.prisma.room.findMany({
      where: {
        propertyId,
        contracts: { some: { status: ContractStatus.ACTIVE } },
      },
      include: {
        contracts: {
          where: { status: ContractStatus.ACTIVE },
          take: 1,
        },
      },
    });
    let created = 0;
    let skipped = 0;
    for (const room of rooms) {
      const c = room.contracts[0];
      if (!c) {
        skipped += 1;
        continue;
      }
      const exists = await this.prisma.billing.findFirst({
        where: { contractId: c.id, year: y, month: m },
      });
      if (exists) {
        skipped += 1;
        continue;
      }
      const rent = Number(room.price);
      const electricity = 0;
      const water = 0;
      const services = 0;
      const total = rent + electricity + water + services;
      try {
        await this.prisma.billing.create({
          data: {
            contractId: c.id,
            roomId: room.id,
            year: y,
            month: m,
            rent,
            electricity,
            water,
            services,
            total,
            paymentStatus: PaymentStatus.UNPAID,
          },
        });
        created += 1;
      } catch {
        skipped += 1;
      }
    }
    return { created, skipped, year: y, month: m };
  }

  /** Sau khi ghi chỉ số phòng: bù hóa đơn kỳ hiện tại (VN) cho cả tòa. */
  async ensureMonthlyBillingsAfterRoomMeterReading(
    propertyId: string,
  ): Promise<void> {
    const vn = getVietnamYMD(new Date());
    await this.generateMonthlyBillingsForProperty(
      propertyId,
      vn.y,
      vn.m,
    );
  }
}
