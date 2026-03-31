import { Permission } from '@prisma/client';

/** Toàn bộ quyền ứng dụng (dùng cho role owner & kiểm tra grant) */
export const ALL_APP_PERMISSIONS: Permission[] = [
  Permission.VIEW_ROOMS,
  Permission.EDIT_ROOMS,
  Permission.MANAGE_PAYMENTS,
  Permission.VIEW_FINANCE,
  Permission.MANAGE_USERS,
  Permission.MANAGE_ROLES,
];
