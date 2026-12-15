import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { Order } from '../types/order';
import type { CustomerProfile } from '../types/portal';
import { normalizeReview, type Review } from '../types/review';
import type { FirstOrderCouponSettings, ReferralSettings } from '../types/settings';
import {
  computeReferralCommission,
  generateAffiliateCodeForUid,
  isSelfReferralMatch,
  normalizeAbandonedCheckout,
  normalizeAffiliateCodeInput,
  normalizeAffiliateProfile,
  normalizeCampaign,
  normalizePayoutRequest,
  normalizeReferralCommission,
  type AbandonedCheckout,
  type AbandonedCheckoutStatus,
  type AffiliateProfile,
  type Campaign,
  type CommissionStatus,
  type PayoutMethod,
  type PayoutRequest,
  type PayoutStatus,
  type ReferralCommission,
} from '../types/growthCampaigns';
import { isValidOrderPhone, normalizeOrderPhone } from '../utils/format';
import { stripUndefinedDeep } from '../utils/firestoreSanitize';
import { getSiteSettingsFresh } from './adminService';

const AFFILIATE_PROFILES_COL = 'affiliateProfiles';
const COMMISSIONS_COL = 'referralCommissions';
const PAYOUTS_COL = 'payoutRequests';
const CAMPAIGNS_COL = 'campaigns';
const ABANDONED_COL = 'abandonedCheckouts';
const FIRST_ORDER_CLAIMS_COL = 'firstOrderClaims';
const COUPONS_COL = 'coupons';
const CUSTOMERS_COL = 'customers';
const ORDERS_COL = 'orders';
const REVIEWS_COL = 'reviews';

const REFERRAL_STORAGE_KEY = 'xadik_referral_v1';
const OWN_AFFILIATE_CODE_KEY = 'xadik_own_affiliate_code';
const REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SAFE_DOC_ID = /^[a-zA-Z0-9_-]{1,128}$/;

interface StoredReferralEntry {
  code: string;
  capturedAt: number;
  expiresAt: number;
}

export function markOwnAffiliateCode(code: string | null | undefined): void {
  if (typeof window === 'undefined') return;
  const clean = code ? normalizeAffiliateCodeInput(code) : '';
  try {
    if (clean) {
      window.localStorage.setItem(OWN_AFFILIATE_CODE_KEY, clean);
      const stored = readStoredReferralEntry();
      if (stored && stored.code === clean) {
        window.localStorage.removeItem(REFERRAL_STORAGE_KEY);
      }
    } else {
      window.localStorage.removeItem(OWN_AFFILIATE_CODE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getOwnAffiliateCodeFromStorage(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(OWN_AFFILIATE_CODE_KEY) || '';
    return normalizeAffiliateCodeInput(raw);
  } catch {
    return '';
  }
}

function readStoredReferralEntry(): StoredReferralEntry | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(REFERRAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredReferralEntry>;
    const code = typeof parsed.code === 'string' ? normalizeAffiliateCodeInput(parsed.code) : '';
    const expiresAt = typeof parsed.expiresAt === 'number' ? parsed.expiresAt : 0;
    if (!code || Date.now() >= expiresAt) {
      window.localStorage.removeItem(REFERRAL_STORAGE_KEY);
      return null;
    }
    return {
      code,
      capturedAt: typeof parsed.capturedAt === 'number' ? parsed.capturedAt : Date.now(),
      expiresAt,
    };
  } catch {
    return null;
  }
}

export function getStoredReferralCode(): string {
  const entry = readStoredReferralEntry();
  if (!entry) return '';
  const own = getOwnAffiliateCodeFromStorage();
  if (own && own === entry.code) {
    return '';
  }
  return entry.code;
}

export function clearStoredReferralCode(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(REFERRAL_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Captures `?ref=CODE` from URL into 30-day localStorage and logs at most one session click.
 * Never overwrites if stored referral is already valid unless a new non-own ref arrives,
 * and strictly ignores the visitor's own affiliate code in this browser.
 */
export async function captureReferralFromUrl(search: string): Promise<string> {
  if (typeof window === 'undefined' || !search) return '';
  const params = new URLSearchParams(search);
  const raw = params.get('ref');
  if (!raw) return '';
  const code = normalizeAffiliateCodeInput(raw);
  if (code.length < 4 || code.length > 24) return '';

  const ownCode = getOwnAffiliateCodeFromStorage();
  if (ownCode && ownCode === code) {
    return '';
  }

  const now = Date.now();
  try {
    window.localStorage.setItem(
      REFERRAL_STORAGE_KEY,
      JSON.stringify({
        code,
        capturedAt: now,
        expiresAt: now + REFERRAL_TTL_MS,
      } satisfies StoredReferralEntry)
    );
  } catch {
    // Ignore storage quota errors
  }

  try {
    const sessionKey = `xadik_ref_click_logged_${code}`;
    if (!window.sessionStorage.getItem(sessionKey)) {
      window.sessionStorage.setItem(sessionKey, '1');
      await incrementAffiliateClick(code);
    }
  } catch {
    // Non-fatal click increment failure
  }

  return code;
}

export async function resolveAffiliateProfile(rawCode: string): Promise<AffiliateProfile | null> {
  const code = normalizeAffiliateCodeInput(rawCode);
  if (code.length < 4 || code.length > 24) return null;
  const path = `${AFFILIATE_PROFILES_COL}/${code}`;
  try {
    const snap = await getDoc(doc(db, AFFILIATE_PROFILES_COL, code));
    if (!snap.exists()) return null;
    return normalizeAffiliateProfile(snap.id, snap.data());
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      return null;
    }
  }
}

export async function incrementAffiliateClick(rawCode: string): Promise<void> {
  const code = normalizeAffiliateCodeInput(rawCode);
  if (code.length < 4 || code.length > 24) return;
  const ref = doc(db, AFFILIATE_PROFILES_COL, code);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const d = snap.data() as Record<string, unknown>;
      // Avoid incrementing click count when signed-in owner clicks their own link
      if (auth.currentUser?.uid && d.ownerUid === auth.currentUser.uid) {
        return;
      }
      const prevClicks =
        typeof d.clicks === 'number' && Number.isFinite(d.clicks) ? Math.floor(d.clicks) : 0;
      tx.update(ref, {
        clicks: prevClicks + 1,
        updatedAt: serverTimestamp(),
      });
    });
  } catch {
    // Non-fatal public click tracking failure
  }
}

/**
 * Ensures the signed-in customer has an active /affiliateProfiles/{code} document
 * and saves `affiliateCode` onto /customers/{uid} if absent.
 * Never writes private PII (phone/email) into /affiliateProfiles.
 */
export async function ensureCustomerAffiliateProfile(
  user: User,
  profile?: CustomerProfile | null
): Promise<AffiliateProfile | null> {
  const uid = user.uid;
  if (!uid) return null;

  const code = profile?.affiliateCode
    ? normalizeAffiliateCodeInput(profile.affiliateCode)
    : generateAffiliateCodeForUid(uid);
  const displayName = (profile?.displayName || user.displayName || '').trim().slice(0, 120);
  const affRef = doc(db, AFFILIATE_PROFILES_COL, code);

  try {
    const snap = await getDoc(affRef);
    if (!snap.exists()) {
      await setDoc(affRef, {
        code,
        ownerUid: uid,
        displayName,
        clicks: 0,
        signups: 0,
        paidOrders: 0,
        totalEarned: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data() as Record<string, unknown>;
      if (
        existingData.ownerUid === uid &&
        displayName &&
        existingData.displayName !== displayName
      ) {
        await updateDoc(affRef, {
          displayName,
          updatedAt: serverTimestamp(),
        });
      }
    }

    markOwnAffiliateCode(code);

    if (!profile?.affiliateCode) {
      try {
        const custRef = doc(db, CUSTOMERS_COL, uid);
        const custSnap = await getDoc(custRef);
        if (custSnap.exists() && !custSnap.data().affiliateCode) {
          await updateDoc(custRef, {
            affiliateCode: code,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-fatal backfill
      }
    }

    const fresh = await getDoc(affRef);
    return fresh.exists() ? normalizeAffiliateProfile(fresh.id, fresh.data()) : null;
  } catch {
    return null;
  }
}

/**
 * Locks a customer's referrer ONCE when `referredByCode` is empty, if there is a valid stored
 * referral code and it is not a self-referral. Also increments the referrer's signup count.
 */
export async function lockCustomerReferrerIfEligible(
  user: User,
  profile: CustomerProfile | null
): Promise<void> {
  if (!user.uid || !profile || profile.referredByCode) return;
  const storedCode = getStoredReferralCode();
  if (!storedCode) return;

  const affiliate = await resolveAffiliateProfile(storedCode);
  if (!affiliate) return;

  const selfRef = isSelfReferralMatch({
    referralCode: affiliate.code,
    referrerUid: affiliate.ownerUid,
    buyerUid: user.uid,
    buyerEmail: user.email || profile.email,
    buyerPhone: profile.phone,
  });
  if (selfRef) return;

  try {
    const custRef = doc(db, CUSTOMERS_COL, user.uid);
    const locked = await runTransaction(db, async (tx) => {
      const snap = await tx.get(custRef);
      if (!snap.exists()) return false;
      const d = snap.data() as Record<string, unknown>;
      if (typeof d.referredByCode === 'string' && d.referredByCode.trim() !== '') {
        return false;
      }
      tx.update(custRef, {
        referredByCode: affiliate.code,
        referredByUid: affiliate.ownerUid,
        referredAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return true;
    });

    if (locked) {
      const affRef = doc(db, AFFILIATE_PROFILES_COL, affiliate.code);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(affRef);
        if (!snap.exists()) return;
        const d = snap.data() as Record<string, unknown>;
        const prevSignups =
          typeof d.signups === 'number' && Number.isFinite(d.signups) ? Math.floor(d.signups) : 0;
        tx.update(affRef, {
          signups: prevSignups + 1,
          updatedAt: serverTimestamp(),
        });
      }).catch(() => {});
    }
  } catch {
    // Non-fatal attribution lock
  }
}

export function subscribeCustomerAffiliateProfile(
  uid: string,
  onUpdate: (profile: AffiliateProfile | null) => void
): Unsubscribe {
  if (!uid) {
    onUpdate(null);
    return () => {};
  }
  const q = query(collection(db, AFFILIATE_PROFILES_COL), where('ownerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onUpdate(null);
        return;
      }
      const first = snap.docs[0];
      const normalized = normalizeAffiliateProfile(first.id, first.data());
      if (normalized) markOwnAffiliateCode(normalized.code);
      onUpdate(normalized);
    },
    () => {
      onUpdate(null);
    }
  );
}

export function subscribeCustomerCommissions(
  uid: string,
  onUpdate: (items: ReferralCommission[]) => void
): Unsubscribe {
  if (!uid) {
    onUpdate([]);
    return () => {};
  }
  const q = query(collection(db, COMMISSIONS_COL), where('referrerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items: ReferralCommission[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeReferralCommission(docSnap.id, docSnap.data());
        if (norm) items.push(norm);
      });
      items.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onUpdate(items);
    },
    () => {
      onUpdate([]);
    }
  );
}

export function subscribeCustomerPayouts(
  uid: string,
  onUpdate: (items: PayoutRequest[]) => void
): Unsubscribe {
  if (!uid) {
    onUpdate([]);
    return () => {};
  }
  const q = query(collection(db, PAYOUTS_COL), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items: PayoutRequest[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizePayoutRequest(docSnap.id, docSnap.data());
        if (norm) items.push(norm);
      });
      items.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onUpdate(items);
    },
    () => {
      onUpdate([]);
    }
  );
}

export async function submitPayoutRequest(input: {
  uid: string;
  affiliateCode: string;
  customerName: string;
  customerEmail: string;
  method: PayoutMethod;
  accountNumber: string;
  amount: number;
  withdrawableBalance: number;
  minPayoutAmount: number;
}): Promise<string> {
  const cleanPhone = normalizeOrderPhone(input.accountNumber);
  if (!isValidOrderPhone(cleanPhone)) {
    throw new Error('INVALID_PAYOUT_PHONE');
  }
  const cleanAmount = Math.round(Number(input.amount) || 0);
  if (
    cleanAmount < input.minPayoutAmount ||
    cleanAmount > input.withdrawableBalance ||
    cleanAmount <= 0
  ) {
    throw new Error('INVALID_PAYOUT_AMOUNT');
  }

  const id = `pay-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `${PAYOUTS_COL}/${id}`;
  try {
    await setDoc(doc(db, PAYOUTS_COL, id), {
      uid: input.uid,
      affiliateCode: normalizeAffiliateCodeInput(input.affiliateCode),
      customerName: input.customerName.trim().slice(0, 120),
      customerEmail: input.customerEmail.trim().toLowerCase().slice(0, 160),
      method: input.method,
      accountNumber: cleanPhone,
      amount: cleanAmount,
      status: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Idempotently credits referral commission ONCE per paid/delivered order.
 * Reads owner's referral settings + product category fresh from Firestore, verifies anti-fraud
 * rules, creates /referralCommissions/{orderId}, and atomically increments affiliate counters.
 */
export async function creditReferralCommissionForOrder(
  order: Pick<
    Order,
    | 'orderId'
    | 'productId'
    | 'productSlug'
    | 'productName'
    | 'amount'
    | 'buyerPhone'
    | 'buyerEmail'
    | 'customerUid'
    | 'referralCode'
    | 'referrerUid'
    | 'status'
  >,
  categoryHint: string = ''
): Promise<void> {
  if (order.status !== 'paid' && order.status !== 'delivered') return;
  const code = normalizeAffiliateCodeInput(order.referralCode || '');
  if (!code || code.length < 4) return;

  const commRef = doc(db, COMMISSIONS_COL, order.orderId);
  try {
    const existingComm = await getDoc(commRef);
    if (existingComm.exists()) {
      return; // Strict idempotency
    }
  } catch {
    // Proceed only if get isn't denied — non-admin public cannot read commissions unless they are the referrer,
    // so setDoc below still guarantees create-once safety because rules forbid overwrite by non-admin.
  }

  const affiliate = await resolveAffiliateProfile(code);
  const referrerUid = order.referrerUid || affiliate?.ownerUid || '';
  if (!referrerUid) return;

  if (
    isSelfReferralMatch({
      referralCode: code,
      referrerUid,
      referrerEmail: affiliate?.ownerEmail || '',
      referrerPhone: affiliate?.ownerPhone || '',
      buyerUid: order.customerUid || '',
      buyerEmail: order.buyerEmail || '',
      buyerPhone: order.buyerPhone || '',
    })
  ) {
    return;
  }

  let settings: ReferralSettings | undefined;
  try {
    const site = await getSiteSettingsFresh();
    settings = site.referralSettings;
  } catch {
    settings = undefined;
  }

  let resolvedCategory = categoryHint.trim().slice(0, 40);
  if (!resolvedCategory && order.productId && SAFE_DOC_ID.test(order.productId)) {
    try {
      const prodSnap = await getDoc(doc(db, 'products', order.productId));
      if (prodSnap.exists() && typeof prodSnap.data().category === 'string') {
        resolvedCategory = prodSnap.data().category.trim().slice(0, 40);
      }
    } catch {
      // Optional category lookup
    }
  }

  const commissionAmount = computeReferralCommission(order.amount, resolvedCategory, settings);
  if (commissionAmount <= 0 && !settings?.enabled) return;

  try {
    await setDoc(commRef, {
      orderId: order.orderId,
      referrerUid,
      referralCode: code,
      ...(order.customerUid && order.customerUid !== referrerUid
        ? { buyerUid: order.customerUid }
        : {}),
      buyerPhone: normalizeOrderPhone(order.buyerPhone || '').slice(0, 20),
      buyerEmail: (order.buyerEmail || '').trim().toLowerCase().slice(0, 160),
      productId: order.productId || '',
      productSlug: (order.productSlug || '').slice(0, 100),
      productName: (order.productName || '').slice(0, 140),
      category: resolvedCategory,
      orderAmount: Math.max(0, Math.round(order.amount)),
      commissionAmount,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (affiliate) {
      const affRef = doc(db, AFFILIATE_PROFILES_COL, affiliate.code);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(affRef);
        if (!snap.exists()) return;
        const d = snap.data() as Record<string, unknown>;
        const prevPaid =
          typeof d.paidOrders === 'number' && Number.isFinite(d.paidOrders)
            ? Math.floor(d.paidOrders)
            : 0;
        const prevTotal =
          typeof d.totalEarned === 'number' && Number.isFinite(d.totalEarned)
            ? Math.round(d.totalEarned)
            : 0;
        tx.update(affRef, {
          paidOrders: prevPaid + 1,
          totalEarned: prevTotal + commissionAmount,
          updatedAt: serverTimestamp(),
        });
      }).catch(() => {});
    }
  } catch {
    // Non-fatal if duplicate create rejected or offline
  }
}

export async function reverseCommissionForRefundedOrder(orderId: string): Promise<void> {
  if (!auth.currentUser) return;
  const commRef = doc(db, COMMISSIONS_COL, orderId);
  try {
    const snap = await getDoc(commRef);
    if (!snap.exists()) return;
    const norm = normalizeReferralCommission(snap.id, snap.data());
    if (!norm || norm.status === 'reversed') return;

    await updateDoc(commRef, {
      status: 'reversed',
      updatedAt: serverTimestamp(),
    });

    if (norm.referralCode && norm.commissionAmount > 0) {
      const affRef = doc(db, AFFILIATE_PROFILES_COL, norm.referralCode);
      await runTransaction(db, async (tx) => {
        const aSnap = await tx.get(affRef);
        if (!aSnap.exists()) return;
        const d = aSnap.data() as Record<string, unknown>;
        const prevTotal =
          typeof d.totalEarned === 'number' && Number.isFinite(d.totalEarned)
            ? Math.round(d.totalEarned)
            : 0;
        tx.update(affRef, {
          totalEarned: Math.max(0, prevTotal - norm.commissionAmount),
          updatedAt: serverTimestamp(),
        });
      }).catch(() => {});
    }
  } catch {
    // Non-fatal refund hook
  }
}

// ---------------------------------------------------------------------------
// Admin Referral & Payout Management
// ---------------------------------------------------------------------------

export function subscribeAllAffiliateProfilesAdmin(
  onUpdate: (profiles: AffiliateProfile[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, AFFILIATE_PROFILES_COL),
    (snap) => {
      const list: AffiliateProfile[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeAffiliateProfile(docSnap.id, docSnap.data());
        if (norm) list.push(norm);
      });
      list.sort((a, b) => b.totalEarned - a.totalEarned || b.paidOrders - a.paidOrders);
      onUpdate(list);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, AFFILIATE_PROFILES_COL);
      } catch {
        onError?.();
      }
    }
  );
}

export function subscribeAllCommissionsAdmin(
  onUpdate: (items: ReferralCommission[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, COMMISSIONS_COL),
    (snap) => {
      const list: ReferralCommission[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeReferralCommission(docSnap.id, docSnap.data());
        if (norm) list.push(norm);
      });
      list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onUpdate(list);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, COMMISSIONS_COL);
      } catch {
        onError?.();
      }
    }
  );
}

export async function updateCommissionStatusAdmin(
  orderId: string,
  status: CommissionStatus
): Promise<void> {
  const path = `${COMMISSIONS_COL}/${orderId}`;
  try {
    if (status === 'reversed') {
      await reverseCommissionForRefundedOrder(orderId);
      return;
    }
    await updateDoc(doc(db, COMMISSIONS_COL, orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAllPayoutsAdmin(
  onUpdate: (items: PayoutRequest[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, PAYOUTS_COL),
    (snap) => {
      const list: PayoutRequest[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizePayoutRequest(docSnap.id, docSnap.data());
        if (norm) list.push(norm);
      });
      list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onUpdate(list);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, PAYOUTS_COL);
      } catch {
        onError?.();
      }
    }
  );
}

export async function updatePayoutRequestStatusAdmin(
  payoutId: string,
  status: PayoutStatus,
  adminNote: string = ''
): Promise<void> {
  const path = `${PAYOUTS_COL}/${payoutId}`;
  try {
    await updateDoc(doc(db, PAYOUTS_COL, payoutId), {
      status,
      adminNote: adminNote.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Campaigns (Flash Sales & Bundles)
// ---------------------------------------------------------------------------

export function subscribeActiveCampaigns(onUpdate: (items: Campaign[]) => void): Unsubscribe {
  try {
    const q = query(collection(db, CAMPAIGNS_COL), where('active', '==', true));
    return onSnapshot(
      q,
      (snap) => {
        const list: Campaign[] = [];
        snap.forEach((docSnap) => {
          const norm = normalizeCampaign(docSnap.id, docSnap.data());
          if (norm && norm.active) list.push(norm);
        });
        list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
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

export function subscribeAllCampaignsAdmin(
  onUpdate: (items: Campaign[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, CAMPAIGNS_COL),
    (snap) => {
      const list: Campaign[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeCampaign(docSnap.id, docSnap.data());
        if (norm) list.push(norm);
      });
      list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onUpdate(list);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, CAMPAIGNS_COL);
      } catch {
        onError?.();
      }
    }
  );
}

export async function getCampaignFreshById(id: string): Promise<Campaign | null> {
  if (!SAFE_DOC_ID.test(id)) return null;
  try {
    const snap = await getDoc(doc(db, CAMPAIGNS_COL, id));
    if (!snap.exists()) return null;
    return normalizeCampaign(snap.id, snap.data());
  } catch {
    return null;
  }
}

export async function saveCampaignAdmin(input: {
  id?: string;
  type: 'flash_sale' | 'bundle';
  titleBn: string;
  titleEn: string;
  active: boolean;
  targetScope: 'product' | 'category' | 'all';
  productSlug: string;
  productCategory: string;
  discountPercent: number;
  startAt: Date | null;
  endAt: Date | null;
  bundleProductSlugs: string[];
  bundlePrice: number;
}): Promise<string> {
  const isNew = !input.id;
  const id = input.id || `cmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `${CAMPAIGNS_COL}/${id}`;

  const payload = {
    type: input.type,
    titleBn: input.titleBn.trim().slice(0, 140),
    titleEn: input.titleEn.trim().slice(0, 140),
    active: Boolean(input.active),
    targetScope: input.targetScope,
    productSlug: input.productSlug.trim().slice(0, 100),
    productCategory: input.productCategory.trim().slice(0, 40),
    discountPercent: Math.max(0, Math.min(90, Math.round(input.discountPercent || 0))),
    startAt: input.startAt ? Timestamp.fromDate(input.startAt) : null,
    endAt: input.endAt ? Timestamp.fromDate(input.endAt) : null,
    bundleProductSlugs: input.bundleProductSlugs.slice(0, 12),
    bundlePrice: Math.max(0, Math.round(input.bundlePrice || 0)),
    ...(isNew ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };

  const cleanPayload = stripUndefinedDeep(payload);

  try {
    if (isNew) {
      await setDoc(doc(db, CAMPAIGNS_COL, id), cleanPayload);
    } else {
      await updateDoc(doc(db, CAMPAIGNS_COL, id), cleanPayload);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function toggleCampaignActiveAdmin(id: string, active: boolean): Promise<void> {
  const path = `${CAMPAIGNS_COL}/${id}`;
  try {
    await updateDoc(doc(db, CAMPAIGNS_COL, id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCampaignAdmin(id: string): Promise<void> {
  const path = `${CAMPAIGNS_COL}/${id}`;
  try {
    await deleteDoc(doc(db, CAMPAIGNS_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// First-Order Auto Coupon
// ---------------------------------------------------------------------------

export async function checkFirstOrderClaimed(rawPhone: string): Promise<boolean> {
  const phone = normalizeOrderPhone(rawPhone);
  if (!isValidOrderPhone(phone)) return true;
  try {
    const snap = await getDoc(doc(db, FIRST_ORDER_CLAIMS_COL, phone));
    return snap.exists();
  } catch {
    return true;
  }
}

export async function prepareFirstOrderWelcomeCoupon(params: {
  phone: string;
  settings: FirstOrderCouponSettings;
}): Promise<string> {
  const phone = normalizeOrderPhone(params.phone);
  if (!isValidOrderPhone(phone)) {
    throw new Error('INVALID_PHONE');
  }
  const value = Math.round(Number(params.settings.value) || 0);
  if (!params.settings.enabled || value < 1) {
    throw new Error('FIRST_ORDER_DISABLED');
  }

  const alreadyClaimed = await checkFirstOrderClaimed(phone);
  if (alreadyClaimed) {
    throw new Error('FIRST_ORDER_ALREADY_CLAIMED');
  }

  const randomPart = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6).padEnd(6, 'X');
  const code = `FIRST-${randomPart}`;
  const validDays = Math.max(1, Math.min(365, Math.round(params.settings.validDays || 7)));
  const expiryDate = new Date(Date.now() + validDays * 86_400_000).toISOString().slice(0, 10);

  await setDoc(doc(db, COUPONS_COL, code), {
    code,
    type: params.settings.type,
    value,
    minAmount: Math.max(0, Math.round(params.settings.minAmount || 0)),
    maxUses: 1,
    usedCount: 0,
    expiresAt: expiryDate,
    active: true,
    createdAt: serverTimestamp(),
  });

  return code;
}

export async function markFirstOrderPhoneClaimed(rawPhone: string): Promise<void> {
  const phone = normalizeOrderPhone(rawPhone);
  if (!isValidOrderPhone(phone)) return;
  try {
    const ref = doc(db, FIRST_ORDER_CLAIMS_COL, phone);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        claimed: true,
        createdAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-fatal claim guard
  }
}

// ---------------------------------------------------------------------------
// Opt-In Abandoned Checkout Queue
// ---------------------------------------------------------------------------

export async function saveOptInAbandonedCheckout(input: {
  productId: string;
  productSlug: string;
  productName: string;
  amount: number;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  consent: boolean;
}): Promise<string> {
  if (!input.consent) return '';
  const phone = normalizeOrderPhone(input.buyerPhone);
  if (!isValidOrderPhone(phone) || !SAFE_DOC_ID.test(input.productId)) return '';

  const id = `ab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, ABANDONED_COL, id), {
      productId: input.productId,
      productSlug: input.productSlug.slice(0, 100),
      productName: input.productName.slice(0, 140),
      amount: Math.max(0, Math.round(input.amount || 0)),
      buyerName: input.buyerName.trim().slice(0, 120),
      buyerPhone: phone,
      buyerEmail: input.buyerEmail.trim().toLowerCase().slice(0, 160),
      consent: true,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch {
    return '';
  }
}

export async function markAbandonedCheckoutConverted(checkoutId: string): Promise<void> {
  if (!checkoutId || !SAFE_DOC_ID.test(checkoutId)) return;
  try {
    await updateDoc(doc(db, ABANDONED_COL, checkoutId), {
      status: 'converted',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal conversion tracking (e.g. if admin already dismissed/reminded)
  }
}

export function subscribeAllAbandonedCheckoutsAdmin(
  onUpdate: (items: AbandonedCheckout[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, ABANDONED_COL),
    (snap) => {
      const list: AbandonedCheckout[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeAbandonedCheckout(docSnap.id, docSnap.data());
        if (norm) list.push(norm);
      });
      list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onUpdate(list);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, ABANDONED_COL);
      } catch {
        onError?.();
      }
    }
  );
}

export async function updateAbandonedCheckoutStatusAdmin(
  checkoutId: string,
  status: AbandonedCheckoutStatus
): Promise<void> {
  const path = `${ABANDONED_COL}/${checkoutId}`;
  try {
    await updateDoc(doc(db, ABANDONED_COL, checkoutId), {
      status,
      ...(status === 'reminded' ? { remindedAt: serverTimestamp() } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Customer Own Reviews & Admin Review Reminder Helpers
// ---------------------------------------------------------------------------

export function subscribeCustomerOwnReviews(
  uid: string,
  onUpdate: (reviews: Review[]) => void
): Unsubscribe {
  if (!uid) {
    onUpdate([]);
    return () => {};
  }
  const q = query(collection(db, REVIEWS_COL), where('customerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: Review[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeReview(docSnap.id, docSnap.data());
        if (norm) list.push(norm);
      });
      onUpdate(list);
    },
    () => {
      onUpdate([]);
    }
  );
}

export async function markOrderReviewReminderSentAdmin(orderId: string): Promise<void> {
  const path = `${ORDERS_COL}/${orderId}`;
  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), {
      reviewReminderSentAt: serverTimestamp(),
      reviewReminderCount: increment(1),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export { addDoc };
