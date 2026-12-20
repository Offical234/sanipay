import { create } from 'zustand';
import { api } from '../api/client';
import { storage } from '../api/client';
import { Endpoints } from '../api/endpoints';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  hasTransactionPin: boolean;
  referralCode: string;
  address?: string | null;
  state?: string | null;
  lga?: string | null;
  createdAt: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  checkInitialAuth: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<boolean>;
  register: (params: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    transactionPin: string;
    referralCode?: string;
  }) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
  refreshProfile: () => Promise<void>;
}

// ─── Store ────────────────────────────────────────────────────────────────────
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  checkInitialAuth: async () => {
    set({ isLoading: true });
    try {
      const token = await storage.getAccessToken();
      const userJson = await storage.getUserJson();
      if (token && userJson) {
        const user: User = JSON.parse(userJson);
        set({ user, isAuthenticated: true, isLoading: false });
        return;
      }
    } catch {
      // Corrupted storage — clear
      await storage.clearAll();
    }
    set({ isLoading: false, isAuthenticated: false });
  },

  login: async (identifier, password) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.post<{
        user: User;
        accessToken: string;
        refreshToken: string;
      }>(Endpoints.login, {
        identifier: identifier.trim(),
        email: identifier.includes('@') ? identifier.trim() : undefined,
        phone: !identifier.includes('@') ? identifier.trim() : undefined,
        password,
      });
      await storage.saveTokens(data.accessToken, data.refreshToken);
      await storage.saveUserJson(JSON.stringify(data.user));
      set({ user: data.user, isAuthenticated: true, isLoading: false });
      return true;
    } catch (e: unknown) {
      set({ isLoading: false, error: (e as Error).message });
      return false;
    }
  },

  register: async ({ fullName, email, phone, password, transactionPin, referralCode }) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.post<{
        user: User;
        accessToken: string;
        refreshToken: string;
        requiresPhoneVerification?: boolean;
      }>(Endpoints.register, {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        transactionPin: transactionPin.trim(),
        referralCode: referralCode?.trim() || undefined,
      });
      if (data.accessToken && data.user) {
        await storage.saveTokens(data.accessToken, data.refreshToken);
        await storage.saveUserJson(JSON.stringify(data.user));
        set({ user: data.user, isAuthenticated: true, isLoading: false });
      } else {
        set({ isLoading: false });
      }
      return true;
    } catch (e: unknown) {
      set({ isLoading: false, error: (e as Error).message });
      return false;
    }
  },

  logout: async () => {
    await storage.clearAll();
    set({ user: null, isAuthenticated: false, error: null });
  },

  clearError: () => set({ error: null }),

  refreshProfile: async () => {
    try {
      const user = await api.get<User>(Endpoints.userProfile);
      await storage.saveUserJson(JSON.stringify(user));
      set({ user });
    } catch {
      // Silent fail
    }
  },
}));
