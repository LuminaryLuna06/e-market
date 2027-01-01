import { createBrowserRouter } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { BackupPage } from '@/features/backup/BackupPage';
import { CatalogPage } from '@/features/catalog/CatalogPage';
import { InventoryAlertsPage } from '@/features/inventory/InventoryAlertsPage';
import { InventoryIssuesPage } from '@/features/inventory/InventoryIssuesPage';
import { InventoryReceiptsPage } from '@/features/inventory/InventoryReceiptsPage';
import { InventoryReplenishmentPage } from '@/features/inventory/InventoryReplenishmentPage';
import { InventoryTransfersPage } from '@/features/inventory/InventoryTransfersPage';
import { InventoryWarehousesPage } from '@/features/inventory/InventoryWarehousesPage';
import { KioskPage } from '@/features/kiosk/KioskPage';
import { PortalPage } from '@/features/portal/PortalPage';
import { PosPage } from '@/features/pos/PosPage';
import { PosShiftPage } from '@/features/pos/PosShiftPage';
import { NotFoundPage } from '@/shared/components/NotFoundPage';
import { ProtectedRoute } from '@/shared/components/ProtectedRoute';
import { RoleRedirect } from '@/shared/components/RoleRedirect';

export const router = createBrowserRouter([
  { path: '/', element: <RoleRedirect /> },
  { path: '/login', element: <LoginPage /> },
  {
    path: '/pos',
    element: (
      <ProtectedRoute allowedRoles={['Cashier', 'StoreManager', 'SuperAdmin']}>
        <PosPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/pos/shift',
    element: (
      <ProtectedRoute allowedRoles={['Cashier', 'StoreManager', 'SuperAdmin']}>
        <PosShiftPage />
      </ProtectedRoute>
    ),
  },
  { path: '/kiosk', element: <KioskPage /> },
  { path: '/portal', element: <PortalPage /> },
  { path: '/admin', element: <RoleRedirect /> },
  {
    path: '/admin/catalog',
    element: (
      <ProtectedRoute allowedRoles={['StoreManager', 'SystemAdmin', 'SuperAdmin']}>
        <CatalogPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/inventory/replenishment',
    element: (
      <ProtectedRoute
        allowedRoles={['StoreManager', 'WarehouseStaff', 'WarehouseManager', 'SuperAdmin']}
      >
        <InventoryReplenishmentPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/inventory/receipts',
    element: (
      <ProtectedRoute
        allowedRoles={['WarehouseStaff', 'WarehouseManager', 'StoreManager', 'SuperAdmin']}
      >
        <InventoryReceiptsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/inventory/issues',
    element: (
      <ProtectedRoute
        allowedRoles={['WarehouseStaff', 'WarehouseManager', 'StoreManager', 'SuperAdmin']}
      >
        <InventoryIssuesPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/inventory/transfers',
    element: (
      <ProtectedRoute
        allowedRoles={['WarehouseStaff', 'WarehouseManager', 'StoreManager', 'SuperAdmin']}
      >
        <InventoryTransfersPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/inventory/alerts',
    element: (
      <ProtectedRoute
        allowedRoles={['WarehouseStaff', 'WarehouseManager', 'StoreManager', 'SuperAdmin']}
      >
        <InventoryAlertsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/inventory/warehouses',
    element: (
      <ProtectedRoute allowedRoles={['WarehouseManager', 'SystemAdmin', 'SuperAdmin']}>
        <InventoryWarehousesPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/backup',
    element: (
      <ProtectedRoute allowedRoles={['SuperAdmin']}>
        <BackupPage />
      </ProtectedRoute>
    ),
  },
  { path: '*', element: <NotFoundPage /> },
]);
