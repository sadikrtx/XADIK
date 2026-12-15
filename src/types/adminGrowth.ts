import type { AdminTabId } from '../pages/admin/adminUi';
import { isReferralCodeFormat, isSelfReferral } from '../utils/referral';

export type CouponType = 'percent' | 'fixed';

export interface Coupon {
  code: string;
  type: CouponType;
  value: number;
  minAmount: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string; // YYYY-MM-DD or ''
  active: boolean;
  isReferral?: boolean;
  ownerOrderId?: string;
  restrictedProductSlug?: string;
  restrictedCategory?: string;
  perCustomerLimit?: number;
  createdAt: Date | null;
}

export type CouponInvalidReason =
  | 'invalid'
  | 'expired'
  | 'minAmount'
  | 'exhausted'
  | 'selfReferral'
  | 'restricted';

export type CouponValidationResult =
  | {
      ok: true;
      coupon: Coupon;
      discountAmount: number;
      finalAmount: number;
    }
  | {
      ok: false;
      reason: CouponInvalidReason;
      minAmount?: number;
    };

export interface MediaItem {
  id: string;
  url: string;
  name: string;
  altText?: string;
  createdAt: Date | null;
}

export interface AlertSettings {
  newOrder: boolean;
  processingAging: boolean;
  agingHours: number;
  lowLicenseKeys: boolean;
  lowKeyThreshold: number;
  webhookUrl: string;
  emailAlertEnabled?: boolean;
  alertEmail?: string;
  dailySummaryEnabled?: boolean;
}

export const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  newOrder: true,
  processingAging: true,
  agingHours: 6,
  lowLicenseKeys: true,
  lowKeyThreshold: 3,
  webhookUrl: '',
  emailAlertEnabled: false,
  alertEmail: '',
  dailySummaryEnabled: false,
};

export interface AlertWebhookPayload {
  type: 'new_order' | 'processing_aging' | 'low_license_keys';
  orderId: string;
  productName: string;
  amount: number;
  buyerPhone: string;
}

export type AdminNotificationKind =
  | 'aging-order'
  | 'low-license'
  | 'unread-message'
  | 'pending-review';

export interface AdminNotificationItem {
  id: string;
  kind: AdminNotificationKind;
  title: string;
  subtitle: string;
  targetTab: AdminTabId;
  orderId?: string;
  productId?: string;
  messageId?: string;
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidCouponCodeFormat(code: string): boolean {
  return /^[A-Z0-9_-]{2,40}$/.test(code);
}

export function normalizeCoupon(docId: string, raw: unknown): Coupon | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const code = normalizeCouponCode(typeof data.code === 'string' ? data.code : docId);
  if (!code) return null;

  const type: CouponType = data.type === 'fixed' ? 'fixed' : 'percent';
  const value = typeof data.value === 'number' && Number.isFinite(data.value) ? data.value : 0;
  const minAmount =
    typeof data.minAmount === 'number' && Number.isFinite(data.minAmount) && data.minAmount > 0
      ? Math.floor(data.minAmount)
      : 0;
  const maxUses =
    typeof data.maxUses === 'number' && Number.isFinite(data.maxUses) && data.maxUses > 0
      ? Math.floor(data.maxUses)
      : 0;
  const usedCount =
    typeof data.usedCount === 'number' && Number.isFinite(data.usedCount) && data.usedCount > 0
      ? Math.floor(data.usedCount)
      : 0;

  let expiresAt = '';
  if (typeof data.expiresAt === 'string') {
    expiresAt = data.expiresAt.trim();
  } else if (data.expiresAt) {
    const parsed = toDate(data.expiresAt);
    if (parsed) {
      expiresAt = parsed.toISOString().slice(0, 10);
    }
  }

  const isReferral = Boolean(data.isReferral) || isReferralCodeFormat(code);
  const ownerOrderId = typeof data.ownerOrderId === 'string' ? data.ownerOrderId.trim() : '';
  const restrictedProductSlug =
    typeof data.restrictedProductSlug === 'string' ? data.restrictedProductSlug.trim().slice(0, 120) : '';
  const restrictedCategory =
    typeof data.restrictedCategory === 'string' ? data.restrictedCategory.trim().slice(0, 40) : '';
  const perCustomerLimit =
    typeof data.perCustomerLimit === 'number' && Number.isFinite(data.perCustomerLimit) && data.perCustomerLimit > 0
      ? Math.min(1000, Math.floor(data.perCustomerLimit))
      : 0;

  return {
    code,
    type,
    value,
    minAmount,
    maxUses,
    usedCount,
    expiresAt,
    active: Boolean(data.active),
    isReferral,
    ownerOrderId,
    ...(restrictedProductSlug ? { restrictedProductSlug } : {}),
    ...(restrictedCategory ? { restrictedCategory } : {}),
    ...(perCustomerLimit > 0 ? { perCustomerLimit } : {}),
    createdAt: toDate(data.createdAt),
  };
}

/**
 * Checks whether a YYYY-MM-DD expiry string has passed (end of day in Asia/Dhaka UTC+6).
 */
export function isCouponExpired(expiresAt: string | null | undefined, now: Date = new Date()): boolean {
  const clean = typeof expiresAt === 'string' ? expiresAt.trim() : '';
  if (!clean) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const endOfDayDhaka = new Date(`${clean}T23:59:59.999+06:00`);
    if (!Number.isNaN(endOfDayDhaka.getTime())) {
      return now.getTime() > endOfDayDhaka.getTime();
    }
  }
  const parsed = new Date(clean);
  if (Number.isNaN(parsed.getTime())) return false;
  return now.getTime() > parsed.getTime();
}

/**
 * Pure coupon validation + discount computation shared across Checkout, Orders Service, and tests.
 * Payable amount never drops below 1 BDT.
 */
export function validateCouponForAmount(
  coupon: Coupon | null,
  basePrice: number,
  now: Date = new Date(),
  buyerPhone: string = '',
  context?: { productSlug?: string; category?: string }
): CouponValidationResult {
  if (!coupon || !coupon.active || !Number.isFinite(coupon.value) || coupon.value <= 0) {
    return { ok: false, reason: 'invalid' };
  }

  if ((coupon.isReferral || isReferralCodeFormat(coupon.code)) && buyerPhone.trim()) {
    if (isSelfReferral(coupon.code, buyerPhone)) {
      return { ok: false, reason: 'selfReferral' };
    }
  }

  if (
    coupon.restrictedProductSlug &&
    context?.productSlug &&
    coupon.restrictedProductSlug.toLowerCase() !== context.productSlug.trim().toLowerCase()
  ) {
    return { ok: false, reason: 'restricted' };
  }

  if (
    coupon.restrictedCategory &&
    context?.category &&
    coupon.restrictedCategory.toLowerCase() !== context.category.trim().toLowerCase()
  ) {
    return { ok: false, reason: 'restricted' };
  }

  if (isCouponExpired(coupon.expiresAt, now)) {
    return { ok: false, reason: 'expired' };
  }

  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return { ok: false, reason: 'exhausted' };
  }

  if (coupon.minAmount > 0 && basePrice < coupon.minAmount) {
    return { ok: false, reason: 'minAmount', minAmount: coupon.minAmount };
  }

  const rawDiscount =
    coupon.type === 'percent'
      ? Math.round((basePrice * Math.min(100, coupon.value)) / 100)
      : Math.round(coupon.value);

  const maxDiscount = Math.max(0, Math.floor(basePrice) - 1);
  const discountAmount = Math.min(Math.max(0, rawDiscount), maxDiscount);
  const finalAmount = Math.max(1, basePrice - discountAmount);

  return {
    ok: true,
    coupon,
    discountAmount,
    finalAmount,
  };
}

export function normalizeMediaItem(id: string, raw: unknown): MediaItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const url = typeof data.url === 'string' ? data.url.trim() : '';
  if (!url) return null;
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const altText = typeof data.altText === 'string' ? data.altText.trim().slice(0, 240) : '';
  return {
    id,
    url,
    name: name || 'ছবি',
    ...(altText ? { altText } : {}),
    createdAt: toDate(data.createdAt),
  };
}

export function normalizeAlertSettings(raw: unknown): AlertSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_ALERT_SETTINGS };
  const data = raw as Record<string, unknown>;

  const agingHours =
    typeof data.agingHours === 'number' && Number.isFinite(data.agingHours) && data.agingHours >= 1
      ? Math.min(720, Math.floor(data.agingHours))
      : DEFAULT_ALERT_SETTINGS.agingHours;

  const lowKeyThreshold =
    typeof data.lowKeyThreshold === 'number' &&
    Number.isFinite(data.lowKeyThreshold) &&
    data.lowKeyThreshold >= 0
      ? Math.min(1000, Math.floor(data.lowKeyThreshold))
      : DEFAULT_ALERT_SETTINGS.lowKeyThreshold;

  return {
    newOrder: typeof data.newOrder === 'boolean' ? data.newOrder : DEFAULT_ALERT_SETTINGS.newOrder,
    processingAging:
      typeof data.processingAging === 'boolean'
        ? data.processingAging
        : DEFAULT_ALERT_SETTINGS.processingAging,
    agingHours,
    lowLicenseKeys:
      typeof data.lowLicenseKeys === 'boolean'
        ? data.lowLicenseKeys
        : DEFAULT_ALERT_SETTINGS.lowLicenseKeys,
    lowKeyThreshold,
    webhookUrl: typeof data.webhookUrl === 'string' ? data.webhookUrl.trim() : '',
    emailAlertEnabled: Boolean(data.emailAlertEnabled),
    alertEmail: typeof data.alertEmail === 'string' ? data.alertEmail.trim().slice(0, 160) : '',
    dailySummaryEnabled: Boolean(data.dailySummaryEnabled),
  };
}
