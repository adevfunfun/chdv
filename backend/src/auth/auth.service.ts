import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { ALL_APP_PERMISSIONS } from '../common/constants/permissions';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: {
        role: { include: { permissions: true } },
      },
    });
    if (!user?.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const slug = user.role.slug;
    const permissions =
      slug === 'owner'
        ? [...ALL_APP_PERMISSIONS]
        : user.role.permissions.map((p) => p.permission);
    const token = await this.jwt.signAsync({ sub: user.id });
    return {
      access_token: token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roleId: user.roleId,
        roleSlug: slug,
        roleName: user.role.name,
        permissions,
      },
    };
  }
}
