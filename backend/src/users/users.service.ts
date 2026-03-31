import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Permission } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { ALL_APP_PERMISSIONS } from '../common/constants/permissions';
import { JwtUser } from '../common/interfaces/jwt-user.interface';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private actorPermissions(actor: JwtUser): Permission[] {
    return actor.roleSlug === 'owner'
      ? [...ALL_APP_PERMISSIONS]
      : actor.permissions;
  }

  private ensureCanGrant(actor: JwtUser, granted: Permission[]) {
    const allowed = this.actorPermissions(actor);
    const illegal = granted.filter((p) => !allowed.includes(p));
    if (illegal.length) {
      throw new ForbiddenException('Không gán được quyền bạn không có');
    }
  }

  private async permissionsForRoleId(roleId: string): Promise<Permission[]> {
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
      include: { permissions: true },
    });
    if (!role) {
      throw new NotFoundException('Không tìm thấy vai trò');
    }
    if (role.slug === 'owner') {
      return [...ALL_APP_PERMISSIONS];
    }
    return role.permissions.map((p) => p.permission);
  }

  async list(actor: JwtUser) {
    const select = {
      id: true,
      email: true,
      name: true,
      isActive: true,
      createdAt: true,
      createdById: true,
      role: { select: { id: true, name: true, slug: true } },
    } as const;

    if (actor.roleSlug === 'owner') {
      return this.prisma.user.findMany({
        orderBy: { createdAt: 'asc' },
        select,
      });
    }
    if (actor.roleSlug === 'admin') {
      return this.prisma.user.findMany({
        where: {
          OR: [{ id: actor.sub }, { createdById: actor.sub }],
        },
        orderBy: { createdAt: 'asc' },
        select,
      });
    }
    throw new ForbiddenException();
  }

  async create(actor: JwtUser, dto: CreateUserDto) {
    const targetRole = await this.prisma.role.findUnique({
      where: { id: dto.roleId },
    });
    if (!targetRole) {
      throw new NotFoundException('Không tìm thấy vai trò');
    }
    if (targetRole.slug === 'owner') {
      throw new BadRequestException('Không tạo tài khoản chủ sở hữu qua API');
    }
    if (targetRole.slug === 'admin' && actor.roleSlug !== 'owner') {
      throw new ForbiddenException('Chỉ chủ sở hữu được tạo quản trị viên');
    }

    const targetPerms = await this.permissionsForRoleId(dto.roleId);
    this.ensureCanGrant(actor, targetPerms);

    if (actor.roleSlug === 'admin') {
      // admin chỉ tạo nhánh của mình (sales / custom)
    } else if (actor.roleSlug !== 'owner') {
      throw new ForbiddenException();
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        name: dto.name,
        roleId: dto.roleId,
        createdById: actor.sub,
      },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        role: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async patch(actor: JwtUser, userId: string, dto: UpdateUserDto) {
    const target = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    if (!target) {
      throw new NotFoundException();
    }
    if (target.role.slug === 'owner' && actor.roleSlug !== 'owner') {
      throw new ForbiddenException();
    }
    if (actor.roleSlug === 'admin') {
      if (target.id !== actor.sub && target.createdById !== actor.sub) {
        throw new ForbiddenException();
      }
      if (target.role.slug === 'admin') {
        throw new ForbiddenException();
      }
    } else if (actor.roleSlug !== 'owner') {
      throw new ForbiddenException();
    }

    if (dto.roleId !== undefined) {
      const newRole = await this.prisma.role.findUnique({
        where: { id: dto.roleId },
      });
      if (!newRole) {
        throw new NotFoundException('Không tìm thấy vai trò');
      }
      if (newRole.slug === 'owner') {
        throw new BadRequestException('Không gán vai trò chủ sở hữu');
      }
      if (newRole.slug === 'admin' && actor.roleSlug !== 'owner') {
        throw new ForbiddenException('Chỉ chủ sở hữu gán vai trò quản trị');
      }
      const newPerms = await this.permissionsForRoleId(dto.roleId);
      this.ensureCanGrant(actor, newPerms);
    }

    if (dto.isActive === false && target.role.slug === 'owner') {
      throw new BadRequestException('Không vô hiệu hóa chủ sở hữu');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.roleId !== undefined ? { roleId: dto.roleId } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        role: { select: { id: true, name: true, slug: true } },
      },
    });
  }
}
