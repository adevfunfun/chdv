import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Permission } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

function slugify(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'role';
}

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const rows = await this.prisma.role.findMany({
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
      include: {
        permissions: true,
        _count: { select: { users: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      isSystem: r.isSystem,
      userCount: r._count.users,
      permissions: r.permissions.map((p) => p.permission),
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
  }

  async create(dto: CreateRoleDto) {
    const slug = (dto.slug?.trim() || slugify(dto.name)).toLowerCase();
    const exists = await this.prisma.role.findUnique({ where: { slug } });
    if (exists) {
      throw new ConflictException('Slug đã tồn tại');
    }
    try {
      const role = await this.prisma.role.create({
        data: {
          name: dto.name.trim(),
          slug,
          isSystem: false,
          permissions: {
            create: dto.permissions.map((permission) => ({ permission })),
          },
        },
        include: { permissions: true },
      });
      return {
        id: role.id,
        name: role.name,
        slug: role.slug,
        isSystem: role.isSystem,
        userCount: 0,
        permissions: role.permissions.map((p) => p.permission),
        createdAt: role.createdAt,
        updatedAt: role.updatedAt,
      };
    } catch (e: unknown) {
      if (
        e &&
        typeof e === 'object' &&
        'code' in e &&
        (e as { code: string }).code === 'P2002'
      ) {
        throw new ConflictException('Slug đã tồn tại');
      }
      throw e;
    }
  }

  async update(id: string, dto: UpdateRoleDto) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) {
      throw new NotFoundException();
    }
    if (role.slug === 'owner') {
      throw new BadRequestException('Không chỉnh sửa vai trò chủ sở hữu');
    }
    await this.prisma.$transaction(async (tx) => {
      if (dto.name !== undefined) {
        await tx.role.update({
          where: { id },
          data: { name: dto.name.trim() },
        });
      }
      if (dto.permissions !== undefined) {
        await tx.rolePermission.deleteMany({ where: { roleId: id } });
        if (dto.permissions.length) {
          await tx.rolePermission.createMany({
            data: dto.permissions.map((permission) => ({ roleId: id, permission })),
          });
        }
      }
    });
    return this.list().then((all) => all.find((r) => r.id === id)!);
  }

  async remove(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });
    if (!role) {
      throw new NotFoundException();
    }
    if (role.isSystem) {
      throw new BadRequestException('Không xóa vai trò hệ thống');
    }
    if (role._count.users > 0) {
      throw new BadRequestException(
        'Còn nhân viên đang dùng vai trò này — hãy đổi vai trò trước',
      );
    }
    await this.prisma.role.delete({ where: { id } });
    return { ok: true };
  }
}
