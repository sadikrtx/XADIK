import type { PaymentMethod } from './order';
import type { Language } from './settings';
import { toBengaliDigits } from '../utils/format';

export interface PaymentProof {
  id: string;
  orderId: string;
  productName: string;
  productSlug: string;
  amount: number;
  paymentMethod: PaymentMethod | '';
  maskedBuyer: string;
  paidAt: Date | null;
  hidden: boolean;
}

export type ChangelogType = 'new' | 'improvement' | 'fix';

export interface ChangelogEntry {
  id: string;
  productSlug: string;
  productName: string;
  date: string; // YYYY-MM-DD
  type: ChangelogType;
  titleBn: string;
  titleEn: string;
  linesBn: string[];
  linesEn: string[];
  createdAt: Date | null;
}

export type RoadmapColumn = 'in-progress' | 'soon' | 'considering';

export interface RoadmapItem {
  id: string;
  productSlug: string;
  productName: string;
  titleBn: string;
  titleEn: string;
  descriptionBn: string;
  descriptionEn: string;
  column: RoadmapColumn;
  votes: number;
  sortOrder: number;
  createdAt: Date | null;
}

export interface PublicMetrics {
  totalOrders: number;
  deliveredOrders: number;
  updatedAt: Date | null;
}

export interface MetricsVisibilityConfig {
  showTotalOrders: boolean;
  showDeliveredOrders: boolean;
  showProducts: boolean;
  showProjects: boolean;
  hideZeroSales: boolean;
}

export const DEFAULT_METRICS_CONFIG: MetricsVisibilityConfig = {
  showTotalOrders: true,
  showDeliveredOrders: true,
  showProducts: true,
  showProjects: true,
  hideZeroSales: true,
};

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    const d = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

/**
 * Masks buyer identity strictly into `"<firstName> ••••<last4>"`.
 * Strips digits from the name token and keeps ONLY the last 4 digits of the phone,
 * guaranteeing that a full phone number or full name can NEVER leak into public Firestore or HTML.
 */
export function maskBuyerNamePhone(buyerName: string, buyerPhone: string): string {
  const firstTokenRaw = (buyerName || '').trim().split(/\s+/)[0] || '';
  const safeFirstName = firstTokenRaw.replace(/[0-9০-৯+@]/g, '').trim().slice(0, 24) || 'ক্রেতা';
  const digits = (buyerPhone || '').replace(/\D/g, '');
  const last4 = digits.length >= 4 ? digits.slice(-4) : '';
  return last4 ? `${safeFirstName} ••••${last4}` : `${safeFirstName} ••••`;
}

export function normalizeMetricsVisibilityConfig(raw: unknown): MetricsVisibilityConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_METRICS_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  return {
    showTotalOrders:
      typeof obj.showTotalOrders === 'boolean'
        ? obj.showTotalOrders
        : DEFAULT_METRICS_CONFIG.showTotalOrders,
    showDeliveredOrders:
      typeof obj.showDeliveredOrders === 'boolean'
        ? obj.showDeliveredOrders
        : DEFAULT_METRICS_CONFIG.showDeliveredOrders,
    showProducts:
      typeof obj.showProducts === 'boolean'
        ? obj.showProducts
        : DEFAULT_METRICS_CONFIG.showProducts,
    showProjects:
      typeof obj.showProjects === 'boolean'
        ? obj.showProjects
        : DEFAULT_METRICS_CONFIG.showProjects,
    hideZeroSales:
      typeof obj.hideZeroSales === 'boolean'
        ? obj.hideZeroSales
        : DEFAULT_METRICS_CONFIG.hideZeroSales,
  };
}

export function normalizePaymentProof(id: string, raw: unknown): PaymentProof | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const productName =
    typeof data.productName === 'string' ? data.productName.trim().slice(0, 140) : '';
  const maskedBuyer =
    typeof data.maskedBuyer === 'string' ? data.maskedBuyer.trim().slice(0, 40) : '';
  const amount =
    typeof data.amount === 'number' && Number.isFinite(data.amount) ? Math.round(data.amount) : 0;

  if (!productName || !maskedBuyer || amount <= 0) return null;

  // Defensive safety check: never render any proof string containing 6+ consecutive digits
  if (/[0-9]{6,}/.test(maskedBuyer)) return null;

  const method =
    data.paymentMethod === 'bkash' ||
    data.paymentMethod === 'nagad' ||
    data.paymentMethod === 'rocket' ||
    data.paymentMethod === 'upay'
      ? data.paymentMethod
      : '';

  return {
    id,
    orderId: typeof data.orderId === 'string' && data.orderId.trim() ? data.orderId.trim() : id,
    productName,
    productSlug: typeof data.productSlug === 'string' ? data.productSlug.trim().slice(0, 100) : '',
    amount,
    paymentMethod: method,
    maskedBuyer,
    paidAt: toDate(data.paidAt),
    hidden: Boolean(data.hidden),
  };
}

export function normalizeChangelogEntry(id: string, raw: unknown): ChangelogEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const titleBn = typeof data.titleBn === 'string' ? data.titleBn.trim().slice(0, 200) : '';
  const titleEn = typeof data.titleEn === 'string' ? data.titleEn.trim().slice(0, 200) : '';
  if (!titleBn && !titleEn) return null;

  const type: ChangelogType =
    data.type === 'new' || data.type === 'improvement' || data.type === 'fix'
      ? data.type
      : 'improvement';

  const date =
    typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date.trim())
      ? data.date.trim()
      : new Date().toISOString().slice(0, 10);

  const linesBn = Array.isArray(data.linesBn)
    ? data.linesBn
        .slice(0, 10)
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 300))
    : [];

  const linesEn = Array.isArray(data.linesEn)
    ? data.linesEn
        .slice(0, 10)
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 300))
    : [];

  return {
    id,
    productSlug:
      typeof data.productSlug === 'string' && data.productSlug.trim()
        ? data.productSlug.trim().slice(0, 100)
        : 'all',
    productName:
      typeof data.productName === 'string' && data.productName.trim()
        ? data.productName.trim().slice(0, 120)
        : 'XADIK',
    date,
    type,
    titleBn: titleBn || titleEn,
    titleEn: titleEn || titleBn,
    linesBn: linesBn.length > 0 ? linesBn : linesEn,
    linesEn: linesEn.length > 0 ? linesEn : linesBn,
    createdAt: toDate(data.createdAt),
  };
}

export function normalizeRoadmapItem(id: string, raw: unknown): RoadmapItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const titleBn = typeof data.titleBn === 'string' ? data.titleBn.trim().slice(0, 200) : '';
  const titleEn = typeof data.titleEn === 'string' ? data.titleEn.trim().slice(0, 200) : '';
  if (!titleBn && !titleEn) return null;

  const column: RoadmapColumn =
    data.column === 'in-progress' || data.column === 'soon' || data.column === 'considering'
      ? data.column
      : 'considering';

  const votes =
    typeof data.votes === 'number' && Number.isFinite(data.votes)
      ? Math.max(0, Math.floor(data.votes))
      : 0;

  return {
    id,
    productSlug:
      typeof data.productSlug === 'string' && data.productSlug.trim()
        ? data.productSlug.trim().slice(0, 100)
        : 'all',
    productName:
      typeof data.productName === 'string' && data.productName.trim()
        ? data.productName.trim().slice(0, 120)
        : 'XADIK',
    titleBn: titleBn || titleEn,
    titleEn: titleEn || titleBn,
    descriptionBn:
      typeof data.descriptionBn === 'string' ? data.descriptionBn.trim().slice(0, 500) : '',
    descriptionEn:
      typeof data.descriptionEn === 'string' ? data.descriptionEn.trim().slice(0, 500) : '',
    column,
    votes,
    sortOrder:
      typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
        ? Math.max(0, Math.floor(data.sortOrder))
        : 0,
    createdAt: toDate(data.createdAt),
  };
}

export function formatRelativeTimeLocalized(date: Date | null, lang: Language): string {
  if (!date) return lang === 'bn' ? 'সম্প্রতি' : 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return lang === 'bn' ? `${toBengaliDigits(diffMin)} মিনিট আগে` : `${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return lang === 'bn' ? `${toBengaliDigits(diffHr)} ঘণ্টা আগে` : `${diffHr}h ago`;
  }
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) {
    return lang === 'bn' ? `${toBengaliDigits(diffDay)} দিন আগে` : `${diffDay}d ago`;
  }
  const diffMon = Math.floor(diffDay / 30);
  return lang === 'bn' ? `${toBengaliDigits(diffMon)} মাস আগে` : `${diffMon}mo ago`;
}
