import type { DeliveryType } from './product';
import type { Language } from './settings';

export type OrderStatus = 'pending' | 'paid' | 'delivered' | 'failed' | 'refunded';
export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'upay';

export interface PaymentMethodMeta {
  id: PaymentMethod;
  label: string;
  brandTextClass: string;
}

export const PAYMENT_METHODS: readonly PaymentMethodMeta[] = [
  { id: 'bkash', label: 'bKash', brandTextClass: 'text-[#F472B6]' },
  { id: 'nagad', label: 'Nagad', brandTextClass: 'text-[#FB923C]' },
  { id: 'rocket', label: 'Rocket', brandTextClass: 'text-[#C084FC]' },
  { id: 'upay', label: 'Upay', brandTextClass: 'text-[#FACC15]' },
] as const;

export function getPaymentMethodLabel(method: string): string {
  const found = PAYMENT_METHODS.find((m) => m.id === method);
  return found ? found.label : method;
}

/**
 * Single constant for automatic `account` product activation delivery text.
 * Adjust this constant anytime to change the activation instructions.
 */
export const ACCOUNT_ACTIVATION_NOTE: Record<Language, string> = {
  bn: 'তোমার অ্যাকাউন্ট অ্যাক্টিভ করা হয়েছে — কেনার সময় দেওয়া ইমেইল/নম্বর দিয়ে লগইন করো। সমস্যা হলে WhatsApp-এ মেসেজ করো।',
  en: 'Your account has been activated — log in with the email/number you bought with. Message on WhatsApp if anything is wrong.',
};

export interface Order {
  orderId: string;
  productId: string;
  productSlug: string;
  productName: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  amount: number;
  couponCode: string;
  discountAmount: number;
  referralCode: string;
  deliveryType: DeliveryType;
  status: OrderStatus;
  payverifySessionId: string;
  paymentMethod: PaymentMethod | '';
  trxId: string;
  sender: string;
  deliveryInfo: string;
  manualOrder?: boolean;
  customerUid?: string;
  renewedFromOrderId?: string;
  expiresAt?: Date | null;
  lastReminderMilestone?: string;
  renewalReminderSentAt?: Date | null;
  renewalReminderCount?: number;
  referrerUid?: string;
  referralDiscountAmount?: number;
  campaignId?: string;
  campaignDiscountAmount?: number;
  bundleProductSlugs?: string[];
  bundleProductNames?: string[];
  reviewSubmittedAt?: Date | null;
  reviewReminderSentAt?: Date | null;
  reviewReminderCount?: number;
  createdAt: Date | null;
  paidAt: Date | null;
  deliveredAt: Date | null;
  refundedAt?: Date | null;
}

export interface PayVerifySession {
  sessionId: string;
  number: string;
  payablePaisa: number;
  method: PaymentMethod;
  expiresAt: string;
}

export type PayVerifyRemoteStatus = 'pending' | 'paid' | 'confirmed' | 'expired' | 'failed';

export interface PayVerifyStatusResponse {
  status: PayVerifyRemoteStatus;
  method?: string;
  number?: string;
  payablePaisa?: number;
  expiresAt?: string;
  trxId?: string;
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function normalizeOrder(orderId: string, raw: unknown): Order | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;

  const statusRaw = typeof data.status === 'string' ? data.status : 'pending';
  const status: OrderStatus =
    statusRaw === 'pending' ||
    statusRaw === 'paid' ||
    statusRaw === 'delivered' ||
    statusRaw === 'failed' ||
    statusRaw === 'refunded'
      ? statusRaw
      : 'pending';

  const methodRaw = typeof data.paymentMethod === 'string' ? data.paymentMethod : '';
  const paymentMethod: PaymentMethod | '' =
    methodRaw === 'bkash' ||
    methodRaw === 'nagad' ||
    methodRaw === 'rocket' ||
    methodRaw === 'upay'
      ? methodRaw
      : '';

  const deliveryRaw = typeof data.deliveryType === 'string' ? data.deliveryType : 'manual';
  const deliveryType: DeliveryType =
    deliveryRaw === 'download' ||
    deliveryRaw === 'license' ||
    deliveryRaw === 'account' ||
    deliveryRaw === 'manual'
      ? deliveryRaw
      : 'manual';

  const couponCode =
    typeof data.couponCode === 'string' ? data.couponCode.trim().toUpperCase() : '';
  const referralCode =
    typeof data.referralCode === 'string'
      ? data.referralCode.trim().toUpperCase()
      : /^REF-[0-9]{4}$/.test(couponCode)
      ? couponCode
      : '';

  const customerUid =
    typeof data.customerUid === 'string' && data.customerUid.trim().length > 0
      ? data.customerUid.trim().slice(0, 128)
      : undefined;
  const renewedFromOrderId =
    typeof data.renewedFromOrderId === 'string' &&
    /^XD-[0-9]{6}$/.test(data.renewedFromOrderId.trim().toUpperCase())
      ? data.renewedFromOrderId.trim().toUpperCase()
      : undefined;
  const lastReminderMilestone =
    typeof data.lastReminderMilestone === 'string' && data.lastReminderMilestone.trim().length > 0
      ? data.lastReminderMilestone.trim().slice(0, 20)
      : undefined;
  const renewalReminderCount =
    typeof data.renewalReminderCount === 'number' &&
    Number.isFinite(data.renewalReminderCount) &&
    data.renewalReminderCount >= 0
      ? Math.floor(data.renewalReminderCount)
      : undefined;

  const referrerUid =
    typeof data.referrerUid === 'string' && data.referrerUid.trim()
      ? data.referrerUid.trim().slice(0, 128)
      : undefined;
  const referralDiscountAmount =
    typeof data.referralDiscountAmount === 'number' &&
    Number.isFinite(data.referralDiscountAmount) &&
    data.referralDiscountAmount > 0
      ? Math.round(data.referralDiscountAmount)
      : undefined;
  const campaignId =
    typeof data.campaignId === 'string' && data.campaignId.trim()
      ? data.campaignId.trim().slice(0, 128)
      : undefined;
  const campaignDiscountAmount =
    typeof data.campaignDiscountAmount === 'number' &&
    Number.isFinite(data.campaignDiscountAmount) &&
    data.campaignDiscountAmount > 0
      ? Math.round(data.campaignDiscountAmount)
      : undefined;
  const bundleProductSlugs = Array.isArray(data.bundleProductSlugs)
    ? data.bundleProductSlugs
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 100))
        .slice(0, 12)
    : undefined;
  const bundleProductNames = Array.isArray(data.bundleProductNames)
    ? data.bundleProductNames
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 140))
        .slice(0, 12)
    : undefined;
  const reviewReminderCount =
    typeof data.reviewReminderCount === 'number' &&
    Number.isFinite(data.reviewReminderCount) &&
    data.reviewReminderCount >= 0
      ? Math.floor(data.reviewReminderCount)
      : undefined;

  return {
    orderId,
    productId: typeof data.productId === 'string' ? data.productId : '',
    productSlug: typeof data.productSlug === 'string' ? data.productSlug : '',
    productName: typeof data.productName === 'string' ? data.productName : '',
    buyerName: typeof data.buyerName === 'string' ? data.buyerName : '',
    buyerPhone: typeof data.buyerPhone === 'string' ? data.buyerPhone : '',
    buyerEmail: typeof data.buyerEmail === 'string' ? data.buyerEmail : '',
    amount: typeof data.amount === 'number' && Number.isFinite(data.amount) ? data.amount : 0,
    couponCode,
    discountAmount:
      typeof data.discountAmount === 'number' &&
      Number.isFinite(data.discountAmount) &&
      data.discountAmount > 0
        ? data.discountAmount
        : 0,
    referralCode,
    deliveryType,
    status,
    payverifySessionId:
      typeof data.payverifySessionId === 'string' ? data.payverifySessionId : '',
    paymentMethod,
    trxId: typeof data.trxId === 'string' ? data.trxId : '',
    sender: typeof data.sender === 'string' ? data.sender : '',
    deliveryInfo: typeof data.deliveryInfo === 'string' ? data.deliveryInfo : '',
    ...(typeof data.manualOrder === 'boolean' ? { manualOrder: data.manualOrder } : {}),
    ...(customerUid ? { customerUid } : {}),
    ...(renewedFromOrderId ? { renewedFromOrderId } : {}),
    ...(data.expiresAt !== undefined ? { expiresAt: toDate(data.expiresAt) } : {}),
    ...(lastReminderMilestone ? { lastReminderMilestone } : {}),
    ...(data.renewalReminderSentAt !== undefined
      ? { renewalReminderSentAt: toDate(data.renewalReminderSentAt) }
      : {}),
    ...(renewalReminderCount !== undefined ? { renewalReminderCount } : {}),
    ...(referrerUid ? { referrerUid } : {}),
    ...(referralDiscountAmount !== undefined ? { referralDiscountAmount } : {}),
    ...(campaignId ? { campaignId } : {}),
    ...(campaignDiscountAmount !== undefined ? { campaignDiscountAmount } : {}),
    ...(bundleProductSlugs && bundleProductSlugs.length > 0 ? { bundleProductSlugs } : {}),
    ...(bundleProductNames && bundleProductNames.length > 0 ? { bundleProductNames } : {}),
    ...(data.reviewSubmittedAt !== undefined ? { reviewSubmittedAt: toDate(data.reviewSubmittedAt) } : {}),
    ...(data.reviewReminderSentAt !== undefined ? { reviewReminderSentAt: toDate(data.reviewReminderSentAt) } : {}),
    ...(reviewReminderCount !== undefined ? { reviewReminderCount } : {}),
    createdAt: toDate(data.createdAt),
    paidAt: toDate(data.paidAt),
    deliveredAt: toDate(data.deliveredAt),
    refundedAt: toDate(data.refundedAt),
  };
}
