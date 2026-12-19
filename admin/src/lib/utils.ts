import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNairaFromKobo(kobo: string | number | bigint | null | undefined): string {
  if (kobo === null || kobo === undefined) return '₦0.00';
  const num = typeof kobo === 'bigint' ? Number(kobo) : Number(kobo);
  if (isNaN(num)) return '₦0.00';
  return `₦${(num / 100).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(dateStr: unknown): string {
  if (!dateStr) return '—';
  let normalized: string;
  if (dateStr instanceof Date) {
    normalized = dateStr.toISOString();
  } else if (typeof dateStr === 'string' || typeof dateStr === 'number') {
    normalized = String(dateStr);
  } else {
    return '—';
  }
  try {
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return typeof dateStr === 'string' ? dateStr : '—';
  }
}

export function formatDateShort(dateStr: unknown): string {
  if (!dateStr) return '—';
  let normalized: string;
  if (dateStr instanceof Date) {
    normalized = dateStr.toISOString();
  } else if (typeof dateStr === 'string' || typeof dateStr === 'number') {
    normalized = String(dateStr);
  } else {
    return '—';
  }
  try {
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return typeof dateStr === 'string' ? dateStr : '—';
  }
}

export function getStatusTheme(status: string): {
  bg: string;
  text: string;
  border: string;
  dot: string;
} {
  switch (status.toUpperCase()) {
    case 'SUCCESS':
    case 'ACTIVE':
    case 'COMPLETED':
      return {
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-400',
        border: 'border-emerald-500/20',
        dot: 'bg-emerald-500',
      };
    case 'FAILED':
    case 'SUSPENDED':
    case 'REJECTED':
      return {
        bg: 'bg-rose-500/10',
        text: 'text-rose-400',
        border: 'border-rose-500/20',
        dot: 'bg-rose-500',
      };
    case 'PROCESSING':
    case 'PENDING':
      return {
        bg: 'bg-amber-500/10',
        text: 'text-amber-400',
        border: 'border-amber-500/20',
        dot: 'bg-amber-500',
      };
    case 'REFUNDED':
      return {
        bg: 'bg-purple-500/10',
        text: 'text-purple-400',
        border: 'border-purple-500/20',
        dot: 'bg-purple-500',
      };
    default:
      return {
        bg: 'bg-gray-500/10',
        text: 'text-gray-400',
        border: 'border-gray-500/20',
        dot: 'bg-gray-500',
      };
  }
}
