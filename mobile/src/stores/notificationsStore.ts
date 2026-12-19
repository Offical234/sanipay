import { create } from 'zustand';
import { api } from '../api/client';
import { Endpoints } from '../api/endpoints';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  fetchNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,

  fetchNotifications: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.getEnvelope<
        Notification[],
        { unreadCount?: number }
      >(Endpoints.notifications, { page: 1, limit: 50 });
      const items = Array.isArray(res.data) ? res.data : [];
      set({
        notifications: items,
        unreadCount:
          typeof res.meta?.unreadCount === 'number'
            ? res.meta.unreadCount
            : items.filter((n) => !n.isRead).length,
        isLoading: false,
      });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const res = await api.get<{ unreadCount?: number; count?: number }>(
        Endpoints.notificationsUnreadCount,
      );
      set({ unreadCount: res.unreadCount ?? res.count ?? 0 });
    } catch {
      // silent
    }
  },

  markAsRead: async (id) => {
    try {
      await api.put(`${Endpoints.notifications}/${id}/read`);
      const updated = get().notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n,
      );
      const unread = updated.filter((n) => !n.isRead).length;
      set({ notifications: updated, unreadCount: unread });
    } catch {
      // silent
    }
  },

  markAllAsRead: async () => {
    try {
      await api.put(Endpoints.readAllNotifications);
      const updated = get().notifications.map((n) => ({ ...n, isRead: true }));
      set({ notifications: updated, unreadCount: 0 });
    } catch {
      // silent
    }
  },
}));
