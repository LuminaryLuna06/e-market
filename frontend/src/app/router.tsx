import { Navigate, createBrowserRouter } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { BackupPage } from '@/features/backup/BackupPage';
import { CatalogPage } from '@/features/catalog/CatalogPage';
import { InventoryReceiptsPage } from '@/features/inventory/InventoryReceiptsPage';
import { KioskPage } from '@/features/kiosk/KioskPage';
import { PortalPage } from '@/features/portal/PortalPage';
import { PosPage } from '@/features/pos/PosPage';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/pos" replace /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/pos', element: <PosPage /> },
  { path: '/kiosk', element: <KioskPage /> },
  { path: '/portal', element: <PortalPage /> },
  { path: '/admin', element: <Navigate to="/admin/catalog" replace /> },
  { path: '/admin/catalog', element: <CatalogPage /> },
  { path: '/admin/inventory/receipts', element: <InventoryReceiptsPage /> },
  { path: '/admin/backup', element: <BackupPage /> },
  { path: '*', element: <Navigate to="/pos" replace /> },
]);
