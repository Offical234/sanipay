import { create } from 'zustand';
import { api } from '../api/client';
import { Endpoints } from '../api/endpoints';

export interface Wallet {
  id: string;
  balanceKobo: number;
  balanceFormatted: string;
  currency: string;
}

interface WalletState {
  wallet: Wallet | null;
  isLoading: boolean;
  error: string | null;
  fetchWallet: () => Promise<void>;
  clearWallet: () => void;
}

const formatNaira = (kobo: number) =>
  `₦${(kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;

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
      const balanceKobo = Number(raw.balanceKobo) || 0;
      const wallet: Wallet = {
        id: raw.walletId ?? raw.id ?? '',
        balanceKobo,
        currency: raw.currency,
        balanceFormatted: raw.balanceFormatted ?? formatNaira(balanceKobo),
      };
      set({ wallet, isLoading: false });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  clearWallet: () => set({ wallet: null }),
}));
