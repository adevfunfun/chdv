import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ALL_APP_PERMISSIONS } from '../common/constants/permissions';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') || 'dev-secret',
    });
  }

  async validate(payload: { sub: string }) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        role: { include: { permissions: true } },
      },
    });
    if (!user?.isActive) {
      throw new UnauthorizedException();
    }
    const slug = user.role.slug;
    const permissions =
      slug === 'owner'
        ? [...ALL_APP_PERMISSIONS]
        : user.role.permissions.map((p) => p.permission);
    return {
      sub: user.id,
      email: user.email,
      name: user.name,
      roleId: user.roleId,
      roleSlug: slug,
      permissions,
    };
  }
}
