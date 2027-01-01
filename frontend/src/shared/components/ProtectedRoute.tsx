import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore, type UserRole } from '@/shared/stores/authStore';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  redirectTo?: string;
  children?: ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  redirectTo = '/login',
  children,
}: ProtectedRouteProps) {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (!token || !user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-ink">
        <div className="w-full max-w-[440px] rounded-panel border border-border bg-surface p-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-muted text-accent">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <p className="font-mono text-[12px] font-medium text-ink-secondary">403 Forbidden</p>
          <h1 className="mt-1 font-display text-[18px] font-semibold text-ink">
            Không có quyền truy cập
          </h1>
          <p className="mt-2 text-[14px] text-ink-secondary">
            Vai trò <strong className="font-medium text-ink">{user.role}</strong> không được phép
            truy cập khu vực này. Vui lòng đăng nhập bằng tài khoản phù hợp.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <Link
              to="/login"
              className="rounded-control bg-primary px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-primary/90"
            >
              Đổi tài khoản
            </Link>
            <Link
              to="/kiosk"
              className="rounded-control border border-border bg-surface px-4 py-2 text-[14px] font-medium text-ink transition-colors hover:bg-muted"
            >
              Về Kiosk
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
