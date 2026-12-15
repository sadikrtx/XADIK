import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Unsubscribe as AuthUnsubscribe,
  type User,
} from 'firebase/auth';
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { normalizeOrder, type Order } from '../types/order';
import {
  normalizeCustomerProfile,
  normalizeSupportTicket,
  sanitizePortalUrl,
  type CustomerNotifyChannels,
  type CustomerProfile,
  type SupportReply,
  type SupportTicket,
  type SupportTicketStatus,
} from '../types/portal';
import { isValidOrderPhone, normalizeOrderPhone } from '../utils/format';
import { lookupBuyerOrder } from './ordersService';

const CUSTOMERS_COLLECTION = 'customers';
const SUPPORT_TICKETS_COLLECTION = 'supportTickets';
const ORDERS_COLLECTION = 'orders';

export function subscribeCustomerAuth(callback: (user: User | null) => void): AuthUnsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signInCustomerGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInCustomerEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpCustomerEmail(
  displayName: string,
  email: string,
  password: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = displayName.trim().slice(0, 120);
  if (cleanName) {
    try {
      await updateProfile(cred.user, { displayName: cleanName });
    } catch {
      // Non-fatal profile name update failure
    }
  }
  return cred.user;
}

export async function resetCustomerPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutCustomer(): Promise<void> {
  await signOut(auth);
}

export function mapPortalAuthError(error: unknown, lang: 'bn' | 'en'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';

  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
    return lang === 'bn'
      ? 'Google সাইন-ইন পপআপ বন্ধ করা হয়েছে।'
      : 'Google sign-in popup was closed.';
  }
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return lang === 'bn'
      ? 'ইমেইল বা পাসওয়ার্ড মেলেনি — আবার চেষ্টা করুন।'
      : 'Invalid email or password.';
  }
  if (code.includes('email-already-in-use')) {
    return lang === 'bn'
      ? 'এই ইমেইলে আগেই অ্যাকাউন্ট খোলা আছে — লগইন করুন।'
      : 'An account already exists for this email. Please sign in.';
  }
  if (code.includes('weak-password')) {
    return lang === 'bn'
      ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।'
      : 'Password must be at least 6 characters.';
  }
  if (code.includes('too-many-requests')) {
    return lang === 'bn'
      ? 'অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পর আবার চেষ্টা করুন।'
      : 'Too many attempts. Please wait a bit before trying again.';
  }
  return lang === 'bn'
    ? 'লগইন সম্পন্ন করা যায়নি — আবার চেষ্টা করুন।'
    : 'Authentication failed. Please try again.';
}

/**
 * Ensures /customers/{uid} exists without overwriting saved preferences, phone, or onboarding progress.
 */
export async function ensureCustomerProfile(user: User): Promise<void> {
  const uid = user.uid;
  const path = `${CUSTOMERS_COLLECTION}/${uid}`;
  const ref = doc(db, CUSTOMERS_COLLECTION, uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName: (user.displayName || '').trim().slice(0, 120),
        email: (user.email || '').trim().toLowerCase().slice(0, 160),
        phone: '',
        linkedOrderIds: [],
        notifyChannels: { whatsapp: true, sms: false, email: true },
        onboardingProgress: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data() as Record<string, unknown>;
      const currentEmail = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
      const nextEmail = (user.email || '').trim().toLowerCase().slice(0, 160);
      if (nextEmail && currentEmail !== nextEmail) {
        await updateDoc(ref, {
          email: nextEmail,
          updatedAt: serverTimestamp(),
        });
      }
    }

    const freshSnap = await getDoc(ref);
    const freshProfile = freshSnap.exists()
      ? normalizeCustomerProfile(freshSnap.id, freshSnap.data())
      : null;

    const { ensureCustomerAffiliateProfile, lockCustomerReferrerIfEligible } = await import(
      './growthService'
    );
    await ensureCustomerAffiliateProfile(user, freshProfile);
    await lockCustomerReferrerIfEligible(user, freshProfile);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Caller handles missing profile gracefully
    }
  }
}

export function subscribeCustomerProfile(
  uid: string,
  onUpdate: (profile: CustomerProfile | null) => void
): Unsubscribe {
  if (!uid) {
    onUpdate(null);
    return () => {};
  }
  const ref = doc(db, CUSTOMERS_COLLECTION, uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(normalizeCustomerProfile(snap.id, snap.data()));
    },
    () => {
      onUpdate(null);
    }
  );
}

export async function updateCustomerProfile(
  uid: string,
  patch: {
    displayName?: string;
    phone?: string;
    notifyChannels?: CustomerNotifyChannels;
  }
): Promise<void> {
  const path = `${CUSTOMERS_COLLECTION}/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof patch.displayName === 'string') {
    payload.displayName = patch.displayName.trim().slice(0, 120);
  }
  if (typeof patch.phone === 'string') {
    const cleaned = normalizeOrderPhone(patch.phone);
    payload.phone = isValidOrderPhone(cleaned) ? cleaned : patch.phone.trim().slice(0, 30);
  }
  if (patch.notifyChannels) {
    payload.notifyChannels = {
      whatsapp: Boolean(patch.notifyChannels.whatsapp),
      sms: Boolean(patch.notifyChannels.sms),
      email: Boolean(patch.notifyChannels.email),
    };
  }
  try {
    await updateDoc(doc(db, CUSTOMERS_COLLECTION, uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleCustomerOnboardingStep(
  uid: string,
  productSlug: string,
  stepId: string,
  nextDone: boolean,
  currentProgress: Record<string, Record<string, boolean>>
): Promise<void> {
  const path = `${CUSTOMERS_COLLECTION}/${uid}`;
  const cleanSlug = productSlug.trim().slice(0, 100);
  const cleanStepId = stepId.trim().slice(0, 48);
  if (!cleanSlug || !cleanStepId) return;

  const updatedProgress: Record<string, Record<string, boolean>> = {
    ...currentProgress,
    [cleanSlug]: {
      ...(currentProgress[cleanSlug] ?? {}),
      [cleanStepId]: nextDone,
    },
  };

  try {
    await updateDoc(doc(db, CUSTOMERS_COLLECTION, uid), {
      onboardingProgress: updatedProgress,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Verifies an existing guest order (Order ID + matching phone) and saves it to the customer's linkedOrderIds.
 */
export async function linkOrderToCustomerProfile(
  uid: string,
  rawOrderId: string,
  rawPhone: string
): Promise<Order | null> {
  const matchedOrder = await lookupBuyerOrder(rawOrderId, rawPhone);
  if (!matchedOrder) {
    return null;
  }
  const path = `${CUSTOMERS_COLLECTION}/${uid}`;
  try {
    await updateDoc(doc(db, CUSTOMERS_COLLECTION, uid), {
      linkedOrderIds: arrayUnion(matchedOrder.orderId),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return matchedOrder;
}

/**
 * Live-subscribes to all orders belonging to a customer across:
 * 1) orders where customerUid == uid
 * 2) orders where buyerEmail == email (only when emailVerified == true)
 * 3) manually linked guest orders via linkedOrderIds
 */
export function subscribeCustomerOrders(
  params: {
    uid: string;
    email?: string | null;
    emailVerified?: boolean;
    linkedOrderIds: string[];
  },
  onUpdate: (orders: Order[]) => void
): Unsubscribe {
  const { uid, email, emailVerified, linkedOrderIds } = params;
  if (!uid) {
    onUpdate([]);
    return () => {};
  }

  const uidOrders = new Map<string, Order>();
  const emailOrders = new Map<string, Order>();
  const linkedOrders = new Map<string, Order>();

  const emit = () => {
    const merged = new Map<string, Order>();
    for (const [id, o] of linkedOrders) merged.set(id, o);
    for (const [id, o] of emailOrders) merged.set(id, o);
    for (const [id, o] of uidOrders) merged.set(id, o);

    const list = Array.from(merged.values()).sort(
      (a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
    );
    onUpdate(list);
  };

  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, ORDERS_COLLECTION), where('customerUid', '==', uid)),
      (snap) => {
        uidOrders.clear();
        snap.forEach((docSnap) => {
          const norm = normalizeOrder(docSnap.id, docSnap.data());
          if (norm) uidOrders.set(docSnap.id, norm);
        });
        emit();
      },
      () => {
        // Ignore transient auth/permission state on signout
      }
    )
  );

  const normalizedEmail = (email || '').trim().toLowerCase();
  if (emailVerified && normalizedEmail) {
    unsubs.push(
      onSnapshot(
        query(collection(db, ORDERS_COLLECTION), where('buyerEmail', '==', normalizedEmail)),
        (snap) => {
          emailOrders.clear();
          snap.forEach((docSnap) => {
            const norm = normalizeOrder(docSnap.id, docSnap.data());
            if (norm) emailOrders.set(docSnap.id, norm);
          });
          emit();
        },
        () => {
          // Optional fallback query
        }
      )
    );
  }

  const cleanLinked = Array.from(
    new Set(linkedOrderIds.map((id) => id.trim().toUpperCase()).filter((id) => /^XD-[0-9]{6}$/.test(id)))
  ).slice(0, 25);

  for (const orderId of cleanLinked) {
    unsubs.push(
      onSnapshot(
        doc(db, ORDERS_COLLECTION, orderId),
        (docSnap) => {
          if (docSnap.exists()) {
            const norm = normalizeOrder(docSnap.id, docSnap.data());
            if (norm) linkedOrders.set(orderId, norm);
          } else {
            linkedOrders.delete(orderId);
          }
          emit();
        },
        () => {
          // Ignore single-doc error
        }
      )
    );
  }

  return () => {
    unsubs.forEach((u) => u());
  };
}

function generateTicketId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `tk-${Date.now().toString(36)}-${rand}`;
}

export function subscribeCustomerSupportTickets(
  uid: string,
  onUpdate: (tickets: SupportTicket[]) => void
): Unsubscribe {
  if (!uid) {
    onUpdate([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, SUPPORT_TICKETS_COLLECTION), where('customerUid', '==', uid)),
    (snap) => {
      const items: SupportTicket[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeSupportTicket(docSnap.id, docSnap.data());
        if (norm) items.push(norm);
      });
      items.sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
      onUpdate(items);
    },
    () => {
      onUpdate([]);
    }
  );
}

export async function createCustomerSupportTicket(input: {
  customerUid: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productSlug: string;
  productName: string;
  orderId?: string;
  subject: string;
  description: string;
  screenshotUrl?: string;
}): Promise<string> {
  const id = generateTicketId();
  const path = `${SUPPORT_TICKETS_COLLECTION}/${id}`;
  const nowIso = new Date().toISOString();
  const cleanDescription = input.description.trim().slice(0, 3000);
  const cleanScreenshot = sanitizePortalUrl(input.screenshotUrl).slice(0, 1000);
  const cleanOrderId =
    typeof input.orderId === 'string' && /^XD-[0-9]{6}$/.test(input.orderId.trim().toUpperCase())
      ? input.orderId.trim().toUpperCase()
      : '';

  const initialReply: SupportReply | null = cleanDescription
    ? {
        id: `m-${Date.now().toString(36)}`,
        senderRole: 'customer',
        senderName: input.customerName.trim().slice(0, 100) || 'Customer',
        message: cleanDescription,
        createdAtIso: nowIso,
      }
    : null;

  const payload = {
    customerUid: input.customerUid.trim().slice(0, 128),
    customerName: input.customerName.trim().slice(0, 120),
    customerEmail: input.customerEmail.trim().toLowerCase().slice(0, 160),
    customerPhone: input.customerPhone.trim().slice(0, 30),
    productSlug: (input.productSlug || 'general').trim().slice(0, 100),
    productName: (input.productName || 'General').trim().slice(0, 140),
    ...(cleanOrderId ? { orderId: cleanOrderId } : {}),
    subject: input.subject.trim().slice(0, 180),
    description: cleanDescription,
    ...(cleanScreenshot ? { screenshotUrl: cleanScreenshot } : {}),
    status: 'open' as const,
    messages: initialReply ? [initialReply] : [],
    unreadByAdmin: true,
    unreadByCustomer: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, SUPPORT_TICKETS_COLLECTION, id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replyCustomerSupportTicket(
  ticket: SupportTicket,
  senderName: string,
  message: string
): Promise<void> {
  const cleanMessage = message.trim().slice(0, 2000);
  if (!cleanMessage) return;

  const path = `${SUPPORT_TICKETS_COLLECTION}/${ticket.id}`;
  const nextReply: SupportReply = {
    id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    senderRole: 'customer',
    senderName: senderName.trim().slice(0, 100) || ticket.customerName || 'Customer',
    message: cleanMessage,
    createdAtIso: new Date().toISOString(),
  };

  const nextMessages = [...ticket.messages.slice(-38), nextReply];

  try {
    await updateDoc(doc(db, SUPPORT_TICKETS_COLLECTION, ticket.id), {
      messages: nextMessages,
      status: 'open',
      unreadByAdmin: true,
      unreadByCustomer: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markCustomerTicketRead(
  ticketId: string,
  role: 'customer' | 'admin'
): Promise<void> {
  const path = `${SUPPORT_TICKETS_COLLECTION}/${ticketId}`;
  try {
    await updateDoc(doc(db, SUPPORT_TICKETS_COLLECTION, ticketId), {
      ...(role === 'customer' ? { unreadByCustomer: false } : { unreadByAdmin: false }),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal read flag update
  }
}

// ---------------------------------------------------------------------------
// Admin Subscriptions & Actions (called strictly after owner verification)
// ---------------------------------------------------------------------------

export function subscribeAllSupportTicketsAdmin(
  onUpdate: (tickets: SupportTicket[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, SUPPORT_TICKETS_COLLECTION),
    (snap) => {
      const items: SupportTicket[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeSupportTicket(docSnap.id, docSnap.data());
        if (norm) items.push(norm);
      });
      items.sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, SUPPORT_TICKETS_COLLECTION);
      } catch {
        onError?.();
      }
    }
  );
}

export async function replyAdminSupportTicket(
  ticket: SupportTicket,
  adminName: string,
  message: string,
  nextStatus: SupportTicketStatus = 'answered'
): Promise<void> {
  const cleanMessage = message.trim().slice(0, 2000);
  if (!cleanMessage) return;

  const path = `${SUPPORT_TICKETS_COLLECTION}/${ticket.id}`;
  const nextReply: SupportReply = {
    id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    senderRole: 'admin',
    senderName: adminName.trim().slice(0, 100) || 'XADIK Support',
    message: cleanMessage,
    createdAtIso: new Date().toISOString(),
  };

  const nextMessages = [...ticket.messages.slice(-38), nextReply];

  try {
    await updateDoc(doc(db, SUPPORT_TICKETS_COLLECTION, ticket.id), {
      messages: nextMessages,
      status: nextStatus,
      unreadByAdmin: false,
      unreadByCustomer: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSupportTicketStatusAdmin(
  ticketId: string,
  nextStatus: SupportTicketStatus
): Promise<void> {
  const path = `${SUPPORT_TICKETS_COLLECTION}/${ticketId}`;
  try {
    await updateDoc(doc(db, SUPPORT_TICKETS_COLLECTION, ticketId), {
      status: nextStatus,
      unreadByAdmin: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAllCustomersAdmin(
  onUpdate: (profiles: CustomerProfile[]) => void,
  onError?: () => void
): Unsubscribe {
  if (!auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, CUSTOMERS_COLLECTION),
    (snap) => {
      const items: CustomerProfile[] = [];
      snap.forEach((docSnap) => {
        const norm = normalizeCustomerProfile(docSnap.id, docSnap.data());
        if (norm) items.push(norm);
      });
      onUpdate(items);
    },
    (error) => {
      if (!auth.currentUser) return;
      try {
        handleFirestoreError(error, OperationType.LIST, CUSTOMERS_COLLECTION);
      } catch {
        onError?.();
      }
    }
  );
}

export async function updateOrderRenewalAdmin(
  orderId: string,
  patch: {
    expiresAt?: Date | null;
    markReminderSent?: { milestone: string };
  }
): Promise<void> {
  const path = `${ORDERS_COLLECTION}/${orderId}`;
  const payload: Record<string, unknown> = {};

  if (patch.expiresAt !== undefined) {
    payload.expiresAt = patch.expiresAt ? Timestamp.fromDate(patch.expiresAt) : null;
  }
  if (patch.markReminderSent) {
    payload.lastReminderMilestone = patch.markReminderSent.milestone.slice(0, 20);
    payload.renewalReminderSentAt = serverTimestamp();
    payload.renewalReminderCount = increment(1);
  }

  if (Object.keys(payload).length === 0) return;

  try {
    await updateDoc(doc(db, ORDERS_COLLECTION, orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
