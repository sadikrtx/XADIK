import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { auth, db } from '../firebase';
import type {
  AdminAuditEntry,
  AnalyticsEventRecord,
  AnalyticsEventType,
  HeroVariant,
  LandingPage,
  LandingPageFaqItem,
  NewsletterSubscriber,
} from '../types/brandSeoAnalytics';
import { isValidEmail } from '../utils/format';
import { stripUndefinedDeep } from '../utils/firestoreSanitize';

const VARIANT_STORAGE_KEY = 'xadik_hero_variant_v1';

function toDateOrNull(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value && typeof value === 'object' && 'toDate' in value) {
    try {
      return (value as { toDate: () => Date }).toDate();
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeFaqList(raw: unknown): LandingPageFaqItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 12)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const qBn = typeof item.questionBn === 'string' ? item.questionBn.trim().slice(0, 220) : '';
      const qEn = typeof item.questionEn === 'string' ? item.questionEn.trim().slice(0, 220) : '';
      const aBn = typeof item.answerBn === 'string' ? item.answerBn.trim().slice(0, 1500) : '';
      const aEn = typeof item.answerEn === 'string' ? item.answerEn.trim().slice(0, 1500) : '';
      return {
        id:
          typeof item.id === 'string' && item.id.trim().length > 0
            ? item.id.trim().slice(0, 60)
            : `faq-${idx + 1}`,
        questionBn: qBn || qEn,
        questionEn: qEn || qBn,
        answerBn: aBn || aEn,
        answerEn: aEn || aBn,
      };
    })
    .filter((item) => item.questionBn.length > 0 && item.answerBn.length > 0);
}

export function normalizeLandingSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function mapLandingPageDoc(id: string, raw: Record<string, unknown>): LandingPage {
  return {
    id,
    slug: normalizeLandingSlug(typeof raw.slug === 'string' ? raw.slug : id) || id,
    published: Boolean(raw.published),
    audienceTagBn: typeof raw.audienceTagBn === 'string' ? raw.audienceTagBn : '',
    audienceTagEn: typeof raw.audienceTagEn === 'string' ? raw.audienceTagEn : '',
    heroTitleBn: typeof raw.heroTitleBn === 'string' ? raw.heroTitleBn : '',
    heroTitleEn: typeof raw.heroTitleEn === 'string' ? raw.heroTitleEn : '',
    heroSubtitleBn: typeof raw.heroSubtitleBn === 'string' ? raw.heroSubtitleBn : '',
    heroSubtitleEn: typeof raw.heroSubtitleEn === 'string' ? raw.heroSubtitleEn : '',
    problemTitleBn: typeof raw.problemTitleBn === 'string' ? raw.problemTitleBn : '',
    problemTitleEn: typeof raw.problemTitleEn === 'string' ? raw.problemTitleEn : '',
    problemTextBn: typeof raw.problemTextBn === 'string' ? raw.problemTextBn : '',
    problemTextEn: typeof raw.problemTextEn === 'string' ? raw.problemTextEn : '',
    solutionTitleBn: typeof raw.solutionTitleBn === 'string' ? raw.solutionTitleBn : '',
    solutionTitleEn: typeof raw.solutionTitleEn === 'string' ? raw.solutionTitleEn : '',
    solutionTextBn: typeof raw.solutionTextBn === 'string' ? raw.solutionTextBn : '',
    solutionTextEn: typeof raw.solutionTextEn === 'string' ? raw.solutionTextEn : '',
    linkedProductSlug: typeof raw.linkedProductSlug === 'string' ? raw.linkedProductSlug : '',
    ctaLabelBn: typeof raw.ctaLabelBn === 'string' ? raw.ctaLabelBn : '',
    ctaLabelEn: typeof raw.ctaLabelEn === 'string' ? raw.ctaLabelEn : '',
    faqs: normalizeFaqList(raw.faqs),
    seoDescriptionBn: typeof raw.seoDescriptionBn === 'string' ? raw.seoDescriptionBn : '',
    seoDescriptionEn: typeof raw.seoDescriptionEn === 'string' ? raw.seoDescriptionEn : '',
    sortOrder:
      typeof raw.sortOrder === 'number' && Number.isFinite(raw.sortOrder)
        ? Math.max(0, Math.round(raw.sortOrder))
        : 0,
    createdAt: toDateOrNull(raw.createdAt),
    updatedAt: toDateOrNull(raw.updatedAt),
  };
}

export function subscribePublishedLandingPages(
  callback: (pages: LandingPage[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'landingPages'),
    where('published', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapLandingPageDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      callback(items);
    },
    () => {
      callback([]);
    }
  );
}

export function subscribeAllLandingPagesAdmin(
  callback: (pages: LandingPage[]) => void
): Unsubscribe {
  const q = query(collection(db, 'landingPages'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapLandingPageDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      callback(items);
    },
    () => {
      callback([]);
    }
  );
}

export async function getPublishedLandingPageBySlug(slug: string): Promise<LandingPage | null> {
  const cleanSlug = normalizeLandingSlug(slug);
  if (!cleanSlug) return null;
  try {
    const snap = await getDoc(doc(db, 'landingPages', cleanSlug));
    if (!snap.exists()) return null;
    const mapped = mapLandingPageDoc(snap.id, snap.data() as Record<string, unknown>);
    return mapped.published ? mapped : null;
  } catch {
    return null;
  }
}

export async function saveLandingPage(
  input: Omit<LandingPage, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const cleanSlug = normalizeLandingSlug(input.slug || input.id || '');
  if (!cleanSlug) {
    throw new Error('INVALID_SLUG');
  }
  const ref = doc(db, 'landingPages', cleanSlug);
  const existingSnap = await getDoc(ref);
  const payload = {
    slug: cleanSlug,
    published: Boolean(input.published),
    audienceTagBn: input.audienceTagBn.trim().slice(0, 120),
    audienceTagEn: input.audienceTagEn.trim().slice(0, 120),
    heroTitleBn: input.heroTitleBn.trim().slice(0, 200),
    heroTitleEn: input.heroTitleEn.trim().slice(0, 200),
    heroSubtitleBn: input.heroSubtitleBn.trim().slice(0, 500),
    heroSubtitleEn: input.heroSubtitleEn.trim().slice(0, 500),
    problemTitleBn: input.problemTitleBn.trim().slice(0, 140),
    problemTitleEn: input.problemTitleEn.trim().slice(0, 140),
    problemTextBn: input.problemTextBn.trim().slice(0, 1500),
    problemTextEn: input.problemTextEn.trim().slice(0, 1500),
    solutionTitleBn: input.solutionTitleBn.trim().slice(0, 140),
    solutionTitleEn: input.solutionTitleEn.trim().slice(0, 140),
    solutionTextBn: input.solutionTextBn.trim().slice(0, 1500),
    solutionTextEn: input.solutionTextEn.trim().slice(0, 1500),
    linkedProductSlug: (input.linkedProductSlug ?? '').trim().slice(0, 100),
    ctaLabelBn: input.ctaLabelBn.trim().slice(0, 80),
    ctaLabelEn: input.ctaLabelEn.trim().slice(0, 80),
    faqs: normalizeFaqList(input.faqs),
    seoDescriptionBn: (input.seoDescriptionBn ?? '').trim().slice(0, 320),
    seoDescriptionEn: (input.seoDescriptionEn ?? '').trim().slice(0, 320),
    sortOrder: Math.max(0, Math.min(10000, Math.round(input.sortOrder || 0))),
    updatedAt: serverTimestamp(),
  };

  if (existingSnap.exists()) {
    await updateDoc(ref, stripUndefinedDeep(payload));
  } else {
    await setDoc(
      ref,
      stripUndefinedDeep({
        ...payload,
        createdAt: serverTimestamp(),
      })
    );
  }
  void recordAdminAudit({
    action: existingSnap.exists() ? 'landing_page_updated' : 'landing_page_created',
    targetType: 'landingPage',
    targetId: cleanSlug,
    summary: `ল্যান্ডিং পেজ ${cleanSlug} (${payload.published ? 'পাবলিশড' : 'ড্রাফট'})`,
  });
  return cleanSlug;
}

export async function toggleLandingPagePublished(slug: string, published: boolean): Promise<void> {
  const cleanSlug = normalizeLandingSlug(slug);
  if (!cleanSlug) return;
  await updateDoc(doc(db, 'landingPages', cleanSlug), {
    published,
    updatedAt: serverTimestamp(),
  });
  void recordAdminAudit({
    action: published ? 'landing_page_published' : 'landing_page_unpublished',
    targetType: 'landingPage',
    targetId: cleanSlug,
    summary: `ল্যান্ডিং পেজ ${cleanSlug} স্ট্যাটাস: ${published ? 'পাবলিশড' : 'ড্রাফট'}`,
  });
}

export async function deleteLandingPage(slug: string): Promise<void> {
  const cleanSlug = normalizeLandingSlug(slug);
  if (!cleanSlug) return;
  await deleteDoc(doc(db, 'landingPages', cleanSlug));
  void recordAdminAudit({
    action: 'landing_page_deleted',
    targetType: 'landingPage',
    targetId: cleanSlug,
    summary: `ল্যান্ডিং পেজ ডিলিট: ${cleanSlug}`,
  });
}

async function hashEmailToId(normalizedEmail: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(normalizedEmail);
    const buf = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return normalizedEmail.replace(/[^a-z0-9_-]/g, '_').slice(0, 120);
}

export async function subscribeNewsletterSubscriber(params: {
  email: string;
  sourcePath: string;
  lang: 'bn' | 'en';
  doubleOptInConsent: boolean;
}): Promise<{ ok: true; alreadySubscribed: boolean }> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!isValidEmail(cleanEmail) || !params.doubleOptInConsent) {
    throw new Error('INVALID_SUBSCRIPTION');
  }
  const subId = await hashEmailToId(cleanEmail);
  try {
    await setDoc(doc(db, 'newsletterSubscribers', subId), {
      email: cleanEmail.slice(0, 160),
      sourcePath: (params.sourcePath || '/blog').trim().slice(0, 160) || '/blog',
      lang: params.lang === 'en' ? 'en' : 'bn',
      doubleOptInConsent: true,
      status: 'subscribed',
      createdAt: serverTimestamp(),
    });
    return { ok: true, alreadySubscribed: false };
  } catch (err) {
    if (err instanceof FirebaseError && err.code === 'permission-denied') {
      return { ok: true, alreadySubscribed: true };
    }
    throw err;
  }
}

export function subscribeNewsletterAdmin(
  callback: (subscribers: NewsletterSubscriber[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'newsletterSubscribers'),
    orderBy('createdAt', 'desc'),
    limit(500)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: NewsletterSubscriber[] = snap.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          email: typeof raw.email === 'string' ? raw.email : '',
          sourcePath: typeof raw.sourcePath === 'string' ? raw.sourcePath : '/blog',
          lang: raw.lang === 'en' ? 'en' : 'bn',
          doubleOptInConsent: Boolean(raw.doubleOptInConsent),
          status: raw.status === 'unsubscribed' ? 'unsubscribed' : 'subscribed',
          createdAt: toDateOrNull(raw.createdAt),
        };
      });
      callback(list);
    },
    () => {
      callback([]);
    }
  );
}

export async function deleteNewsletterSubscriber(id: string): Promise<void> {
  if (!id) return;
  await deleteDoc(doc(db, 'newsletterSubscribers', id));
  void recordAdminAudit({
    action: 'newsletter_subscriber_deleted',
    targetType: 'newsletterSubscriber',
    targetId: id,
    summary: `নিউজলেটার সাবস্ক্রাইবার অপসারণ (${id.slice(0, 12)})`,
  });
}

/**
 * Sticky 50/50 Hero A/B variant stored strictly locally (zero PII).
 */
export function getOrAssignHeroVariant(): HeroVariant {
  try {
    const existing = window.localStorage.getItem(VARIANT_STORAGE_KEY);
    if (existing === 'A' || existing === 'B') return existing;
    const assigned: HeroVariant = Math.random() < 0.5 ? 'A' : 'B';
    window.localStorage.setItem(VARIANT_STORAGE_KEY, assigned);
    return assigned;
  } catch {
    return 'A';
  }
}

function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function generateCompactEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 24);
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Strictly anonymous, zero-PII event recorder.
 * Never attaches names, emails, phones, UIDs, or userAgent strings.
 */
export async function trackPublicEvent(input: {
  eventType: AnalyticsEventType;
  pagePath?: string;
  targetId?: string;
  targetLabel?: string;
  dedupeSessionKey?: string;
}): Promise<void> {
  try {
    if (typeof window === 'undefined') return;
    const path = (input.pagePath || window.location.pathname || '/').trim().slice(0, 160) || '/';
    if (path.startsWith('/admin')) return;

    if (input.dedupeSessionKey) {
      const k = `xadik_ev_${input.dedupeSessionKey}`;
      try {
        if (window.sessionStorage.getItem(k)) return;
        window.sessionStorage.setItem(k, '1');
      } catch {
        // Ignore sessionStorage restrictions
      }
    }

    const variant = getOrAssignHeroVariant();
    const id = `ev_${generateCompactEventId()}`;
    await setDoc(doc(db, 'analyticsEvents', id), {
      eventType: input.eventType,
      variant,
      pagePath: path,
      targetId: (input.targetId || '').trim().slice(0, 120),
      targetLabel: (input.targetLabel || '').trim().slice(0, 140),
      dateKey: getTodayDateKey(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Analytics must never interrupt user actions
  }
}

export function subscribeAnalyticsEventsAdmin(
  callback: (events: AnalyticsEventRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'analyticsEvents'),
    orderBy('createdAt', 'desc'),
    limit(2000)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: AnalyticsEventRecord[] = snap.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          eventType: (typeof raw.eventType === 'string' ? raw.eventType : 'view') as AnalyticsEventType,
          variant: raw.variant === 'B' ? 'B' : 'A',
          pagePath: typeof raw.pagePath === 'string' ? raw.pagePath : '/',
          targetId: typeof raw.targetId === 'string' ? raw.targetId : '',
          targetLabel: typeof raw.targetLabel === 'string' ? raw.targetLabel : '',
          dateKey: typeof raw.dateKey === 'string' ? raw.dateKey : '',
          createdAt: toDateOrNull(raw.createdAt),
        };
      });
      callback(items);
    },
    () => {
      callback([]);
    }
  );
}

export async function recordAdminAudit(input: {
  action: string;
  targetType: string;
  targetId?: string;
  summary: string;
}): Promise<void> {
  try {
    const actorEmail = auth.currentUser?.email?.trim().slice(0, 160) || 'owner';
    const id = `log_${generateCompactEventId()}`;
    await setDoc(doc(db, 'adminAuditLogs', id), {
      actorEmail,
      action: input.action.trim().slice(0, 80) || 'update',
      targetType: input.targetType.trim().slice(0, 60) || 'system',
      targetId: (input.targetId || '').trim().slice(0, 120),
      summary: input.summary.trim().slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit helper is best-effort
  }
}

export function subscribeAdminAuditLogs(
  callback: (logs: AdminAuditEntry[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'adminAuditLogs'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: AdminAuditEntry[] = snap.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          actorEmail: typeof raw.actorEmail === 'string' ? raw.actorEmail : 'owner',
          action: typeof raw.action === 'string' ? raw.action : '',
          targetType: typeof raw.targetType === 'string' ? raw.targetType : '',
          targetId: typeof raw.targetId === 'string' ? raw.targetId : '',
          summary: typeof raw.summary === 'string' ? raw.summary : '',
          createdAt: toDateOrNull(raw.createdAt),
        };
      });
      callback(items);
    },
    () => {
      callback([]);
    }
  );
}
