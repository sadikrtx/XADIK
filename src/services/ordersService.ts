import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { normalizeOrder, type Order, type PaymentMethod } from '../types/order';
import type { Product } from '../types/product';
import { isValidEmail, isValidOrderPhone, normalizeOrderPhone } from '../utils/format';
import { getCouponByCode } from './couponsService';
import { getProductBySlugFresh } from './productsService';
import { normalizeCouponCode, validateCouponForAmount } from '../types/adminGrowth';
import {
  computeReferralBuyerDiscount,
  getActiveFlashSaleForProduct,
  isSelfReferralMatch,
  normalizeAffiliateCodeInput,
  normalizeCampaign,
  type Campaign,
} from '../types/growthCampaigns';
import {
  getCampaignFreshById,
  getStoredReferralCode,
  markFirstOrderPhoneClaimed,
  resolveAffiliateProfile,
} from './growthService';
import { getSiteSettingsFresh } from './adminService';

const ORDERS_COLLECTION = 'orders';
const ORDER_ID_PATTERN = /^XD-[0-9]{6}$/;

export class CheckoutOrderError extends Error {
  code:
    | 'PRODUCT_UNAVAILABLE'
    | 'PRICE_NOT_SET'
    | 'INVALID_INPUT'
    | 'INVALID_COUPON'
    | 'ORDER_CREATE_FAILED';

  constructor(
    code:
      | 'PRODUCT_UNAVAILABLE'
      | 'PRICE_NOT_SET'
      | 'INVALID_INPUT'
      | 'INVALID_COUPON'
      | 'ORDER_CREATE_FAILED',
    message: string
  ) {
    super(message);
    this.name = 'CheckoutOrderError';
    this.code = code;
  }
}

export interface CreatePendingOrderInput {
  productSlug: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  couponCode?: string;
  renewedFromOrderId?: string;
  campaignId?: string;
  bundleProductSlugs?: string[];
  referralCode?: string;
  explicitReferralCode?: string;
}

export interface CreatedOrderResult {
  orderId: string;
  product: Product;
  amount: number;
  couponCode: string;
  discountAmount: number;
  referralCode: string;
  referrerUid?: string;
  referralDiscountAmount?: number;
  campaignId?: string;
  campaignDiscountAmount?: number;
  bundleProductSlugs?: string[];
  bundleProductNames?: string[];
}

function randomSixDigits(): string {
  const bytes = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    const num = 100000 + (bytes[0] % 900000);
    return String(num);
  }
  const num = 100000 + Math.floor(Math.random() * 900000);
  return String(num);
}

/**
 * Generates a unique orderId in the format `XD-######` and confirms it does not exist yet in Firestore.
 */
export async function generateUniqueOrderId(): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = `XD-${randomSixDigits()}`;
    const orderRef = doc(db, ORDERS_COLLECTION, candidate);
    try {
      const existingSnap = await getDoc(orderRef);
      if (!existingSnap.exists()) {
        return candidate;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${ORDERS_COLLECTION}/${candidate}`);
    }
  }
  throw new CheckoutOrderError(
    'ORDER_CREATE_FAILED',
    'Could not allocate a unique order ID after multiple attempts.'
  );
}

/**
 * Creates ONE pending order document in Firestore BEFORE any payment step.
 * Always reads products, active campaigns, affiliate profiles, and coupons FRESH from Firestore.
 */
export async function createPendingOrder(
  input: CreatePendingOrderInput
): Promise<CreatedOrderResult> {
  const buyerName = input.buyerName.trim().slice(0, 120);
  const buyerPhone = normalizeOrderPhone(input.buyerPhone);
  const buyerEmail = input.buyerEmail.trim().toLowerCase().slice(0, 160);

  if (!buyerName || !isValidOrderPhone(buyerPhone) || !isValidEmail(buyerEmail)) {
    throw new CheckoutOrderError('INVALID_INPUT', 'Buyer details are invalid.');
  }

  const freshProduct = await getProductBySlugFresh(input.productSlug);
  if (!freshProduct || !freshProduct.active) {
    throw new CheckoutOrderError('PRODUCT_UNAVAILABLE', 'Product is unavailable or inactive.');
  }

  const now = new Date();
  let appliedCampaignId = '';
  let campaignDiscountAmount = 0;
  let bundleProductSlugs: string[] = [];
  let bundleProductNames: string[] = [];
  let orderProductName = freshProduct.name.slice(0, 140);
  let baseAfterCampaign = freshProduct.price;

  const isBundleOrder =
    Boolean(input.campaignId) &&
    Array.isArray(input.bundleProductSlugs) &&
    input.bundleProductSlugs.length >= 2;

  if (isBundleOrder && input.campaignId) {
    const campaign = await getCampaignFreshById(input.campaignId);
    if (
      !campaign ||
      campaign.type !== 'bundle' ||
      !campaign.active ||
      campaign.bundlePrice <= 0 ||
      (campaign.endAt && campaign.endAt.getTime() <= now.getTime()) ||
      (campaign.startAt && campaign.startAt.getTime() > now.getTime()) ||
      campaign.bundleProductSlugs.length < 2
    ) {
      throw new CheckoutOrderError('PRODUCT_UNAVAILABLE', 'Bundle campaign is no longer active.');
    }

    const loadedBundleProducts = (
      await Promise.all(campaign.bundleProductSlugs.map((slug) => getProductBySlugFresh(slug)))
    ).filter((p): p is Product => Boolean(p && p.active));

    if (loadedBundleProducts.length < 2) {
      throw new CheckoutOrderError('PRODUCT_UNAVAILABLE', 'Bundle products are unavailable.');
    }

    const originalTotal = loadedBundleProducts.reduce(
      (sum, p) => sum + (Number.isFinite(p.price) && p.price > 0 ? p.price : 0),
      0
    );

    appliedCampaignId = campaign.id;
    bundleProductSlugs = [...campaign.bundleProductSlugs];
    bundleProductNames = loadedBundleProducts.map((p) => p.name.slice(0, 140));
    baseAfterCampaign = campaign.bundlePrice;
    campaignDiscountAmount = Math.max(0, originalTotal - campaign.bundlePrice);
    orderProductName = (campaign.titleBn || campaign.titleEn || freshProduct.name).slice(0, 140);
  } else {
    if (!Number.isFinite(freshProduct.price) || freshProduct.price <= 0) {
      throw new CheckoutOrderError('PRICE_NOT_SET', 'Product price is not set.');
    }

    try {
      const q = query(collection(db, 'campaigns'), where('active', '==', true));
      const snap = await getDocs(q);
      const activeCampaigns: Campaign[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeCampaign(docSnap.id, docSnap.data());
        if (norm && norm.active) activeCampaigns.push(norm);
      });
      const flashMatch = getActiveFlashSaleForProduct(freshProduct, activeCampaigns, now);
      if (flashMatch) {
        appliedCampaignId = flashMatch.campaign.id;
        campaignDiscountAmount = flashMatch.discountAmount;
        baseAfterCampaign = flashMatch.effectivePrice;
      }
    } catch {
      // Non-fatal fallback to standard product price
    }
  }

  const currentUid = auth.currentUser?.uid ? auth.currentUser.uid.slice(0, 128) : '';

  let appliedReferralCode = '';
  let appliedReferrerUid = '';
  let referralDiscountAmount = 0;

  const candidateRefCode = normalizeAffiliateCodeInput(
    input.explicitReferralCode || input.referralCode || getStoredReferralCode() || ''
  );

  if (candidateRefCode && candidateRefCode.length >= 4) {
    const affiliate = await resolveAffiliateProfile(candidateRefCode);
    if (affiliate) {
      const selfRef = isSelfReferralMatch({
        referralCode: affiliate.code,
        referrerUid: affiliate.ownerUid,
        referrerEmail: affiliate.ownerEmail,
        referrerPhone: affiliate.ownerPhone,
        buyerUid: currentUid,
        buyerEmail,
        buyerPhone,
      });

      if (selfRef) {
        if (input.explicitReferralCode) {
          throw new CheckoutOrderError('INVALID_COUPON', 'selfReferral');
        }
      } else {
        appliedReferralCode = affiliate.code;
        appliedReferrerUid = affiliate.ownerUid;
        try {
          const site = await getSiteSettingsFresh();
          referralDiscountAmount = computeReferralBuyerDiscount(
            baseAfterCampaign,
            site.referralSettings
          );
        } catch {
          referralDiscountAmount = 0;
        }
      }
    }
  }

  const baseAfterReferral = Math.max(1, baseAfterCampaign - referralDiscountAmount);

  let appliedCouponCode = '';
  let discountAmount = 0;
  let finalAmount = baseAfterReferral;

  const rawCoupon = input.couponCode ? normalizeCouponCode(input.couponCode) : '';
  if (rawCoupon) {
    const freshCoupon = await getCouponByCode(rawCoupon);
    const check = validateCouponForAmount(freshCoupon, baseAfterReferral, now, buyerPhone, {
      productSlug: freshProduct.slug,
      category: freshProduct.category,
    });
    if (!check.ok) {
      throw new CheckoutOrderError('INVALID_COUPON', check.reason);
    }
    appliedCouponCode = check.coupon.code;
    if (check.coupon.isReferral && !appliedReferralCode) {
      appliedReferralCode = check.coupon.code;
    }
    discountAmount = check.discountAmount;
    finalAmount = check.finalAmount;
  }

  const orderId = await generateUniqueOrderId();
  const orderPath = `${ORDERS_COLLECTION}/${orderId}`;
  const orderRef = doc(db, ORDERS_COLLECTION, orderId);

  const cleanRenewFrom =
    typeof input.renewedFromOrderId === 'string' &&
    ORDER_ID_PATTERN.test(input.renewedFromOrderId.trim().toUpperCase())
      ? input.renewedFromOrderId.trim().toUpperCase()
      : '';

  const payload = {
    productId: freshProduct.id,
    productSlug: freshProduct.slug,
    productName: orderProductName,
    buyerName,
    buyerPhone,
    buyerEmail,
    amount: finalAmount,
    couponCode: appliedCouponCode,
    discountAmount,
    referralCode: appliedReferralCode,
    ...(appliedReferrerUid ? { referrerUid: appliedReferrerUid } : {}),
    ...(referralDiscountAmount > 0 ? { referralDiscountAmount } : {}),
    ...(appliedCampaignId ? { campaignId: appliedCampaignId } : {}),
    ...(campaignDiscountAmount > 0 ? { campaignDiscountAmount } : {}),
    ...(bundleProductSlugs.length >= 2 ? { bundleProductSlugs, bundleProductNames } : {}),
    deliveryType: freshProduct.deliveryType,
    status: 'pending' as const,
    payverifySessionId: '',
    paymentMethod: '' as const,
    trxId: '',
    deliveryInfo: '',
    ...(currentUid ? { customerUid: currentUid } : {}),
    ...(cleanRenewFrom ? { renewedFromOrderId: cleanRenewFrom } : {}),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(orderRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }

  if (appliedCouponCode.startsWith('FIRST-')) {
    await markFirstOrderPhoneClaimed(buyerPhone);
  }

  return {
    orderId,
    product: freshProduct,
    amount: finalAmount,
    couponCode: appliedCouponCode,
    discountAmount,
    referralCode: appliedReferralCode,
    ...(appliedReferrerUid ? { referrerUid: appliedReferrerUid } : {}),
    ...(referralDiscountAmount > 0 ? { referralDiscountAmount } : {}),
    ...(appliedCampaignId ? { campaignId: appliedCampaignId } : {}),
    ...(campaignDiscountAmount > 0 ? { campaignDiscountAmount } : {}),
    ...(bundleProductSlugs.length >= 2 ? { bundleProductSlugs, bundleProductNames } : {}),
  };
}

/**
 * Saves the newly created PayVerify sessionId and paymentMethod onto a pending order.
 */
export async function attachSessionToOrder(
  orderId: string,
  sessionId: string,
  paymentMethod: PaymentMethod
): Promise<void> {
  if (!ORDER_ID_PATTERN.test(orderId) || !sessionId.trim()) {
    throw new Error('Invalid orderId or sessionId.');
  }
  const orderPath = `${ORDERS_COLLECTION}/${orderId}`;
  try {
    await updateDoc(doc(db, ORDERS_COLLECTION, orderId), {
      payverifySessionId: sessionId.trim().slice(0, 160),
      paymentMethod,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, orderPath);
  }
}

/**
 * Subscribes live to `orders/{orderId}` via onSnapshot so webhook or client delivery updates in place.
 */
export function subscribeToOrder(
  orderId: string,
  onOrder: (order: Order | null, notFound: boolean) => void,
  onError?: () => void
): Unsubscribe {
  const trimmed = orderId.trim();
  if (!ORDER_ID_PATTERN.test(trimmed)) {
    onOrder(null, true);
    return () => {};
  }

  const orderPath = `${ORDERS_COLLECTION}/${trimmed}`;
  const orderRef = doc(db, ORDERS_COLLECTION, trimmed);

  try {
    return onSnapshot(
      orderRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          onOrder(null, true);
          return;
        }
        const normalized = normalizeOrder(snapshot.id, snapshot.data());
        onOrder(normalized, !normalized);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, orderPath);
        } catch {
          onError?.();
        }
      }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, orderPath);
    } catch {
      onError?.();
    }
    return () => {};
  }
}

/**
 * Looks up an order for the `/my-purchases` form.
 * Returns the order ONLY when BOTH the normalized Order ID (`XD-######`) and
 * normalized Bangladesh mobile number match the exact same order document.
 * Returns `null` on any format mismatch, missing doc, or phone mismatch so callers
 * can display a single generic not-found message without revealing which field failed.
 */
export async function lookupBuyerOrder(
  rawOrderId: string,
  rawPhone: string
): Promise<Order | null> {
  const cleanOrderId = rawOrderId.trim().toUpperCase();
  const normalizedPhone = normalizeOrderPhone(rawPhone);

  if (!ORDER_ID_PATTERN.test(cleanOrderId) || !isValidOrderPhone(normalizedPhone)) {
    return null;
  }

  const orderPath = `${ORDERS_COLLECTION}/${cleanOrderId}`;
  try {
    const snapshot = await getDoc(doc(db, ORDERS_COLLECTION, cleanOrderId));
    if (!snapshot.exists()) {
      return null;
    }
    const order = normalizeOrder(snapshot.id, snapshot.data());
    if (!order) {
      return null;
    }
    if (normalizeOrderPhone(order.buyerPhone) !== normalizedPhone) {
      return null;
    }
    return order;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, orderPath);
    } catch {
      return null;
    }
  }
}

