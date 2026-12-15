import type { LocalizedText } from './settings';

export type HeroVariant = 'A' | 'B';

export interface StoryTimelineEntry {
  id: string;
  year: string;
  titleBn: string;
  titleEn: string;
  textBn: string;
  textEn: string;
  photoUrl?: string;
}

export interface StoryValueCard {
  id: string;
  titleBn: string;
  titleEn: string;
  textBn: string;
  textEn: string;
}

export interface CurrentFocusConfig {
  enabled: boolean;
  titleBn: string;
  titleEn: string;
  textBn: string;
  textEn: string;
  linkUrl?: string;
  linkLabelBn?: string;
  linkLabelEn?: string;
  updatedLabel?: string;
}

export interface AbHeroConfig {
  enabled: boolean;
  headlineABn: string;
  headlineAEn: string;
  headlineAccentBn: string;
  headlineAccentEn: string;
  subtitleBn: string;
  subtitleEn: string;
  primaryCtaBn: string;
  primaryCtaEn: string;
}

export interface PushNotificationConfig {
  enabled: boolean;
  vapidPublicKey: string;
  topicLabelBn?: string;
  topicLabelEn?: string;
}

export interface LandingPageFaqItem {
  id: string;
  questionBn: string;
  questionEn: string;
  answerBn: string;
  answerEn: string;
}

export interface LandingPage {
  id: string;
  slug: string;
  published: boolean;
  audienceTagBn: string;
  audienceTagEn: string;
  heroTitleBn: string;
  heroTitleEn: string;
  heroSubtitleBn: string;
  heroSubtitleEn: string;
  problemTitleBn: string;
  problemTitleEn: string;
  problemTextBn: string;
  problemTextEn: string;
  solutionTitleBn: string;
  solutionTitleEn: string;
  solutionTextBn: string;
  solutionTextEn: string;
  linkedProductSlug?: string;
  ctaLabelBn: string;
  ctaLabelEn: string;
  faqs: LandingPageFaqItem[];
  seoDescriptionBn?: string;
  seoDescriptionEn?: string;
  sortOrder: number;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface LandingPageStarterTemplate {
  key: 'ecommerce' | 'garments' | 'coaching' | 'freelancer';
  labelBn: string;
  labelEn: string;
  hintBn: string;
  draft: Omit<LandingPage, 'id' | 'createdAt' | 'updatedAt' | 'sortOrder'>;
}

export const LANDING_PAGE_TEMPLATES: LandingPageStarterTemplate[] = [
  {
    key: 'ecommerce',
    labelBn: 'ই-কমার্স মার্চেন্ট',
    labelEn: 'E-commerce Merchants',
    hintBn: 'অটো পেমেন্ট ভেরিফিকেশন ও ফেসবুক/ওয়েব অর্ডার অটোমেশন',
    draft: {
      slug: 'ecommerce-automation',
      published: false,
      audienceTagBn: 'বাংলাদেশের ই-কমার্স মার্চেন্টদের জন্য',
      audienceTagEn: 'For Bangladesh E-commerce Merchants',
      heroTitleBn: 'ভুল TrxID আর রাতের অর্ডার ম্যানুয়ালি চেক করা বন্ধ করুন',
      heroTitleEn: 'Stop checking TrxIDs manually at midnight',
      heroSubtitleBn:
        'bKash, Nagad পেমেন্ট সেকেন্ডেই যাচাই করে কাস্টমারকে ইনস্ট্যান্ট অ্যাক্সেস বা অর্ডার কনফার্মেশন পাঠান।',
      heroSubtitleEn:
        'Verify bKash and Nagad payments automatically in seconds and confirm customer orders 24/7.',
      problemTitleBn: 'প্রতিদিনের বড় সমস্যা',
      problemTitleEn: 'The daily bottleneck',
      problemTextBn:
        'ফেক স্ক্রিনশট, কাস্টমারের দীর্ঘ অপেক্ষা আর ইনবক্সে আলাদা করে TrxID মেলানোর চাপে অনেক অর্ডার হারিয়ে যায়।',
      problemTextEn:
        'Fake screenshots, slow manual replies, and checking TrxIDs in crowded inboxes cost real sales.',
      solutionTitleBn: 'সমাধান যেভাবে কাজ করে',
      solutionTitleEn: 'How this solves it',
      solutionTextBn:
        'অটোমেটিক ভেরিফিকেশন ও ইনস্ট্যান্ট ডেলিভারি সেটআপের মাধ্যমে আপনার টিমের সময় বাঁচে এবং কনভার্শন বাড়ে।',
      solutionTextEn:
        'Automated verification and instant confirmation eliminate delays and boost checkout conversion.',
      linkedProductSlug: 'payverify-bd',
      ctaLabelBn: 'লাইভ ডেমো বুক করুন',
      ctaLabelEn: 'Book a Live Demo',
      faqs: [
        {
          id: 'faq-1',
          questionBn: 'সেটআপ করতে কত সময় লাগে?',
          questionEn: 'How long does setup take?',
          answerBn:
            'প্রয়োজনীয় মার্চেন্ট/অ্যাকাউন্ট তথ্য দেওয়ার পর সাধারণত একই দিনে সেটআপ সম্পন্ন করা হয়।',
          answerEn: 'Setup is typically completed the same day once merchant details are provided.',
        },
        {
          id: 'faq-2',
          questionBn: 'কোন কোন পেমেন্ট মাধ্যম সাপোর্ট করে?',
          questionEn: 'Which payment methods are supported?',
          answerBn: 'বাংলাদেশের প্রচলিত bKash, Nagad ও অন্যান্য মোবাইল ওয়ালেট ওয়ার্কফ্লো সাপোর্ট করে।',
          answerEn: 'Supports bKash, Nagad, and popular local mobile wallet workflows.',
        },
      ],
      seoDescriptionBn: 'বাংলাদেশের অনলাইন ব্যবসার জন্য স্বয়ংক্রিয় bKash/Nagad পেমেন্ট ভেরিফিকেশন সমাধান।',
      seoDescriptionEn: 'Automated bKash and Nagad payment verification solution for Bangladesh merchants.',
    },
  },
  {
    key: 'garments',
    labelBn: 'গার্মেন্টস ফ্যাক্টরি',
    labelEn: 'Garments Factory',
    hintBn: 'প্রোডাকশন ট্র্যাকিং, কর্মী হাজিরা ও ফ্লোর রিপোর্টিং',
    draft: {
      slug: 'garments-floor-software',
      published: false,
      audienceTagBn: 'গার্মেন্টস ও ম্যানুফ্যাকচারিং টিমের জন্য',
      audienceTagEn: 'For Garments & Manufacturing Teams',
      heroTitleBn: 'কাগজের খাতা ছেড়ে গার্মেন্টস ফ্লোর ম্যানেজ করুন রিয়েল-টাইমে',
      heroTitleEn: 'Manage your garments floor in real time without paper logs',
      heroSubtitleBn:
        'প্রোডাকশন লাইন, হাজিরা, ওভারটাইম আর ডেইলি আউটপুট এক ড্যাশবোর্ডে — বাংলা ইন্টারফেসে সহজ ব্যবহার।',
      heroSubtitleEn:
        'Track production lines, attendance, overtime, and daily output in one clean Bangla-first dashboard.',
      problemTitleBn: 'ফ্লোর ম্যানেজমেন্টের বাস্তব চ্যালেঞ্জ',
      problemTitleEn: 'Real floor management friction',
      problemTextBn:
        'দিনের শেষে এক্সেল বা কাগজ থেকে রিপোর্ট মেলাতে ঘণ্টা পেরিয়ে যায় এবং ভুল হিসাবের ঝুঁকি থেকে যায়।',
      problemTextEn:
        'Reconciling paper sheets at day end takes hours and introduces avoidable errors.',
      solutionTitleBn: 'সহজ ডিজিটাল সমাধান',
      solutionTitleEn: 'Simple floor-ready software',
      solutionTextBn:
        'সুপারভাইজার ও ম্যানেজমেন্টের জন্য সহজ মোবাইল-ফ্রেন্ডলি ড্যাশবোর্ড যা কম ট্রেনিংয়েই চালানো যায়।',
      solutionTextEn:
        'Mobile-ready workflows designed for supervisors and factory managers with minimal training.',
      linkedProductSlug: 'garmex-bd',
      ctaLabelBn: 'ফ্যাক্টরি ডেমো দেখুন',
      ctaLabelEn: 'Request Factory Demo',
      faqs: [
        {
          id: 'faq-1',
          questionBn: 'বাংলা ভাষায় কি চালানো যাবে?',
          questionEn: 'Is it usable in Bangla?',
          answerBn: 'হ্যাঁ, পুরো ইন্টারফেস সহজ বাংলা ও ইংরেজি উভয় ভাষায় ব্যবহার করা যায়।',
          answerEn: 'Yes, the interface supports clear Bangla and English workflows.',
        },
      ],
      seoDescriptionBn: 'বাংলাদেশের গার্মেন্টস ফ্যাক্টরির জন্য প্রোডাকশন ও ফ্লোর ম্যানেজমেন্ট সফটওয়্যার।',
      seoDescriptionEn: 'Production tracking and floor software built for Bangladesh garments factories.',
    },
  },
  {
    key: 'coaching',
    labelBn: 'কোচিং / কোর্স ব্যবসা',
    labelEn: 'Coaching & Courses',
    hintBn: 'স্টুডেন্ট এনরোলমেন্ট, অটো অ্যাক্সেস ও AI সাপোর্ট',
    draft: {
      slug: 'coaching-course-system',
      published: false,
      audienceTagBn: 'কোর্স ক্রিয়েটর ও কোচিং সেন্টারের জন্য',
      audienceTagEn: 'For Course Creators & Coaching Centers',
      heroTitleBn: 'কোর্স পেমেন্ট ও স্টুডেন্ট অ্যাক্সেস করুন পুরোপুরি স্বয়ংক্রিয়',
      heroTitleEn: 'Automate course enrollment and student access delivery',
      heroSubtitleBn:
        'পেমেন্ট দেওয়ার সাথে সাথেই স্টুডেন্ট পাবে ক্লাস লিংক বা পোর্টাল অ্যাক্সেস — ম্যানুয়াল ইনবক্স চেক ছাড়াই।',
      heroSubtitleEn:
        'Deliver portal credentials or class links automatically the moment enrollment payment confirms.',
      problemTitleBn: 'ব্যাচ শুরুতে ইনবক্স সামলানোর চাপ',
      problemTitleEn: 'Enrollment inbox overload',
      problemTextBn:
        'প্রতিটি নতুন ব্যাচের আগে শত শত পেমেন্ট ভেরিফাই ও লিংক পাঠাতে মূল্যবান ক্লাস প্রস্তুতির সময় নষ্ট হয়।',
      problemTextEn:
        'Manually verifying screenshots and sending links before every cohort wastes valuable teaching hours.',
      solutionTitleBn: 'স্মার্ট অটো এনরোলমেন্ট',
      solutionTitleEn: 'Automated student portal & AI help',
      solutionTextBn:
        'ক্লায়েন্ট পোর্টাল, অটো ডেলিভারি এবং বাংলা AI চ্যাটবট দিয়ে স্টুডেন্ট প্রশ্ন ও ভর্তি সহজে ম্যানেজ করুন।',
      solutionTextEn:
        'Combine instant portal access, automated verification, and Bangla AI support for student questions.',
      linkedProductSlug: 'xadik-ai',
      ctaLabelBn: 'সিস্টেম ডেমো বুক করুন',
      ctaLabelEn: 'Book Coaching Demo',
      faqs: [
        {
          id: 'faq-1',
          questionBn: 'স্টুডেন্ট কি পরেও রিসোর্স খুঁজে পাবে?',
          questionEn: 'Can students re-access materials anytime?',
          answerBn: 'হ্যাঁ, স্টুডেন্ট ক্লায়েন্ট পোর্টালে লগইন করে যেকোনো সময় নিজের অ্যাক্সেস দেখতে পারবে।',
          answerEn: 'Yes, students can sign into the client portal anytime to view access and support tickets.',
        },
      ],
      seoDescriptionBn: 'অনলাইন কোর্স ও কোচিং সেন্টারের জন্য অটো পেমেন্ট ও স্টুডেন্ট পোর্টাল সমাধান।',
      seoDescriptionEn: 'Automated course payment verification and student portal tools in Bangladesh.',
    },
  },
  {
    key: 'freelancer',
    labelBn: 'ফ্রিল্যান্সার / এজেন্সি',
    labelEn: 'Freelancers & Agencies',
    hintBn: 'ক্লায়েন্ট কোট বিল্ডার, পোর্টফোলিও ও সার্ভিস পোর্টাল',
    draft: {
      slug: 'agency-client-portal',
      published: false,
      audienceTagBn: 'ফ্রিল্যান্সার ও ডিজিটাল এজেন্সির জন্য',
      audienceTagEn: 'For Freelancers & Digital Agencies',
      heroTitleBn: 'ক্লায়েন্টকে দিন প্রিমিয়াম কোট বিল্ডার ও ডেডিকেটেড সার্ভিস পোর্টাল',
      heroTitleEn: 'Win higher-value clients with an interactive quote & client portal',
      heroSubtitleBn:
        'বারবার একই দাম ব্যাখ্যা না করে সাইটেই দিন ইনস্ট্যান্ট কোট বিল্ডার, ইনভয়েস ও সাপোর্ট টিকেট।',
      heroSubtitleEn:
        'Replace repetitive pricing chats with an interactive quote estimator, invoices, and support portal.',
      problemTitleBn: 'দাম নিয়ে অযথা দরকষাকষি',
      problemTitleEn: 'Endless back-and-forth on scope and pricing',
      problemTextBn:
        'স্পষ্ট স্কোপ ও প্রফেশনাল প্রেজেন্টেশন না থাকায় ক্লায়েন্টের বিশ্বাস তৈরি হতে দেরি হয়।',
      problemTextEn:
        'Without transparent scope options and polished delivery, closing good clients takes twice as long.',
      solutionTitleBn: 'প্রফেশনাল ওয়েব সিস্টেম',
      solutionTitleEn: 'A conversion-ready studio site',
      solutionTextBn:
        'পোর্টফোলিও, সার্ভিস প্যাকেজ, কোট বিল্ডার ও পেমেন্ট চেকআউট একসাথে আপনার ব্র্যান্ডকে আলাদা করে তুলবে।',
      solutionTextEn:
        'Unite your portfolio, interactive scope builder, and checkout flow into one cohesive web presence.',
      linkedProductSlug: 'kenax-bd',
      ctaLabelBn: 'কথা বলুন ও ডেমো দেখুন',
      ctaLabelEn: 'Discuss Your Studio Site',
      faqs: [
        {
          id: 'faq-1',
          questionBn: 'কাস্টম ডিজাইন ও বাংলা সাপোর্ট থাকবে?',
          questionEn: 'Does it include custom design and Bangla support?',
          answerBn: 'হ্যাঁ, আপনার ব্র্যান্ড অনুযায়ী বাংলা ও ইংরেজি উভয় ভাষায় কাস্টমাইজ করে দেওয়া হবে।',
          answerEn: 'Yes, customized to match your studio brand in both Bangla and English.',
        },
      ],
      seoDescriptionBn: 'ফ্রিল্যান্সার ও এজেন্সির জন্য ইন্টারেক্টিভ কোট বিল্ডার ও ক্লায়েন্ট পোর্টাল।',
      seoDescriptionEn: 'Interactive quote builder and client portal system for freelancers and agencies.',
    },
  },
];

export interface NewsletterSubscriber {
  id: string;
  email: string;
  sourcePath: string;
  lang: 'bn' | 'en';
  doubleOptInConsent: boolean;
  status: 'subscribed' | 'unsubscribed';
  createdAt?: Date | null;
}

export type AnalyticsEventType =
  | 'view'
  | 'cta_click'
  | 'whatsapp_click'
  | 'demo_book'
  | 'quote_submit'
  | 'checkout_start'
  | 'purchase';

export interface AnalyticsEventRecord {
  id: string;
  eventType: AnalyticsEventType;
  variant: HeroVariant;
  pagePath: string;
  targetId: string;
  targetLabel: string;
  dateKey: string;
  createdAt?: Date | null;
}

export interface AdminAuditEntry {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: Date | null;
}

export interface AbTestComparisonSummary {
  variantA: {
    views: number;
    ctaClicks: number;
    purchases: number;
    ctrPct: number;
    conversionPct: number;
  };
  variantB: {
    views: number;
    ctaClicks: number;
    purchases: number;
    ctrPct: number;
    conversionPct: number;
  };
  hasMinimumSample: boolean;
  minViewsRequired: number;
  winner: HeroVariant | 'tie' | null;
}

export interface ConversionFunnelStep {
  id: AnalyticsEventType;
  labelBn: string;
  labelEn: string;
  count: number;
  rateFromViewsPct: number;
}

export const BRAND_MEDIA_SWATCHES = [
  { name: 'Void Charcoal', hex: '#0B0F14', roleBn: 'প্রাইমারি ব্যাকগ্রাউন্ড' },
  { name: 'Steel Dark', hex: '#12181F', roleBn: 'কার্ড ও সারফেস' },
  { name: 'Electric Teal', hex: '#2DD4BF', roleBn: 'প্রাইমারি অ্যাক্সেন্ট' },
  { name: 'Cyan Highlight', hex: '#22D3EE', roleBn: 'গ্র্যাডিয়েন্ট হাইলাইট' },
  { name: 'Warm Marigold', hex: '#E9A426', roleBn: 'প্রাইস ও ব্যাজ' },
  { name: 'Warm Ivory', hex: '#F4F1EA', roleBn: 'প্রধান টেক্সট' },
] as const;

export function normalizeStoryTimeline(raw: unknown): StoryTimelineEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 20)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const id =
        typeof item.id === 'string' && item.id.trim().length > 0
          ? item.id.trim().slice(0, 64)
          : `story-${idx + 1}`;
      const year = typeof item.year === 'string' ? item.year.trim().slice(0, 24) : '';
      const titleBn = typeof item.titleBn === 'string' ? item.titleBn.trim().slice(0, 140) : '';
      const titleEn = typeof item.titleEn === 'string' ? item.titleEn.trim().slice(0, 140) : '';
      const textBn = typeof item.textBn === 'string' ? item.textBn.trim().slice(0, 1200) : '';
      const textEn = typeof item.textEn === 'string' ? item.textEn.trim().slice(0, 1200) : '';
      const photoUrl = typeof item.photoUrl === 'string' ? item.photoUrl.trim().slice(0, 1000) : '';
      return {
        id,
        year,
        titleBn: titleBn || titleEn,
        titleEn: titleEn || titleBn,
        textBn: textBn || textEn,
        textEn: textEn || textBn,
        ...(photoUrl ? { photoUrl } : {}),
      };
    })
    .filter((entry) => entry.year.length > 0 && (entry.titleBn.length > 0 || entry.textBn.length > 0));
}

export function normalizeStoryValues(raw: unknown): StoryValueCard[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 6)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const id =
        typeof item.id === 'string' && item.id.trim().length > 0
          ? item.id.trim().slice(0, 64)
          : `val-${idx + 1}`;
      const titleBn = typeof item.titleBn === 'string' ? item.titleBn.trim().slice(0, 100) : '';
      const titleEn = typeof item.titleEn === 'string' ? item.titleEn.trim().slice(0, 100) : '';
      const textBn = typeof item.textBn === 'string' ? item.textBn.trim().slice(0, 500) : '';
      const textEn = typeof item.textEn === 'string' ? item.textEn.trim().slice(0, 500) : '';
      return {
        id,
        titleBn: titleBn || titleEn,
        titleEn: titleEn || titleBn,
        textBn: textBn || textEn,
        textEn: textEn || textBn,
      };
    })
    .filter((card) => card.titleBn.length > 0 && card.textBn.length > 0);
}

export function normalizeCurrentFocus(raw: unknown): CurrentFocusConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const titleBn = typeof obj.titleBn === 'string' ? obj.titleBn.trim().slice(0, 140) : '';
  const titleEn = typeof obj.titleEn === 'string' ? obj.titleEn.trim().slice(0, 140) : '';
  const textBn = typeof obj.textBn === 'string' ? obj.textBn.trim().slice(0, 800) : '';
  const textEn = typeof obj.textEn === 'string' ? obj.textEn.trim().slice(0, 800) : '';
  const linkUrl = typeof obj.linkUrl === 'string' ? obj.linkUrl.trim().slice(0, 500) : '';
  const linkLabelBn =
    typeof obj.linkLabelBn === 'string' ? obj.linkLabelBn.trim().slice(0, 80) : '';
  const linkLabelEn =
    typeof obj.linkLabelEn === 'string' ? obj.linkLabelEn.trim().slice(0, 80) : '';
  const updatedLabel =
    typeof obj.updatedLabel === 'string' ? obj.updatedLabel.trim().slice(0, 60) : '';

  return {
    enabled: Boolean(obj.enabled),
    titleBn: titleBn || titleEn,
    titleEn: titleEn || titleBn,
    textBn: textBn || textEn,
    textEn: textEn || textBn,
    ...(linkUrl ? { linkUrl } : {}),
    ...(linkLabelBn ? { linkLabelBn } : {}),
    ...(linkLabelEn ? { linkLabelEn } : {}),
    ...(updatedLabel ? { updatedLabel } : {}),
  };
}

export function normalizeAbHeroConfig(raw: unknown): AbHeroConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  return {
    enabled: Boolean(obj.enabled),
    headlineABn: typeof obj.headlineABn === 'string' ? obj.headlineABn.trim().slice(0, 120) : '',
    headlineAEn: typeof obj.headlineAEn === 'string' ? obj.headlineAEn.trim().slice(0, 120) : '',
    headlineAccentBn:
      typeof obj.headlineAccentBn === 'string' ? obj.headlineAccentBn.trim().slice(0, 160) : '',
    headlineAccentEn:
      typeof obj.headlineAccentEn === 'string' ? obj.headlineAccentEn.trim().slice(0, 160) : '',
    subtitleBn: typeof obj.subtitleBn === 'string' ? obj.subtitleBn.trim().slice(0, 500) : '',
    subtitleEn: typeof obj.subtitleEn === 'string' ? obj.subtitleEn.trim().slice(0, 500) : '',
    primaryCtaBn:
      typeof obj.primaryCtaBn === 'string' ? obj.primaryCtaBn.trim().slice(0, 80) : '',
    primaryCtaEn:
      typeof obj.primaryCtaEn === 'string' ? obj.primaryCtaEn.trim().slice(0, 80) : '',
  };
}

export function normalizePushConfig(raw: unknown): PushNotificationConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  return {
    enabled: Boolean(obj.enabled),
    vapidPublicKey:
      typeof obj.vapidPublicKey === 'string' ? obj.vapidPublicKey.trim().slice(0, 240) : '',
    ...(typeof obj.topicLabelBn === 'string' && obj.topicLabelBn.trim()
      ? { topicLabelBn: obj.topicLabelBn.trim().slice(0, 120) }
      : {}),
    ...(typeof obj.topicLabelEn === 'string' && obj.topicLabelEn.trim()
      ? { topicLabelEn: obj.topicLabelEn.trim().slice(0, 120) }
      : {}),
  };
}

export function normalizeMediaKitBio(raw: unknown): LocalizedText | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const bn = typeof obj.bn === 'string' ? obj.bn.trim().slice(0, 320) : '';
  const en = typeof obj.en === 'string' ? obj.en.trim().slice(0, 320) : '';
  if (!bn && !en) return { bn: '', en: '' };
  return { bn: bn || en, en: en || bn };
}

export function isAbVariantBReady(cfg?: AbHeroConfig): boolean {
  if (!cfg || !cfg.enabled) return false;
  return Boolean(
    cfg.headlineABn.trim() ||
      cfg.headlineAccentBn.trim() ||
      cfg.subtitleBn.trim() ||
      cfg.primaryCtaBn.trim()
  );
}

export function computeConversionFunnel(events: AnalyticsEventRecord[]): ConversionFunnelStep[] {
  const counts: Record<AnalyticsEventType, number> = {
    view: 0,
    cta_click: 0,
    whatsapp_click: 0,
    demo_book: 0,
    quote_submit: 0,
    checkout_start: 0,
    purchase: 0,
  };
  for (const ev of events) {
    if (ev.eventType in counts) {
      counts[ev.eventType] += 1;
    }
  }
  const baseViews = counts.view;
  const pct = (count: number) =>
    baseViews > 0 ? Math.round((count / baseViews) * 1000) / 10 : 0;

  return [
    { id: 'view', labelBn: 'পেজ ভিউ', labelEn: 'Page Views', count: counts.view, rateFromViewsPct: baseViews > 0 ? 100 : 0 },
    { id: 'cta_click', labelBn: 'CTA ক্লিক', labelEn: 'CTA Clicks', count: counts.cta_click, rateFromViewsPct: pct(counts.cta_click) },
    { id: 'whatsapp_click', labelBn: 'WhatsApp ক্লিক', labelEn: 'WhatsApp Clicks', count: counts.whatsapp_click, rateFromViewsPct: pct(counts.whatsapp_click) },
    { id: 'demo_book', labelBn: 'ডেমো বুকিং', labelEn: 'Demo Bookings', count: counts.demo_book, rateFromViewsPct: pct(counts.demo_book) },
    { id: 'quote_submit', labelBn: 'কোট অনুরোধ', labelEn: 'Quote Requests', count: counts.quote_submit, rateFromViewsPct: pct(counts.quote_submit) },
    { id: 'checkout_start', labelBn: 'চেকআউট শুরু', labelEn: 'Checkout Starts', count: counts.checkout_start, rateFromViewsPct: pct(counts.checkout_start) },
    { id: 'purchase', labelBn: 'অর্ডার সম্পন্ন', labelEn: 'Purchases', count: counts.purchase, rateFromViewsPct: pct(counts.purchase) },
  ];
}

export function computeAbTestComparison(
  events: AnalyticsEventRecord[],
  minViewsRequired = 100
): AbTestComparisonSummary {
  const stats = {
    A: { views: 0, ctaClicks: 0, purchases: 0 },
    B: { views: 0, ctaClicks: 0, purchases: 0 },
  };
  for (const ev of events) {
    const bucket = ev.variant === 'B' ? stats.B : stats.A;
    if (ev.eventType === 'view') bucket.views += 1;
    else if (ev.eventType === 'cta_click') bucket.ctaClicks += 1;
    else if (ev.eventType === 'purchase') bucket.purchases += 1;
  }

  const rate = (num: number, den: number) =>
    den > 0 ? Math.round((num / den) * 1000) / 10 : 0;

  const variantA = {
    ...stats.A,
    ctrPct: rate(stats.A.ctaClicks, stats.A.views),
    conversionPct: rate(stats.A.purchases, stats.A.views),
  };
  const variantB = {
    ...stats.B,
    ctrPct: rate(stats.B.ctaClicks, stats.B.views),
    conversionPct: rate(stats.B.purchases, stats.B.views),
  };

  const hasMinimumSample =
    variantA.views >= minViewsRequired && variantB.views >= minViewsRequired;

  let winner: HeroVariant | 'tie' | null = null;
  if (hasMinimumSample) {
    const diff = variantB.ctrPct - variantA.ctrPct;
    if (Math.abs(diff) < 1.0) {
      winner = 'tie';
    } else {
      winner = diff > 0 ? 'B' : 'A';
    }
  }

  return {
    variantA,
    variantB,
    hasMinimumSample,
    minViewsRequired,
    winner,
  };
}

export function reorderItemsByIndex<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const copy = items.slice();
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const trimmed = raw.replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildNewsletterCsv(subscribers: NewsletterSubscriber[]): string {
  const header = ['email', 'lang', 'sourcePath', 'status', 'createdAt']
    .map(escapeCsvCell)
    .join(',');
  const rows = subscribers.map((sub) =>
    [
      sub.email,
      sub.lang,
      sub.sourcePath,
      sub.status,
      sub.createdAt ? sub.createdAt.toISOString() : '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header, ...rows].join('\n');
}
