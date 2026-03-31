import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MeterType } from '@prisma/client';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';
import { RentCycleService } from '../rent-cycle/rent-cycle.service';
import { CreateMeterReadingDto } from './dto/create-meter-reading.dto';
import { UpdateMeterReadingDto } from './dto/update-meter-reading.dto';

@Injectable()
export class MeterReadingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rentCycle: RentCycleService,
  ) {}

  async create(dto: CreateMeterReadingDto) {
    if (dto.newReading < dto.oldReading) {
      throw new BadRequestException('New reading must be >= old reading');
    }
    const usage = dto.newReading - dto.oldReading;
    const row = await this.prisma.meterReading.create({
      data: {
        roomId: dto.roomId,
        type: dto.type,
        oldReading: dto.oldReading,
        newReading: dto.newReading,
        usage,
        readingDate: dto.readingDate
          ? new Date(dto.readingDate)
          : new Date(),
        photoUrl: dto.photoUrl?.trim() || undefined,
      },
    });
    const room = await this.prisma.room.findUnique({
      where: { id: dto.roomId },
      select: { propertyId: true },
    });
    if (room) {
      await this.rentCycle.ensureMonthlyBillingsAfterRoomMeterReading(
        room.propertyId,
      );
    }
    return serialize(row);
  }

  async update(id: string, dto: UpdateMeterReadingDto) {
    const row = await this.prisma.meterReading.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException();
    }
    if (row.type !== MeterType.ELECTRICITY && row.type !== MeterType.WATER) {
      throw new BadRequestException(
        'Only electricity or water readings can be edited this way',
      );
    }
    const latest = await this.prisma.meterReading.findFirst({
      where: { roomId: row.roomId, type: row.type },
      orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
    });
    if (!latest || latest.id !== row.id) {
      throw new BadRequestException(
        'Only the latest reading of this type for this room can be edited',
      );
    }
    const oldNum = Number(row.oldReading);
    if (dto.newReading < oldNum) {
      throw new BadRequestException('New reading must be >= old reading');
    }
    const usage = dto.newReading - oldNum;
    const updated = await this.prisma.meterReading.update({
      where: { id },
      data: { newReading: dto.newReading, usage },
    });
    return serialize(updated);
  }

  byRoom(roomId: string) {
    return this.prisma.meterReading.findMany({
      where: { roomId },
      orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
    }).then(serialize);
  }

  async byProperty(propertyId: string) {
    const rooms = await this.prisma.room.findMany({
      where: { propertyId },
      select: { id: true, roomNumber: true },
    });
    const roomMap = Object.fromEntries(
      rooms.map((r) => [r.id, r.roomNumber]),
    );
    const ids = rooms.map((r) => r.id);
    if (ids.length === 0) {
      return [];
    }
    const rows = await this.prisma.meterReading.findMany({
      where: { roomId: { in: ids } },
      orderBy: [{ readingDate: 'desc' }, { id: 'desc' }],
    });
    return serialize(
      rows.map((r) => ({
        ...r,
        roomNumber: roomMap[r.roomId] ?? '',
      })),
    );
  }
}
