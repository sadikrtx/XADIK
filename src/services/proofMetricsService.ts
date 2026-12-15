import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { Order } from '../types/order';
import {
  maskBuyerNamePhone,
  normalizePaymentProof,
  type PaymentProof,
  type PublicMetrics,
} from '../types/proofAndUpdates';

const PAYMENT_PROOFS_COLLECTION = 'paymentProofs';
const PUBLIC_STATS_COLLECTION = 'publicStats';
const METRICS_DOC_ID = 'metrics';

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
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

/**
 * Public visitor subscription to non-hidden masked payment proofs ONLY.
 * Strictly filters `hidden == false` to satisfy Firestore security rules.
 */
export function subscribeToPublicPaymentProofs(
  onUpdate: (proofs: PaymentProof[]) => void
): Unsubscribe {
  const q = query(collection(db, PAYMENT_PROOFS_COLLECTION), where('hidden', '==', false));
  return onSnapshot(
    q,
    (snap) => {
      const items: PaymentProof[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizePaymentProof(docSnap.id, docSnap.data());
        if (normalized && !normalized.hidden) {
          items.push(normalized);
        }
      });
      items.sort((a, b) => {
        const aMs = a.paidAt ? a.paidAt.getTime() : 0;
        const bMs = b.paidAt ? b.paidAt.getTime() : 0;
        return bMs - aMs;
      });
      onUpdate(items.slice(0, 24));
    },
    () => {
      onUpdate([]);
    }
  );
}

/**
 * Admin-only subscription to all payment proofs (including hidden ones).
 */
export function subscribeToAllPaymentProofsAdmin(
  onUpdate: (proofs: PaymentProof[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, PAYMENT_PROOFS_COLLECTION),
    (snap) => {
      const items: PaymentProof[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizePaymentProof(docSnap.id, docSnap.data());
        if (normalized) items.push(normalized);
      });
      items.sort((a, b) => {
        const aMs = a.paidAt ? a.paidAt.getTime() : 0;
        const bMs = b.paidAt ? b.paidAt.getTime() : 0;
        return bMs - aMs;
      });
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, PAYMENT_PROOFS_COLLECTION);
      } catch {
        onError?.();
      }
    }
  );
}

/**
 * Creates or updates the masked public proof projection for a single paid/delivered order.
 * Preserves existing `hidden` flag if the owner previously hid this order.
 */
export async function syncPaymentProofForOrder(order: {
  orderId: string;
  productName: string;
  productSlug: string;
  amount: number;
  paymentMethod: Order['paymentMethod'];
  buyerName: string;
  buyerPhone: string;
  status: Order['status'];
  paidAt?: Date | null;
  createdAt?: Date | null;
}): Promise<void> {
  const ref = doc(db, PAYMENT_PROOFS_COLLECTION, order.orderId);
  if (order.status !== 'paid' && order.status !== 'delivered') {
    try {
      await deleteDoc(ref);
    } catch {
      // Ignore if proof doc did not exist
    }
    return;
  }

  let preserveHidden = false;
  try {
    const existing = await getDoc(ref);
    if (existing.exists() && existing.data().hidden === true) {
      preserveHidden = true;
    }
  } catch {
    // Default to false
  }

  const maskedBuyer = maskBuyerNamePhone(order.buyerName, order.buyerPhone);
  const amount = Math.max(1, Math.round(Number(order.amount) || 0));

  await setDoc(ref, {
    orderId: order.orderId,
    productName: order.productName.trim().slice(0, 140),
    productSlug: order.productSlug.trim().slice(0, 100),
    amount,
    paymentMethod: order.paymentMethod || '',
    maskedBuyer,
    paidAt: order.paidAt || order.createdAt || serverTimestamp(),
    hidden: preserveHidden,
  });
}

export async function setPaymentProofHidden(
  orderId: string,
  hidden: boolean,
  fallbackOrder?: Order
): Promise<void> {
  const path = `${PAYMENT_PROOFS_COLLECTION}/${orderId}`;
  const ref = doc(db, PAYMENT_PROOFS_COLLECTION, orderId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, { hidden: Boolean(hidden) });
    } else if (
      fallbackOrder &&
      (fallbackOrder.status === 'paid' || fallbackOrder.status === 'delivered')
    ) {
      await setDoc(ref, {
        orderId: fallbackOrder.orderId,
        productName: fallbackOrder.productName.trim().slice(0, 140),
        productSlug: fallbackOrder.productSlug.trim().slice(0, 100),
        amount: Math.max(1, Math.round(fallbackOrder.amount)),
        paymentMethod: fallbackOrder.paymentMethod || '',
        maskedBuyer: maskBuyerNamePhone(fallbackOrder.buyerName, fallbackOrder.buyerPhone),
        paidAt: fallbackOrder.paidAt || fallbackOrder.createdAt || serverTimestamp(),
        hidden: Boolean(hidden),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Syncs all paid/delivered orders to masked `paymentProofs` (preserving hidden flags)
 * and updates `publicStats/metrics` with exact real Firestore counts.
 */
export async function syncAllPaidOrdersAndMetrics(
  orders: Order[],
  existingProofs: PaymentProof[]
): Promise<{ syncedProofs: number; totalOrders: number; deliveredOrders: number }> {
  const existingHiddenMap = new Map<string, boolean>();
  for (const p of existingProofs) {
    existingHiddenMap.set(p.orderId, p.hidden);
  }

  const paidOrders = orders.filter((o) => o.status === 'paid' || o.status === 'delivered');
  const totalOrders = orders.length;
  const deliveredOrders = orders.filter((o) => o.status === 'delivered').length;

  try {
    // Write proofs in batches of 400
    for (let i = 0; i < paidOrders.length; i += 400) {
      const chunk = paidOrders.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const order of chunk) {
        const ref = doc(db, PAYMENT_PROOFS_COLLECTION, order.orderId);
        batch.set(ref, {
          orderId: order.orderId,
          productName: order.productName.trim().slice(0, 140),
          productSlug: order.productSlug.trim().slice(0, 100),
          amount: Math.max(1, Math.round(order.amount)),
          paymentMethod: order.paymentMethod || '',
          maskedBuyer: maskBuyerNamePhone(order.buyerName, order.buyerPhone),
          paidAt: order.paidAt || order.createdAt || serverTimestamp(),
          hidden: existingHiddenMap.get(order.orderId) ?? false,
        });
      }
      await batch.commit();
    }

    // Remove proofs for orders that are no longer paid/delivered (e.g. refunded)
    const paidIds = new Set(paidOrders.map((o) => o.orderId));
    const staleProofs = existingProofs.filter((p) => !paidIds.has(p.orderId));
    if (staleProofs.length > 0) {
      const batch = writeBatch(db);
      for (const stale of staleProofs.slice(0, 400)) {
        batch.delete(doc(db, PAYMENT_PROOFS_COLLECTION, stale.id));
      }
      await batch.commit();
    }

    await setDoc(doc(db, PUBLIC_STATS_COLLECTION, METRICS_DOC_ID), {
      totalOrders,
      deliveredOrders,
      updatedAt: serverTimestamp(),
    });

    return { syncedProofs: paidOrders.length, totalOrders, deliveredOrders };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PAYMENT_PROOFS_COLLECTION);
  }
}

export async function updatePublicMetricsDirect(
  totalOrders: number,
  deliveredOrders: number
): Promise<void> {
  try {
    await setDoc(doc(db, PUBLIC_STATS_COLLECTION, METRICS_DOC_ID), {
      totalOrders: Math.max(0, Math.floor(totalOrders)),
      deliveredOrders: Math.max(0, Math.floor(deliveredOrders)),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal background sync
  }
}

/**
 * Public visitor subscription to live order/delivery aggregate counters.
 */
export function subscribeToPublicMetrics(
  onUpdate: (metrics: PublicMetrics) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, PUBLIC_STATS_COLLECTION, METRICS_DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onUpdate({ totalOrders: 0, deliveredOrders: 0, updatedAt: null });
        return;
      }
      const d = snap.data() as Record<string, unknown>;
      onUpdate({
        totalOrders:
          typeof d.totalOrders === 'number' && Number.isFinite(d.totalOrders)
            ? Math.max(0, Math.floor(d.totalOrders))
            : 0,
        deliveredOrders:
          typeof d.deliveredOrders === 'number' && Number.isFinite(d.deliveredOrders)
            ? Math.max(0, Math.floor(d.deliveredOrders))
            : 0,
        updatedAt: toDate(d.updatedAt),
      });
    },
    () => {
      onUpdate({ totalOrders: 0, deliveredOrders: 0, updatedAt: null });
    }
  );
}
