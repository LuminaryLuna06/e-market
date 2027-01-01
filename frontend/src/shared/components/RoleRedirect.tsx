import { Navigate } from 'react-router-dom';
import { getDefaultRouteForRole } from '@/shared/lib/roleRoutes';
import { useAuthStore } from '@/shared/stores/authStore';

export function RoleRedirect() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
}
