import type { UserRole } from '@/shared/stores/authStore';

export function getDefaultRouteForRole(role?: UserRole | null): string {
  switch (role) {
    case 'Cashier':
      return '/pos';
    case 'WarehouseStaff':
    case 'WarehouseManager':
      return '/admin/inventory/receipts';
    case 'StoreManager':
    case 'SystemAdmin':
    case 'SuperAdmin':
      return '/admin/catalog';
    case 'Customer':
      return '/portal';
    default:
      return '/login';
  }
}
