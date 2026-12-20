import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { setUnauthorizedHandler } from '../src/api/client';
import { useAuthStore } from '../src/stores/authStore';
import { useWalletStore } from '../src/stores/walletStore';
import { useNotificationsStore } from '../src/stores/notificationsStore';
import { useTransactionsStore } from '../src/stores/transactionsStore';

const LIVE_SYNC_INTERVAL_MS = 30_000;

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const appStateRef = useRef<string>(AppState.currentState ?? 'active');

  useEffect(() => {
    setUnauthorizedHandler(async () => {
      await useAuthStore.getState().logout();
      if (segments[0] === '(app)') {
        router.replace('/(auth)/login');
      }
    });
  }, [router, segments]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const syncNow = () => {
      if (appStateRef.current !== 'active') return;
      void useWalletStore.getState().fetchWallet();
      void useNotificationsStore.getState().fetchUnreadCount();
    };

    const subscription = AppState.addEventListener('change', (nextState) => {
      const wasInactive = appStateRef.current !== 'active';
      appStateRef.current = nextState;
      if (wasInactive && nextState === 'active') {
        syncNow();
        void useTransactionsStore.getState().fetchTransactions(true);
        void useAuthStore.getState().refreshProfile();
      }
    });

    const intervalId = setInterval(syncNow, LIVE_SYNC_INTERVAL_MS);

    return () => {
      subscription.remove();
      clearInterval(intervalId);
    };
  }, [isAuthenticated]);

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
    </>
  );
}
