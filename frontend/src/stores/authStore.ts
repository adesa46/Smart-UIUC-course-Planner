import { create } from 'zustand';
import * as authApi from '../api/auth';
import type { LoginData, RegisterData, User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  loginAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  setToken: (token: string | null) => void;
}

const storeSession = (accessToken: string, refreshToken?: string) => {
  localStorage.setItem('access_token', accessToken);
  if (refreshToken) localStorage.setItem('refresh_token', refreshToken);
};

const clearSession = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('access_token'),
  isLoading: Boolean(localStorage.getItem('access_token')),
  isAuthenticated: Boolean(localStorage.getItem('access_token')),

  login: async (data) => {
    set({ isLoading: true });
    try {
      const response = await authApi.login(data);
      storeSession(response.access_token, response.refresh_token);
      localStorage.setItem('user', JSON.stringify(response.user));
      set({ user: response.user, token: response.access_token, isAuthenticated: true });
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (data) => {
    set({ isLoading: true });
    try {
      const response = await authApi.register(data);
      storeSession(response.access_token, response.refresh_token);
      localStorage.setItem('user', JSON.stringify(response.user));
      set({ user: response.user, token: response.access_token, isAuthenticated: true });
    } finally {
      set({ isLoading: false });
    }
  },

  loginAsGuest: async () => {
    set({ isLoading: true });
    try {
      const response = await authApi.guestLogin();
      storeSession(response.access_token, response.refresh_token);
      localStorage.setItem('user', JSON.stringify(response.user));
      set({ user: response.user, token: response.access_token, isAuthenticated: true });
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    try { await authApi.logout(); } catch { /* Local logout still succeeds offline. */ }
    clearSession();
    set({ user: null, token: null, isAuthenticated: false, isLoading: false });
  },

  loadUser: async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }
    set({ isLoading: true });
    try {
      const user = await authApi.getMe();
      localStorage.setItem('user', JSON.stringify(user));
      set({ user, token: localStorage.getItem('access_token'), isAuthenticated: true });
    } catch {
      clearSession();
      set({ user: null, token: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  updateProfile: async (data) => {
    const user = await authApi.updateProfile(data);
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },

  setToken: (token) => {
    if (token) localStorage.setItem('access_token', token);
    else clearSession();
    set({ token, isAuthenticated: Boolean(token) });
  },
}));
