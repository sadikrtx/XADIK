import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { normalizeOrder, type Order, type PaymentMethod } from '../types/order';
import type { Product } from '../types/product';
import { isValidEmail, isValidOrderPhone, normalizeOrderPhone } from '../utils/format';
import { getCouponByCode } from './couponsService';
import { getProductBySlugFresh } from './productsService';
import { normalizeCouponCode, validateCouponForAmount } from '../types/adminGrowth';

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
}

export interface CreatedOrderResult {
  orderId: string;
  product: Product;
  amount: number;
  couponCode: string;
  discountAmount: number;
  referralCode: string;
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
 * Always reads the product (and optional coupon) FRESH from Firestore and recomputes price safely.
 */
export async function createPendingOrder(
  input: CreatePendingOrderInput
): Promise<CreatedOrderResult> {
  const buyerName = input.buyerName.trim().slice(0, 120);
  const buyerPhone = normalizeOrderPhone(input.buyerPhone);
  const buyerEmail = input.buyerEmail.trim().slice(0, 160);

  if (!buyerName || !isValidOrderPhone(buyerPhone) || !isValidEmail(buyerEmail)) {
    throw new CheckoutOrderError('INVALID_INPUT', 'Buyer details are invalid.');
  }

  const freshProduct = await getProductBySlugFresh(input.productSlug);
  if (!freshProduct || !freshProduct.active) {
    throw new CheckoutOrderError('PRODUCT_UNAVAILABLE', 'Product is unavailable or inactive.');
  }

  if (!Number.isFinite(freshProduct.price) || freshProduct.price <= 0) {
    throw new CheckoutOrderError('PRICE_NOT_SET', 'Product price is not set.');
  }

  let appliedCouponCode = '';
  let appliedReferralCode = '';
  let discountAmount = 0;
  let finalAmount = freshProduct.price;

  const rawCoupon = input.couponCode ? normalizeCouponCode(input.couponCode) : '';
  if (rawCoupon) {
    const freshCoupon = await getCouponByCode(rawCoupon);
    const check = validateCouponForAmount(freshCoupon, freshProduct.price, new Date(), buyerPhone);
    if (!check.ok) {
      throw new CheckoutOrderError('INVALID_COUPON', check.reason);
    }
    appliedCouponCode = check.coupon.code;
    if (check.coupon.isReferral) {
      appliedReferralCode = check.coupon.code;
    }
    discountAmount = check.discountAmount;
    finalAmount = check.finalAmount;
  }

  const orderId = await generateUniqueOrderId();
  const orderPath = `${ORDERS_COLLECTION}/${orderId}`;
  const orderRef = doc(db, ORDERS_COLLECTION, orderId);

  const payload = {
    productId: freshProduct.id,
    productSlug: freshProduct.slug,
    productName: freshProduct.name.slice(0, 140),
    buyerName,
    buyerPhone,
    buyerEmail,
    amount: finalAmount,
    couponCode: appliedCouponCode,
    discountAmount,
    referralCode: appliedReferralCode,
    deliveryType: freshProduct.deliveryType,
    status: 'pending' as const,
    payverifySessionId: '',
    paymentMethod: '' as const,
    trxId: '',
    deliveryInfo: '',
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(orderRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }

  return {
    orderId,
    product: freshProduct,
    amount: finalAmount,
    couponCode: appliedCouponCode,
    discountAmount,
    referralCode: appliedReferralCode,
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

