import {
  normalizeMetricsVisibilityConfig,
  type MetricsVisibilityConfig,
} from './proofAndUpdates';
import {
  normalizeRenewalSettings,
  type RenewalReminderSettings,
} from './portal';
import {
  normalizeAbHeroConfig,
  normalizeCurrentFocus,
  normalizeMediaKitBio,
  normalizePushConfig,
  normalizeStoryTimeline,
  normalizeStoryValues,
  type AbHeroConfig,
  type CurrentFocusConfig,
  type PushNotificationConfig,
  type StoryTimelineEntry,
  type StoryValueCard,
} from './brandSeoAnalytics';

export type Language = 'bn' | 'en';

export interface LocalizedText {
  bn: string;
  en: string;
}

export interface StatItem {
  value: number;
  suffix: string;
  labelBn: string;
  labelEn: string;
}

export interface SocialLinks {
  facebook: string;
  youtube: string;
  tiktok: string;
  linkedin: string;
  github: string;
  whatsapp: string;
}

export type SocialPlatform = keyof SocialLinks;

export interface ServicePackage {
  id: string;
  nameBn: string;
  nameEn: string;
  startingPrice: number;
  featuresBn: string[];
  featuresEn: string[];
  popular: boolean;
  ctaBn: string;
  ctaEn: string;
}

export type QuoteProjectType = 'website' | 'ecommerce' | 'app' | 'ai-chatbot' | 'other';

export interface QuoteFeatureOption {
  id: string;
  labelBn: string;
  labelEn: string;
  price: number;
}

export interface QuoteSettings {
  basePrices: Record<QuoteProjectType, number>;
  features: QuoteFeatureOption[];
  urgentMultiplier: number;
}

/** Starter placeholder pricing used until owner saves custom values in Admin → Quote Settings */
export const DEFAULT_QUOTE_SETTINGS: QuoteSettings = {
  basePrices: {
    website: 15000,
    ecommerce: 28000,
    app: 45000,
    'ai-chatbot': 18000,
    other: 12000,
  },
  features: [
    { id: 'admin-panel', labelBn: 'অ্যাডমিন প্যানেল', labelEn: 'Admin Panel', price: 6000 },
    { id: 'bkash-payverify', labelBn: 'bKash / PayVerify পেমেন্ট', labelEn: 'bKash / PayVerify Payment', price: 4500 },
    { id: 'ai-chat', labelBn: 'AI চ্যাটবট ইন্টিগ্রেশন', labelEn: 'AI Chatbot Integration', price: 8000 },
    { id: 'multilingual', labelBn: 'বাংলা + ইংরেজি ভাষা', labelEn: 'Bangla + English', price: 3000 },
    { id: 'seo-analytics', labelBn: 'SEO ও Analytics সেটআপ', labelEn: 'SEO & Analytics Setup', price: 2500 },
    { id: 'mobile-pwa', labelBn: 'মোবাইল অ্যাপ / PWA', labelEn: 'Mobile App / PWA', price: 7500 },
    { id: 'whatsapp-auto', labelBn: 'WhatsApp অটোমেশন', labelEn: 'WhatsApp Automation', price: 4500 },
    { id: 'hosting-domain', labelBn: 'হোস্টিং ও ডোমেইন সেটআপ', labelEn: 'Hosting & Domain Setup', price: 3500 },
  ],
  urgentMultiplier: 1.25,
};

/** Returns true only when an owner-configured QuoteSettings object contains at least one price > 0 */
export function hasCustomQuotePricing(raw?: QuoteSettings | null): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const hasBase = Object.values(raw.basePrices ?? {}).some((v) => Number(v) > 0);
  if (hasBase) return true;
  return (raw.features ?? []).some((f) => Number(f.price) > 0);
}

export interface ReferralCommissionRule {
  type: 'percent' | 'fixed';
  value: number;
}

export interface ReferralSettings {
  enabled: boolean;
  buyerDiscountType: 'none' | 'percent' | 'fixed';
  buyerDiscountValue: number;
  defaultCommissionType: 'percent' | 'fixed';
  defaultCommissionValue: number;
  categoryCommissions: Record<string, ReferralCommissionRule>;
  minPayoutAmount: number;
}

export const DEFAULT_REFERRAL_SETTINGS: ReferralSettings = {
  enabled: true,
  buyerDiscountType: 'none',
  buyerDiscountValue: 0,
  defaultCommissionType: 'percent',
  defaultCommissionValue: 0,
  categoryCommissions: {},
  minPayoutAmount: 500,
};

export interface FirstOrderCouponSettings {
  enabled: boolean;
  type: 'percent' | 'fixed';
  value: number;
  minAmount: number;
  validDays: number;
}

export const DEFAULT_FIRST_ORDER_COUPON_SETTINGS: FirstOrderCouponSettings = {
  enabled: false,
  type: 'percent',
  value: 0,
  minAmount: 0,
  validDays: 7,
};

export interface SiteSettings {
  siteName: string;
  siteLogoUrl?: string;
  heroBadge: LocalizedText;
  heroTitleA: LocalizedText;
  heroTitleAccent: LocalizedText;
  heroSubtitle: LocalizedText;
  heroPhotoUrl?: string;
  aboutTitle: LocalizedText;
  aboutText: LocalizedText;
  aboutPhotoUrl?: string;
  stats: StatItem[];
  socials: SocialLinks;
  contactPhone: string;
  contactEmail: string;
  footerAbout: LocalizedText;
  location?: string;
  privacyText?: string;
  termsText?: string;
  processDeliverables?: LocalizedText[];
  googleAnalyticsId?: string;
  showBlogInNav?: boolean;
  refundPolicyBn?: string;
  refundPolicyEn?: string;
  servicePackages?: ServicePackage[];
  faviconUrl?: string;
  ogImageUrl?: string;
  maintenanceMode?: boolean;
  voiceDemoUrl?: string;
  calcHourlyValue?: number;
  calcAiAutomationPercent?: number;
  aiChatEndpoint?: string;
  aiChatWidgetKey?: string;
  quoteSettings?: QuoteSettings;
  paymentProofWallEnabled?: boolean;
  metricsConfig?: MetricsVisibilityConfig;
  renewalSettings?: RenewalReminderSettings;
  referralSettings?: ReferralSettings;
  firstOrderCouponSettings?: FirstOrderCouponSettings;
  storyTimeline?: StoryTimelineEntry[];
  storyValues?: StoryValueCard[];
  currentFocus?: CurrentFocusConfig;
  mediaKitBio?: LocalizedText;
  abHeroConfig?: AbHeroConfig;
  pushConfig?: PushNotificationConfig;
  backupReminderDays?: number;
  lastBackupAt?: number;
}

export const GA_MEASUREMENT_ID_REGEX = /^G-[A-Z0-9]{4,20}$/;

export function normalizeGaMeasurementId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const clean = raw.trim().toUpperCase();
  return GA_MEASUREMENT_ID_REGEX.test(clean) ? clean : '';
}

export function isValidGaMeasurementId(raw: string): boolean {
  return GA_MEASUREMENT_ID_REGEX.test(raw.trim().toUpperCase());
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'XADIK',
  siteLogoUrl: '',
  heroBadge: {
    bn: 'AI টুলস ও ওয়েব অ্যাপ বিল্ডার',
    en: 'AI Tools & Web App Builder',
  },
  heroTitleA: {
    bn: 'আমি বানাই',
    en: 'I build',
  },
  heroTitleAccent: {
    bn: 'স্মার্ট ডিজিটাল প্রোডাক্ট',
    en: 'Smart Digital Products',
  },
  heroSubtitle: {
    bn: 'ব্যবসার জন্য AI এজেন্ট, পেমেন্ট অটোমেশন আর আধুনিক ওয়েব অ্যাপ — আইডিয়া থেকে লাইভ প্রোডাক্ট পর্যন্ত এক জায়গায়।',
    en: 'AI agents, payment automation and modern web apps for businesses — from idea to live product, in one place.',
  },
  heroPhotoUrl: '',
  aboutTitle: {
    bn: 'আমি সাদিক',
    en: "I'm Sadik",
  },
  aboutText: {
    bn: 'আমি বাংলাদেশের ছোট ও মাঝারি ব্যবসার জন্য AI টুলস আর ওয়েব অ্যাপ বানাই। PayVerify BD, XADIK AI, KenaX BD, শ্রমিক সাথী আর GarmeX BD — প্রতিটা প্রোডাক্টই বানানো হয়েছে বাস্তব সমস্যা সমাধানের জন্য, আইডিয়া থেকে লাইভ পর্যন্ত নিজে হাতে।',
    en: 'I build AI tools and web apps for small and growing businesses in Bangladesh. PayVerify BD, XADIK AI, KenaX BD, Shromik Sathi and GarmeX BD — every product was built to solve a real problem, by hand, from idea to live.',
  },
  aboutPhotoUrl: '',
  stats: [
    {
      value: 6,
      suffix: '+',
      labelBn: 'লাইভ প্রজেক্ট',
      labelEn: 'Live Projects',
    },
    {
      value: 5,
      suffix: '+',
      labelBn: 'নিজের প্রোডাক্ট',
      labelEn: 'Own Products',
    },
    {
      value: 10,
      suffix: '+',
      labelBn: 'ডিজিটাল প্রোডাক্ট',
      labelEn: 'Digital Products',
    },
    {
      value: 100,
      suffix: '%',
      labelBn: 'অটোমেশন ফোকাস',
      labelEn: 'Automation Focus',
    },
  ],
  socials: {
    facebook: '',
    youtube: '',
    tiktok: '',
    linkedin: '',
    github: '',
    whatsapp: 'https://wa.me/8801887713212',
  },
  contactPhone: '+880 1887-713212',
  contactEmail: '',
  footerAbout: {
    bn: 'বাংলাদেশের ব্যবসার জন্য AI-চালিত ডিজিটাল প্রোডাক্ট বানাই।',
    en: 'I build AI-powered digital products for businesses in Bangladesh.',
  },
  googleAnalyticsId: '',
};

function normalizeLocalizedText(
  raw: unknown,
  fallback: LocalizedText,
  maxLength: number
): LocalizedText {
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }
  const obj = raw as Record<string, unknown>;
  return {
    bn: typeof obj.bn === 'string' ? obj.bn.slice(0, maxLength) : fallback.bn,
    en: typeof obj.en === 'string' ? obj.en.slice(0, maxLength) : fallback.en,
  };
}

function normalizeStats(raw: unknown, fallback: StatItem[]): StatItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return fallback;
  }
  const validStats = raw
    .slice(0, 6)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const fb = fallback[idx] ?? fallback[0];
      const numericValue =
        typeof item.value === 'number' && Number.isFinite(item.value)
          ? Math.max(0, Math.min(1000000, item.value))
          : fb.value;
      return {
        value: numericValue,
        suffix: typeof item.suffix === 'string' ? item.suffix.slice(0, 10) : fb.suffix,
        labelBn: typeof item.labelBn === 'string' ? item.labelBn.slice(0, 80) : fb.labelBn,
        labelEn: typeof item.labelEn === 'string' ? item.labelEn.slice(0, 80) : fb.labelEn,
      };
    });

  return validStats.length > 0 ? validStats : fallback;
}

function normalizeSocials(raw: unknown, fallback: SocialLinks): SocialLinks {
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }
  const obj = raw as Record<string, unknown>;
  return {
    facebook: typeof obj.facebook === 'string' ? obj.facebook.slice(0, 300) : fallback.facebook,
    youtube: typeof obj.youtube === 'string' ? obj.youtube.slice(0, 300) : fallback.youtube,
    tiktok: typeof obj.tiktok === 'string' ? obj.tiktok.slice(0, 300) : fallback.tiktok,
    linkedin: typeof obj.linkedin === 'string' ? obj.linkedin.slice(0, 300) : fallback.linkedin,
    github: typeof obj.github === 'string' ? obj.github.slice(0, 300) : fallback.github,
    whatsapp: typeof obj.whatsapp === 'string' ? obj.whatsapp.slice(0, 300) : fallback.whatsapp,
  };
}

function normalizePackageFeatureList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 10)
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 180));
}

export function normalizeServicePackages(raw: unknown): ServicePackage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 6)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const id =
        typeof item.id === 'string' && item.id.trim().length > 0
          ? item.id.trim().slice(0, 60)
          : `pkg-${idx + 1}`;
      const nameBn = typeof item.nameBn === 'string' ? item.nameBn.trim().slice(0, 100) : '';
      const nameEn = typeof item.nameEn === 'string' ? item.nameEn.trim().slice(0, 100) : '';
      const startingPriceRaw =
        typeof item.startingPrice === 'number' && Number.isFinite(item.startingPrice)
          ? Math.max(0, Math.min(10000000, Math.round(item.startingPrice)))
          : 0;
      const featuresBn = normalizePackageFeatureList(item.featuresBn);
      const featuresEn = normalizePackageFeatureList(item.featuresEn);
      return {
        id,
        nameBn: nameBn || nameEn,
        nameEn: nameEn || nameBn,
        startingPrice: startingPriceRaw,
        featuresBn,
        featuresEn,
        popular: Boolean(item.popular),
        ctaBn: typeof item.ctaBn === 'string' ? item.ctaBn.trim().slice(0, 80) : '',
        ctaEn: typeof item.ctaEn === 'string' ? item.ctaEn.trim().slice(0, 80) : '',
      };
    })
    .filter((pkg) => pkg.nameBn.length > 0 || pkg.nameEn.length > 0);
}

function clampQuotePrice(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(10000000, Math.round(raw)));
}

export function normalizeQuoteSettings(raw: unknown): QuoteSettings {
  if (!raw || typeof raw !== 'object') {
    return {
      basePrices: { ...DEFAULT_QUOTE_SETTINGS.basePrices },
      features: DEFAULT_QUOTE_SETTINGS.features.map((f) => ({ ...f })),
      urgentMultiplier: DEFAULT_QUOTE_SETTINGS.urgentMultiplier,
    };
  }
  const obj = raw as Record<string, unknown>;
  const rawBase =
    obj.basePrices && typeof obj.basePrices === 'object'
      ? (obj.basePrices as Record<string, unknown>)
      : {};
  const basePrices: Record<QuoteProjectType, number> = {
    website: clampQuotePrice(rawBase.website),
    ecommerce: clampQuotePrice(rawBase.ecommerce),
    app: clampQuotePrice(rawBase.app),
    'ai-chatbot': clampQuotePrice(rawBase['ai-chatbot']),
    other: clampQuotePrice(rawBase.other),
  };

  const rawFeatures = Array.isArray(obj.features) ? obj.features : null;
  const features: QuoteFeatureOption[] =
    rawFeatures && rawFeatures.length > 0
      ? rawFeatures
          .slice(0, 12)
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item, idx) => {
            const fallback = DEFAULT_QUOTE_SETTINGS.features[idx];
            const id =
              typeof item.id === 'string' && item.id.trim().length > 0
                ? item.id.trim().slice(0, 48)
                : fallback?.id || `feat-${idx + 1}`;
            const labelBn =
              typeof item.labelBn === 'string' ? item.labelBn.trim().slice(0, 100) : '';
            const labelEn =
              typeof item.labelEn === 'string' ? item.labelEn.trim().slice(0, 100) : '';
            return {
              id,
              labelBn: labelBn || labelEn || fallback?.labelBn || `ফিচার ${idx + 1}`,
              labelEn: labelEn || labelBn || fallback?.labelEn || `Feature ${idx + 1}`,
              price: clampQuotePrice(item.price),
            };
          })
      : DEFAULT_QUOTE_SETTINGS.features.map((f) => ({ ...f }));

  const multRaw =
    typeof obj.urgentMultiplier === 'number' && Number.isFinite(obj.urgentMultiplier)
      ? obj.urgentMultiplier
      : DEFAULT_QUOTE_SETTINGS.urgentMultiplier;
  const urgentMultiplier = Math.max(1, Math.min(5, Math.round(multRaw * 100) / 100));

  return { basePrices, features, urgentMultiplier };
}

export function normalizeReferralSettings(raw: unknown): ReferralSettings {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_REFERRAL_SETTINGS,
      categoryCommissions: {},
    };
  }
  const obj = raw as Record<string, unknown>;
  const buyerDiscountType =
    obj.buyerDiscountType === 'percent' || obj.buyerDiscountType === 'fixed'
      ? obj.buyerDiscountType
      : 'none';
  const buyerDiscountValueRaw =
    typeof obj.buyerDiscountValue === 'number' && Number.isFinite(obj.buyerDiscountValue)
      ? Math.max(0, Math.round(obj.buyerDiscountValue))
      : 0;
  const buyerDiscountValue =
    buyerDiscountType === 'percent'
      ? Math.min(90, buyerDiscountValueRaw)
      : Math.min(1000000, buyerDiscountValueRaw);

  const defaultCommissionType = obj.defaultCommissionType === 'fixed' ? 'fixed' : 'percent';
  const defaultCommissionValueRaw =
    typeof obj.defaultCommissionValue === 'number' && Number.isFinite(obj.defaultCommissionValue)
      ? Math.max(0, Math.round(obj.defaultCommissionValue))
      : 0;
  const defaultCommissionValue =
    defaultCommissionType === 'percent'
      ? Math.min(90, defaultCommissionValueRaw)
      : Math.min(1000000, defaultCommissionValueRaw);

  const categoryCommissions: Record<string, ReferralCommissionRule> = {};
  if (obj.categoryCommissions && typeof obj.categoryCommissions === 'object') {
    for (const [cat, val] of Object.entries(
      obj.categoryCommissions as Record<string, unknown>
    ).slice(0, 12)) {
      if (!cat || !val || typeof val !== 'object') continue;
      const r = val as Record<string, unknown>;
      const type: 'percent' | 'fixed' = r.type === 'fixed' ? 'fixed' : 'percent';
      const rawVal =
        typeof r.value === 'number' && Number.isFinite(r.value) ? Math.max(0, Math.round(r.value)) : 0;
      if (rawVal > 0) {
        categoryCommissions[cat.slice(0, 40)] = {
          type,
          value: type === 'percent' ? Math.min(90, rawVal) : Math.min(1000000, rawVal),
        };
      }
    }
  }

  const minPayoutRaw =
    typeof obj.minPayoutAmount === 'number' && Number.isFinite(obj.minPayoutAmount)
      ? Math.round(obj.minPayoutAmount)
      : 500;
  const minPayoutAmount = Math.max(50, Math.min(100000, minPayoutRaw));

  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
    buyerDiscountType,
    buyerDiscountValue,
    defaultCommissionType,
    defaultCommissionValue,
    categoryCommissions,
    minPayoutAmount,
  };
}

export function normalizeFirstOrderCouponSettings(raw: unknown): FirstOrderCouponSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_FIRST_ORDER_COUPON_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const type: 'percent' | 'fixed' = obj.type === 'fixed' ? 'fixed' : 'percent';
  const rawVal =
    typeof obj.value === 'number' && Number.isFinite(obj.value) ? Math.max(0, Math.round(obj.value)) : 0;
  const value = type === 'percent' ? Math.min(90, rawVal) : Math.min(1000000, rawVal);
  const minAmount =
    typeof obj.minAmount === 'number' && Number.isFinite(obj.minAmount) && obj.minAmount > 0
      ? Math.min(10000000, Math.round(obj.minAmount))
      : 0;
  const validDaysRaw =
    typeof obj.validDays === 'number' && Number.isFinite(obj.validDays) && obj.validDays >= 1
      ? Math.round(obj.validDays)
      : 7;

  return {
    enabled: Boolean(obj.enabled),
    type,
    value,
    minAmount,
    validDays: Math.min(365, validDaysRaw),
  };
}

/**
 * Safely merges partial/live Firestore data with seed defaults.
 * Preserves intentionally empty strings written in Firestore (checks typeof === 'string').
 */
export function normalizeSiteSettings(raw: unknown): SiteSettings {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_SITE_SETTINGS;
  }
  const data = raw as Record<string, unknown>;

  return {
    siteName:
      typeof data.siteName === 'string' && data.siteName.trim().length > 0
        ? data.siteName.trim().slice(0, 60)
        : DEFAULT_SITE_SETTINGS.siteName,
    siteLogoUrl:
      typeof data.siteLogoUrl === 'string'
        ? data.siteLogoUrl.trim().slice(0, 1000)
        : DEFAULT_SITE_SETTINGS.siteLogoUrl,
    heroBadge: normalizeLocalizedText(data.heroBadge, DEFAULT_SITE_SETTINGS.heroBadge, 120),
    heroTitleA: normalizeLocalizedText(data.heroTitleA, DEFAULT_SITE_SETTINGS.heroTitleA, 120),
    heroTitleAccent: normalizeLocalizedText(
      data.heroTitleAccent,
      DEFAULT_SITE_SETTINGS.heroTitleAccent,
      160
    ),
    heroSubtitle: normalizeLocalizedText(
      data.heroSubtitle,
      DEFAULT_SITE_SETTINGS.heroSubtitle,
      500
    ),
    heroPhotoUrl:
      typeof data.heroPhotoUrl === 'string'
        ? data.heroPhotoUrl.slice(0, 1000)
        : DEFAULT_SITE_SETTINGS.heroPhotoUrl,
    aboutTitle: normalizeLocalizedText(data.aboutTitle, DEFAULT_SITE_SETTINGS.aboutTitle, 120),
    aboutText: normalizeLocalizedText(data.aboutText, DEFAULT_SITE_SETTINGS.aboutText, 1200),
    aboutPhotoUrl:
      typeof data.aboutPhotoUrl === 'string'
        ? data.aboutPhotoUrl.slice(0, 1000)
        : DEFAULT_SITE_SETTINGS.aboutPhotoUrl,
    stats: normalizeStats(data.stats, DEFAULT_SITE_SETTINGS.stats),
    socials: normalizeSocials(data.socials, DEFAULT_SITE_SETTINGS.socials),
    contactPhone:
      typeof data.contactPhone === 'string'
        ? data.contactPhone.slice(0, 40)
        : DEFAULT_SITE_SETTINGS.contactPhone,
    contactEmail:
      typeof data.contactEmail === 'string'
        ? data.contactEmail.slice(0, 160)
        : DEFAULT_SITE_SETTINGS.contactEmail,
    footerAbout: normalizeLocalizedText(data.footerAbout, DEFAULT_SITE_SETTINGS.footerAbout, 300),
    location:
      typeof data.location === 'string' && data.location.trim().length > 0
        ? data.location.trim().slice(0, 120)
        : undefined,
    privacyText:
      typeof data.privacyText === 'string' && data.privacyText.trim().length > 0
        ? data.privacyText.trim().slice(0, 5000)
        : undefined,
    termsText:
      typeof data.termsText === 'string' && data.termsText.trim().length > 0
        ? data.termsText.trim().slice(0, 5000)
        : undefined,
    processDeliverables: Array.isArray(data.processDeliverables)
      ? data.processDeliverables
          .slice(0, 6)
          .map((item) => {
            if (typeof item === 'string') {
              const clean = item.trim().slice(0, 200);
              return { bn: clean, en: clean };
            }
            if (item && typeof item === 'object') {
              const obj = item as Record<string, unknown>;
              const bn = typeof obj.bn === 'string' ? obj.bn.trim().slice(0, 200) : '';
              const en = typeof obj.en === 'string' ? obj.en.trim().slice(0, 200) : '';
              return { bn: bn || en, en: en || bn };
            }
            return { bn: '', en: '' };
          })
      : undefined,
    googleAnalyticsId: normalizeGaMeasurementId(data.googleAnalyticsId),
    ...(typeof data.showBlogInNav === 'boolean' ? { showBlogInNav: data.showBlogInNav } : {}),
    ...(typeof data.refundPolicyBn === 'string'
      ? { refundPolicyBn: data.refundPolicyBn.slice(0, 8000) }
      : {}),
    ...(typeof data.refundPolicyEn === 'string'
      ? { refundPolicyEn: data.refundPolicyEn.slice(0, 8000) }
      : {}),
    ...(Array.isArray(data.servicePackages)
      ? { servicePackages: normalizeServicePackages(data.servicePackages) }
      : {}),
    ...(typeof data.faviconUrl === 'string'
      ? { faviconUrl: data.faviconUrl.trim().slice(0, 1000) }
      : {}),
    ...(typeof data.ogImageUrl === 'string'
      ? { ogImageUrl: data.ogImageUrl.trim().slice(0, 1000) }
      : {}),
    ...(typeof data.maintenanceMode === 'boolean'
      ? { maintenanceMode: data.maintenanceMode }
      : {}),
    ...(typeof data.voiceDemoUrl === 'string'
      ? { voiceDemoUrl: data.voiceDemoUrl.trim().slice(0, 1000) }
      : {}),
    ...(typeof data.calcHourlyValue === 'number' && Number.isFinite(data.calcHourlyValue)
      ? { calcHourlyValue: Math.max(0, Math.min(100000, Math.round(data.calcHourlyValue))) }
      : {}),
    ...(typeof data.calcAiAutomationPercent === 'number' &&
    Number.isFinite(data.calcAiAutomationPercent)
      ? {
          calcAiAutomationPercent: Math.max(
            0,
            Math.min(100, Math.round(data.calcAiAutomationPercent))
          ),
        }
      : {}),
    ...(typeof data.aiChatEndpoint === 'string'
      ? { aiChatEndpoint: data.aiChatEndpoint.trim().slice(0, 1000) }
      : {}),
    ...(typeof data.aiChatWidgetKey === 'string'
      ? { aiChatWidgetKey: data.aiChatWidgetKey.trim().slice(0, 240) }
      : {}),
    ...(data.quoteSettings && typeof data.quoteSettings === 'object'
      ? { quoteSettings: normalizeQuoteSettings(data.quoteSettings) }
      : {}),
    ...(typeof data.paymentProofWallEnabled === 'boolean'
      ? { paymentProofWallEnabled: data.paymentProofWallEnabled }
      : {}),
    ...(data.metricsConfig && typeof data.metricsConfig === 'object'
      ? { metricsConfig: normalizeMetricsVisibilityConfig(data.metricsConfig) }
      : {}),
    ...(data.renewalSettings && typeof data.renewalSettings === 'object'
      ? { renewalSettings: normalizeRenewalSettings(data.renewalSettings) }
      : {}),
    ...(data.referralSettings && typeof data.referralSettings === 'object'
      ? { referralSettings: normalizeReferralSettings(data.referralSettings) }
      : {}),
    ...(data.firstOrderCouponSettings && typeof data.firstOrderCouponSettings === 'object'
      ? {
          firstOrderCouponSettings: normalizeFirstOrderCouponSettings(
            data.firstOrderCouponSettings
          ),
        }
      : {}),
    ...(Array.isArray(data.storyTimeline)
      ? { storyTimeline: normalizeStoryTimeline(data.storyTimeline) }
      : {}),
    ...(Array.isArray(data.storyValues)
      ? { storyValues: normalizeStoryValues(data.storyValues) }
      : {}),
    ...(data.currentFocus && typeof data.currentFocus === 'object'
      ? { currentFocus: normalizeCurrentFocus(data.currentFocus) }
      : {}),
    ...(data.mediaKitBio && typeof data.mediaKitBio === 'object'
      ? { mediaKitBio: normalizeMediaKitBio(data.mediaKitBio) }
      : {}),
    ...(data.abHeroConfig && typeof data.abHeroConfig === 'object'
      ? { abHeroConfig: normalizeAbHeroConfig(data.abHeroConfig) }
      : {}),
    ...(data.pushConfig && typeof data.pushConfig === 'object'
      ? { pushConfig: normalizePushConfig(data.pushConfig) }
      : {}),
    ...(typeof data.backupReminderDays === 'number' && Number.isFinite(data.backupReminderDays)
      ? {
          backupReminderDays: Math.max(
            1,
            Math.min(90, Math.round(data.backupReminderDays))
          ),
        }
      : {}),
    ...(typeof data.lastBackupAt === 'number' && Number.isFinite(data.lastBackupAt)
      ? { lastBackupAt: Math.max(0, Math.round(data.lastBackupAt)) }
      : {}),
  };
}
