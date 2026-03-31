import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async roomsCsv(): Promise<string> {
    const rows = await this.prisma.room.findMany({
      orderBy: [{ propertyId: 'asc' }, { floor: 'asc' }, { roomNumber: 'asc' }],
      include: { property: true },
    });
    const header = [
      'property',
      'room',
      'floor',
      'status',
      'price',
      'area',
      'public',
    ].join(',');
    const lines = rows.map((r) =>
      [
        `"${r.property.name.replace(/"/g, '""')}"`,
        r.roomNumber,
        r.floor,
        r.status,
        r.price.toString(),
        r.area.toString(),
        r.isPublic ? 'yes' : 'no',
      ].join(','),
    );
    return [header, ...lines].join('\n');
  }

  async billingsCsv() {
    const rows = await this.prisma.billing.findMany({
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: {
        contract: { include: { tenant: true } },
        room: { include: { property: true } },
      },
    });
    const header = [
      'year',
      'month',
      'property',
      'room',
      'tenant',
      'total',
      'status',
    ].join(',');
    const lines = rows.map((b) =>
      [
        b.year,
        b.month,
        `"${b.room.property.name.replace(/"/g, '""')}"`,
        b.room.roomNumber,
        `"${b.contract.tenant.name.replace(/"/g, '""')}"`,
        b.total.toString(),
        b.paymentStatus,
      ].join(','),
    );
    return [header, ...lines].join('\n');
  }
}
