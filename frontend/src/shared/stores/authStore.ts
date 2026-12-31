import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type UserRole =
  | 'SuperAdmin'
  | 'SystemAdmin'
  | 'StoreManager'
  | 'WarehouseManager'
  | 'WarehouseStaff'
  | 'Cashier'
  | 'Customer';

export interface AuthUser {
  id: string;
  userCode?: string;
  username: string;
  fullName: string;
  role: UserRole;
  storeId?: string | null;
  warehouseId?: string | null;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setAuth: (token: string, user: AuthUser) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: 'emarket-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ token: state.token, user: state.user }),
    },
  ),
);
