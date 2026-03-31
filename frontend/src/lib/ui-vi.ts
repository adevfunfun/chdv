/** Nhãn tiếng Việt cho dữ liệu API / enum */

export function viRoomStatus(status: string): string {
  const m: Record<string, string> = {
    AVAILABLE: "Còn trống",
    OCCUPIED: "Đang thuê",
    RESERVED: "Giữ chỗ",
    MAINTENANCE: "Bảo trì",
  };
  return m[status] ?? status;
}

export function viContractStatus(status: string): string {
  const m: Record<string, string> = {
    ACTIVE: "Đang hiệu lực",
    EXPIRED: "Hết hạn",
    CLOSED: "Đã đóng",
  };
  return m[status] ?? status;
}

export function viPaymentStatus(status: string): string {
  const m: Record<string, string> = {
    PAID: "Đã thanh toán",
    UNPAID: "Chưa thanh toán",
  };
  return m[status] ?? status;
}

/** Slug vai trò từ API (owner, admin, sales, …) */
export function viRoleSlug(slug: string): string {
  const m: Record<string, string> = {
    owner: "Chủ sở hữu",
    admin: "Quản trị viên",
    sales: "Sales",
  };
  return m[slug] ?? slug;
}

/** Enum cũ / tương thích */
export function viRole(role: string): string {
  const m: Record<string, string> = {
    OWNER: "Chủ sở hữu",
    ADMIN: "Quản trị viên",
    STAFF: "Nhân viên",
  };
  return m[role] ?? viRoleSlug(role);
}

export const PERMISSION_OPTIONS: { value: string; label: string }[] = [
  { value: "VIEW_ROOMS", label: "Xem phòng, tòa nhà, khách, hợp đồng" },
  { value: "EDIT_ROOMS", label: "Sửa phòng, công khai, bảo trì, chỉ số" },
  { value: "MANAGE_PAYMENTS", label: "Ghi nhận thanh toán hóa đơn" },
  { value: "VIEW_FINANCE", label: "Xem báo cáo & công nợ" },
  { value: "MANAGE_USERS", label: "Quản lý nhân viên" },
  { value: "MANAGE_ROLES", label: "Quản lý vai trò & phân quyền" },
];

export function viPermission(code: string): string {
  return PERMISSION_OPTIONS.find((o) => o.value === code)?.label ?? code;
}

export function viMeterType(type: string): string {
  const m: Record<string, string> = {
    ELECTRICITY: "Điện",
    WATER: "Nước",
  };
  return m[type] ?? type;
}

export function viPaymentMethod(method: string): string {
  const m: Record<string, string> = {
    BANK_TRANSFER: "Chuyển khoản",
    CASH: "Tiền mặt",
  };
  return m[method] ?? method;
}

export function viDebtStatus(status: string): string {
  const m: Record<string, string> = {
    OUTSTANDING: "Còn nợ",
    PARTIAL: "Một phần",
    SETTLED: "Đã xử lý",
  };
  return m[status] ?? status;
}

export function viTicketStatus(status: string): string {
  const m: Record<string, string> = {
    OPEN: "Mở",
    IN_PROGRESS: "Đang xử lý",
    DONE: "Hoàn tất",
    CANCELLED: "Đã hủy",
  };
  return m[status] ?? status;
}

export function viTicketPriority(p: string): string {
  const m: Record<string, string> = {
    LOW: "Thấp",
    MEDIUM: "Trung bình",
    HIGH: "Cao",
  };
  return m[p] ?? p;
}

export function viDepositTxType(t: string): string {
  const m: Record<string, string> = {
    HOLD: "Giữ cọc",
    DEDUCT: "Khấu trừ",
    REFUND: "Hoàn cọc",
  };
  return m[t] ?? t;
}

export function viReminderType(type: string): string {
  const m: Record<string, string> = {
    CONTRACT_RENEWAL: "Gia hạn hợp đồng",
    PAYMENT: "Thanh toán",
    METER_READING: "Ghi chỉ số",
    METER_MAIN_BUILDING: "Ghi công tơ tổng tòa",
    INSPECTION: "Kiểm tra / PCCC",
  };
  return m[type] ?? type;
}
