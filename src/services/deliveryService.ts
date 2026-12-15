import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ACCOUNT_ACTIVATION_NOTE,
  type OrderStatus,
  type PaymentMethod,
} from '../types/order';
import type { DeliveryType } from '../types/product';
import type { Language } from '../types/settings';
import { ensureReferralCouponForDeliveredOrder } from './couponsService';
import { creditReferralCommissionForOrder } from './growthService';

export interface DeliverOrderInput {
  orderId: string;
  paymentMethod: PaymentMethod | '';
  trxId?: string;
  lang?: Language;
}

export interface DeliveryOutcome {
  applied: boolean;
  status: OrderStatus;
  deliveryInfo: string;
  salesIncremented: boolean;
  claimedLicenseKeyId: string | null;
}

export interface DeliveryPlanInput {
  deliveryType: DeliveryType;
  deliveryFileUrl: string;
  availableLicenseKey: string | null;
  lang: Language;
}

export interface DeliveryPlanResult {
  nextStatus: 'paid' | 'delivered';
  deliveryInfo: string;
  shouldSetDeliveredAt: boolean;
  shouldClaimLicenseKey: boolean;
}

/**
 * Pure delivery decision logic shared across tests and the Firestore transaction.
 * Never invents links or license keys; manual/missing assets stay at `paid` (Processing).
 */
export function computeDeliveryPlan(input: DeliveryPlanInput): DeliveryPlanResult {
  switch (input.deliveryType) {
    case 'download': {
      const fileUrl = input.deliveryFileUrl.trim();
      if (fileUrl) {
        return {
          nextStatus: 'delivered',
          deliveryInfo: fileUrl,
          shouldSetDeliveredAt: true,
          shouldClaimLicenseKey: false,
        };
      }
      return {
        nextStatus: 'paid',
        deliveryInfo: '',
        shouldSetDeliveredAt: false,
        shouldClaimLicenseKey: false,
      };
    }

    case 'license': {
      const key = input.availableLicenseKey?.trim() || '';
      if (key) {
        return {
          nextStatus: 'delivered',
          deliveryInfo: key,
          shouldSetDeliveredAt: true,
          shouldClaimLicenseKey: true,
        };
      }
      return {
        nextStatus: 'paid',
        deliveryInfo: '',
        shouldSetDeliveredAt: false,
        shouldClaimLicenseKey: false,
      };
    }

    case 'account':
      return {
        nextStatus: 'delivered',
        deliveryInfo: ACCOUNT_ACTIVATION_NOTE[input.lang] || ACCOUNT_ACTIVATION_NOTE.en,
        shouldSetDeliveredAt: true,
        shouldClaimLicenseKey: false,
      };

    case 'manual':
    default:
      return {
        nextStatus: 'paid',
        deliveryInfo: '',
        shouldSetDeliveredAt: false,
        shouldClaimLicenseKey: false,
      };
  }
}

interface LicenseCandidate {
  id: string;
  key: string;
  createdAtMs: number;
}

function timestampToMs(val: unknown): number {
  if (!val) return 0;
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'string' || typeof val === 'number') {
    const parsed = new Date(val).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

/**
 * Fetches candidate unused license keys sorted oldest-first in JS
 * (avoids requiring a manual Firestore composite index on usedBy + createdAt).
 */
async function fetchUnusedLicenseCandidates(productId: string): Promise<LicenseCandidate[]> {
  const keysPath = `products/${productId}/licenseKeys`;
  try {
    const q = query(
      collection(db, 'products', productId, 'licenseKeys'),
      where('usedBy', '==', ''),
      limit(25)
    );
    const snap = await getDocs(q);
    const list: LicenseCandidate[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      const key = typeof data.key === 'string' ? data.key.trim() : '';
      const usedBy = typeof data.usedBy === 'string' ? data.usedBy.trim() : '';
      if (key && usedBy === '') {
        list.push({
          id: docSnap.id,
          key,
          createdAtMs: timestampToMs(data.createdAt),
        });
      }
    });
    list.sort((a, b) => a.createdAtMs - b.createdAtMs || a.id.localeCompare(b.id));
    return list;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, keysPath);
    } catch {
      return [];
    }
  }
}

/**
 * Shared, IDEMPOTENT delivery routine executed in a Firestore transaction when payment is confirmed.
 * Runs at most ONCE per order: only a `pending` order without `deliveredAt` proceeds;
 * any subsequent call returns immediately without changing order fields, salesCount, or license keys.
 */
export async function deliverConfirmedOrder(
  input: DeliverOrderInput
): Promise<DeliveryOutcome> {
  const orderId = input.orderId.trim();
  const orderPath = `orders/${orderId}`;
  const orderRef = doc(db, 'orders', orderId);
  const lang: Language = input.lang ?? 'bn';

  // Retry up to 3 times only if a candidate license key was claimed concurrently
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      // Pre-read order to know if we need license key candidates before opening transaction
      let candidateKeyId: string | null = null;
      let preloadedProductId: string | null = null;

      const preOrderResult = await runTransaction(db, async (tx) => {
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists()) {
          return {
            done: true as const,
            outcome: {
              applied: false,
              status: 'pending' as OrderStatus,
              deliveryInfo: '',
              salesIncremented: false,
              claimedLicenseKeyId: null,
            },
          };
        }

        const orderData = orderSnap.data() as Record<string, unknown>;
        const currentStatus = (typeof orderData.status === 'string'
          ? orderData.status
          : 'pending') as OrderStatus;
        const hasDeliveredAt = Boolean(orderData.deliveredAt);

        // STRICT IDEMPOTENCY GUARD: already paid or delivered -> change nothing!
        if (currentStatus === 'delivered' || currentStatus === 'paid' || hasDeliveredAt) {
          return {
            done: true as const,
            outcome: {
              applied: false,
              status: currentStatus,
              deliveryInfo:
                typeof orderData.deliveryInfo === 'string' ? orderData.deliveryInfo : '',
              salesIncremented: false,
              claimedLicenseKeyId: null,
            },
          };
        }

        if (currentStatus !== 'pending') {
          return {
            done: true as const,
            outcome: {
              applied: false,
              status: currentStatus,
              deliveryInfo:
                typeof orderData.deliveryInfo === 'string' ? orderData.deliveryInfo : '',
              salesIncremented: false,
              claimedLicenseKeyId: null,
            },
          };
        }

        const productId = typeof orderData.productId === 'string' ? orderData.productId : '';
        const deliveryType = (typeof orderData.deliveryType === 'string'
          ? orderData.deliveryType
          : 'manual') as DeliveryType;

        // If license product, break out first to pick an unused key candidate
        if (deliveryType === 'license' && productId) {
          preloadedProductId = productId;
          return { done: false as const, needsLicenseLookup: true as const };
        }

        const productRef = doc(db, 'products', productId);
        const productSnap = productId ? await tx.get(productRef) : null;
        const couponCode =
          typeof orderData.couponCode === 'string' ? orderData.couponCode.trim().toUpperCase() : '';
        const couponRef = couponCode ? doc(db, 'coupons', couponCode) : null;
        const couponSnap = couponRef ? await tx.get(couponRef) : null;
        const productData = (productSnap?.exists() ? productSnap.data() : {}) as Record<
          string,
          unknown
        >;
        const deliveryFileUrl =
          typeof productData.deliveryFileUrl === 'string' ? productData.deliveryFileUrl : '';
        const currentSales =
          typeof productData.salesCount === 'number' && Number.isFinite(productData.salesCount)
            ? Math.floor(productData.salesCount)
            : 0;

        const plan = computeDeliveryPlan({
          deliveryType,
          deliveryFileUrl,
          availableLicenseKey: null,
          lang,
        });

        const resolvedMethod =
          input.paymentMethod ||
          (typeof orderData.paymentMethod === 'string'
            ? (orderData.paymentMethod as PaymentMethod | '')
            : '');
        const resolvedTrxId =
          (input.trxId?.trim() ||
            (typeof orderData.trxId === 'string' ? orderData.trxId : '')).slice(0, 120);

        const orderUpdate: Record<string, unknown> = {
          status: plan.nextStatus,
          paymentMethod: resolvedMethod,
          trxId: resolvedTrxId,
          paidAt: serverTimestamp(),
          deliveryInfo: plan.deliveryInfo,
        };
        if (plan.shouldSetDeliveredAt) {
          orderUpdate.deliveredAt = serverTimestamp();
        }

        tx.update(orderRef, orderUpdate);

        if (productSnap?.exists()) {
          tx.update(productRef, {
            salesCount: currentSales + 1,
          });
        }

        if (couponRef && couponSnap?.exists()) {
          const currentUsed =
            typeof couponSnap.data().usedCount === 'number' &&
            Number.isFinite(couponSnap.data().usedCount)
              ? Math.floor(couponSnap.data().usedCount)
              : 0;
          tx.update(couponRef, {
            usedCount: currentUsed + 1,
          });
        }

        return {
          done: true as const,
          buyerPhone: typeof orderData.buyerPhone === 'string' ? orderData.buyerPhone : '',
          category: typeof productData.category === 'string' ? productData.category : '',
          commissionOrder: {
            orderId,
            productId,
            productSlug: typeof orderData.productSlug === 'string' ? orderData.productSlug : '',
            productName: typeof orderData.productName === 'string' ? orderData.productName : '',
            amount: typeof orderData.amount === 'number' ? orderData.amount : 0,
            buyerPhone: typeof orderData.buyerPhone === 'string' ? orderData.buyerPhone : '',
            buyerEmail: typeof orderData.buyerEmail === 'string' ? orderData.buyerEmail : '',
            customerUid: typeof orderData.customerUid === 'string' ? orderData.customerUid : undefined,
            referralCode: typeof orderData.referralCode === 'string' ? orderData.referralCode : '',
            referrerUid: typeof orderData.referrerUid === 'string' ? orderData.referrerUid : undefined,
            status: plan.nextStatus as OrderStatus,
          },
          outcome: {
            applied: true,
            status: plan.nextStatus as OrderStatus,
            deliveryInfo: plan.deliveryInfo,
            salesIncremented: Boolean(productSnap?.exists()),
            claimedLicenseKeyId: null,
          },
        };
      });

      if (preOrderResult.done) {
        if (
          preOrderResult.outcome.status === 'delivered' &&
          'buyerPhone' in preOrderResult &&
          preOrderResult.buyerPhone
        ) {
          void ensureReferralCouponForDeliveredOrder({
            orderId,
            buyerPhone: preOrderResult.buyerPhone,
            status: 'delivered',
          });
        }
        if (
          preOrderResult.outcome.applied &&
          'commissionOrder' in preOrderResult &&
          preOrderResult.commissionOrder &&
          preOrderResult.commissionOrder.referralCode
        ) {
          void creditReferralCommissionForOrder(
            preOrderResult.commissionOrder,
            preOrderResult.category
          );
        }
        return preOrderResult.outcome;
      }

      // License product path: fetch oldest unused key candidate, then atomically claim inside transaction
      if (preloadedProductId) {
        const candidates = await fetchUnusedLicenseCandidates(preloadedProductId);
        candidateKeyId = candidates[0]?.id ?? null;

        const licenseTxResult = await runTransaction(db, async (tx) => {
          const orderSnap = await tx.get(orderRef);
          if (!orderSnap.exists()) {
            return {
              retry: false as const,
              outcome: {
                applied: false,
                status: 'pending' as OrderStatus,
                deliveryInfo: '',
                salesIncremented: false,
                claimedLicenseKeyId: null,
              },
            };
          }

          const orderData = orderSnap.data() as Record<string, unknown>;
          const currentStatus = (typeof orderData.status === 'string'
            ? orderData.status
            : 'pending') as OrderStatus;

          if (currentStatus !== 'pending' || Boolean(orderData.deliveredAt)) {
            return {
              retry: false as const,
              outcome: {
                applied: false,
                status: currentStatus,
                deliveryInfo:
                  typeof orderData.deliveryInfo === 'string' ? orderData.deliveryInfo : '',
                salesIncremented: false,
                claimedLicenseKeyId: null,
              },
            };
          }

          const productId = typeof orderData.productId === 'string' ? orderData.productId : '';
          const productRef = doc(db, 'products', productId);
          const productSnap = await tx.get(productRef);
          const couponCode =
            typeof orderData.couponCode === 'string'
              ? orderData.couponCode.trim().toUpperCase()
              : '';
          const couponRef = couponCode ? doc(db, 'coupons', couponCode) : null;
          const couponSnap = couponRef ? await tx.get(couponRef) : null;
          const productData = (productSnap.exists() ? productSnap.data() : {}) as Record<
            string,
            unknown
          >;
          const currentSales =
            typeof productData.salesCount === 'number' && Number.isFinite(productData.salesCount)
              ? Math.floor(productData.salesCount)
              : 0;

          let claimedKeyText: string | null = null;
          let keyRefToClaim = null;

          if (candidateKeyId) {
            const keyRef = doc(db, 'products', productId, 'licenseKeys', candidateKeyId);
            const keySnap = await tx.get(keyRef);
            if (keySnap.exists()) {
              const keyData = keySnap.data() as Record<string, unknown>;
              const usedBy = typeof keyData.usedBy === 'string' ? keyData.usedBy.trim() : '';
              const keyStr = typeof keyData.key === 'string' ? keyData.key.trim() : '';
              if (usedBy === '' && keyStr) {
                claimedKeyText = keyStr;
                keyRefToClaim = keyRef;
              } else {
                // Another order just claimed this key; retry outer loop for next available key
                return { retry: true as const };
              }
            }
          }

          const plan = computeDeliveryPlan({
            deliveryType: 'license',
            deliveryFileUrl: '',
            availableLicenseKey: claimedKeyText,
            lang,
          });

          const resolvedMethod =
            input.paymentMethod ||
            (typeof orderData.paymentMethod === 'string'
              ? (orderData.paymentMethod as PaymentMethod | '')
              : '');
          const resolvedTrxId =
            (input.trxId?.trim() ||
              (typeof orderData.trxId === 'string' ? orderData.trxId : '')).slice(0, 120);

          const orderUpdate: Record<string, unknown> = {
            status: plan.nextStatus,
            paymentMethod: resolvedMethod,
            trxId: resolvedTrxId,
            paidAt: serverTimestamp(),
            deliveryInfo: plan.deliveryInfo,
          };
          if (plan.shouldSetDeliveredAt) {
            orderUpdate.deliveredAt = serverTimestamp();
          }

          tx.update(orderRef, orderUpdate);

          if (plan.shouldClaimLicenseKey && keyRefToClaim) {
            tx.update(keyRefToClaim, {
              usedBy: orderId,
              usedAt: serverTimestamp(),
            });
          }

          if (productSnap.exists()) {
            tx.update(productRef, {
              salesCount: currentSales + 1,
            });
          }

          if (couponRef && couponSnap?.exists()) {
            const currentUsed =
              typeof couponSnap.data().usedCount === 'number' &&
              Number.isFinite(couponSnap.data().usedCount)
                ? Math.floor(couponSnap.data().usedCount)
                : 0;
            tx.update(couponRef, {
              usedCount: currentUsed + 1,
            });
          }

          return {
            retry: false as const,
            buyerPhone: typeof orderData.buyerPhone === 'string' ? orderData.buyerPhone : '',
            category: typeof productData.category === 'string' ? productData.category : '',
            commissionOrder: {
              orderId,
              productId,
              productSlug: typeof orderData.productSlug === 'string' ? orderData.productSlug : '',
              productName: typeof orderData.productName === 'string' ? orderData.productName : '',
              amount: typeof orderData.amount === 'number' ? orderData.amount : 0,
              buyerPhone: typeof orderData.buyerPhone === 'string' ? orderData.buyerPhone : '',
              buyerEmail: typeof orderData.buyerEmail === 'string' ? orderData.buyerEmail : '',
              customerUid: typeof orderData.customerUid === 'string' ? orderData.customerUid : undefined,
              referralCode: typeof orderData.referralCode === 'string' ? orderData.referralCode : '',
              referrerUid: typeof orderData.referrerUid === 'string' ? orderData.referrerUid : undefined,
              status: plan.nextStatus as OrderStatus,
            },
            outcome: {
              applied: true,
              status: plan.nextStatus as OrderStatus,
              deliveryInfo: plan.deliveryInfo,
              salesIncremented: productSnap.exists(),
              claimedLicenseKeyId: plan.shouldClaimLicenseKey ? candidateKeyId : null,
            },
          };
        });

        if (!licenseTxResult.retry) {
          if (
            licenseTxResult.outcome.status === 'delivered' &&
            'buyerPhone' in licenseTxResult &&
            licenseTxResult.buyerPhone
          ) {
            void ensureReferralCouponForDeliveredOrder({
              orderId,
              buyerPhone: licenseTxResult.buyerPhone,
              status: 'delivered',
            });
          }
          if (
            licenseTxResult.outcome.applied &&
            'commissionOrder' in licenseTxResult &&
            licenseTxResult.commissionOrder &&
            licenseTxResult.commissionOrder.referralCode
          ) {
            void creditReferralCommissionForOrder(
              licenseTxResult.commissionOrder,
              licenseTxResult.category
            );
          }
          return licenseTxResult.outcome;
        }
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, orderPath);
      } catch {
        // If webhook already delivered concurrently or Firestore rejected a duplicate write,
        // avoid blocking navigation to /order-success where live onSnapshot shows ground truth.
        return {
          applied: false,
          status: 'paid',
          deliveryInfo: '',
          salesIncremented: false,
          claimedLicenseKeyId: null,
        };
      }
    }
  }

  return {
    applied: false,
    status: 'paid',
    deliveryInfo: '',
    salesIncremented: false,
    claimedLicenseKeyId: null,
  };
}
