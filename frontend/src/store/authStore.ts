import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Permission { module: string; action: string; }
interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  userType: string;
  company: { id: string; name: string; code: string; type: string; };
  role: { id: string; name: string; permissions: Permission[]; };
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  logout: () => void;
  hasPermission: (module: string, action: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,

      setAuth: (user, accessToken, refreshToken) =>
        set({ user, accessToken, refreshToken, isAuthenticated: true }),

      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken }),

      logout: () =>
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false }),

      hasPermission: (module: string, action: string) => {
        const { user } = get();
        if (!user) return false;
        // Administrator & General Manager selalu punya akses penuh
        const superRoles = ['Super Admin', 'Administrator', 'General Manager'];
        if (superRoles.includes(user.role.name)) return true;
        return user.role.permissions.some(
          (p) => p.module === module && p.action === action
        );
      },
    }),
    {
      name: 'erp-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
