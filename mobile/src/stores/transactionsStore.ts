import { create } from 'zustand';
import { api } from '../api/client';
import { Endpoints } from '../api/endpoints';

export interface Transaction {
  id: string;
  reference: string;
  type: string;
  status: string;
  amountKobo: number;
  amountFormatted: string;
  description: string;
  createdAt: string;
}

interface TransactionsState {
  transactions: Transaction[];
  isLoading: boolean;
  error: string | null;
  page: number;
  hasMore: boolean;
  fetchTransactions: (reset?: boolean) => Promise<void>;
  clearTransactions: () => void;
}

const formatNaira = (kobo: number) =>
  `₦${(kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;

export const useTransactionsStore = create<TransactionsState>((set, get) => ({
  transactions: [],
  isLoading: false,
  error: null,
  page: 1,
  hasMore: true,

  fetchTransactions: async (reset = false) => {
    const { page, isLoading, hasMore } = get();
    if (isLoading || (!reset && !hasMore)) return;
    const currentPage = reset ? 1 : page;
    set({ isLoading: true, error: null });
    try {
      const res = await api.get<{
        items: Array<{
          id: string;
          reference: string;
          type: string;
          status: string;
          amountKobo: number;
          description: string;
          createdAt: string;
        }>;
        meta: { totalPages: number };
      }>(Endpoints.transactions, { page: currentPage, limit: 20 });

      const formatted = res.items.map((t) => ({
        ...t,
        amountFormatted: formatNaira(t.amountKobo),
      }));

      set({
        transactions: reset ? formatted : [...get().transactions, ...formatted],
        page: currentPage + 1,
        hasMore: currentPage < res.meta.totalPages,
        isLoading: false,
      });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  clearTransactions: () =>
    set({ transactions: [], page: 1, hasMore: true }),
}));
