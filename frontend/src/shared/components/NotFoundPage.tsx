import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { getDefaultRouteForRole } from '@/shared/lib/roleRoutes';
import { useAuthStore } from '@/shared/stores/authStore';

export function NotFoundPage() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const homePath = token && user ? getDefaultRouteForRole(user.role) : '/login';

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-ink">
      <div className="w-full max-w-[440px] rounded-panel border border-border bg-surface p-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-muted text-primary">
          <Compass className="h-5 w-5" />
        </div>
        <p className="font-mono text-[12px] font-medium text-ink-secondary">404 Not Found</p>
        <h1 className="mt-1 font-display text-[18px] font-semibold text-ink">
          Không tìm thấy trang
        </h1>
        <p className="mt-2 text-[14px] text-ink-secondary">
          Đường dẫn bạn truy cập không tồn tại hoặc đã thay đổi. Vui lòng quay về trang chính.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2.5">
          <Link
            to={homePath}
            className="rounded-control bg-primary px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-primary/90"
          >
            Về trang chính
          </Link>
          <Link
            to="/kiosk"
            className="rounded-control border border-border bg-surface px-4 py-2 text-[14px] font-medium text-ink transition-colors hover:bg-muted"
          >
            Trạm Kiosk
          </Link>
        </div>
      </div>
    </div>
  );
}
