import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  isValidCouponCodeFormat,
  normalizeCoupon,
  normalizeCouponCode,
  type Coupon,
  type CouponType,
} from '../types/adminGrowth';
import { stripUndefinedDeep } from '../utils/firestoreSanitize';

const COUPONS_COLLECTION = 'coupons';

/**
 * Public-safe single-document lookup by exact uppercase code.
 * Never lists the `coupons` collection (which is strictly admin-only in Firestore rules).
 */
export async function getCouponByCode(rawCode: string): Promise<Coupon | null> {
  const code = normalizeCouponCode(rawCode);
  if (!isValidCouponCodeFormat(code)) {
    return null;
  }
  const path = `${COUPONS_COLLECTION}/${code}`;
  try {
    const snap = await getDoc(doc(db, COUPONS_COLLECTION, code));
    if (!snap.exists()) return null;
    return normalizeCoupon(snap.id, snap.data());
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      return null;
    }
  }
}

export function subscribeToAllCoupons(
  onUpdate: (coupons: Coupon[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, COUPONS_COLLECTION),
    (snap) => {
      const items: Coupon[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeCoupon(docSnap.id, docSnap.data());
        if (normalized) items.push(normalized);
      });
      items.sort((a, b) => {
        const aMs = a.createdAt ? a.createdAt.getTime() : 0;
        const bMs = b.createdAt ? b.createdAt.getTime() : 0;
        return bMs - aMs || a.code.localeCompare(b.code);
      });
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, COUPONS_COLLECTION);
      } catch {
        onError?.();
      }
    }
  );
}

export interface CreateCouponInput {
  code: string;
  type: CouponType;
  value: number;
  minAmount: number;
  maxUses: number;
  expiresAt: string;
  restrictedProductSlug?: string;
  restrictedCategory?: string;
  perCustomerLimit?: number;
}

export async function createCoupon(input: CreateCouponInput): Promise<void> {
  const code = normalizeCouponCode(input.code);
  if (!isValidCouponCodeFormat(code)) {
    throw new Error('INVALID_CODE_FORMAT');
  }

  const value = Math.floor(Number(input.value));
  if (!Number.isFinite(value) || value < 1 || (input.type === 'percent' && value > 100)) {
    throw new Error('INVALID_VALUE');
  }

  const minAmount = Math.max(0, Math.floor(Number(input.minAmount) || 0));
  const maxUses = Math.max(0, Math.floor(Number(input.maxUses) || 0));
  const perCustomerLimit = Math.max(
    0,
    Math.min(1000, Math.floor(Number(input.perCustomerLimit) || 0))
  );
  const restrictedProductSlug = (input.restrictedProductSlug ?? '').trim().slice(0, 120);
  const restrictedCategory = (input.restrictedCategory ?? '').trim().slice(0, 40);
  const expiresAt = input.expiresAt.trim().slice(0, 20);
  if (expiresAt && !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt)) {
    throw new Error('INVALID_EXPIRY');
  }

  const path = `${COUPONS_COLLECTION}/${code}`;
  const ref = doc(db, COUPONS_COLLECTION, code);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      throw new Error('DUPLICATE_COUPON');
    }

    const docData: Record<string, unknown> = {
      code,
      type: input.type,
      value,
      minAmount,
      maxUses,
      usedCount: 0,
      expiresAt,
      active: true,
      createdAt: serverTimestamp(),
    };
    if (restrictedProductSlug) docData.restrictedProductSlug = restrictedProductSlug;
    if (restrictedCategory) docData.restrictedCategory = restrictedCategory;
    if (perCustomerLimit > 0) docData.perCustomerLimit = perCustomerLimit;

    await setDoc(ref, stripUndefinedDeep(docData));
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'DUPLICATE_COUPON' ||
        error.message === 'INVALID_CODE_FORMAT' ||
        error.message === 'INVALID_VALUE' ||
        error.message === 'INVALID_EXPIRY')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCouponActive(code: string, active: boolean): Promise<void> {
  const cleanCode = normalizeCouponCode(code);
  const path = `${COUPONS_COLLECTION}/${cleanCode}`;
  try {
    await updateDoc(doc(db, COUPONS_COLLECTION, cleanCode), { active });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCoupon(code: string): Promise<void> {
  const cleanCode = normalizeCouponCode(code);
  const path = `${COUPONS_COLLECTION}/${cleanCode}`;
  try {
    await deleteDoc(doc(db, COUPONS_COLLECTION, cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Idempotently provisions a 5% referral coupon (`REF-XXXX`) for a delivered order's buyer phone.
 * Creates the document ONLY if it does not already exist; never overwrites an existing coupon.
 * Stores NO phone number on the public coupon document (only `ownerOrderId` for rule verification).
 */
export async function ensureReferralCouponForDeliveredOrder(order: {
  orderId: string;
  buyerPhone: string;
  status: string;
}): Promise<string> {
  if (order.status !== 'delivered') return '';
  const { getReferralCodeForPhone, REFERRAL_DISCOUNT_PERCENT } = await import('../utils/referral');
  const code = getReferralCodeForPhone(order.buyerPhone);
  if (!code) return '';

  const ref = doc(db, COUPONS_COLLECTION, code);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return code;
    }

    await setDoc(ref, {
      code,
      type: 'percent',
      value: REFERRAL_DISCOUNT_PERCENT,
      minAmount: 0,
      maxUses: 0,
      usedCount: 0,
      expiresAt: '',
      active: true,
      isReferral: true,
      ownerOrderId: order.orderId,
      createdAt: serverTimestamp(),
    });
    return code;
  } catch {
    // Non-fatal if another delivery path already created it or Firestore is offline
    return code;
  }
}

