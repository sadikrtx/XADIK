import type { Order } from './order';
import type { Product } from './product';

export interface OnboardingStep {
  id: string;
  titleBn: string;
  titleEn: string;
  linkUrl?: string;
  videoUrl?: string;
  isExample?: boolean;
}

export interface CustomerNotifyChannels {
  whatsapp: boolean;
  sms: boolean;
  email: boolean;
}

export interface CustomerProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  linkedOrderIds: string[];
  notifyChannels: CustomerNotifyChannels;
  onboardingProgress: Record<string, Record<string, boolean>>;
  affiliateCode?: string;
  referredByCode?: string;
  referredByUid?: string;
  referredAt?: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export type SupportTicketStatus = 'open' | 'answered' | 'closed';

export interface SupportReply {
  id: string;
  senderRole: 'customer' | 'admin';
  senderName: string;
  message: string;
  createdAtIso: string;
}

export interface SupportTicket {
  id: string;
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
  status: SupportTicketStatus;
  messages: SupportReply[];
  unreadByAdmin: boolean;
  unreadByCustomer: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface RenewalReminderSettings {
  whatsappManualEnabled: boolean;
  smsEnabled: boolean;
  smsEndpoint: string;
  emailEnabled: boolean;
  emailEndpoint: string;
}

export const DEFAULT_RENEWAL_SETTINGS: RenewalReminderSettings = {
  whatsappManualEnabled: true,
  smsEnabled: false,
  smsEndpoint: '',
  emailEnabled: false,
  emailEndpoint: '',
};

export type ExpiryStatus = 'active' | 'expiring' | 'expired' | 'lifetime' | 'processing';
export type RenewalMilestone = '7d' | '3d' | '1d' | '0d' | 'expired';

export interface OrderExpiryInfo {
  status: ExpiryStatus;
  hasExpiry: boolean;
  expiresAt: Date | null;
  daysLeft: number | null;
  totalDays: number | null;
  progressPct: number;
  source: 'manual' | 'duration' | 'none';
}

export const EXAMPLE_ONBOARDING_STEPS: readonly OnboardingStep[] = [
  {
    id: 'step-account-check',
    titleBn: '[উদাহরণ — এডিট করুন] অ্যাকাউন্ট / লাইসেন্স অ্যাক্সেস যাচাই করুন',
    titleEn: '[Example — Edit me] Verify account or license access',
    isExample: true,
  },
  {
    id: 'step-basic-setup',
    titleBn: '[উদাহরণ — এডিট করুন] প্রাথমিক সেটিংস ও ডোমেইন/নম্বর কনফিগার করুন',
    titleEn: '[Example — Edit me] Configure initial settings & number/domain',
    isExample: true,
  },
  {
    id: 'step-live-test',
    titleBn: '[উদাহরণ — এডিট করুন] প্রথম লাইভ টেস্ট রান করুন',
    titleEn: '[Example — Edit me] Run your first live test transaction',
    isExample: true,
  },
];

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    const d = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function sanitizePortalUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function normalizeOnboardingSteps(raw: unknown): OnboardingStep[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 12)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const idRaw = typeof item.id === 'string' ? item.id.trim().slice(0, 48) : '';
      const id = idRaw || `step-${idx + 1}`;
      const titleBn = typeof item.titleBn === 'string' ? item.titleBn.trim().slice(0, 160) : '';
      const titleEn = typeof item.titleEn === 'string' ? item.titleEn.trim().slice(0, 160) : '';
      const linkUrl = sanitizePortalUrl(item.linkUrl).slice(0, 1000);
      const videoUrl = sanitizePortalUrl(item.videoUrl).slice(0, 1000);
      return {
        id,
        titleBn: titleBn || titleEn,
        titleEn: titleEn || titleBn,
        ...(linkUrl ? { linkUrl } : {}),
        ...(videoUrl ? { videoUrl } : {}),
        ...(item.isExample === true ? { isExample: true } : {}),
      };
    })
    .filter((step) => step.titleBn.length > 0 || step.titleEn.length > 0);
}

export function normalizeRenewalSettings(raw: unknown): RenewalReminderSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_RENEWAL_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    whatsappManualEnabled:
      typeof obj.whatsappManualEnabled === 'boolean' ? obj.whatsappManualEnabled : true,
    smsEnabled: Boolean(obj.smsEnabled),
    smsEndpoint: typeof obj.smsEndpoint === 'string' ? obj.smsEndpoint.trim().slice(0, 500) : '',
    emailEnabled: Boolean(obj.emailEnabled),
    emailEndpoint:
      typeof obj.emailEndpoint === 'string' ? obj.emailEndpoint.trim().slice(0, 500) : '',
  };
}

export function normalizeCustomerProfile(uid: string, raw: unknown): CustomerProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const linkedOrderIds = Array.isArray(obj.linkedOrderIds)
    ? Array.from(
        new Set(
          obj.linkedOrderIds
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim().toUpperCase())
            .filter((item) => /^XD-[0-9]{6}$/.test(item))
        )
      ).slice(0, 50)
    : [];

  const rawChannels =
    obj.notifyChannels && typeof obj.notifyChannels === 'object'
      ? (obj.notifyChannels as Record<string, unknown>)
      : {};
  const notifyChannels: CustomerNotifyChannels = {
    whatsapp: typeof rawChannels.whatsapp === 'boolean' ? rawChannels.whatsapp : true,
    sms: typeof rawChannels.sms === 'boolean' ? rawChannels.sms : false,
    email: typeof rawChannels.email === 'boolean' ? rawChannels.email : true,
  };

  const onboardingProgress: Record<string, Record<string, boolean>> = {};
  if (obj.onboardingProgress && typeof obj.onboardingProgress === 'object') {
    const entries = Object.entries(obj.onboardingProgress as Record<string, unknown>).slice(0, 40);
    for (const [slug, stepsVal] of entries) {
      if (!slug || !stepsVal || typeof stepsVal !== 'object') continue;
      const stepMap: Record<string, boolean> = {};
      for (const [stepId, done] of Object.entries(stepsVal as Record<string, unknown>).slice(0, 20)) {
        if (typeof done === 'boolean' && stepId) {
          stepMap[stepId] = done;
        }
      }
      onboardingProgress[slug] = stepMap;
    }
  }

  const affiliateCode =
    typeof obj.affiliateCode === 'string' && obj.affiliateCode.trim()
      ? obj.affiliateCode.trim().toUpperCase().slice(0, 24)
      : undefined;
  const referredByCode =
    typeof obj.referredByCode === 'string' && obj.referredByCode.trim()
      ? obj.referredByCode.trim().toUpperCase().slice(0, 24)
      : undefined;
  const referredByUid =
    typeof obj.referredByUid === 'string' && obj.referredByUid.trim()
      ? obj.referredByUid.trim().slice(0, 128)
      : undefined;

  return {
    uid: typeof obj.uid === 'string' && obj.uid.trim() ? obj.uid.trim() : uid,
    displayName: typeof obj.displayName === 'string' ? obj.displayName.trim().slice(0, 120) : '',
    email: typeof obj.email === 'string' ? obj.email.trim().toLowerCase().slice(0, 160) : '',
    phone: typeof obj.phone === 'string' ? obj.phone.trim().slice(0, 30) : '',
    linkedOrderIds,
    notifyChannels,
    onboardingProgress,
    ...(affiliateCode ? { affiliateCode } : {}),
    ...(referredByCode ? { referredByCode } : {}),
    ...(referredByUid ? { referredByUid } : {}),
    ...(obj.referredAt !== undefined ? { referredAt: toDate(obj.referredAt) } : {}),
    createdAt: toDate(obj.createdAt),
    updatedAt: toDate(obj.updatedAt),
  };
}

export function normalizeSupportTicket(id: string, raw: unknown): SupportTicket | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const customerUid = typeof obj.customerUid === 'string' ? obj.customerUid.trim() : '';
  const subject = typeof obj.subject === 'string' ? obj.subject.trim() : '';
  if (!customerUid || !subject) return null;

  const statusRaw = typeof obj.status === 'string' ? obj.status : 'open';
  const status: SupportTicketStatus =
    statusRaw === 'open' || statusRaw === 'answered' || statusRaw === 'closed'
      ? statusRaw
      : 'open';

  const messages: SupportReply[] = Array.isArray(obj.messages)
    ? obj.messages
        .slice(0, 40)
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => {
          const role: SupportReply['senderRole'] =
            item.senderRole === 'admin' ? 'admin' : 'customer';
          return {
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 60) : `msg-${idx + 1}`,
            senderRole: role,
            senderName: typeof item.senderName === 'string' ? item.senderName.trim().slice(0, 100) : '',
            message: typeof item.message === 'string' ? item.message.trim().slice(0, 2000) : '',
            createdAtIso: typeof item.createdAtIso === 'string' ? item.createdAtIso.slice(0, 64) : '',
          };
        })
        .filter((m) => m.message.length > 0)
    : [];

  const screenshotUrl = sanitizePortalUrl(obj.screenshotUrl).slice(0, 1000);
  const orderId = typeof obj.orderId === 'string' ? obj.orderId.trim().toUpperCase().slice(0, 24) : '';

  return {
    id,
    customerUid,
    customerName: typeof obj.customerName === 'string' ? obj.customerName.trim().slice(0, 120) : '',
    customerEmail: typeof obj.customerEmail === 'string' ? obj.customerEmail.trim().slice(0, 160) : '',
    customerPhone: typeof obj.customerPhone === 'string' ? obj.customerPhone.trim().slice(0, 30) : '',
    productSlug: typeof obj.productSlug === 'string' ? obj.productSlug.trim().slice(0, 100) : 'general',
    productName: typeof obj.productName === 'string' ? obj.productName.trim().slice(0, 140) : '',
    ...(orderId ? { orderId } : {}),
    subject: subject.slice(0, 180),
    description: typeof obj.description === 'string' ? obj.description.trim().slice(0, 3000) : '',
    ...(screenshotUrl ? { screenshotUrl } : {}),
    status,
    messages,
    unreadByAdmin: Boolean(obj.unreadByAdmin),
    unreadByCustomer: Boolean(obj.unreadByCustomer),
    createdAt: toDate(obj.createdAt),
    updatedAt: toDate(obj.updatedAt),
  };
}

const BANGLA_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function toAsciiDigits(text: string): string {
  return text.replace(/[০-৯]/g, (ch) => BANGLA_DIGIT_MAP[ch] ?? ch);
}

/**
 * Parses a product duration string (Bangla or English) into days.
 * Returns null for non-expiring / lifetime items unless category === 'subscription'.
 */
export function parseDurationDays(duration?: string, category?: string): number | null {
  const normalized = toAsciiDigits((duration || '').trim().toLowerCase());
  if (normalized) {
    if (
      normalized.includes('lifetime') ||
      normalized.includes('forever') ||
      normalized.includes('সীমাহীন') ||
      normalized.includes('আজীবন') ||
      normalized.includes('এককালীন') ||
      normalized.includes('one-time') ||
      normalized.includes('one time')
    ) {
      return null;
    }

    const numMatch = normalized.match(/(\d+(?:\.\d+)?)/);
    const qty = numMatch ? Number.parseFloat(numMatch[1]) : 1;
    const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 1;

    if (normalized.includes('year') || normalized.includes('yr') || normalized.includes('বছর')) {
      return Math.round(safeQty * 365);
    }
    if (normalized.includes('month') || normalized.includes('mo') || normalized.includes('মাস')) {
      return Math.round(safeQty * 30);
    }
    if (normalized.includes('week') || normalized.includes('wk') || normalized.includes('সপ্তাহ')) {
      return Math.round(safeQty * 7);
    }
    if (normalized.includes('day') || normalized.includes('দিন')) {
      return Math.round(safeQty);
    }
  }

  if (category === 'subscription') {
    return 30;
  }

  return null;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Computes live subscription/expiry metrics for a customer order.
 */
export function computeOrderExpiryInfo(
  order: Order,
  product?: Product | null,
  now: Date = new Date()
): OrderExpiryInfo {
  if (order.status === 'pending' || order.status === 'paid' || order.status === 'failed' || order.status === 'refunded') {
    return {
      status: 'processing',
      hasExpiry: false,
      expiresAt: null,
      daysLeft: null,
      totalDays: null,
      progressPct: 0,
      source: 'none',
    };
  }

  const anchorDate = order.deliveredAt || order.paidAt || order.createdAt;
  const durationDays = parseDurationDays(product?.duration, product?.category);

  let expiresAt: Date | null = order.expiresAt ?? null;
  let source: OrderExpiryInfo['source'] = expiresAt ? 'manual' : 'none';

  if (!expiresAt && anchorDate && durationDays !== null) {
    expiresAt = new Date(anchorDate.getTime() + durationDays * MS_PER_DAY);
    source = 'duration';
  }

  if (!expiresAt) {
    return {
      status: 'lifetime',
      hasExpiry: false,
      expiresAt: null,
      daysLeft: null,
      totalDays: null,
      progressPct: 100,
      source: 'none',
    };
  }

  const totalDays =
    durationDays && durationDays > 0
      ? durationDays
      : anchorDate
      ? Math.max(1, Math.round((expiresAt.getTime() - anchorDate.getTime()) / MS_PER_DAY))
      : 30;

  const diffMs = expiresAt.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / MS_PER_DAY);

  const clampedLeft = Math.max(0, Math.min(totalDays, daysLeft));
  const progressPct = Math.round((clampedLeft / Math.max(1, totalDays)) * 100);

  let status: ExpiryStatus = 'active';
  if (daysLeft < 0) {
    status = 'expired';
  } else if (daysLeft <= 7) {
    status = 'expiring';
  }

  return {
    status,
    hasExpiry: true,
    expiresAt,
    daysLeft,
    totalDays,
    progressPct,
    source,
  };
}

export function getRenewalMilestone(daysLeft: number | null): RenewalMilestone | null {
  if (daysLeft === null) return null;
  if (daysLeft < 0) return 'expired';
  if (daysLeft === 0) return '0d';
  if (daysLeft <= 1) return '1d';
  if (daysLeft <= 3) return '3d';
  if (daysLeft <= 7) return '7d';
  return null;
}

export function maskTrxId(trxId: string): string {
  const clean = (trxId || '').trim();
  if (!clean) return '—';
  if (clean.length <= 4) return '••••';
  return `••••${clean.slice(-4)}`;
}

export function maskPhone(phone: string): string {
  const clean = (phone || '').trim();
  if (!clean) return '—';
  if (clean.length <= 5) return '•••••';
  return `${clean.slice(0, 3)}••••${clean.slice(-3)}`;
}

export function maskLicenseSecret(value: string): string {
  const clean = (value || '').trim();
  if (!clean) return '';
  if (clean.length <= 8) return '••••••••';
  return `${clean.slice(0, 4)}••••••••${clean.slice(-4)}`;
}

function normalizeWhatsAppDigits(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('880') && digits.length >= 13) return digits;
  if (digits.startsWith('01') && digits.length === 11) return `88${digits}`;
  if (digits.startsWith('1') && digits.length === 10) return `880${digits}`;
  return digits;
}

export function buildRenewalWhatsAppUrl(
  order: Order,
  productName: string,
  daysLeft: number | null
): string {
  const waDigits = normalizeWhatsAppDigits(order.buyerPhone);
  const whenText =
    daysLeft === null
      ? 'মেয়াদ শেষের কাছাকাছি'
      : daysLeft < 0
      ? `${Math.abs(daysLeft)} দিন আগে মেয়াদ শেষ হয়েছে`
      : daysLeft === 0
      ? 'আজকেই মেয়াদ শেষ হচ্ছে'
      : `আর মাত্র ${daysLeft} দিন বাকি আছে`;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://xadik-bd.web.app';
  const renewUrl = order.productSlug
    ? `${origin}/checkout/${encodeURIComponent(order.productSlug)}?renewFrom=${encodeURIComponent(order.orderId)}`
    : `${origin}/my-purchases`;

  const message = `আসসালামু আলাইকুম ${order.buyerName},\nআপনার "${productName}" (অর্ডার #${order.orderId}) সাবস্ক্রিপশনের ${whenText}।\nআপনার সব ডেটা ও সেটিংস সুরক্ষিত আছে — রিনিউ করতে নিচের লিংকে যান:\n${renewUrl}\n\n— XADIK`;

  if (!waDigits) {
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;
}

export function buildSupportWhatsAppUrl(
  whatsappBase: string | null | undefined,
  info: { subject: string; productName: string; orderId?: string }
): string {
  const cleanBase = sanitizePortalUrl(whatsappBase) || 'https://wa.me/8801887713212';
  const text = [
    'আসসালামু আলাইকুম, আমার পোর্টাল সাপোর্ট দরকার:',
    info.productName ? `প্রোডাক্ট: ${info.productName}` : '',
    info.orderId ? `অর্ডার আইডি: ${info.orderId}` : '',
    info.subject ? `বিষয়: ${info.subject}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const sep = cleanBase.includes('?') ? '&' : '?';
  return `${cleanBase}${sep}text=${encodeURIComponent(text)}`;
}

export function computeOnboardingCompletion(
  profile: CustomerProfile | null,
  ownedOrders: Order[],
  products: Product[]
): {
  totalSteps: number;
  completedSteps: number;
  percent: number;
  bySlug: Record<string, { total: number; done: number; percent: number }>;
} {
  const seenSlugs = new Set<string>();
  const bySlug: Record<string, { total: number; done: number; percent: number }> = {};
  let totalSteps = 0;
  let completedSteps = 0;

  for (const order of ownedOrders) {
    if (order.status !== 'delivered' && order.status !== 'paid') continue;
    const slug = order.productSlug;
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const product = products.find((p) => p.slug === slug || p.id === order.productId);
    const steps = product?.onboardingSteps ?? [];
    if (steps.length === 0) continue;

    const progressMap = profile?.onboardingProgress?.[slug] ?? {};
    const doneCount = steps.filter((step) => Boolean(progressMap[step.id])).length;
    const totalCount = steps.length;
    const pct = Math.round((doneCount / totalCount) * 100);

    bySlug[slug] = { total: totalCount, done: doneCount, percent: pct };
    totalSteps += totalCount;
    completedSteps += doneCount;
  }

  return {
    totalSteps,
    completedSteps,
    percent: totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0,
    bySlug,
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildInvoiceHtmlDocument(params: {
  order: Order;
  siteName: string;
  contactEmail?: string;
  contactPhone?: string;
  lang: 'bn' | 'en';
}): string {
  const { order, siteName, contactEmail, contactPhone, lang } = params;
  const dateFmt = lang === 'bn' ? 'bn-BD' : 'en-US';
  const createdStr = order.createdAt ? order.createdAt.toLocaleDateString(dateFmt) : '—';
  const paidStr = order.paidAt ? order.paidAt.toLocaleDateString(dateFmt) : '—';
  const deliveredStr = order.deliveredAt ? order.deliveredAt.toLocaleDateString(dateFmt) : '—';
  const statusLabel =
    order.status === 'delivered'
      ? lang === 'bn'
        ? 'ডেলিভারি সম্পন্ন'
        : 'Delivered'
      : order.status === 'paid'
      ? lang === 'bn'
        ? 'পেমেন্ট সম্পন্ন'
        : 'Paid'
      : order.status === 'pending'
      ? lang === 'bn'
        ? 'পেন্ডিং'
        : 'Pending'
      : order.status === 'refunded'
      ? lang === 'bn'
        ? 'রিফান্ডেড'
        : 'Refunded'
      : lang === 'bn'
      ? 'ব্যর্থ'
      : 'Failed';

  const originalAmount = order.amount + (order.discountAmount || 0);

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(siteName)} Invoice - ${escapeHtml(order.orderId)}</title>
  <style>
    body { font-family: 'Inter', 'Hind Siliguri', Arial, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px 16px; }
    .card { max-width: 720px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.06); }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
    .brand { font-size: 24px; font-weight: 800; letter-spacing: 0.08em; color: #0b0f14; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; background: #ecfeff; border: 1px solid #99f6e4; color: #0f766e; font-size: 12px; font-weight: 700; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin: 24px 0; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; }
    .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; margin-bottom: 4px; }
    .val { font-size: 14px; font-weight: 600; color: #0f172a; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { text-align: left; padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
    th { font-size: 12px; text-transform: uppercase; color: #64748b; background: #f8fafc; }
    .right { text-align: right; }
    .total { font-size: 18px; font-weight: 800; color: #0b0f14; }
    .footer { margin-top: 28px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  </style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div>
        <div class="brand">${escapeHtml(siteName || 'XADIK')}</div>
        <div style="font-size:12px;color:#64748b;margin-top:4px;">${lang === 'bn' ? 'অফিশিয়াল ডিজিটাল ইনভয়েস' : 'Official Digital Invoice'}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-family:monospace;font-size:16px;font-weight:700;">#${escapeHtml(order.orderId)}</div>
        <div style="margin-top:6px;"><span class="badge">${escapeHtml(statusLabel)}</span></div>
      </div>
    </div>

    <div class="grid">
      <div class="box">
        <div class="label">${lang === 'bn' ? 'ক্রেতা' : 'Billed To'}</div>
        <div class="val">${escapeHtml(order.buyerName)}</div>
        <div style="font-size:13px;color:#475569;margin-top:4px;">${escapeHtml(order.buyerEmail)}</div>
        <div style="font-size:13px;color:#475569;margin-top:2px;">${escapeHtml(maskPhone(order.buyerPhone))}</div>
      </div>
      <div class="box">
        <div class="label">${lang === 'bn' ? 'পেমেন্ট বিবরণ' : 'Payment Details'}</div>
        <div class="val">${escapeHtml(order.paymentMethod ? order.paymentMethod.toUpperCase() : '—')}</div>
        <div style="font-size:13px;color:#475569;margin-top:4px;">TrxID: ${escapeHtml(maskTrxId(order.trxId))}</div>
        <div style="font-size:13px;color:#475569;margin-top:2px;">${lang === 'bn' ? 'অর্ডার তারিখ' : 'Order Date'}: ${escapeHtml(createdStr)}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>${lang === 'bn' ? 'প্রোডাক্ট' : 'Product'}</th>
          <th>${lang === 'bn' ? 'ডেলিভারি' : 'Delivery'}</th>
          <th class="right">${lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${escapeHtml(order.productName)}</td>
          <td>${escapeHtml(deliveredStr !== '—' ? deliveredStr : paidStr)}</td>
          <td class="right">৳${originalAmount.toLocaleString(dateFmt)}</td>
        </tr>
        ${
          order.discountAmount > 0
            ? `<tr>
                <td colspan="2">${lang === 'bn' ? 'কুপন ছাড়' : 'Discount'}${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ''}</td>
                <td class="right">-৳${order.discountAmount.toLocaleString(dateFmt)}</td>
              </tr>`
            : ''
        }
        <tr>
          <td colspan="2" class="total">${lang === 'bn' ? 'মোট পরিশোধ' : 'Total Paid'}</td>
          <td class="right total">৳${order.amount.toLocaleString(dateFmt)}</td>
        </tr>
      </tbody>
    </table>

    <div class="footer">
      <div>${escapeHtml(contactEmail || '')} ${contactPhone ? `· ${escapeHtml(contactPhone)}` : ''}</div>
      <div>${lang === 'bn' ? 'নিরাপত্তার স্বার্থে TrxID আংশিক মাস্ক করা হয়েছে' : 'TrxID & phone partially masked for privacy'}</div>
    </div>
  </div>
</body>
</html>`;
}
