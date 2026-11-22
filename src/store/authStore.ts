import { create } from 'zustand';
import type { User } from '../types/domain';
import { authService } from '../services/authService';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  oauth: (provider: 'github' | 'google', token?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (name: string, email: string) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  hydrate: async () => {
    const session = authService.getSession();
    if (session) {
      set({ user: session.user, token: session.token, isAuthenticated: true });
      try {
        const freshUser = await authService.getCurrentUser();
        set({ user: freshUser });
      } catch {
        await authService.logout();
        set({ user: null, token: null, isAuthenticated: false });
      }
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authService.login(email, password);
      // Fetch authenticated profile from /api/auth/me
      const meUser = await authService.getCurrentUser().catch(() => session.user);
      set({ user: meUser, token: session.token, isAuthenticated: true, isLoading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed.';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },

  register: async (name, email, password) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authService.register(name, email, password);
      const meUser = await authService.getCurrentUser().catch(() => session.user);
      set({ user: meUser, token: session.token, isAuthenticated: true, isLoading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed.';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },

  forgotPassword: async (email) => {
    set({ isLoading: true, error: null });
    try {
      await authService.forgotPassword(email);
      set({ isLoading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Reset request failed.', isLoading: false });
      throw error;
    }
  },

  oauth: async (provider, token) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authService.oauth(provider, token);
      set({ user: session.user, token: session.token, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'OAuth failed.', isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    await authService.logout();
    set({ user: null, token: null, isAuthenticated: false });
  },

  updateProfile: (name, email) => {
    set((state) => {
      const currentUser = state.user;
      if (currentUser) {
        const updatedUser = { ...currentUser, name, email };
        localStorage.setItem('recallhub_session_user', JSON.stringify(updatedUser));
        return { user: updatedUser };
      }
      return {};
    });
  },
}));
