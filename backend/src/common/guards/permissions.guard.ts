import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission } from '@prisma/client';
import { ANY_PERMISSIONS_KEY } from '../decorators/require-any-permission.decorator';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { JwtUser } from '../interfaces/jwt-user.interface';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const anyPerms = this.reflector.getAllAndOverride<Permission[]>(
      ANY_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (anyPerms?.length) {
      const request = context.switchToHttp().getRequest();
      const user = request.user as JwtUser | undefined;
      if (!user) {
        throw new ForbiddenException();
      }
      if (user.roleSlug === 'owner') {
        return true;
      }
      const ok = anyPerms.some((p) => user.permissions.includes(p));
      if (!ok) {
        throw new ForbiddenException('Insufficient permissions');
      }
      return true;
    }

    const required = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) {
      return true;
    }
    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtUser | undefined;
    if (!user) {
      throw new ForbiddenException();
    }
    if (user.roleSlug === 'owner') {
      return true;
    }
    const missing = required.filter((p) => !user.permissions.includes(p));
    if (missing.length) {
      throw new ForbiddenException('Insufficient permissions');
    }
    return true;
  }
}
