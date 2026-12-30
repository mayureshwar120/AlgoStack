import type { User } from '../types/domain';
import { apiClient } from './apiClient';

const TOKEN_KEY = 'recallhub_session_token';
const USER_KEY = 'recallhub_session_user';

export interface AuthResult {
  token: string;
  user: User;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface AuthBackendResponseData {
  user: User;
  accessToken: string;
}

function persistSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new CustomEvent('algostack:auth-updated'));
}

export const authService = {
  getSession(): AuthResult | null {
    let token = localStorage.getItem(TOKEN_KEY);
    let userJson = localStorage.getItem(USER_KEY);
    
    // Fallback migration for ProCode -> RecallHUB active session
    if (!token && !userJson) {
      const oldToken = localStorage.getItem('procode_session_token');
      const oldUser = localStorage.getItem('procode_session_user');
      if (oldToken && oldUser) {
        token = oldToken;
        userJson = oldUser;
        localStorage.setItem(TOKEN_KEY, oldToken);
        localStorage.setItem(USER_KEY, oldUser);
        localStorage.removeItem('procode_session_token');
        localStorage.removeItem('procode_session_user');
      }
    }

    if (!token || !userJson) return null;
    try {
      return { token, user: JSON.parse(userJson) as User };
    } catch {
      return null;
    }
  },

  async login(email: string, password: string): Promise<AuthResult> {
    const res = await apiClient<ApiResponse<AuthBackendResponseData>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    persistSession(res.data.accessToken, res.data.user);
    return { token: res.data.accessToken, user: res.data.user };
  },

  async register(name: string, email: string, password: string): Promise<AuthResult> {
    const res = await apiClient<ApiResponse<AuthBackendResponseData>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });

    persistSession(res.data.accessToken, res.data.user);
    return { token: res.data.accessToken, user: res.data.user };
  },

  async getCurrentUser(): Promise<User> {
    const res = await apiClient<ApiResponse<User>>('/auth/me', {
      method: 'GET',
    });

    const token = localStorage.getItem(TOKEN_KEY) || '';
    if (token) {
      persistSession(token, res.data);
    }
    return res.data;
  },

  async logout(): Promise<void> {
    await apiClient('/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.clear();
    window.dispatchEvent(new CustomEvent('algostack:auth-logout'));
  },

  async forgotPassword(email: string): Promise<void> {
    if (!email) throw new Error('Email is required.');
  },

  async oauth(provider: 'github' | 'google', token?: string): Promise<AuthResult> {
    if (provider === 'google') {
      if (!token) {
        throw new Error('Google ID token is required.');
      }
      const res = await apiClient<ApiResponse<AuthBackendResponseData>>('/auth/google', {
        method: 'POST',
        body: JSON.stringify({ idToken: token }),
      });

      persistSession(res.data.accessToken, res.data.user);
      return { token: res.data.accessToken, user: res.data.user };
    }
    throw new Error(`OAuth login for ${provider} is not configured yet.`);
  },
};
