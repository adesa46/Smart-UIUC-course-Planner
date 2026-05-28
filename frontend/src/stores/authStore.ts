import { create } from 'zustand';
import { jwtDecode } from 'jwt-decode';
import type { User } from '../types';

interface GoogleUser {
  email: string;
  name: string;
  picture: string;
  sub: string; // Google user ID
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  loginWithGoogle: (credential: string) => Promise<void>;
  loginAsGuest: () => void;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  updateProfile: (data: Partial<User>) => void;
  setToken: (token: string | null) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('access_token'),
  isLoading: false,
  isAuthenticated: !!localStorage.getItem('access_token'),

  loginWithGoogle: async (credential: string) => {
    set({ isLoading: true });
    try {
      // Decode the Google JWT to get user info
      const decoded = jwtDecode<GoogleUser>(credential);

      // Store the Google credential as our auth token
      localStorage.setItem('access_token', credential);

      // Create user object from Google data
      const user: User = {
        id: 0, // No server-side ID needed
        email: decoded.email,
        name: decoded.name,
        major: localStorage.getItem('user_major') || null,
        start_year: parseInt(localStorage.getItem('user_start_year') || '') || null,
        start_term: localStorage.getItem('user_start_term') as 'fall' | 'spring' | null,
        created_at: new Date().toISOString(),
      };

      // Store user data locally
      localStorage.setItem('user', JSON.stringify(user));

      set({
        user,
        token: credential,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  loginAsGuest: () => {
    const guestToken = 'guest_' + Date.now();
    localStorage.setItem('access_token', guestToken);

    const user: User = {
      id: 0,
      email: 'guest@uiuc.edu',
      name: 'Guest User',
      major: null,
      start_year: new Date().getFullYear(),
      start_term: 'fall',
      created_at: new Date().toISOString(),
    };

    localStorage.setItem('user', JSON.stringify(user));

    set({
      user,
      token: guestToken,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  logout: async () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  },

  loadUser: async () => {
    const token = get().token;
    if (!token) {
      set({ isAuthenticated: false });
      return;
    }

    set({ isLoading: true });
    try {
      // Try to get user from localStorage first (for Google auth and guest)
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const user = JSON.parse(storedUser) as User;
        set({ user, isAuthenticated: true, isLoading: false });
        return;
      }

      // For guest tokens, just set as authenticated
      if (token.startsWith('guest_')) {
        const user: User = {
          id: 0,
          email: 'guest@uiuc.edu',
          name: 'Guest User',
          major: null,
          start_year: new Date().getFullYear(),
          start_term: 'fall',
          created_at: new Date().toISOString(),
        };
        localStorage.setItem('user', JSON.stringify(user));
        set({ user, isAuthenticated: true, isLoading: false });
        return;
      }

      // Fallback: try to decode the Google JWT
      try {
        const decoded = jwtDecode<GoogleUser>(token);
        const user: User = {
          id: 0,
          email: decoded.email,
          name: decoded.name,
          major: localStorage.getItem('user_major') || null,
          start_year: parseInt(localStorage.getItem('user_start_year') || '') || null,
          start_term: localStorage.getItem('user_start_term') as 'fall' | 'spring' | null,
          created_at: new Date().toISOString(),
        };
        localStorage.setItem('user', JSON.stringify(user));
        set({ user, isAuthenticated: true, isLoading: false });
      } catch {
        // Token is invalid or expired
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    } catch {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  updateProfile: (data: Partial<User>) => {
    const { user } = get();
    if (!user) return;

    // Store profile data locally
    if (data.major) localStorage.setItem('user_major', data.major);
    if (data.start_year) localStorage.setItem('user_start_year', data.start_year.toString());
    if (data.start_term) localStorage.setItem('user_start_term', data.start_term);

    const updatedUser = { ...user, ...data };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    set({ user: updatedUser });
  },

  setToken: (token: string | null) => {
    if (token) {
      localStorage.setItem('access_token', token);
    } else {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
    }
    set({ token, isAuthenticated: !!token });
  },
}));
