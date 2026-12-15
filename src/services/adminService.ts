import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Unsubscribe as AuthUnsubscribe,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { normalizeOrder, type Order } from '../types/order';
import { normalizePayVerifySettings, type PayVerifySettings } from '../types/payverify';
import { normalizeProduct, type LicenseKeyDoc, type Product } from '../types/product';
import { normalizeOnboardingSteps, type OnboardingStep } from '../types/portal';
import { normalizeProject, type PortfolioProject } from '../types/project';
import { normalizeReview, type Review, type ReviewStatus } from '../types/review';
import { normalizeSiteSettings, type SiteSettings } from '../types/settings';
import { stripUndefinedDeep } from '../utils/firestoreSanitize';
import { normalizeProductImageUrlInput } from '../utils/productValidation';
import { fireAlertWebhook } from './alertsService';
import { recordAdminAudit } from './brandSeoService';
import { ensureReferralCouponForDeliveredOrder } from './couponsService';
import { syncPaymentProofForOrder } from './proofMetricsService';
import {
  creditReferralCommissionForOrder,
  reverseCommissionForRefundedOrder,
} from './growthService';

export const DEFAULT_OWNER_EMAILS: readonly string[] = [
  'sadikrtx3060@gmail.com',
  'muktasadik8@gmail.com',
];

export type AdminMessageType = 'contact' | 'demo' | 'ai-chat' | 'quote';

export interface AdminMessage {
  id: string;
  name: string;
  phone: string;
  message: string;
  type?: AdminMessageType;
  demoProduct?: string;
  preferredTime?: string;
  status: 'unread' | 'read';
  createdAt: Date | null;
}

export interface AdminAccessResult {
  allowed: boolean;
  ownerEmails: string[];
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

// ---------------------------------------------------------------------------
// Auth & Owner Access Verification (Google Sign-In ONLY)
// ---------------------------------------------------------------------------

export function subscribeAdminAuth(callback: (user: User | null) => void): AuthUnsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleAdmin(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  return credential.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

/**
 * Verifies whether the signed-in Google email is listed in `settings/admin.ownerEmails`.
 * Seeds `settings/admin` ONLY if missing with `{ ownerEmails: ["sadikrtx3060@gmail.com"] }`.
 * Never queries any other collection before confirming ownership.
 */
export async function verifyAdminAccess(email: string | null | undefined): Promise<AdminAccessResult> {
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail) {
    return { allowed: false, ownerEmails: [] };
  }

  const adminRef = doc(db, 'settings', 'admin');
  try {
    const snap = await getDoc(adminRef);
    if (!snap.exists()) {
      const seedEmails = [...DEFAULT_OWNER_EMAILS];
      try {
        await setDoc(adminRef, { ownerEmails: seedEmails });
      } catch {
        // Non-owner or write denied — fall through cleanly to check against seed list
      }
      const allowed = seedEmails.some((item) => item.toLowerCase() === normalizedEmail);
      return { allowed, ownerEmails: seedEmails };
    }

    const data = snap.data() as Record<string, unknown>;
    const rawEmails = Array.isArray(data.ownerEmails) ? data.ownerEmails : [];
    const ownerEmails = rawEmails
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim());

    const allowed = ownerEmails.some((item) => item.toLowerCase() === normalizedEmail);
    return { allowed, ownerEmails };
  } catch {
    // Firestore permission-denied for non-owner users -> strictly denied
    return { allowed: false, ownerEmails: [] };
  }
}

// ---------------------------------------------------------------------------
// Products & License Keys
// ---------------------------------------------------------------------------

export function subscribeToAllProducts(
  onUpdate: (products: Product[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, 'products'),
    (snap) => {
      const items: Product[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeProduct(docSnap.id, docSnap.data());
        if (normalized) items.push(normalized);
      });
      items.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, 'products');
      } catch {
        onError?.();
      }
    }
  );
}

export async function getProductFreshById(id: string): Promise<Product | null> {
  const path = `products/${id}`;
  try {
    const snap = await getDoc(doc(db, 'products', id));
    if (!snap.exists()) return null;
    return normalizeProduct(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface SaveProductPayload {
  id?: string;
  slug: string;
  name: string;
  taglineBn: string;
  taglineEn: string;
  descriptionBn: string;
  descriptionEn: string;
  featuresBn: string[];
  featuresEn: string[];
  category: string;
  price: number;
  oldPrice: number | null;
  images: string[];
  deliveryType: Product['deliveryType'];
  deliveryFileUrl: string;
  featured: boolean;
  sortOrder: number;
  active: boolean;
  salesCount?: number;
  planName?: string;
  duration?: string;
  accountType?: string;
  deliveryMethod?: string;
  warranty?: string;
  demoUrl?: string;
  demoPosterUrl?: string;
  onboardingSteps?: OnboardingStep[];
}

export async function saveProduct(payload: SaveProductPayload, isNew: boolean): Promise<Product> {
  const cleanSlug = payload.slug.trim().toLowerCase();
  const docId = isNew ? cleanSlug : payload.id || cleanSlug;
  const path = `products/${docId}`;
  const cleanImages = (payload.images ?? [])
    .map((url) => normalizeProductImageUrlInput(url).value.trim().slice(0, 1000))
    .filter((url) => url.length > 0)
    .slice(0, 10);
  const cleanDemoPoster = normalizeProductImageUrlInput(payload.demoPosterUrl ?? '')
    .value.trim()
    .slice(0, 1000);
  const rawPrice = Number(payload.price);
  const cleanPrice = Math.max(
    0,
    Math.min(10000000, Number.isFinite(rawPrice) ? rawPrice : 0)
  );
  const rawOldPrice = payload.oldPrice === null ? 0 : Number(payload.oldPrice);
  const cleanOldPriceNum = Math.max(
    0,
    Math.min(10000000, Number.isFinite(rawOldPrice) ? rawOldPrice : 0)
  );
  const cleanOldPrice: number | null = cleanOldPriceNum > 0 ? Number(cleanOldPriceNum) : null;
  const rawSortOrder = Number(payload.sortOrder);
  const cleanSortOrder = Math.max(
    0,
    Math.min(10000, Number.isFinite(rawSortOrder) ? rawSortOrder : 0)
  );

  const baseData = stripUndefinedDeep({
    slug: cleanSlug,
    name: payload.name.trim().slice(0, 140),
    taglineBn: payload.taglineBn.trim().slice(0, 300),
    taglineEn: payload.taglineEn.trim().slice(0, 300),
    descriptionBn: payload.descriptionBn.trim().slice(0, 3000),
    descriptionEn: payload.descriptionEn.trim().slice(0, 3000),
    featuresBn: (payload.featuresBn ?? [])
      .map((s) => s.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 20),
    featuresEn: (payload.featuresEn ?? [])
      .map((s) => s.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 20),
    category: payload.category.trim().slice(0, 40) || 'ai-tools',
    price: Number(cleanPrice),
    oldPrice: cleanOldPrice,
    imageUrl: cleanImages[0] || '',
    images: cleanImages,
    deliveryType: payload.deliveryType,
    deliveryFileUrl: (payload.deliveryFileUrl ?? '').trim().slice(0, 1000),
    featured: Boolean(payload.featured),
    sortOrder: Number(cleanSortOrder),
    active: Boolean(payload.active),
    planName: (payload.planName ?? '').trim().slice(0, 160),
    duration: (payload.duration ?? '').trim().slice(0, 160),
    accountType: (payload.accountType ?? '').trim().slice(0, 160),
    deliveryMethod: (payload.deliveryMethod ?? '').trim().slice(0, 160),
    warranty: (payload.warranty ?? '').trim().slice(0, 160),
    demoUrl: (payload.demoUrl ?? '').trim().slice(0, 1000),
    demoPosterUrl: cleanDemoPoster,
    onboardingSteps: normalizeOnboardingSteps(payload.onboardingSteps ?? []),
  });

  try {
    const ref = doc(db, 'products', docId);
    if (isNew) {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        throw new Error('SLUG_ALREADY_EXISTS');
      }
      const cleanSales = Math.max(
        0,
        Math.min(10000000, Math.floor(Number.isFinite(payload.salesCount) ? payload.salesCount! : 0))
      );
      await setDoc(
        ref,
        stripUndefinedDeep({
          ...baseData,
          salesCount: Number(cleanSales),
          ratingAvg: 0,
          ratingCount: 0,
        })
      );
    } else {
      await updateDoc(ref, baseData);
    }
    const fresh = await getProductFreshById(docId);
    if (!fresh) {
      throw new Error('RELOAD_FAILED');
    }
    void recordAdminAudit({
      action: isNew ? 'product_created' : 'product_updated',
      targetType: 'product',
      targetId: docId,
      summary: `${isNew ? 'নতুন প্রোডাক্ট যোগ' : 'প্রোডাক্ট আপডেট'}: ${fresh.name}`,
    });
    return fresh;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'SLUG_ALREADY_EXISTS' || error.message === 'RELOAD_FAILED')
    ) {
      throw error;
    }
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function toggleProductActive(id: string, active: boolean): Promise<void> {
  const path = `products/${id}`;
  try {
    await updateDoc(doc(db, 'products', id), { active });
    void recordAdminAudit({
      action: 'product_visibility_changed',
      targetType: 'product',
      targetId: id,
      summary: `প্রোডাক্ট ${id} → ${active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProductPrice(id: string, price: number): Promise<void> {
  const path = `products/${id}`;
  const cleanPrice = Math.max(0, Math.min(10000000, Math.round(Number(price) || 0)));
  try {
    await updateDoc(doc(db, 'products', id), {
      price: cleanPrice,
      ...(cleanPrice === 0 ? { active: false } : {}),
    });
    void recordAdminAudit({
      action: 'product_price_updated',
      targetType: 'product',
      targetId: id,
      summary: `প্রোডাক্ট ${id} দাম: ৳${cleanPrice}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderProducts(orderedIds: string[]): Promise<void> {
  if (orderedIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((id, idx) => {
      batch.update(doc(db, 'products', id), { sortOrder: idx + 1 });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'products');
  }
}

export function buildDuplicateProductPayload(
  product: Product,
  existingSlugs: string[]
): SaveProductPayload {
  const existingSet = new Set(existingSlugs.map((s) => s.trim().toLowerCase()));
  const baseSlug = product.slug.replace(/-copy(?:-\d+)?$/, '').slice(0, 88) || 'product';
  let candidate = `${baseSlug}-copy`;
  let suffix = 2;
  while (existingSet.has(candidate)) {
    candidate = `${baseSlug}-copy-${suffix}`;
    suffix += 1;
  }

  return {
    id: candidate,
    slug: candidate,
    name: `${product.name} (Copy)`.slice(0, 140),
    taglineBn: product.taglineBn,
    taglineEn: product.taglineEn,
    descriptionBn: product.descriptionBn,
    descriptionEn: product.descriptionEn,
    featuresBn: [...product.featuresBn],
    featuresEn: [...product.featuresEn],
    category: product.category,
    price: product.price,
    oldPrice: product.oldPrice > 0 ? product.oldPrice : null,
    images: [...product.images],
    deliveryType: product.deliveryType,
    deliveryFileUrl: product.deliveryFileUrl,
    featured: product.featured,
    sortOrder: product.sortOrder + 1,
    active: false,
    salesCount: 0,
    planName: product.planName ?? '',
    duration: product.duration ?? '',
    accountType: product.accountType ?? '',
    deliveryMethod: product.deliveryMethod ?? '',
    warranty: product.warranty ?? '',
    demoUrl: product.demoUrl ?? '',
    demoPosterUrl: product.demoPosterUrl ?? '',
    onboardingSteps: (product.onboardingSteps ?? []).map((step) => ({ ...step })),
  };
}

/**
 * Duplicates a product into a new inactive draft (`-copy` slug, `active: false`, `salesCount: 0`).
 * Never copies license keys from the source product.
 */
export async function duplicateProduct(
  product: Product,
  existingSlugs: string[]
): Promise<Product> {
  const payload = buildDuplicateProductPayload(product, existingSlugs);
  return saveProduct(payload, true);
}

export async function deleteProduct(id: string): Promise<void> {
  const path = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
    void recordAdminAudit({
      action: 'product_deleted',
      targetType: 'product',
      targetId: id,
      summary: `প্রোডাক্ট ডিলিট: ${id}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToLicenseProductsStock(
  licenseProductIds: string[],
  onUpdate: (unusedCounts: Record<string, number>) => void
): Unsubscribe {
  if (!auth.currentUser || licenseProductIds.length === 0) {
    onUpdate({});
    return () => {};
  }

  const counts: Record<string, number> = {};
  for (const id of licenseProductIds) {
    counts[id] = 0;
  }

  const unsubs = licenseProductIds.map((productId) =>
    onSnapshot(
      collection(db, 'products', productId, 'licenseKeys'),
      (snap) => {
        let unused = 0;
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          const keyStr = typeof d.key === 'string' ? d.key.trim() : '';
          const usedBy = typeof d.usedBy === 'string' ? d.usedBy.trim() : '';
          if (keyStr && usedBy === '') unused += 1;
        });
        counts[productId] = unused;
        onUpdate({ ...counts });
      },
      () => {
        // Ignore transient permission errors on logout
      }
    )
  );

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}

export function subscribeToLicenseKeys(
  productId: string,
  onUpdate: (keys: LicenseKeyDoc[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'products', productId, 'licenseKeys'),
    (snap) => {
      const list: LicenseKeyDoc[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const keyStr = typeof d.key === 'string' ? d.key : '';
        if (!keyStr) return;
        list.push({
          id: docSnap.id,
          key: keyStr,
          usedBy: typeof d.usedBy === 'string' ? d.usedBy : '',
          usedAt: toDate(d.usedAt),
          createdAt: toDate(d.createdAt),
        });
      });
      list.sort((a, b) => {
        // Unused first, then newest first
        const aUsed = a.usedBy ? 1 : 0;
        const bUsed = b.usedBy ? 1 : 0;
        if (aUsed !== bUsed) return aUsed - bUsed;
        const aMs = a.createdAt ? a.createdAt.getTime() : 0;
        const bMs = b.createdAt ? b.createdAt.getTime() : 0;
        return bMs - aMs;
      });
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `products/${productId}/licenseKeys`);
      } catch {
        onUpdate([]);
      }
    }
  );
}

export async function bulkAddLicenseKeys(productId: string, rawLines: string[]): Promise<number> {
  const cleanLines = rawLines
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line.length <= 500);

  if (cleanLines.length === 0) return 0;

  const colRef = collection(db, 'products', productId, 'licenseKeys');
  try {
    if (cleanLines.length === 1) {
      await addDoc(colRef, {
        key: cleanLines[0],
        usedBy: '',
        createdAt: serverTimestamp(),
      });
      return 1;
    }

    // Batch in chunks of 400 to stay under Firestore 500-op batch limit
    for (let i = 0; i < cleanLines.length; i += 400) {
      const chunk = cleanLines.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const line of chunk) {
        const keyRef = doc(colRef);
        batch.set(keyRef, {
          key: line,
          usedBy: '',
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    return cleanLines.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `products/${productId}/licenseKeys`);
  }
}

export async function deleteLicenseKey(productId: string, keyId: string): Promise<void> {
  const path = `products/${productId}/licenseKeys/${keyId}`;
  try {
    await deleteDoc(doc(db, 'products', productId, 'licenseKeys', keyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Orders (No delete action — immutable financial record)
// ---------------------------------------------------------------------------

export function subscribeToAllOrders(
  onUpdate: (orders: Order[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, 'orders'),
    (snap) => {
      const items: Order[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeOrder(docSnap.id, docSnap.data());
        if (normalized) items.push(normalized);
      });
      items.sort((a, b) => {
        const aMs = a.createdAt ? a.createdAt.getTime() : 0;
        const bMs = b.createdAt ? b.createdAt.getTime() : 0;
        return bMs - aMs;
      });
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch {
        onError?.();
      }
    }
  );
}

export async function completeOrderDelivery(orderId: string, deliveryInfo: string): Promise<void> {
  const path = `orders/${orderId}`;
  const orderRef = doc(db, 'orders', orderId);
  try {
    await updateDoc(orderRef, {
      deliveryInfo: deliveryInfo.trim().slice(0, 2000),
      status: 'delivered',
      deliveredAt: serverTimestamp(),
    });
    void recordAdminAudit({
      action: 'order_delivered',
      targetType: 'order',
      targetId: orderId,
      summary: `অর্ডার #${orderId} ডেলিভারি সম্পন্ন`,
    });
    const snap = await getDoc(orderRef);
    if (snap.exists()) {
      const normalized = normalizeOrder(snap.id, snap.data());
      if (normalized) {
        if (normalized.buyerPhone) {
          void ensureReferralCouponForDeliveredOrder({
            orderId,
            buyerPhone: normalized.buyerPhone,
            status: 'delivered',
          });
        }
        if (normalized.referralCode) {
          void creditReferralCommissionForOrder(normalized);
        }
        void syncPaymentProofForOrder(normalized).catch(() => {});
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderDeliveryInfo(orderId: string, deliveryInfo: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      deliveryInfo: deliveryInfo.trim().slice(0, 2000),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Manually marks a `pending` order as `paid` inside a Firestore transaction,
 * setting `paidAt`, incrementing the product's `salesCount` by +1 ONCE,
 * and incrementing `coupons/{couponCode}.usedCount` by +1 ONCE if a coupon was applied.
 */
export async function markOrderPaidManual(
  orderId: string,
  alertConfig?: { newOrder: boolean; webhookUrl: string }
): Promise<void> {
  const path = `orders/${orderId}`;
  const orderRef = doc(db, 'orders', orderId);
  let paidSummary: { productName: string; amount: number; buyerPhone: string } | null = null;

  try {
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('ORDER_NOT_FOUND');
      }
      const orderData = orderSnap.data() as Record<string, unknown>;
      if (orderData.status !== 'pending') {
        return; // Idempotent guard: already paid/delivered/failed
      }

      const productId = typeof orderData.productId === 'string' ? orderData.productId : '';
      let productSnap = null;
      const productRef = productId ? doc(db, 'products', productId) : null;
      if (productRef) {
        productSnap = await tx.get(productRef);
      }

      const couponCode =
        typeof orderData.couponCode === 'string' ? orderData.couponCode.trim().toUpperCase() : '';
      const couponRef = couponCode ? doc(db, 'coupons', couponCode) : null;
      const couponSnap = couponRef ? await tx.get(couponRef) : null;

      tx.update(orderRef, {
        status: 'paid',
        paidAt: serverTimestamp(),
      });

      if (productRef && productSnap && productSnap.exists()) {
        const currentSales =
          typeof productSnap.data().salesCount === 'number' &&
          Number.isFinite(productSnap.data().salesCount)
            ? Math.floor(productSnap.data().salesCount)
            : 0;
        tx.update(productRef, {
          salesCount: currentSales + 1,
        });
      }

      if (couponRef && couponSnap && couponSnap.exists()) {
        const currentUsed =
          typeof couponSnap.data().usedCount === 'number' &&
          Number.isFinite(couponSnap.data().usedCount)
            ? Math.floor(couponSnap.data().usedCount)
            : 0;
        tx.update(couponRef, {
          usedCount: currentUsed + 1,
        });
      }

      paidSummary = {
        productName: typeof orderData.productName === 'string' ? orderData.productName : '',
        amount: typeof orderData.amount === 'number' ? orderData.amount : 0,
        buyerPhone: typeof orderData.buyerPhone === 'string' ? orderData.buyerPhone : '',
      };
    });

    if (paidSummary) {
      void recordAdminAudit({
        action: 'order_marked_paid',
        targetType: 'order',
        targetId: orderId,
        summary: `অর্ডার #${orderId} ম্যানুয়াল পেইড (৳${(paidSummary as { amount: number }).amount})`,
      });
    }
    if (paidSummary && alertConfig?.newOrder && alertConfig.webhookUrl.trim()) {
      void fireAlertWebhook(alertConfig.webhookUrl, {
        type: 'new_order',
        orderId,
        productName: (paidSummary as { productName: string }).productName,
        amount: (paidSummary as { amount: number }).amount,
        buyerPhone: (paidSummary as { buyerPhone: string }).buyerPhone,
      });
    }
    try {
      const updatedSnap = await getDoc(orderRef);
      if (updatedSnap.exists()) {
        const normalized = normalizeOrder(updatedSnap.id, updatedSnap.data());
        if (normalized) {
          void syncPaymentProofForOrder(normalized).catch(() => {});
          if (normalized.referralCode) {
            void creditReferralCommissionForOrder(normalized);
          }
        }
      }
    } catch {
      // Non-fatal proof wall sync
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markOrderFailed(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await runTransaction(db, async (tx) => {
      const orderRef = doc(db, 'orders', orderId);
      const snap = await tx.get(orderRef);
      if (!snap.exists()) return;
      if (snap.data().status !== 'pending') return;
      tx.update(orderRef, { status: 'failed' });
    });
    void recordAdminAudit({
      action: 'order_marked_failed',
      targetType: 'order',
      targetId: orderId,
      summary: `অর্ডার #${orderId} ফেইলড মার্ক করা হয়েছে`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function refundOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'refunded',
      refundedAt: serverTimestamp(),
    });
    void recordAdminAudit({
      action: 'order_refunded',
      targetType: 'order',
      targetId: orderId,
      summary: `অর্ডার #${orderId} রিফান্ড করা হয়েছে`,
    });
    void reverseCommissionForRefundedOrder(orderId).catch(() => {});
    void syncPaymentProofForOrder({
      orderId,
      productName: '',
      productSlug: '',
      amount: 0,
      paymentMethod: '',
      buyerName: '',
      buyerPhone: '',
      status: 'refunded',
    }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CreateManualOrderInput {
  product: Product;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  amount: number;
  paymentMethod: Order['paymentMethod'];
  trxId: string;
  status: 'pending' | 'paid' | 'delivered';
  deliveryInfo: string;
}

export async function createManualOrder(input: CreateManualOrderInput): Promise<string> {
  const randNum = Math.floor(100000 + Math.random() * 900000);
  const orderId = `XD-${randNum}`;
  const cleanPhone = input.buyerPhone.replace(/\D/g, '').replace(/^88/, '');
  if (!/^01[3-9][0-9]{8}$/.test(cleanPhone)) {
    throw new Error('INVALID_PHONE');
  }
  const cleanAmount = Math.max(1, Math.min(10000000, Math.round(Number(input.amount) || 0)));
  const payload: Record<string, unknown> = {
    productId: input.product.id,
    productSlug: input.product.slug,
    productName: input.product.name.slice(0, 140),
    buyerName: input.buyerName.trim().slice(0, 120),
    buyerPhone: cleanPhone,
    buyerEmail: (input.buyerEmail.trim() || 'manual@xadik.local').slice(0, 160),
    amount: cleanAmount,
    couponCode: '',
    discountAmount: 0,
    referralCode: '',
    deliveryType: input.product.deliveryType,
    status: input.status,
    payverifySessionId: '',
    paymentMethod: input.paymentMethod || '',
    trxId: input.trxId.trim().slice(0, 120),
    sender: '',
    deliveryInfo: input.deliveryInfo.trim().slice(0, 2000),
    manualOrder: true,
    createdAt: serverTimestamp(),
  };
  if (input.status === 'paid' || input.status === 'delivered') {
    payload.paidAt = serverTimestamp();
  }
  if (input.status === 'delivered') {
    payload.deliveredAt = serverTimestamp();
  }
  const path = `orders/${orderId}`;
  try {
    await setDoc(doc(db, 'orders', orderId), stripUndefinedDeep(payload));
    if (input.status === 'paid' || input.status === 'delivered') {
      void syncPaymentProofForOrder({
        orderId,
        productName: input.product.name.slice(0, 140),
        productSlug: input.product.slug,
        amount: cleanAmount,
        paymentMethod: input.paymentMethod || '',
        buyerName: input.buyerName.trim().slice(0, 120),
        buyerPhone: cleanPhone,
        status: input.status,
        paidAt: new Date(),
        createdAt: new Date(),
      }).catch(() => {});
    }
    void recordAdminAudit({
      action: 'manual_order_created',
      targetType: 'order',
      targetId: orderId,
      summary: `ম্যানুয়াল অর্ডার #${orderId} (${input.product.name} · ৳${cleanAmount})`,
    });
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export function subscribeToAllProjects(
  onUpdate: (projects: PortfolioProject[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, 'projects'),
    (snap) => {
      const items: PortfolioProject[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeProject(docSnap.data(), docSnap.id);
        if (normalized) items.push(normalized);
      });
      items.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, 'projects');
      } catch {
        onError?.();
      }
    }
  );
}

export async function getProjectFreshBySlug(slug: string): Promise<PortfolioProject | null> {
  const path = `projects/${slug}`;
  try {
    const snap = await getDoc(doc(db, 'projects', slug));
    if (!snap.exists()) return null;
    return normalizeProject(snap.data(), snap.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveProject(project: PortfolioProject, isNew: boolean): Promise<PortfolioProject> {
  const cleanSlug = project.slug.trim().toLowerCase();
  const path = `projects/${cleanSlug}`;

  const cleanGalleryImages = (project.galleryImages ?? [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8)
    .map((s) => s.slice(0, 1000));
  const cleanResultsBn = (project.resultsBn ?? [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((s) => s.slice(0, 180));
  const cleanResultsEn = (project.resultsEn ?? [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((s) => s.slice(0, 180));
  const cleanProblemBn = (project.problemBn ?? '').trim().slice(0, 2000);
  const cleanProblemEn = (project.problemEn ?? '').trim().slice(0, 2000);
  const cleanSolutionBn = (project.solutionBn ?? '').trim().slice(0, 2000);
  const cleanSolutionEn = (project.solutionEn ?? '').trim().slice(0, 2000);
  const cleanResultBn = (project.resultBn ?? '').trim().slice(0, 2000);
  const cleanResultEn = (project.resultEn ?? '').trim().slice(0, 2000);
  const cleanClient = (project.client ?? '').trim().slice(0, 140);
  const cleanTimeline = (project.timeline ?? '').trim().slice(0, 100);
  const cleanRole = (project.role ?? '').trim().slice(0, 120);
  const cleanMetrics = (project.metrics ?? [])
    .map((m) => ({
      label: m.label.trim().slice(0, 80),
      value: m.value.trim().slice(0, 40),
    }))
    .filter((m) => m.label.length > 0 && m.value.length > 0)
    .slice(0, 6);
  const cleanCategory = (project.category ?? '').trim().slice(0, 40);

  const data: PortfolioProject = {
    slug: cleanSlug,
    name: project.name.trim().slice(0, 100),
    taglineBn: project.taglineBn.trim().slice(0, 300),
    taglineEn: project.taglineEn.trim().slice(0, 300),
    descriptionBn: project.descriptionBn.trim().slice(0, 1500),
    descriptionEn: project.descriptionEn.trim().slice(0, 1500),
    featuresBn: project.featuresBn.map((s) => s.trim()).filter(Boolean).slice(0, 10),
    featuresEn: project.featuresEn.map((s) => s.trim()).filter(Boolean).slice(0, 10),
    tech: project.tech.map((s) => s.trim()).filter(Boolean).slice(0, 12),
    liveUrl: project.liveUrl.trim().slice(0, 500),
    status: project.status,
    imageUrl: project.imageUrl.trim().slice(0, 1000),
    galleryImages: cleanGalleryImages,
    resultsBn: cleanResultsBn,
    resultsEn: cleanResultsEn,
    problemBn: cleanProblemBn,
    problemEn: cleanProblemEn,
    solutionBn: cleanSolutionBn,
    solutionEn: cleanSolutionEn,
    resultBn: cleanResultBn,
    resultEn: cleanResultEn,
    client: cleanClient,
    timeline: cleanTimeline,
    role: cleanRole,
    metrics: cleanMetrics,
    category: cleanCategory,
    featured: Boolean(project.featured),
    sortOrder: Math.max(0, Number.isFinite(project.sortOrder) ? project.sortOrder : 0),
    active: Boolean(project.active),
  };

  try {
    const ref = doc(db, 'projects', cleanSlug);
    if (isNew) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        throw new Error('SLUG_ALREADY_EXISTS');
      }
      await setDoc(ref, stripUndefinedDeep(data));
    } else {
      await updateDoc(
        ref,
        stripUndefinedDeep({
          name: data.name,
          taglineBn: data.taglineBn,
          taglineEn: data.taglineEn,
          descriptionBn: data.descriptionBn,
          descriptionEn: data.descriptionEn,
          featuresBn: data.featuresBn,
          featuresEn: data.featuresEn,
          tech: data.tech,
          liveUrl: data.liveUrl,
          status: data.status,
          imageUrl: data.imageUrl,
          galleryImages: cleanGalleryImages,
          resultsBn: cleanResultsBn,
          resultsEn: cleanResultsEn,
          problemBn: cleanProblemBn,
          problemEn: cleanProblemEn,
          solutionBn: cleanSolutionBn,
          solutionEn: cleanSolutionEn,
          resultBn: cleanResultBn,
          resultEn: cleanResultEn,
          client: cleanClient,
          timeline: cleanTimeline,
          role: cleanRole,
          metrics: cleanMetrics,
          category: cleanCategory,
          featured: Boolean(project.featured),
          sortOrder: Number(data.sortOrder),
          active: Boolean(data.active),
        })
      );
    }
    const fresh = await getProjectFreshBySlug(cleanSlug);
    if (!fresh) throw new Error('RELOAD_FAILED');
    void recordAdminAudit({
      action: isNew ? 'project_created' : 'project_updated',
      targetType: 'project',
      targetId: cleanSlug,
      summary: `${isNew ? 'নতুন প্রজেক্ট যোগ' : 'প্রজেক্ট আপডেট'}: ${fresh.name}`,
    });
    return fresh;
  } catch (error) {
    if (error instanceof Error && error.message === 'SLUG_ALREADY_EXISTS') {
      throw error;
    }
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function toggleProjectActive(slug: string, active: boolean): Promise<void> {
  const path = `projects/${slug}`;
  try {
    await updateDoc(doc(db, 'projects', slug), { active });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleProjectFeatured(slug: string, featured: boolean): Promise<void> {
  const path = `projects/${slug}`;
  try {
    await updateDoc(doc(db, 'projects', slug), { featured });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderProjects(orderedSlugs: string[]): Promise<void> {
  if (orderedSlugs.length === 0) return;
  try {
    const batch = writeBatch(db);
    orderedSlugs.forEach((slug, idx) => {
      batch.update(doc(db, 'projects', slug), { sortOrder: idx + 1 });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'projects');
  }
}

// ---------------------------------------------------------------------------
// Reviews Moderation
// ---------------------------------------------------------------------------

export function subscribeToAllReviews(
  onUpdate: (reviews: Review[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, 'reviews'),
    (snap) => {
      const items: Review[] = [];
      snap.forEach((docSnap) => {
        const normalized = normalizeReview(docSnap.id, docSnap.data());
        if (normalized) items.push(normalized);
      });
      // Pending first, then newest first
      items.sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === 'pending' ? -1 : 1;
        }
        const aMs = a.createdAt ? a.createdAt.getTime() : 0;
        const bMs = b.createdAt ? b.createdAt.getTime() : 0;
        return bMs - aMs;
      });
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      } catch {
        onError?.();
      }
    }
  );
}

export async function updateReviewStatus(id: string, status: ReviewStatus): Promise<void> {
  const path = `reviews/${id}`;
  try {
    await updateDoc(doc(db, 'reviews', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateReviewFields(
  id: string,
  patch: { status?: ReviewStatus; featured?: boolean; reply?: string }
): Promise<void> {
  const path = `reviews/${id}`;
  const cleanPatch: Record<string, unknown> = {};
  if (patch.status !== undefined) cleanPatch.status = patch.status;
  if (patch.featured !== undefined) cleanPatch.featured = Boolean(patch.featured);
  if (patch.reply !== undefined) cleanPatch.reply = patch.reply.trim().slice(0, 1000);
  try {
    await updateDoc(doc(db, 'reviews', id), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReview(id: string): Promise<void> {
  const path = `reviews/${id}`;
  try {
    await deleteDoc(doc(db, 'reviews', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Contact Messages
// ---------------------------------------------------------------------------

export function subscribeToAllMessages(
  onUpdate: (messages: AdminMessage[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, 'messages'),
    (snap) => {
      const items: AdminMessage[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        items.push({
          id: docSnap.id,
          name: typeof d.name === 'string' ? d.name : '',
          phone: typeof d.phone === 'string' ? d.phone : '',
          message: typeof d.message === 'string' ? d.message : '',
          type:
            d.type === 'demo' || d.type === 'ai-chat' || d.type === 'quote'
              ? d.type
              : 'contact',
          demoProduct: typeof d.demoProduct === 'string' ? d.demoProduct : '',
          preferredTime: typeof d.preferredTime === 'string' ? d.preferredTime : '',
          status: d.status === 'read' ? 'read' : 'unread',
          createdAt: toDate(d.createdAt),
        });
      });
      items.sort((a, b) => {
        const aMs = a.createdAt ? a.createdAt.getTime() : 0;
        const bMs = b.createdAt ? b.createdAt.getTime() : 0;
        return bMs - aMs;
      });
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, 'messages');
      } catch {
        onError?.();
      }
    }
  );
}

export async function setMessageStatus(id: string, status: 'read' | 'unread'): Promise<void> {
  const path = `messages/${id}`;
  try {
    await updateDoc(doc(db, 'messages', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllMessagesRead(messageIds: string[]): Promise<void> {
  if (messageIds.length === 0) return;
  try {
    for (let i = 0; i < messageIds.length; i += 400) {
      const batch = writeBatch(db);
      for (const id of messageIds.slice(i, i + 400)) {
        batch.update(doc(db, 'messages', id), { status: 'read' });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'messages');
  }
}

export async function deleteMessage(id: string): Promise<void> {
  const path = `messages/${id}`;
  try {
    await deleteDoc(doc(db, 'messages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Customer Notes (Admin-only)
// ---------------------------------------------------------------------------

export function subscribeToCustomerNotes(
  onUpdate: (notes: Record<string, string>) => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, 'customerNotes'),
    (snap) => {
      const map: Record<string, string> = {};
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        if (typeof d.note === 'string') {
          map[docSnap.id] = d.note;
        }
      });
      onUpdate(map);
    },
    () => {
      // Ignore transient errors
    }
  );
}

export async function saveCustomerNote(phone: string, note: string): Promise<void> {
  const cleanKey = phone.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanKey) return;
  const path = `customerNotes/${cleanKey}`;
  try {
    await setDoc(doc(db, 'customerNotes', cleanKey), {
      note: note.trim().slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Site Settings & PayVerify Settings (Read Fresh + Save + Reload)
// ---------------------------------------------------------------------------

export async function getSiteSettingsFresh(): Promise<SiteSettings> {
  const path = 'settings/site';
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (!snap.exists()) return normalizeSiteSettings(null);
    return normalizeSiteSettings(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettings(next: SiteSettings): Promise<SiteSettings> {
  const path = 'settings/site';
  const normalized = normalizeSiteSettings(next);
  const payload = stripUndefinedDeep(normalized);
  try {
    await setDoc(doc(db, 'settings', 'site'), payload);
    void recordAdminAudit({
      action: 'site_settings_updated',
      targetType: 'settings',
      targetId: 'site',
      summary: 'সাইট সেটিংস আপডেট করা হয়েছে',
    });
    return await getSiteSettingsFresh();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getPayVerifySettingsFresh(): Promise<PayVerifySettings> {
  const path = 'settings/payverify';
  try {
    const snap = await getDoc(doc(db, 'settings', 'payverify'));
    if (!snap.exists()) return normalizePayVerifySettings(null);
    return normalizePayVerifySettings(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePayVerifySettings(next: PayVerifySettings): Promise<PayVerifySettings> {
  const path = 'settings/payverify';
  const payload = stripUndefinedDeep(normalizePayVerifySettings(next));
  try {
    await setDoc(doc(db, 'settings', 'payverify'), payload);
    void recordAdminAudit({
      action: 'payverify_settings_updated',
      targetType: 'settings',
      targetId: 'payverify',
      summary: `PayVerify সেটিংস আপডেট (${payload.enabled ? 'চালু' : 'বন্ধ'})`,
    });
    return await getPayVerifySettingsFresh();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
