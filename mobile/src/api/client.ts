import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from './endpoints';

const STORAGE_KEYS = {
  accessToken: 'sanipay_access_token',
  refreshToken: 'sanipay_refresh_token',
  userJson: 'sanipay_user_json',
};

// ─── Storage Helpers ───────────────────────────────────────────────────────────
export const storage = {
  getAccessToken: () => SecureStore.getItemAsync(STORAGE_KEYS.accessToken),
  getRefreshToken: () => SecureStore.getItemAsync(STORAGE_KEYS.refreshToken),
  getUserJson: () => SecureStore.getItemAsync(STORAGE_KEYS.userJson),
  saveTokens: async (access: string, refresh: string) => {
    await SecureStore.setItemAsync(STORAGE_KEYS.accessToken, access);
    await SecureStore.setItemAsync(STORAGE_KEYS.refreshToken, refresh);
  },
  saveUserJson: (json: string) =>
    SecureStore.setItemAsync(STORAGE_KEYS.userJson, json),
  clearAll: async () => {
    await SecureStore.deleteItemAsync(STORAGE_KEYS.accessToken);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.refreshToken);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.userJson);
  },
};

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
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = await storage.getRefreshToken();
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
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
        return Promise.reject(error);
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
