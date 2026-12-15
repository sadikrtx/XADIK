import type { Language } from '../types/settings';

const BD_PHONE_PATTERN = /^(\+?880|0)1[3-9][0-9]{8}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Formats a numeric amount in BDT using ৳ + English numerals with thousand separators.
 * Numbers stay English in both BN and EN language modes.
 */
export function formatTaka(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  return `৳${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(safe))}`;
}

/**
 * Formats an integer paisa amount (100 paisa = ৳1) using ৳ + English numerals.
 * Shows decimals only if paisa is not a whole taka.
 */
export function formatPaisaAsTaka(paisa: number): string {
  const safe = Number.isFinite(paisa) ? Math.max(0, Math.round(paisa)) : 0;
  const taka = safe / 100;
  if (safe % 100 === 0) {
    return formatTaka(taka);
  }
  return `৳${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(taka)}`;
}

/**
 * Converts taka amount into integer paisa (৳1 = 100 paisa) for PayVerify.
 */
export function takaToPaisa(taka: number): number {
  const safe = Number.isFinite(taka) ? Math.max(0, taka) : 0;
  return Math.round(safe * 100);
}

/**
 * Computes discount percentage pill value when oldPrice > price > 0.
 */
export function computeDiscountPercent(price: number, oldPrice?: number): number {
  if (!oldPrice || !Number.isFinite(oldPrice) || !Number.isFinite(price)) return 0;
  if (oldPrice <= price || price <= 0) return 0;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

/**
 * Normalizes Bangladesh mobile inputs (01..., 8801..., +8801...) into canonical `01XXXXXXXXX`.
 */
export function normalizeOrderPhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  if (!BD_PHONE_PATTERN.test(cleaned)) {
    return cleaned;
  }
  if (cleaned.startsWith('+880')) {
    return `0${cleaned.slice(4)}`;
  }
  if (cleaned.startsWith('880')) {
    return `0${cleaned.slice(3)}`;
  }
  return cleaned;
}

export function isValidOrderPhone(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  return BD_PHONE_PATTERN.test(cleaned);
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  return trimmed.length >= 3 && trimmed.length <= 160 && EMAIL_PATTERN.test(trimmed);
}

/**
 * Formats remaining countdown seconds as mm:ss with English numerals.
 */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Formats an order timestamp cleanly with English numerals in both BN and EN modes.
 */
export function formatOrderDate(date: Date | null | undefined, _lang?: Language): string {
  if (!date || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Appends a prefilled `?text=` message to a sanitized WhatsApp URL.
 */
export function buildWhatsAppLink(baseUrl: string | null, message: string): string | null {
  if (!baseUrl) return null;
  try {
    const parsed = new URL(baseUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    parsed.searchParams.set('text', message);
    return parsed.toString();
  } catch {
    return null;
  }
}

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

/**
 * Converts ASCII digits 0-9 inside a number or string into Bengali numerals ০-৯.
 */
export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

