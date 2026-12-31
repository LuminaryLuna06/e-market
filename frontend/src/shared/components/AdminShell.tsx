import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Boxes,
  DatabaseBackup,
  LogOut,
  Package,
  QrCode,
  ScanBarcode,
  ShoppingCart,
} from 'lucide-react';
import { useAuthStore } from '@/shared/stores/authStore';

interface AdminShellProps {
  children: ReactNode;
  alertCount?: number;
}

interface NavItem {
  to: string;
  label: string;
  icon: typeof Package;
  badge?: number;
}

/**
 * Light-only Japanese minimalist sidebar shell for /admin/* routes.
 * White sidebar, 1px hairline divider, 2px Harvest Jade left active bar.
 */
export function AdminShell({ children, alertCount = 3 }: AdminShellProps) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const adminNav: NavItem[] = [
    { to: '/admin/catalog', label: 'Danh mục', icon: Package },
    { to: '/admin/inventory/receipts', label: 'Nhập kho (4 mắt)', icon: Boxes, badge: alertCount },
    { to: '/admin/backup', label: 'Sao lưu & Khôi phục', icon: DatabaseBackup },
  ];

  const workspaceLinks: NavItem[] = [
    { to: '/pos', label: 'Quầy bán hàng POS', icon: ShoppingCart },
    { to: '/kiosk', label: 'Trạm Kiosk tra cứu', icon: ScanBarcode },
    { to: '/portal', label: 'Cổng thành viên', icon: QrCode },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <aside className="flex w-[244px] shrink-0 flex-col border-r border-border bg-surface">
        <div className="flex h-14 items-center justify-between border-b border-border px-5">
          <Link to="/admin/catalog" className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[2px] bg-primary"
            />
            <span className="font-display text-[17px] font-semibold tracking-tight text-ink">
              eMarket
            </span>
          </Link>
          <span className="rounded-badge border border-border px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary">
            Admin
          </span>
        </div>

        <nav className="flex-1 space-y-6 py-4" aria-label="Điều hướng quản trị">
          <div>
            <p className="mb-1.5 px-5 text-[11px] font-medium text-ink-muted">Quản trị hệ thống</p>
            <ul className="space-y-0.5">
              {adminNav.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center justify-between border-l-2 py-2.5 pl-[18px] pr-4 text-[14px] transition-colors ${
                          isActive
                            ? 'border-primary bg-canvas font-medium text-primary'
                            : 'border-transparent text-ink-secondary hover:bg-canvas hover:text-ink'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge && item.badge > 0 ? (
                        <span className="tabular-price inline-flex min-w-[20px] items-center justify-center rounded-badge border border-accent/35 bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium text-accent">
                          {item.badge}
                        </span>
                      ) : null}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="border-t border-border pt-4">
            <p className="mb-1.5 px-5 text-[11px] font-medium text-ink-muted">Khu vực vận hành</p>
            <ul className="space-y-0.5">
              {workspaceLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="flex items-center gap-2.5 border-l-2 border-transparent py-2 pl-[18px] pr-4 text-[14px] text-ink-secondary transition-colors hover:bg-canvas hover:text-ink"
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <div className="border-t border-border p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-ink">
                {user?.fullName ?? 'Chưa đăng nhập'}
              </p>
              <p className="truncate text-[12px] text-ink-muted">
                {user?.role ?? 'Chế độ xem mẫu'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title={user ? 'Đăng xuất' : 'Đăng nhập'}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control border border-border text-ink-secondary hover:border-border-strong hover:bg-canvas hover:text-ink"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-6">
          <span className="text-[13px] text-ink-secondary">
            Hệ thống Quản lý Siêu thị · Chi nhánh Cầu Giấy
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-surface px-2.5 text-[12px] font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
              title="Cảnh báo tồn kho (Socket.IO sẵn sàng)"
            >
              <Bell className="h-3.5 w-3.5 text-accent" />
              <span>Cảnh báo kho</span>
              {alertCount > 0 ? (
                <span className="tabular-price font-semibold text-accent">({alertCount})</span>
              ) : null}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
