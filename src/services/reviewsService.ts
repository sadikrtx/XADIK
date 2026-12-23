import {
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { normalizeProduct, type Product } from '../types/product';
import { normalizeReview, type Review } from '../types/review';

const REVIEWS_COLLECTION = 'reviews';
const PRODUCTS_COLLECTION = 'products';
const MAX_PUBLIC_REVIEWS = 9;

export interface SubmitReviewInput {
  name: string;
  productId: string;
  productName: string;
  rating: number;
  text: string;
  verifiedPurchase?: boolean;
  orderId?: string;
  customerUid?: string;
  source?: 'portal' | 'public';
}

function sortByFeaturedAndNewest(reviews: Review[]): Review[] {
  return [...reviews].sort((a, b) => {
    const aFeat = a.featured ? 1 : 0;
    const bFeat = b.featured ? 1 : 0;
    if (aFeat !== bFeat) return bFeat - aFeat;
    const aMs = a.createdAt ? a.createdAt.getTime() : 0;
    const bMs = b.createdAt ? b.createdAt.getTime() : 0;
    return bMs - aMs;
  });
}

function sortByNewest(reviews: Review[]): Review[] {
  return [...reviews].sort((a, b) => {
    const aMs = a.createdAt ? a.createdAt.getTime() : 0;
    const bMs = b.createdAt ? b.createdAt.getTime() : 0;
    return bMs - aMs;
  });
}

/**
 * Subscribes to ONLY approved reviews in Firestore, featured first, capped at the latest 9.
 * Never reads or returns pending reviews. Gracefully returns [] if unreachable.
 */
export function subscribeToApprovedReviews(
  onUpdate: (reviews: Review[]) => void,
  onStatus?: (status: 'loaded' | 'error') => void
): Unsubscribe {
  try {
    const q = query(
      collection(db, REVIEWS_COLLECTION),
      where('status', '==', 'approved')
    );

    const parseSnapshot = (snapshot: { forEach: (cb: (docSnap: { id: string; data: () => Record<string, unknown> }) => void) => void }) => {
      const list: Review[] = [];
      snapshot.forEach((docSnap) => {
        const item = normalizeReview(docSnap.id, docSnap.data());
        if (item && item.status === 'approved') {
          list.push(item);
        }
      });
      return sortByFeaturedAndNewest(list).slice(0, MAX_PUBLIC_REVIEWS);
    };

    return onSnapshot(
      q,
      (snapshot) => {
        onUpdate(parseSnapshot(snapshot));
        onStatus?.('loaded');
      },
      (error) => {
        // Retry once via getDocs before giving up so transient listener failures never hide reviews
        void getDocs(q)
          .then((fallbackSnap) => {
            onUpdate(parseSnapshot(fallbackSnap));
            onStatus?.('loaded');
          })
          .catch(() => {
            try {
              handleFirestoreError(error, OperationType.LIST, REVIEWS_COLLECTION);
            } catch {
              onUpdate([]);
              onStatus?.('error');
            }
          });
      }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, REVIEWS_COLLECTION);
    } catch {
      onUpdate([]);
      onStatus?.('error');
    }
    return () => {};
  }
}

/**
 * Subscribes to all approved reviews (uncapped) for real per-product rating averages and counts.
 */
export function subscribeAllApprovedReviewsForRatings(
  onUpdate: (reviews: Review[]) => void
): Unsubscribe {
  try {
    const q = query(
      collection(db, REVIEWS_COLLECTION),
      where('status', '==', 'approved')
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const list: Review[] = [];
        snapshot.forEach((docSnap) => {
          const item = normalizeReview(docSnap.id, docSnap.data());
          if (item && item.status === 'approved') {
            list.push(item);
          }
        });
        onUpdate(list);
      },
      () => {
        onUpdate([]);
      }
    );
  } catch {
    onUpdate([]);
    return () => {};
  }
}

/**
 * Subscribes to ONLY approved reviews matching a specific product (by id, slug, or name).
 * Reuses the single-field `status == 'approved'` query so no composite index is needed.
 */
export function subscribeToProductApprovedReviews(
  productId: string,
  productSlug: string,
  productName: string,
  onUpdate: (reviews: Review[]) => void
): Unsubscribe {
  const targetId = productId.trim().toLowerCase();
  const targetSlug = productSlug.trim().toLowerCase();
  const targetName = productName.trim().toLowerCase();

  try {
    const q = query(
      collection(db, REVIEWS_COLLECTION),
      where('status', '==', 'approved')
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const list: Review[] = [];
        snapshot.forEach((docSnap) => {
          const item = normalizeReview(docSnap.id, docSnap.data());
          if (!item || item.status !== 'approved') return;
          const rId = item.productId.trim().toLowerCase();
          const rName = item.productName.trim().toLowerCase();
          const matches =
            (targetId && rId === targetId) ||
            (targetSlug && rId === targetSlug) ||
            (targetName && rName === targetName);
          if (matches) {
            list.push(item);
          }
        });
        onUpdate(sortByNewest(list));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, REVIEWS_COLLECTION);
        } catch {
          onUpdate([]);
        }
      }
    );
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, REVIEWS_COLLECTION);
    } catch {
      onUpdate([]);
    }
    return () => {};
  }
}

/**
 * Fetches active products for the public review modal dropdown.
 */
export async function getActiveProductsForReview(): Promise<Product[]> {
  try {
    const q = query(collection(db, PRODUCTS_COLLECTION), where('active', '==', true));
    const snap = await getDocs(q);
    const items: Product[] = [];
    snap.forEach((docSnap) => {
      const normalized = normalizeProduct(docSnap.id, docSnap.data());
      if (normalized && normalized.active) {
        items.push(normalized);
      }
    });
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    return [];
  }
}

/**
 * Public or verified portal review submission. Always creates with `status: 'pending'` and `createdAt: serverTimestamp()`.
 */
export async function submitPendingReview(input: SubmitReviewInput): Promise<void> {
  const name = input.name.trim().slice(0, 120);
  const text = input.text.trim().slice(0, 1000);
  const rating = Math.max(1, Math.min(5, Math.round(input.rating)));

  if (!name || text.length < 10 || rating < 1 || rating > 5) {
    throw new Error('INVALID_REVIEW_INPUT');
  }

  const cleanOrderId =
    typeof input.orderId === 'string' && /^XD-[0-9]{6}$/.test(input.orderId.trim().toUpperCase())
      ? input.orderId.trim().toUpperCase()
      : '';
  const cleanUid = typeof input.customerUid === 'string' ? input.customerUid.trim().slice(0, 128) : '';
  const isVerified = Boolean(input.verifiedPurchase && cleanOrderId && cleanUid);

  try {
    await addDoc(collection(db, REVIEWS_COLLECTION), {
      name,
      productId: input.productId.trim().slice(0, 128),
      productName: input.productName.trim().slice(0, 140),
      rating,
      text,
      status: 'pending',
      ...(input.source ? { source: input.source } : {}),
      ...(isVerified
        ? {
            verifiedPurchase: true,
            orderId: cleanOrderId,
            customerUid: cleanUid,
          }
        : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, REVIEWS_COLLECTION);
  }
}
