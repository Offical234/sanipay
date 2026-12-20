import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL, Endpoints } from './endpoints';

const STORAGE_KEYS = {
  accessToken: 'sanipay_access_token',
  refreshToken: 'sanipay_refresh_token',
  userJson: 'sanipay_user_json',
};

import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web';

// ─── Storage Helpers (Web localStorage + Native SecureStore) ─────────────────
export const storage = {
  getAccessToken: async (): Promise<string | null> => {
    if (isWeb) {
      return typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.accessToken) : null;
    }
    return SecureStore.getItemAsync(STORAGE_KEYS.accessToken);
  },
  getRefreshToken: async (): Promise<string | null> => {
    if (isWeb) {
      return typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.refreshToken) : null;
    }
    return SecureStore.getItemAsync(STORAGE_KEYS.refreshToken);
  },
  getUserJson: async (): Promise<string | null> => {
    if (isWeb) {
      return typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.userJson) : null;
    }
    return SecureStore.getItemAsync(STORAGE_KEYS.userJson);
  },
  saveTokens: async (access: string, refresh: string): Promise<void> => {
    if (isWeb) {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.accessToken, access);
        localStorage.setItem(STORAGE_KEYS.refreshToken, refresh);
      }
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEYS.accessToken, access);
    await SecureStore.setItemAsync(STORAGE_KEYS.refreshToken, refresh);
  },
  saveUserJson: async (json: string): Promise<void> => {
    if (isWeb) {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.userJson, json);
      }
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEYS.userJson, json);
  },
  clearAll: async (): Promise<void> => {
    if (isWeb) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEYS.accessToken);
        localStorage.removeItem(STORAGE_KEYS.refreshToken);
        localStorage.removeItem(STORAGE_KEYS.userJson);
      }
      return;
    }
    try {
      await SecureStore.deleteItemAsync(STORAGE_KEYS.accessToken);
      await SecureStore.deleteItemAsync(STORAGE_KEYS.refreshToken);
      await SecureStore.deleteItemAsync(STORAGE_KEYS.userJson);
    } catch {
      // Ignored if keys do not exist
    }
  },
};

// ─── Unauthorized Callback (avoids circular import with authStore) ───────────
let unauthorizedHandler: (() => void | Promise<void>) | null = null;

export function setUnauthorizedHandler(handler: () => void | Promise<void>): void {
  unauthorizedHandler = handler;
}

// ─── Axios Instance ────────────────────────────────────────────────────────────
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — inject Bearer token
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await storage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor — handle 401, auto-refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const requestUrl: string = originalRequest?.url || '';
    const isAuthEndpoint =
      requestUrl.includes(Endpoints.login) ||
      requestUrl.includes(Endpoints.register) ||
      requestUrl.includes(Endpoints.refreshToken);

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        const refreshToken = await storage.getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token');
        }
        const res = await axios.post(`${API_BASE_URL}${Endpoints.refreshToken}`, {
          refreshToken,
        });
        const newToken = res.data?.data?.accessToken as string;
        await storage.saveTokens(
          newToken,
          res.data?.data?.refreshToken as string,
        );
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch {
        await storage.clearAll();
        if (unauthorizedHandler) {
          await unauthorizedHandler();
        }
      }
    }
    // Normalise error message from NestJS response envelope
    const message =
      error.response?.data?.message ??
      error.response?.data?.error ??
      error.message ??
      'An unexpected error occurred';
    return Promise.reject(new Error(message));
  },
);

// ─── Typed wrappers ────────────────────────────────────────────────────────────
export const api = {
  get: async <T>(url: string, params?: object): Promise<T> => {
    const res = await apiClient.get<{ data: T }>(url, { params });
    return res.data.data;
  },
  getEnvelope: async <T, M = Record<string, unknown>>(
    url: string,
    params?: object,
  ): Promise<{ data: T; meta?: M; message?: string }> => {
    const res = await apiClient.get<{ data: T; meta?: M; message?: string }>(
      url,
      { params },
    );
    return res.data;
  },
  post: async <T>(url: string, data?: object): Promise<T> => {
    const res = await apiClient.post<{ data: T }>(url, data);
    return res.data.data;
  },
  put: async <T>(url: string, data?: object): Promise<T> => {
    const res = await apiClient.put<{ data: T }>(url, data);
    return res.data.data;
  },
  patch: async <T>(url: string, data?: object): Promise<T> => {
    const res = await apiClient.patch<{ data: T }>(url, data);
    return res.data.data;
  },
  delete: async <T>(url: string): Promise<T> => {
    const res = await apiClient.delete<{ data: T }>(url);
    return res.data.data;
  },
};

export default apiClient;
