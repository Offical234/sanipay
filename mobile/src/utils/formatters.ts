export interface NormalizedWallet {
  id: string;
  balanceKobo: number;
  balanceFormatted: string;
  currency: string;
}

export interface NormalizedTransaction {
  id: string;
  reference: string;
  type: string;
  status: string;
  amountKobo: number;
  amountFormatted: string;
  description: string;
  createdAt: string;
}

export function formatNaira(kobo: number): string {
  const safe = Number.isFinite(kobo) ? kobo : 0;
  return `₦${(safe / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;
}

export function normalizeWallet(raw: {
  id?: string;
  walletId?: string;
  balanceKobo: string | number;
  balanceFormatted?: string;
  currency: string;
}): NormalizedWallet {
  const balanceKobo = Number(raw.balanceKobo) || 0;
  return {
    id: raw.walletId ?? raw.id ?? '',
    balanceKobo,
    currency: raw.currency,
    balanceFormatted: raw.balanceFormatted ?? formatNaira(balanceKobo),
  };
}

export function normalizeTransaction(t: {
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
}): NormalizedTransaction {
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
}

export function isValidNigerianPhone(phone: string): boolean {
  return /^(0)(7|8|9)(0|1)\d{8}$/.test(phone.trim());
}
