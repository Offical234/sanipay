import { create } from 'zustand';
import { api } from '../api/client';
import { Endpoints } from '../api/endpoints';
import { normalizeWallet, NormalizedWallet } from '../utils/formatters';

export type Wallet = NormalizedWallet;

interface WalletState {
  wallet: Wallet | null;
  isLoading: boolean;
  error: string | null;
  fetchWallet: () => Promise<void>;
  clearWallet: () => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  wallet: null,
  isLoading: false,
  error: null,

  fetchWallet: async () => {
    set({ isLoading: true, error: null });
    try {
      const raw = await api.get<{
        id?: string;
        walletId?: string;
        balanceKobo: string | number;
        balanceFormatted?: string;
        currency: string;
      }>(Endpoints.wallet);
      set({ wallet: normalizeWallet(raw), isLoading: false });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  clearWallet: () => set({ wallet: null }),
}));
