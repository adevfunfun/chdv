import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ContractStatus,
  DebtStatus,
  MeterType,
  PaymentStatus,
  Prisma,
} from '@prisma/client';
import { tenantOccupantTotal } from '../common/occupants';
import { serialize } from '../common/serialize';
import { getVietnamYMD } from '../common/vn-date';
import { PrismaService } from '../prisma/prisma.service';
import { RentCycleService } from '../rent-cycle/rent-cycle.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

@Injectable()
export class PropertiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rentCycle: RentCycleService,
  ) {}

  private mapPropertyListRow(row: {
    rooms: {
      id: string;
      status: string;
      roomNumber: string;
      images: { url: string }[];
    }[];
    _count: { rooms: number };
    id: string;
    name: string;
    address: string;
    ward: string | null;
    lat: number | null;
    lng: number | null;
    numberOfFloors: number;
    description: string | null;
    coverImageUrl: string | null;
    galleryImageUrls: string[];
    videoUrls: string[];
    createdAt: Date;
    updatedAt: Date;
  }) {
    const { rooms, _count, ...rest } = row;
    const vacantRooms = rooms.filter((r) => r.status === 'AVAILABLE').length;
    const fromRoom = rooms.map((r) => r.images[0]?.url).find(Boolean) ?? null;
    const coverImageUrl = rest.coverImageUrl ?? fromRoom;
    return {
      ...rest,
      _count,
      vacantRooms,
      coverImageUrl,
      coverImageStored: rest.coverImageUrl ?? null,
      rooms: rooms.map((r) => ({ id: r.id, roomNumber: r.roomNumber })),
    };
  }

  /** Theo logic collect-preview: căn có HĐ active, đã thu đủ vs còn phải thu (nợ + hóa đơn UNPAID còn dư). */
  private async computePropertyRentStats(propertyIds: string[]) {
    type Stats = { roomsRentClear: number; roomsRentDue: number };
    const map = new Map<string, Stats>();
    for (const id of propertyIds) {
      map.set(id, { roomsRentClear: 0, roomsRentDue: 0 });
    }
    if (propertyIds.length === 0) {
      return map;
    }

    const roomsWithActive = await this.prisma.room.findMany({
      where: {
        propertyId: { in: propertyIds },
        contracts: { some: { status: ContractStatus.ACTIVE } },
      },
      select: {
        id: true,
        propertyId: true,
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
      return map;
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
      const entry = map.get(room.propertyId);
      if (!entry) continue;
      if (totalDue < 0.01) {
        entry.roomsRentClear += 1;
      } else {
        entry.roomsRentDue += 1;
      }
    }

    return map;
  }

  /** Tổng số người đang ở (khách HĐ active + người ở cùng) theo từng tòa */
  private async computePropertyOccupantTotals(propertyIds: string[]) {
    const map = new Map<string, number>();
    for (const id of propertyIds) {
      map.set(id, 0);
    }
    if (propertyIds.length === 0) {
      return map;
    }

    const rows = await this.prisma.room.findMany({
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
            tenant: { select: { additionalOccupants: true } },
          },
        },
      },
    });

    for (const r of rows) {
      const c = r.contracts[0];
      if (!c?.tenant) {
        continue;
      }
      const n = tenantOccupantTotal(c.tenant);
      map.set(r.propertyId, (map.get(r.propertyId) ?? 0) + n);
    }

    return map;
  }

  async findAll() {
    const rows = await this.prisma.property.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { rooms: true } },
        rooms: {
          orderBy: { roomNumber: 'asc' },
          select: {
            id: true,
            status: true,
            roomNumber: true,
            images: {
              orderBy: { sortOrder: 'asc' },
              take: 1,
              select: { url: true },
            },
          },
        },
      },
    });
    const ids = rows.map((r) => r.id);
    const now = new Date();
    const vn = getVietnamYMD(now);
    const [stats, occ, missingBilling] = await Promise.all([
      this.computePropertyRentStats(ids),
      this.computePropertyOccupantTotals(ids),
      this.rentCycle.mapPropertyHasOccupiedMissingBilling(ids, vn.y, vn.m),
    ]);
    const cycleScalars = rows.map((r) => ({
      id: r.id,
      name: r.name,
      rentCollectionDay: r.rentCollectionDay,
      mainMeterReadingAt: r.mainMeterReadingAt,
      mainElectricityReading: r.mainElectricityReading,
      mainWaterReading: r.mainWaterReading,
    }));
    await this.rentCycle.syncMainMeterRemindersForProperties(cycleScalars, now);
    const cycleById = new Map(cycleScalars.map((c) => [c.id, c]));
    return rows.map((r) => {
      const base = this.mapPropertyListRow(r);
      const s = stats.get(r.id) ?? { roomsRentClear: 0, roomsRentDue: 0 };
      const buildingOccupantCount = occ.get(r.id) ?? 0;
      const cycleRow = cycleById.get(r.id)!;
      const rentCycle = this.rentCycle.computeUiFlags(
        cycleRow,
        now,
        missingBilling.get(r.id) ?? false,
      );
      return serialize({ ...base, ...s, buildingOccupantCount, rentCycle });
    });
  }

  private async computeMeterSummary(propertyId: string) {
    const roomIds = (
      await this.prisma.room.findMany({
        where: { propertyId },
        select: { id: true },
      })
    ).map((r) => r.id);
    let sumRoomsElectricity = 0;
    let sumRoomsWater = 0;
    for (const rid of roomIds) {
      const e = await this.prisma.meterReading.findFirst({
        where: { roomId: rid, type: MeterType.ELECTRICITY },
        orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
      });
      if (e) {
        sumRoomsElectricity += Number(e.newReading);
      }
      const w = await this.prisma.meterReading.findFirst({
        where: { roomId: rid, type: MeterType.WATER },
        orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
      });
      if (w) {
        sumRoomsWater += Number(w.newReading);
      }
    }
    return { sumRoomsElectricity, sumRoomsWater };
  }

  async findOne(id: string) {
    const p = await this.prisma.property.findUnique({
      where: { id },
      include: {
        _count: { select: { rooms: true } },
        rooms: {
          orderBy: { roomNumber: 'asc' },
          select: {
            id: true,
            status: true,
            roomNumber: true,
            images: {
              orderBy: { sortOrder: 'asc' },
              take: 1,
              select: { url: true },
            },
          },
        },
      },
    });
    if (!p) throw new NotFoundException();
    const row = this.mapPropertyListRow(p);
    const [meterSummary, rentStats, occMap] = await Promise.all([
      this.computeMeterSummary(id),
      this.computePropertyRentStats([id]),
      this.computePropertyOccupantTotals([id]),
    ]);
    const s = rentStats.get(id) ?? { roomsRentClear: 0, roomsRentDue: 0 };
    const buildingOccupantCount = occMap.get(id) ?? 0;
    return serialize({
      ...row,
      ...s,
      buildingOccupantCount,
      meterSummary,
    });
  }

  create(dto: CreatePropertyDto) {
    return this.prisma.property.create({ data: dto });
  }

  async update(id: string, dto: UpdatePropertyDto) {
    await this.findOne(id);
    const { mainMeterReadingAt: mra, ...rest } = dto;
    const data: Prisma.PropertyUpdateInput = { ...rest };
    if (mra !== undefined) {
      data.mainMeterReadingAt = mra ? new Date(mra) : null;
    }
    await this.prisma.property.update({ where: { id }, data });
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.property.delete({ where: { id } });
    return { ok: true };
  }
}
