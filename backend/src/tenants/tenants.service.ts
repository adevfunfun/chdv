import { Injectable, NotFoundException } from '@nestjs/common';
import { normalizeAdditionalOccupantsInput } from '../common/occupants';
import { serialize } from '../common/serialize';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.tenant.findMany({
      orderBy: { name: 'asc' },
      include: {
        contracts: {
          where: { status: 'ACTIVE' },
          take: 1,
          include: { room: { include: { property: true } } },
        },
      },
    }).then(serialize);
  }

  async findOne(id: string) {
    const t = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        contracts: {
          orderBy: { startDate: 'desc' },
          include: { room: { include: { property: true } } },
        },
        debts: true,
      },
    });
    if (!t) {
      throw new NotFoundException();
    }
    return serialize(t);
  }

  create(dto: CreateTenantDto) {
    return this.prisma.tenant
      .create({
        data: {
          name: dto.name,
          phone: dto.phone,
          email: dto.email?.trim() || undefined,
          dateOfBirth: dto.dateOfBirth
            ? new Date(dto.dateOfBirth)
            : undefined,
          idNumber: dto.idNumber,
          vehicles: dto.vehicles as object | undefined,
          additionalOccupants:
            dto.additionalOccupants !== undefined
              ? normalizeAdditionalOccupantsInput(dto.additionalOccupants)
              : undefined,
        },
      })
      .then(serialize);
  }

  async update(id: string, dto: UpdateTenantDto) {
    await this.ensure(id);
    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) {
      data.name = dto.name;
    }
    if (dto.phone !== undefined) {
      data.phone = dto.phone;
    }
    if (dto.idNumber !== undefined) {
      data.idNumber =
        dto.idNumber != null && String(dto.idNumber).trim()
          ? String(dto.idNumber).trim()
          : null;
    }
    if (dto.email !== undefined) {
      data.email = dto.email?.trim() || null;
    }
    if (dto.dateOfBirth !== undefined) {
      data.dateOfBirth = dto.dateOfBirth
        ? new Date(dto.dateOfBirth)
        : null;
    }
    if (dto.vehicles !== undefined) {
      data.vehicles = dto.vehicles as object;
    }
    if (dto.additionalOccupants !== undefined) {
      data.additionalOccupants = normalizeAdditionalOccupantsInput(
        dto.additionalOccupants,
      );
    }
    return this.prisma.tenant
      .update({ where: { id }, data })
      .then(serialize);
  }

  async remove(id: string) {
    await this.ensure(id);
    await this.prisma.tenant.delete({ where: { id } });
    return { ok: true };
  }

  history(id: string) {
    return this.prisma.tenantHistory.findMany({
      where: { tenantId: id },
      orderBy: { createdAt: 'desc' },
    }).then(serialize);
  }

  private async ensure(id: string) {
    const t = await this.prisma.tenant.findUnique({ where: { id } });
    if (!t) {
      throw new NotFoundException();
    }
  }
}
