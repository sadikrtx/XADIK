import type { Order } from './order';
import type { Product } from './product';
import type { Review } from './review';
import type { ReferralSettings } from './settings';
import { normalizeOrderPhone } from '../utils/format';
import { isSelfReferral } from '../utils/referral';

export type CommissionStatus = 'pending' | 'approved' | 'paid' | 'reversed';
export type PayoutMethod = 'bkash' | 'nagad';
export type PayoutStatus = 'pending' | 'approved' | 'paid' | 'rejected';

export interface AffiliateProfile {
  code: string;
  ownerUid: string;
  displayName: string;
  ownerPhone: string;
  ownerEmail: string;
  clicks: number;
  signups: number;
  paidOrders: number;
  totalEarned: number;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ReferralCommission {
  id: string;
  orderId: string;
  referrerUid: string;
  referralCode: string;
  buyerUid: string;
  buyerPhone: string;
  buyerEmail: string;
  productId: string;
  productSlug: string;
  productName: string;
  category: string;
  orderAmount: number;
  commissionAmount: number;
  status: CommissionStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface PayoutRequest {
  id: string;
  uid: string;
  affiliateCode: string;
  customerName: string;
  customerEmail: string;
  method: PayoutMethod;
  accountNumber: string;
  amount: number;
  status: PayoutStatus;
  adminNote: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export type CampaignType = 'flash_sale' | 'bundle';
export type CampaignScope = 'product' | 'category' | 'all';

export interface Campaign {
  id: string;
  type: CampaignType;
  titleBn: string;
  titleEn: string;
  active: boolean;
  targetScope: CampaignScope;
  productSlug: string;
  productCategory: string;
  discountPercent: number;
  startAt: Date | null;
  endAt: Date | null;
  bundleProductSlugs: string[];
  bundlePrice: number;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export type AbandonedCheckoutStatus = 'pending' | 'reminded' | 'converted' | 'dismissed';

export interface AbandonedCheckout {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  amount: number;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  consent: boolean;
  status: AbandonedCheckoutStatus;
  remindedAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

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

export function normalizeAffiliateCodeInput(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

/**
 * Generates a deterministic, URL-safe affiliate referral code from a Firebase Auth UID.
 * Avoids collision with legacy REF-XXXX phone suffix coupons.
 */
export function generateAffiliateCodeForUid(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  let hash = 2166136261;
  for (let i = 0; i < uid.length; i += 1) {
    hash ^= uid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  const prefix = (clean.slice(0, 2) || 'XD').padEnd(2, 'X');
  return `XD${prefix}${suffix}`;
}

export function normalizeAffiliateProfile(
  docId: string,
  raw: unknown
): AffiliateProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const code = normalizeAffiliateCodeInput(typeof d.code === 'string' ? d.code : docId);
  const ownerUid = typeof d.ownerUid === 'string' ? d.ownerUid.trim() : '';
  if (!code || !ownerUid) return null;

  return {
    code,
    ownerUid: ownerUid.slice(0, 128),
    displayName: typeof d.displayName === 'string' ? d.displayName.trim().slice(0, 120) : '',
    ownerPhone: typeof d.ownerPhone === 'string' ? d.ownerPhone.trim().slice(0, 30) : '',
    ownerEmail: typeof d.ownerEmail === 'string' ? d.ownerEmail.trim().toLowerCase().slice(0, 160) : '',
    clicks: typeof d.clicks === 'number' && Number.isFinite(d.clicks) ? Math.max(0, Math.floor(d.clicks)) : 0,
    signups: typeof d.signups === 'number' && Number.isFinite(d.signups) ? Math.max(0, Math.floor(d.signups)) : 0,
    paidOrders: typeof d.paidOrders === 'number' && Number.isFinite(d.paidOrders) ? Math.max(0, Math.floor(d.paidOrders)) : 0,
    totalEarned: typeof d.totalEarned === 'number' && Number.isFinite(d.totalEarned) ? Math.max(0, Math.round(d.totalEarned)) : 0,
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
  };
}

export function normalizeReferralCommission(
  docId: string,
  raw: unknown
): ReferralCommission | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const orderId = typeof d.orderId === 'string' ? d.orderId.trim().toUpperCase() : docId;
  const referrerUid = typeof d.referrerUid === 'string' ? d.referrerUid.trim() : '';
  if (!orderId || !referrerUid) return null;

  const statusRaw = typeof d.status === 'string' ? d.status : 'pending';
  const status: CommissionStatus =
    statusRaw === 'approved' || statusRaw === 'paid' || statusRaw === 'reversed'
      ? statusRaw
      : 'pending';

  return {
    id: docId,
    orderId,
    referrerUid,
    referralCode: normalizeAffiliateCodeInput(typeof d.referralCode === 'string' ? d.referralCode : ''),
    buyerUid: typeof d.buyerUid === 'string' ? d.buyerUid.trim() : '',
    buyerPhone: typeof d.buyerPhone === 'string' ? d.buyerPhone.trim() : '',
    buyerEmail: typeof d.buyerEmail === 'string' ? d.buyerEmail.trim().toLowerCase() : '',
    productId: typeof d.productId === 'string' ? d.productId : '',
    productSlug: typeof d.productSlug === 'string' ? d.productSlug : '',
    productName: typeof d.productName === 'string' ? d.productName : '',
    category: typeof d.category === 'string' ? d.category : '',
    orderAmount:
      typeof d.orderAmount === 'number' && Number.isFinite(d.orderAmount)
        ? Math.max(0, Math.round(d.orderAmount))
        : 0,
    commissionAmount:
      typeof d.commissionAmount === 'number' && Number.isFinite(d.commissionAmount)
        ? Math.max(0, Math.round(d.commissionAmount))
        : 0,
    status,
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
  };
}

export function normalizePayoutRequest(docId: string, raw: unknown): PayoutRequest | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const uid = typeof d.uid === 'string' ? d.uid.trim() : '';
  if (!uid) return null;

  const method: PayoutMethod = d.method === 'nagad' ? 'nagad' : 'bkash';
  const statusRaw = typeof d.status === 'string' ? d.status : 'pending';
  const status: PayoutStatus =
    statusRaw === 'approved' || statusRaw === 'paid' || statusRaw === 'rejected'
      ? statusRaw
      : 'pending';

  return {
    id: docId,
    uid,
    affiliateCode: normalizeAffiliateCodeInput(typeof d.affiliateCode === 'string' ? d.affiliateCode : ''),
    customerName: typeof d.customerName === 'string' ? d.customerName.trim().slice(0, 120) : '',
    customerEmail: typeof d.customerEmail === 'string' ? d.customerEmail.trim().slice(0, 160) : '',
    method,
    accountNumber: typeof d.accountNumber === 'string' ? d.accountNumber.trim().slice(0, 30) : '',
    amount:
      typeof d.amount === 'number' && Number.isFinite(d.amount)
        ? Math.max(0, Math.round(d.amount))
        : 0,
    status,
    adminNote: typeof d.adminNote === 'string' ? d.adminNote.trim().slice(0, 500) : '',
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
  };
}

export function normalizeCampaign(docId: string, raw: unknown): Campaign | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const type: CampaignType = d.type === 'bundle' ? 'bundle' : 'flash_sale';
  const targetScope: CampaignScope =
    d.targetScope === 'category' || d.targetScope === 'all' ? d.targetScope : 'product';

  const bundleProductSlugs = Array.isArray(d.bundleProductSlugs)
    ? d.bundleProductSlugs
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 100))
        .slice(0, 12)
    : [];

  return {
    id: docId,
    type,
    titleBn: typeof d.titleBn === 'string' ? d.titleBn.trim().slice(0, 140) : '',
    titleEn: typeof d.titleEn === 'string' ? d.titleEn.trim().slice(0, 140) : '',
    active: Boolean(d.active),
    targetScope,
    productSlug: typeof d.productSlug === 'string' ? d.productSlug.trim().slice(0, 100) : '',
    productCategory: typeof d.productCategory === 'string' ? d.productCategory.trim().slice(0, 40) : '',
    discountPercent:
      typeof d.discountPercent === 'number' && Number.isFinite(d.discountPercent)
        ? Math.max(0, Math.min(90, Math.round(d.discountPercent)))
        : 0,
    startAt: toDate(d.startAt),
    endAt: toDate(d.endAt),
    bundleProductSlugs,
    bundlePrice:
      typeof d.bundlePrice === 'number' && Number.isFinite(d.bundlePrice)
        ? Math.max(0, Math.round(d.bundlePrice))
        : 0,
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
  };
}

export function normalizeAbandonedCheckout(
  docId: string,
  raw: unknown
): AbandonedCheckout | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const buyerPhone = typeof d.buyerPhone === 'string' ? d.buyerPhone.trim() : '';
  if (!buyerPhone) return null;
  const statusRaw = typeof d.status === 'string' ? d.status : 'pending';
  const status: AbandonedCheckoutStatus =
    statusRaw === 'reminded' || statusRaw === 'converted' || statusRaw === 'dismissed'
      ? statusRaw
      : 'pending';

  return {
    id: docId,
    productId: typeof d.productId === 'string' ? d.productId : '',
    productSlug: typeof d.productSlug === 'string' ? d.productSlug : '',
    productName: typeof d.productName === 'string' ? d.productName : '',
    amount: typeof d.amount === 'number' && Number.isFinite(d.amount) ? Math.max(0, Math.round(d.amount)) : 0,
    buyerName: typeof d.buyerName === 'string' ? d.buyerName.trim().slice(0, 120) : '',
    buyerPhone,
    buyerEmail: typeof d.buyerEmail === 'string' ? d.buyerEmail.trim().slice(0, 160) : '',
    consent: Boolean(d.consent),
    status,
    remindedAt: toDate(d.remindedAt),
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
  };
}

/**
 * Checks whether owner configured any non-zero commission or buyer discount rate.
 * Empty/0 hides promises and shows honest tracking-only wording.
 */
export function hasOwnerConfiguredReferralRates(settings?: ReferralSettings | null): {
  hasCommissionRate: boolean;
  hasBuyerDiscount: boolean;
  anyConfigured: boolean;
} {
  if (!settings || !settings.enabled) {
    return { hasCommissionRate: false, hasBuyerDiscount: false, anyConfigured: false };
  }
  const hasDefaultComm = Number(settings.defaultCommissionValue || 0) > 0;
  const hasCatComm = Object.values(settings.categoryCommissions ?? {}).some(
    (rule) => Number(rule?.value || 0) > 0
  );
  const hasCommissionRate = hasDefaultComm || hasCatComm;
  const hasBuyerDiscount =
    settings.buyerDiscountType !== 'none' && Number(settings.buyerDiscountValue || 0) > 0;
  return {
    hasCommissionRate,
    hasBuyerDiscount,
    anyConfigured: hasCommissionRate || hasBuyerDiscount,
  };
}

/**
 * Resolves the effective commission rule for a product category from owner settings.
 */
export function resolveCategoryCommissionRule(
  category: string,
  settings?: ReferralSettings | null
): { type: 'percent' | 'fixed'; value: number } {
  if (!settings || !settings.enabled) {
    return { type: 'percent', value: 0 };
  }
  const catRule = settings.categoryCommissions?.[category];
  if (catRule && Number.isFinite(catRule.value) && catRule.value > 0) {
    return {
      type: catRule.type === 'fixed' ? 'fixed' : 'percent',
      value: Math.round(catRule.value),
    };
  }
  return {
    type: settings.defaultCommissionType === 'fixed' ? 'fixed' : 'percent',
    value:
      Number.isFinite(settings.defaultCommissionValue) && settings.defaultCommissionValue > 0
        ? Math.round(settings.defaultCommissionValue)
        : 0,
  };
}

/**
 * Computes referral commission earned by a referrer on a paid/delivered order.
 */
export function computeReferralCommission(
  orderAmount: number,
  category: string,
  settings?: ReferralSettings | null
): number {
  if (!settings || !settings.enabled || !Number.isFinite(orderAmount) || orderAmount <= 0) {
    return 0;
  }
  const rule = resolveCategoryCommissionRule(category, settings);
  if (rule.value <= 0) return 0;

  if (rule.type === 'fixed') {
    return Math.min(Math.round(orderAmount), Math.max(0, Math.round(rule.value)));
  }
  const pct = Math.min(90, Math.max(0, rule.value));
  return Math.round((orderAmount * pct) / 100);
}

/**
 * Computes referral buyer discount for Checkout (returns 0 when rate is 0 or type is 'none').
 * Final payable price never drops below 1 BDT.
 */
export function computeReferralBuyerDiscount(
  baseAmount: number,
  settings?: ReferralSettings | null
): number {
  if (
    !settings ||
    !settings.enabled ||
    settings.buyerDiscountType === 'none' ||
    !Number.isFinite(settings.buyerDiscountValue) ||
    settings.buyerDiscountValue <= 0 ||
    !Number.isFinite(baseAmount) ||
    baseAmount <= 1
  ) {
    return 0;
  }

  const raw =
    settings.buyerDiscountType === 'fixed'
      ? Math.round(settings.buyerDiscountValue)
      : Math.round((baseAmount * Math.min(90, settings.buyerDiscountValue)) / 100);

  return Math.max(0, Math.min(Math.floor(baseAmount) - 1, raw));
}

/**
 * Strict anti-fraud self-referral detector checking UID, email, normalized phone, and legacy REF-XXXX suffix.
 */
export function isSelfReferralMatch(params: {
  referralCode?: string;
  referrerUid?: string;
  referrerEmail?: string;
  referrerPhone?: string;
  buyerUid?: string;
  buyerEmail?: string;
  buyerPhone?: string;
}): boolean {
  const {
    referralCode = '',
    referrerUid = '',
    referrerEmail = '',
    referrerPhone = '',
    buyerUid = '',
    buyerEmail = '',
    buyerPhone = '',
  } = params;

  if (referrerUid && buyerUid && referrerUid.trim() === buyerUid.trim()) {
    return true;
  }
  const cleanRefEmail = referrerEmail.trim().toLowerCase();
  const cleanBuyerEmail = buyerEmail.trim().toLowerCase();
  if (cleanRefEmail && cleanBuyerEmail && cleanRefEmail === cleanBuyerEmail) {
    return true;
  }

  const cleanRefPhone = normalizeOrderPhone(referrerPhone);
  const cleanBuyerPhone = normalizeOrderPhone(buyerPhone);
  if (cleanRefPhone && cleanBuyerPhone && cleanRefPhone === cleanBuyerPhone) {
    return true;
  }

  if (referralCode && cleanBuyerPhone && isSelfReferral(referralCode, cleanBuyerPhone)) {
    return true;
  }

  return false;
}

export interface WalletSummary {
  pendingBalance: number;
  approvedEarned: number;
  paidOutBalance: number;
  reservedPayouts: number;
  withdrawableBalance: number;
  minPayoutAmount: number;
  canRequestPayout: boolean;
}

/**
 * Computes consistent customer referral wallet balances from real commission & payout ledgers.
 */
export function computeWalletSummary(
  commissions: ReferralCommission[],
  payouts: PayoutRequest[],
  minPayoutAmount: number = 500
): WalletSummary {
  let pendingBalance = 0;
  let approvedEarned = 0;

  for (const c of commissions) {
    if (c.status === 'pending') pendingBalance += c.commissionAmount;
    if (c.status === 'approved' || c.status === 'paid') {
      approvedEarned += c.commissionAmount;
    }
  }

  let reservedPayouts = 0;
  let paidOutBalance = 0;
  for (const p of payouts) {
    if (p.status === 'pending' || p.status === 'approved') {
      reservedPayouts += p.amount;
    } else if (p.status === 'paid') {
      paidOutBalance += p.amount;
    }
  }

  const withdrawableBalance = Math.max(0, approvedEarned - reservedPayouts - paidOutBalance);
  const cleanMin = Math.max(10, Math.round(minPayoutAmount || 500));

  return {
    pendingBalance,
    approvedEarned,
    paidOutBalance,
    reservedPayouts,
    withdrawableBalance,
    minPayoutAmount: cleanMin,
    canRequestPayout: withdrawableBalance >= cleanMin,
  };
}

export interface ActiveFlashSaleMatch {
  campaign: Campaign;
  discountPercent: number;
  effectivePrice: number;
  discountAmount: number;
  endsAt: Date;
}

/**
 * Returns active Flash Sale match for a product at timestamp `now`.
 * Returns null immediately when inactive, outside [startAt, endAt), or expired (now >= endAt).
 */
export function getActiveFlashSaleForProduct(
  product: Pick<Product, 'slug' | 'category' | 'price'>,
  campaigns: Campaign[],
  now: Date = new Date()
): ActiveFlashSaleMatch | null {
  if (!Number.isFinite(product.price) || product.price <= 0) return null;
  const nowMs = now.getTime();
  let best: ActiveFlashSaleMatch | null = null;

  for (const c of campaigns) {
    if (c.type !== 'flash_sale' || !c.active) continue;
    if (c.discountPercent < 1 || c.discountPercent > 90) continue;
    if (!c.endAt || c.endAt.getTime() <= nowMs) continue;
    if (c.startAt && c.startAt.getTime() > nowMs) continue;

    const matchesScope =
      c.targetScope === 'all' ||
      (c.targetScope === 'product' && c.productSlug === product.slug) ||
      (c.targetScope === 'category' && c.productCategory === product.category);

    if (!matchesScope) continue;

    const effectivePrice = Math.max(
      1,
      Math.round((product.price * (100 - c.discountPercent)) / 100)
    );
    const discountAmount = Math.max(0, product.price - effectivePrice);

    if (!best || discountAmount > best.discountAmount) {
      best = {
        campaign: c,
        discountPercent: c.discountPercent,
        effectivePrice,
        discountAmount,
        endsAt: c.endAt,
      };
    }
  }

  return best;
}

export function formatFlashCountdown(endsAt: Date, now: Date = new Date()): string {
  const totalSec = Math.max(0, Math.floor((endsAt.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export interface ActiveBundleOffer {
  campaign: Campaign;
  products: Product[];
  originalTotal: number;
  bundlePrice: number;
  savings: number;
  savingsPercent: number;
}

/**
 * Returns active Bundle offers whose products are active & valid at timestamp `now`.
 */
export function getActiveBundles(
  campaigns: Campaign[],
  products: Product[],
  now: Date = new Date()
): ActiveBundleOffer[] {
  const nowMs = now.getTime();
  const bySlug = new Map<string, Product>();
  for (const p of products) {
    if (p.active) bySlug.set(p.slug, p);
  }

  const results: ActiveBundleOffer[] = [];
  for (const c of campaigns) {
    if (c.type !== 'bundle' || !c.active || c.bundlePrice <= 0) continue;
    if (c.endAt && c.endAt.getTime() <= nowMs) continue;
    if (c.startAt && c.startAt.getTime() > nowMs) continue;

    const matchedProducts = c.bundleProductSlugs
      .map((slug) => bySlug.get(slug))
      .filter((p): p is Product => Boolean(p));

    if (matchedProducts.length < 2) continue;

    const originalTotal = matchedProducts.reduce(
      (sum, p) => sum + (Number.isFinite(p.price) && p.price > 0 ? p.price : 0),
      0
    );
    const savings = Math.max(0, originalTotal - c.bundlePrice);
    const savingsPercent =
      originalTotal > 0 ? Math.round((savings / originalTotal) * 100) : 0;

    results.push({
      campaign: c,
      products: matchedProducts,
      originalTotal,
      bundlePrice: c.bundlePrice,
      savings,
      savingsPercent,
    });
  }

  return results;
}

export interface ProductRatingSummary {
  avg: number;
  count: number;
}

/**
 * Computes real per-product rating average & count strictly from approved reviews.
 * Products with 0 approved reviews do not get an entry (honest empty = hidden).
 */
export function computeRealProductRatings(
  reviews: Review[]
): Record<string, ProductRatingSummary> {
  const accum = new Map<string, { sum: number; count: number }>();

  for (const r of reviews) {
    if (r.status !== 'approved') continue;
    const rating = Math.max(1, Math.min(5, Math.round(r.rating || 5)));

    const keys = new Set<string>();
    if (r.productId.trim()) keys.add(r.productId.trim());
    if (r.productName.trim()) keys.add(`name:${r.productName.trim().toLowerCase()}`);

    for (const k of keys) {
      const prev = accum.get(k) ?? { sum: 0, count: 0 };
      prev.sum += rating;
      prev.count += 1;
      accum.set(k, prev);
    }
  }

  const result: Record<string, ProductRatingSummary> = {};
  for (const [k, v] of accum.entries()) {
    if (v.count > 0) {
      result[k] = {
        avg: Math.round((v.sum / v.count) * 10) / 10,
        count: v.count,
      };
    }
  }
  return result;
}

export function getRatingForProduct(
  product: Pick<Product, 'id' | 'slug' | 'name'>,
  ratingsMap: Record<string, ProductRatingSummary>
): ProductRatingSummary | null {
  return (
    ratingsMap[product.id] ||
    ratingsMap[product.slug] ||
    ratingsMap[`name:${product.name.trim().toLowerCase()}`] ||
    null
  );
}

/**
 * Filters abandoned checkouts that have explicit opt-in consent, valid phone, pending status,
 * and are unpaid after >= minAgeMinutes (default 60 minutes = 1 hour).
 */
export function getEligibleAbandonedCheckouts(
  items: AbandonedCheckout[],
  now: Date = new Date(),
  minAgeMinutes: number = 60
): AbandonedCheckout[] {
  const cutoffMs = now.getTime() - minAgeMinutes * 60_000;
  return items.filter(
    (item) =>
      item.consent === true &&
      item.status === 'pending' &&
      Boolean(normalizeOrderPhone(item.buyerPhone)) &&
      item.createdAt !== null &&
      item.createdAt.getTime() <= cutoffMs
  );
}

export interface ReviewRequestQueueItem {
  order: Order;
  daysSinceDelivery: number;
  isOverdue3d: boolean;
}

/**
 * Lists delivered orders that do not yet have a verified/linked review.
 * Flags entries >= 3 days post-delivery for priority WhatsApp follow-up.
 */
export function getReviewRequestQueue(
  orders: Order[],
  reviews: Review[],
  now: Date = new Date()
): ReviewRequestQueueItem[] {
  const reviewedOrderIds = new Set<string>();
  for (const r of reviews) {
    if (r.orderId) reviewedOrderIds.add(r.orderId.toUpperCase());
  }

  const nowMs = now.getTime();
  const list: ReviewRequestQueueItem[] = [];

  for (const order of orders) {
    if (order.status !== 'delivered') continue;
    if (order.reviewSubmittedAt || reviewedOrderIds.has(order.orderId.toUpperCase())) {
      continue;
    }
    const anchor = order.deliveredAt || order.paidAt || order.createdAt;
    const daysSinceDelivery = anchor
      ? Math.max(0, Math.floor((nowMs - anchor.getTime()) / 86_400_000))
      : 0;
    list.push({
      order,
      daysSinceDelivery,
      isOverdue3d: daysSinceDelivery >= 3,
    });
  }

  list.sort((a, b) => {
    if (a.isOverdue3d !== b.isOverdue3d) return a.isOverdue3d ? -1 : 1;
    return b.daysSinceDelivery - a.daysSinceDelivery;
  });

  return list;
}

export function buildReviewReminderWhatsAppUrl(order: Order): string {
  const digits = normalizeOrderPhone(order.buyerPhone);
  const waNumber = /^01[3-9][0-9]{8}$/.test(digits)
    ? `88${digits}`
    : order.buyerPhone.replace(/\D/g, '');
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://xadik-bd.web.app';
  const reviewUrl = `${origin}/portal`;
  const text = `আসসালামু আলাইকুম ${order.buyerName},\nআপনার "${order.productName}" (অর্ডার #${order.orderId}) ডেলিভারি সম্পন্ন হয়েছে।\nপ্রোডাক্টটি ব্যবহার করে কেমন লাগলো? ১ মিনিট সময় নিয়ে আপনার মূল্যবান রিভিউটি দিন:\n${reviewUrl}\n\n— XADIK`;
  if (!waNumber) return `https://wa.me/?text=${encodeURIComponent(text)}`;
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
}

export function buildAbandonedCheckoutWhatsAppUrl(item: AbandonedCheckout): string {
  const digits = normalizeOrderPhone(item.buyerPhone);
  const waNumber = /^01[3-9][0-9]{8}$/.test(digits)
    ? `88${digits}`
    : item.buyerPhone.replace(/\D/g, '');
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://xadik-bd.web.app';
  const checkoutUrl = `${origin}/checkout/${encodeURIComponent(item.productSlug)}`;
  const text = `আসসালামু আলাইকুম ${item.buyerName || 'ভাই/আপু'},\nআপনি "${item.productName}" (৳${item.amount}) নেওয়ার জন্য চেকআউট শুরু করেছিলেন।\nকোনো সাহায্য লাগলে জানাবেন অথবা নিচের লিংক থেকে পেমেন্ট সম্পন্ন করতে পারবেন:\n${checkoutUrl}\n\n— XADIK`;
  if (!waNumber) return `https://wa.me/?text=${encodeURIComponent(text)}`;
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
}
