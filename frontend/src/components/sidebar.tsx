"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clearSession, getUser } from "@/lib/api";
import { viRoleSlug } from "@/lib/ui-vi";

const links = [
  { href: "/dashboard", label: "Tổng quan" },
  { href: "/properties", label: "Tòa nhà" },
  { href: "/rooms", label: "Sơ đồ phòng" },
  { href: "/tenants", label: "Khách thuê" },
  { href: "/contracts", label: "Hợp đồng" },
  { href: "/billing", label: "Hóa đơn" },
  { href: "/maintenance", label: "Bảo trì" },
  { href: "/debts", label: "Công nợ" },
  { href: "/reminders", label: "Nhắc việc" },
  { href: "/settings", label: "Hiển thị công khai" },
];

const teamLinks: { href: string; label: string; perm: string }[] = [
  { href: "/team/users", label: "Nhân viên", perm: "MANAGE_USERS" },
  { href: "/team/roles", label: "Vai trò", perm: "MANAGE_ROLES" },
];

export function Sidebar({
  mobileOpen = false,
  onNavigate,
  onCloseMobile,
}: {
  /** Khi true: drawer hiện trên mobile */
  mobileOpen?: boolean;
  /** Gọi sau khi bấm link (đóng drawer mobile) */
  onNavigate?: () => void;
  /** Nút đóng trên mobile */
  onCloseMobile?: () => void;
} = {}) {
  const pathname = usePathname();
  const user = getUser<{
    name: string;
    role?: string;
    roleSlug?: string;
    roleName?: string;
    permissions?: string[];
  }>();
  const perms = user?.permissions ?? [];
  const roleLabel =
    user?.roleName ??
    (user?.roleSlug ? viRoleSlug(user.roleSlug) : user?.role ?? "");

  const linkClass = (active: boolean) =>
    `flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-medium transition touch-manipulation ${
      active
        ? "bg-indigo-50 text-indigo-700"
        : "text-slate-600 hover:bg-slate-50 active:bg-slate-100"
    }`;

  return (
    <aside
      id="dashboard-sidebar"
      className={`flex h-full min-h-[100dvh] w-[min(17.5rem,88vw)] shrink-0 flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 ease-out lg:static lg:z-auto lg:h-screen lg:w-60 lg:max-w-none lg:translate-x-0 lg:shadow-none ${
        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      } fixed left-0 top-0 z-50 lg:relative`}
    >
      <div className="border-b border-slate-100 px-4 py-4 sm:px-5 sm:py-6">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              CHDV
            </div>
            <div className="mt-1 text-lg font-semibold text-slate-900">
              Vận hành
            </div>
          </div>
          <button
            type="button"
            className="touch-manipulation rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Đóng menu"
            onClick={() => onCloseMobile?.()}
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        {user && (
          <p className="mt-2 text-xs text-slate-500">
            {user.name}
            {roleLabel ? ` · ${roleLabel}` : ""}
          </p>
        )}
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {links.map((l) => {
          const active =
            pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={linkClass(active)}
              onClick={() => onNavigate?.()}
            >
              {l.label}
            </Link>
          );
        })}
        {teamLinks.some((l) => perms.includes(l.perm)) ? (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Đội ngũ
            </p>
            {teamLinks.map((l) => {
              if (!perms.includes(l.perm)) return null;
              const active =
                pathname === l.href || pathname.startsWith(`${l.href}/`);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={linkClass(active)}
                  onClick={() => onNavigate?.()}
                >
                  {l.label}
                </Link>
              );
            })}
          </div>
        ) : null}
      </nav>
      <div className="border-t border-slate-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link
          href="/listings"
          className="mb-2 flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm text-slate-600 touch-manipulation hover:bg-slate-50 active:bg-slate-100"
          onClick={() => onNavigate?.()}
        >
          Trang cho thuê (khách)
        </Link>
        <button
          type="button"
          onClick={() => {
            clearSession();
            window.location.href = "/login";
          }}
          className="flex min-h-[44px] w-full items-center rounded-lg px-3 py-2 text-left text-sm text-red-600 touch-manipulation hover:bg-red-50 active:bg-red-100"
        >
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
