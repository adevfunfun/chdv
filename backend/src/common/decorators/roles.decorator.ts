import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
/** So khớp `JwtUser.roleSlug` (ví dụ owner, admin) */
export const Roles = (...roleSlugs: string[]) =>
  SetMetadata(ROLES_KEY, roleSlugs);
