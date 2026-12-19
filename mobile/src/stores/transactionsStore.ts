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
      const res = await api.getEnvelope<
        Array<{
          id: string;
          reference: string;
          type: string;
          status: string;
          title?: string;
          subtitle?: string;
          amountKobo: string | number;
          amountFormatted?: string;
          description?: string;
          createdAt: string;
        }>,
        { totalPages: number }
      >(Endpoints.transactions, { page: currentPage, limit: 20 });

      const items = Array.isArray(res.data) ? res.data : [];
      const formatted = items.map((t) => {
        const amountKobo = Number(t.amountKobo) || 0;
        const description =
          t.description ||
          [t.title, t.subtitle].filter(Boolean).join(' · ') ||
          t.type;
        return {
          id: t.id,
          reference: t.reference,
          type: t.type,
          status: t.status,
          amountKobo,
          amountFormatted: t.amountFormatted ?? formatNaira(amountKobo),
          description,
          createdAt: t.createdAt,
        };
      });

      const totalPages = res.meta?.totalPages ?? 1;
      set({
        transactions: reset ? formatted : [...get().transactions, ...formatted],
        page: currentPage + 1,
        hasMore: currentPage < totalPages,
        isLoading: false,
      });
    } catch (e: unknown) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  clearTransactions: () =>
    set({ transactions: [], page: 1, hasMore: true }),
}));
