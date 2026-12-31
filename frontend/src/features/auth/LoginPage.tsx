import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, QrCode, ScanBarcode } from 'lucide-react';
import { apiClient } from '@/shared/lib/apiClient';
import { formatMessage } from '@/shared/constants/messageCodes';
import { useAuthStore, type AuthUser } from '@/shared/stores/authStore';

interface LoginResponsePayload {
  accessToken?: string;
  token?: string;
  user?: AuthUser;
  data?: {
    accessToken?: string;
    token?: string;
    user?: AuthUser;
  };
}

export function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await apiClient.post<LoginResponsePayload>('/auth/login', {
        username: username.trim(),
        password,
      });
      const payload = response.data?.data ?? response.data;
      const token = payload.accessToken ?? payload.token;
      const user = payload.user;

      if (!token || !user) {
        setError(formatMessage('MS15', 'Phản hồi đăng nhập không hợp lệ từ máy chủ.'));
        return;
      }

      setAuth(token, user);

      if (user.role === 'Cashier') {
        navigate('/pos', { replace: true });
      } else if (user.role === 'WarehouseStaff' || user.role === 'WarehouseManager') {
        navigate('/admin/inventory/receipts', { replace: true });
      } else {
        navigate('/admin/catalog', { replace: true });
      }
    } catch {
      setError(
        formatMessage('MS05', 'Tên đăng nhập hoặc mật khẩu không đúng, hoặc máy chủ chưa sẵn sàng.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex items-center gap-2">
            <span aria-hidden="true" className="h-3 w-3 rounded-[2px] bg-primary" />
            <span className="font-display text-[22px] font-semibold tracking-tight text-ink">
              eMarket
            </span>
          </div>
          <p className="text-[14px] text-ink-secondary">
            Đăng nhập dành cho nhân viên &amp; quản trị siêu thị
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-panel border border-border bg-surface p-6"
        >
          <label className="block text-[13px] font-medium text-ink">
            Tên đăng nhập
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Ví dụ: cashier01"
              className="mt-1.5 h-11 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </label>

          <label className="block text-[13px] font-medium text-ink">
            Mật khẩu
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Nhập mật khẩu"
              className="mt-1.5 h-11 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </label>

          {error ? (
            <div className="rounded-control border border-status-danger/30 bg-status-danger-bg px-3 py-2 text-[13px] text-status-danger">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-control bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-4 rounded-panel border border-border bg-surface p-4">
          <p className="mb-2.5 text-[12px] font-medium text-ink-muted">
            Truy cập nhanh cho khách hàng (không cần tài khoản nội bộ)
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to="/kiosk"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink hover:bg-canvas"
            >
              <ScanBarcode className="h-4 w-4 text-primary" />
              <span>Kiosk tra cứu</span>
            </Link>
            <Link
              to="/portal"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink hover:bg-canvas"
            >
              <QrCode className="h-4 w-4 text-primary" />
              <span>Cổng hội viên</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
