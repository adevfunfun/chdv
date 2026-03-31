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
  RoomStatus,
} from '@prisma/client';
import {
  parseAdditionalOccupantNames,
  tenantOccupantTotal,
} from '../common/occupants';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';

const MS_PER_DAY = 86400000;

export type GridVariant =
  | 'occupied'
  | 'available'
  | 'expiring'
  | 'maintenance'
  | 'reserved';

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  private gridVariant(
    room: {
      status: RoomStatus;
      contracts: { endDate: Date; status: ContractStatus }[];
    },
    now: Date,
    horizon: Date,
  ): GridVariant {
    if (room.status === RoomStatus.MAINTENANCE) {
      return 'maintenance';
    }
    /** Giữ chỗ phải lên màu tím dù vẫn còn HĐ (tránh nhầm với đang thuê) */
    if (room.status === RoomStatus.RESERVED) {
      return 'reserved';
    }
    const active = room.contracts.find((c) => c.status === ContractStatus.ACTIVE);
    if (active) {
      if (active.endDate <= horizon && active.endDate >= now) {
        return 'expiring';
      }
      return 'occupied';
    }
    if (room.status === RoomStatus.OCCUPIED) {
      return 'occupied';
    }
    return 'available';
  }

  async findAll(filters: {
    propertyId?: string;
    status?: RoomStatus;
    paymentStatus?: PaymentStatus;
  }) {
    const where: Prisma.RoomWhereInput = {};
    if (filters.propertyId) {
      where.propertyId = filters.propertyId;
    }
    if (filters.status) {
      where.status = filters.status;
    }
    if (filters.paymentStatus) {
      where.contracts = {
        some: {
          status: ContractStatus.ACTIVE,
          billings: { some: { paymentStatus: filters.paymentStatus } },
        },
      };
    }
    const rooms = await this.prisma.room.findMany({
      where,
      orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
      include: {
        property: { select: { id: true, name: true } },
        images: { orderBy: { sortOrder: 'asc' }, select: { url: true, sortOrder: true } },
        contracts: {
          where: { status: ContractStatus.ACTIVE },
          take: 1,
          include: { tenant: true },
        },
      },
    });
    return rooms.map((room) => {
      const active = room.contracts[0];
      const occupantCount = active?.tenant
        ? tenantOccupantTotal(active.tenant)
        : 0;
      return serialize({ ...room, occupantCount });
    });
  }

  async grid(propertyId: string) {
    await this.ensureProperty(propertyId);
    const now = new Date();
    const horizon = new Date(now.getTime() + 30 * MS_PER_DAY);
    const rooms = await this.prisma.room.findMany({
      where: { propertyId },
      orderBy: [{ floor: 'desc' }, { roomNumber: 'asc' }],
      include: {
        contracts: {
          where: { status: ContractStatus.ACTIVE },
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                phone: true,
                additionalOccupants: true,
              },
            },
            billings: {
              where: { paymentStatus: PaymentStatus.UNPAID },
              orderBy: [{ year: 'asc' }, { month: 'asc' }],
              include: { payments: true },
            },
          },
        },
        meterReadings: { orderBy: { readingDate: 'desc' }, take: 2 },
      },
    });
    const roomIds = rooms.map((r) => r.id);
    const allDebts =
      roomIds.length === 0
        ? []
        : await this.prisma.debt.findMany({
            where: {
              roomId: { in: roomIds },
              status: { in: [DebtStatus.OUTSTANDING, DebtStatus.PARTIAL] },
            },
          });
    const debtsByRoom = new Map<string, typeof allDebts>();
    for (const d of allDebts) {
      if (!d.roomId) {
        continue;
      }
      const list = debtsByRoom.get(d.roomId) ?? [];
      list.push(d);
      debtsByRoom.set(d.roomId, list);
    }
    const floors = new Map<number, typeof rooms>();
    for (const r of rooms) {
      const list = floors.get(r.floor) ?? [];
      list.push(r);
      floors.set(r.floor, list);
    }
    const floorKeys = [...floors.keys()].sort((a, b) => b - a);
    return serialize({
      propertyId,
      floors: floorKeys.map((floor) => ({
        floor,
        rooms: (floors.get(floor) ?? []).map((room) => {
          const active = room.contracts[0];
          let totalDue = 0;
          let paymentClear = true;
          const hasActiveContract = Boolean(active);
          const occupantCount = active?.tenant
            ? tenantOccupantTotal(active.tenant)
            : 0;
          if (active) {
            const debts = (debtsByRoom.get(room.id) ?? []).filter(
              (d) => d.tenantId === active.tenantId,
            );
            const debtTotal = debts.reduce((s, d) => s + Number(d.amount), 0);
            const billsTotal = active.billings.reduce((s, b) => {
              const paid = b.payments.reduce(
                (x, p) => x + Number(p.amount),
                0,
              );
              return s + Math.max(0, Number(b.total) - paid);
            }, 0);
            totalDue = debtTotal + billsTotal;
            paymentClear = totalDue < 0.01;
          }
          return {
            id: room.id,
            roomNumber: room.roomNumber,
            floor: room.floor,
            price: room.price,
            area: room.area,
            status: room.status,
            isPublic: room.isPublic,
            amenities: room.amenities,
            gridVariant: this.gridVariant(room, now, horizon),
            activeContract: active ?? null,
            recentMeters: room.meterReadings,
            hasActiveContract,
            occupantCount,
            totalDue,
            paymentClear,
          };
        }),
      })),
    });
  }

  async detail(id: string) {
    const room = await this.prisma.room.findUnique({
      where: { id },
      include: {
        property: true,
        images: { orderBy: { sortOrder: 'asc' } },
        contracts: {
          orderBy: { startDate: 'desc' },
          include: {
            tenant: true,
            billings: {
              orderBy: [{ year: 'desc' }, { month: 'desc' }],
              include: { payments: true },
            },
            depositTxs: { orderBy: { createdAt: 'desc' } },
          },
        },
        meterReadings: { orderBy: { readingDate: 'desc' }, take: 12 },
        maintenanceTickets: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!room) {
      throw new NotFoundException();
    }

    const serialized = serialize(room);

    const activeContract = room.contracts.find(
      (c) => c.status === ContractStatus.ACTIVE,
    );
    /** Đồng bộ với grid + collect-preview: nợ đúng khách HĐ active + phần còn lại hóa đơn UNPAID */
    let hasRentArrears = false;
    if (activeContract) {
      const debts = await this.prisma.debt.findMany({
        where: {
          roomId: id,
          tenantId: activeContract.tenantId,
          status: { in: [DebtStatus.OUTSTANDING, DebtStatus.PARTIAL] },
        },
        select: { amount: true },
      });
      const debtTotal = debts.reduce((s, d) => s + Number(d.amount), 0);
      const unpaidBillings = activeContract.billings.filter(
        (b) => b.paymentStatus === PaymentStatus.UNPAID,
      );
      const billsTotal = unpaidBillings.reduce((s, b) => {
        const paid = b.payments.reduce((x, p) => x + Number(p.amount), 0);
        return s + Math.max(0, Number(b.total) - paid);
      }, 0);
      const totalDue = debtTotal + billsTotal;
      hasRentArrears = totalDue >= 0.01;
    }

    const occupantCount = activeContract?.tenant
      ? tenantOccupantTotal(activeContract.tenant)
      : 0;
    const additionalOccupantNames = activeContract?.tenant
      ? parseAdditionalOccupantNames(
          activeContract.tenant.additionalOccupants,
        )
      : [];

    return {
      ...serialized,
      hasRentArrears,
      occupantCount,
      additionalOccupantNames,
    };
  }

  async create(dto: CreateRoomDto) {
    await this.ensureProperty(dto.propertyId);
    const hasImages = dto.imageUrls && dto.imageUrls.length > 0;
    return serialize(
      await this.prisma.room.create({
        data: {
          propertyId: dto.propertyId,
          roomNumber: dto.roomNumber,
          floor: dto.floor,
          price: dto.price,
          area: dto.area,
          status: dto.status ?? RoomStatus.AVAILABLE,
          isPublic: dto.isPublic ?? false,
          amenities: dto.amenities ?? [],
          videoUrls: dto.videoUrls ?? [],
          ...(hasImages
            ? {
                images: {
                  create: dto.imageUrls!.map((url, i) => ({
                    url,
                    sortOrder: i,
                  })),
                },
              }
            : {}),
        },
        include: { images: true, property: true },
      }),
    );
  }

  /** Có HĐ active thì không được đặt Trống / Giữ chỗ (tránh lệch với khách đang thuê). */
  private async assertRoomStatusCompatibleWithActiveContract(
    roomId: string,
    nextStatus: RoomStatus,
  ): Promise<void> {
    if (
      nextStatus !== RoomStatus.AVAILABLE &&
      nextStatus !== RoomStatus.RESERVED
    ) {
      return;
    }
    const active = await this.prisma.contract.findFirst({
      where: { roomId, status: ContractStatus.ACTIVE },
    });
    if (active) {
      throw new BadRequestException(
        'Phòng đang có hợp đồng thuê hiệu lực; không thể đặt trạng thái Trống hoặc Giữ chỗ.',
      );
    }
  }

  async update(id: string, dto: UpdateRoomDto) {
    await this.findOneRaw(id);
    if (dto.status !== undefined) {
      await this.assertRoomStatusCompatibleWithActiveContract(id, dto.status);
    }
    const data: Prisma.RoomUpdateInput = {};
    if (dto.roomNumber !== undefined) {
      data.roomNumber = dto.roomNumber;
    }
    if (dto.floor !== undefined) {
      data.floor = dto.floor;
    }
    if (dto.price !== undefined) {
      data.price = dto.price;
    }
    if (dto.area !== undefined) {
      data.area = dto.area;
    }
    if (dto.status !== undefined) {
      data.status = dto.status;
    }
    if (dto.isPublic !== undefined) {
      data.isPublic = dto.isPublic;
    }
    if (dto.amenities !== undefined) {
      data.amenities = dto.amenities;
    }
    if (dto.videoUrls !== undefined) {
      data.videoUrls = dto.videoUrls;
    }
    if (dto.imageUrls !== undefined) {
      await this.prisma.roomImage.deleteMany({ where: { roomId: id } });
      data.images = {
        create: dto.imageUrls.map((url, i) => ({ url, sortOrder: i })),
      };
    }
    return serialize(
      await this.prisma.room.update({
        where: { id },
        data,
        include: { images: true, property: true },
      }),
    );
  }

  async setPublic(id: string, isPublic: boolean) {
    await this.findOneRaw(id);
    return serialize(
      await this.prisma.room.update({
        where: { id },
        data: { isPublic },
      }),
    );
  }

  async remove(id: string) {
    await this.findOneRaw(id);
    await this.prisma.room.delete({ where: { id } });
    return { ok: true };
  }

  private async findOneRaw(id: string) {
    const r = await this.prisma.room.findUnique({ where: { id } });
    if (!r) {
      throw new NotFoundException();
    }
    return r;
  }

  private async ensureProperty(id: string) {
    const p = await this.prisma.property.findUnique({ where: { id } });
    if (!p) {
      throw new NotFoundException('Property not found');
    }
  }
}
