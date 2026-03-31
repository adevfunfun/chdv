import { Permission } from '@prisma/client';

export interface JwtUser {
  sub: string;
  email: string;
  name: string;
  roleId: string;
  /** owner | admin | sales | ... */
  roleSlug: string;
  permissions: Permission[];
}
