import { normalizeOnboardingSteps, type OnboardingStep } from './portal';

export type DeliveryType = 'download' | 'license' | 'account' | 'manual';

export type ProductCategory =
  | 'own'
  | 'subscription'
  | 'ai-tools'
  | 'web-apps'
  | 'templates'
  | 'scripts'
  | 'ebooks'
  | 'services';

export interface ProductCategoryMeta {
  id: ProductCategory;
  labelBn: string;
  labelEn: string;
}

export const PRODUCT_CATEGORIES: readonly ProductCategoryMeta[] = [
  { id: 'own', labelBn: 'আমার প্রোডাক্ট', labelEn: 'My Products' },
  { id: 'subscription', labelBn: 'AI ও টুলস সাবস্ক্রিপশন', labelEn: 'AI & Tools Subscriptions' },
  { id: 'ai-tools', labelBn: 'AI টুলস', labelEn: 'AI Tools' },
  { id: 'web-apps', labelBn: 'ওয়েব অ্যাপ', labelEn: 'Web Apps' },
  { id: 'templates', labelBn: 'টেমপ্লেট', labelEn: 'Templates' },
  { id: 'scripts', labelBn: 'অটোমেশন / স্ক্রিপ্ট', labelEn: 'Automation / Scripts' },
  { id: 'ebooks', labelBn: 'গাইড / রিসোর্স', labelEn: 'Guides / Resources' },
  { id: 'services', labelBn: 'কাস্টম সার্ভিস', labelEn: 'Custom Services' },
] as const;

export function getProductCategoryLabel(category: string, lang: 'bn' | 'en' = 'bn'): string {
  const found = PRODUCT_CATEGORIES.find((c) => c.id === category);
  if (!found) return category || (lang === 'bn' ? 'অন্যান্য' : 'Other');
  return lang === 'bn' ? found.labelBn : found.labelEn;
}

export interface Product {
  id: string;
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
  oldPrice: number;
  imageUrl: string;
  images: string[];
  deliveryType: DeliveryType;
  deliveryFileUrl: string;
  featured: boolean;
  salesCount: number;
  ratingAvg: number;
  ratingCount: number;
  sortOrder: number;
  active: boolean;
  planName?: string;
  duration?: string;
  accountType?: string;
  deliveryMethod?: string;
  warranty?: string;
  demoUrl?: string;
  demoPosterUrl?: string;
  onboardingSteps?: OnboardingStep[];
}

export interface LicenseKeyDoc {
  id: string;
  key: string;
  usedBy: string;
  usedAt?: Date | null;
  createdAt?: Date | null;
}

export const SEED_PRODUCTS: readonly Product[] = [
  {
    id: 'payverify-bd',
    slug: 'payverify-bd',
    name: 'PayVerify BD',
    taglineBn: 'bKash, Nagad, Rocket ও Upay পেমেন্ট অটো-ভেরিফিকেশন সিস্টেম',
    taglineEn: 'Automated bKash, Nagad, Rocket & Upay payment verification system',
    descriptionBn:
      'বাংলাদেশের অনলাইন ব্যবসা ও ডিজিটাল স্টোরের জন্য SMS-ভিত্তিক অটো পেমেন্ট ভেরিফিকেশন প্ল্যাটফর্ম। কাস্টমার টাকা পাঠালেই স্বয়ংক্রিয়ভাবে পেমেন্ট কনফার্ম হয় — কোনো স্ক্রিনশট বা ম্যানুয়াল চেকিং লাগে না।',
    descriptionEn:
      'An SMS-based automated payment verification platform built for online stores and digital businesses in Bangladesh. Payments verify automatically the moment a customer sends money — no screenshots or manual checking needed.',
    featuresBn: [
      'bKash, Nagad, Rocket ও Upay অটো SMS ম্যাচিং',
      'রিয়েল-টাইম ওয়েববুক ও অটো অর্ডার কনফার্মেশন',
      'একাধিক স্টোর ও সহজ API ইন্টিগ্রেশন',
      'অ্যাকাউন্ট অ্যাক্টিভেশন ও ড্যাশবোর্ড অ্যাক্সেস',
    ],
    featuresEn: [
      'Auto SMS matching for bKash, Nagad, Rocket & Upay',
      'Real-time webhooks & automatic order confirmation',
      'Multi-store support & simple API integration',
      'Instant account activation & dashboard access',
    ],
    category: 'own',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'account',
    deliveryFileUrl: '',
    featured: true,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 1,
    active: true,
  },
  {
    id: 'xadik-ai',
    slug: 'xadik-ai',
    name: 'XADIK AI',
    taglineBn: '২৪/৭ বাংলা ও ইংরেজি AI চ্যাটবট, কাস্টমার সাপোর্ট ও অটো অর্ডার অ্যাসিস্ট্যান্ট',
    taglineEn: '24/7 Bangla & English AI chatbot, customer support & auto order assistant',
    descriptionBn:
      'তোমার ব্যবসার নিজস্ব প্রোডাক্ট ও তথ্যের ওপর ট্রেইনড স্মার্ট AI এজেন্ট। ২৪ ঘণ্টা কাস্টমারের প্রশ্নের উত্তর দেয়, অর্ডার নেয় এবং প্রয়োজন হলে মানুষের হাতে হ্যান্ডওভার করে।',
    descriptionEn:
      'A smart AI agent trained on your own business data and catalog. Answers customer inquiries 24/7 in Bangla and English, collects orders automatically, and hands over to your team whenever needed.',
    featuresBn: [
      'বাংলা ও ইংরেজিতে স্বাভাবিক কাস্টমার কনভারসেশন',
      'নিজস্ব প্রোডাক্ট ও FAQ ডেটায় ট্রেইনিং সুবিধা',
      'অটো অর্ডার কালেকশন ও লিড ক্যাপচার',
      'পেইজ/ওয়েবসাইটে সহজ কানেকশন ও ড্যাশবোর্ড',
    ],
    featuresEn: [
      'Natural Bangla & English customer conversations',
      'Trained on your own products and FAQ knowledge',
      'Automated order collection & lead capture',
      'Easy page/website integration with live dashboard',
    ],
    category: 'own',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'account',
    deliveryFileUrl: '',
    featured: true,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 2,
    active: true,
  },
  {
    id: 'kenax-bd',
    slug: 'kenax-bd',
    name: 'KenaX BD Customized E-commerce Website',
    taglineBn: 'অর্ডার, স্টক, স্টাফ পারমিশন ও সেলস রিপোর্টসহ কাস্টমাইজড ই-কমার্স সিস্টেম',
    taglineEn: 'Customized e-commerce website with orders, inventory, staff roles & sales reports',
    descriptionBn:
      'তোমার ব্র্যান্ডের জন্য সম্পূর্ণ কাস্টমাইজড অনলাইন স্টোর — মোবাইল-ফার্স্ট স্টোরফ্রন্ট, দ্রুত চেকআউট, ইনভেন্টরি ট্র্যাকিং, স্টাফ পারমিশন এবং দৈনিক-মাসিক সেলস রিপোর্ট একসাথে।',
    descriptionEn:
      'A complete custom-branded online store built for Bangladesh businesses — featuring a mobile-first storefront, fast checkout, inventory control, staff role permissions, and clear sales reporting.',
    featuresBn: [
      'তোমার ব্র্যান্ড ও ডোমেইনে সম্পূর্ণ কাস্টম সেটআপ',
      'অর্ডার, স্টক ও কাস্টমার ম্যানেজমেন্ট প্যানেল',
      'স্টাফ পারমিশন ও রোল-ভিত্তিক অ্যাক্সেস কন্ট্রোল',
      'কুরিয়ার ও PayVerify অটো-পেমেন্ট রেডি আর্কিটেকচার',
    ],
    featuresEn: [
      'Full custom setup under your own brand & domain',
      'Complete order, inventory & customer management',
      'Role-based staff permissions & access control',
      'Courier & PayVerify auto-payment ready architecture',
    ],
    category: 'own',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'manual',
    deliveryFileUrl: '',
    featured: true,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 3,
    active: true,
  },
  {
    id: 'shromik-sathi',
    slug: 'shromik-sathi',
    name: 'Shromik Sathi',
    taglineBn: 'গার্মেন্টস কর্মীদের হাজিরা, ওভারটাইম ও বেতন হিসাব রাখার সহজ অ্যাপ',
    taglineEn: 'Personal attendance, overtime & salary calculator app for garments workers',
    descriptionBn:
      'গার্মেন্টস কর্মীদের দৈনন্দিন হাজিরা, ওভারটাইম ঘণ্টা, বোনাস এবং মাস শেষে প্রাপ্য বেতন নিজেই নির্ভুলভাবে হিসাব রাখার জন্য তৈরি সহজ বাংলা অ্যাসিস্ট্যান্ট সিস্টেম।',
    descriptionEn:
      'A practical Bangla assistant built for garments workers to track daily attendance, overtime hours, bonuses, and accurately verify monthly take-home salary on their own phone.',
    featuresBn: [
      'দৈনিক হাজিরা ও ওভারটাইম ঘণ্টা দ্রুত এন্ট্রি',
      'মাসিক বেতন ও ওভারটাইম অটো ক্যালকুলেশন',
      'সহজ বাংলা ইন্টারফেস ও মোবাইল-বান্ধব ডিজাইন',
      'কাস্টমাইজড অ্যাক্সেস ও সেটআপ সাপোর্ট',
    ],
    featuresEn: [
      'Quick daily attendance & overtime hour logging',
      'Automatic monthly salary & overtime calculation',
      'Simple Bangla-first mobile-friendly interface',
      'Guided setup & customized access support',
    ],
    category: 'own',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'manual',
    deliveryFileUrl: '',
    featured: true,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 4,
    active: true,
  },
  {
    id: 'garmex-bd',
    slug: 'garmex-bd',
    name: 'GarmeX BD',
    taglineBn: 'গার্মেন্টস চাকরিপ্রার্থীদের জন্য শেখা, কুইজ ও জব সার্কুলার প্ল্যাটফর্ম',
    taglineEn: 'Learning, skill quizzes & job circular platform for garments job seekers',
    descriptionBn:
      'বাংলাদেশের গার্মেন্টস সেক্টরে ক্যারিয়ার গড়তে আগ্রহীদের জন্য একটি পূর্ণাঙ্গ প্ল্যাটফর্ম — জব সার্কুলার, প্র্যাকটিস কুইজ, ইন্টারভিউ প্রস্তুতি ও ইন্ডাস্ট্রি গাইড এক জায়গায়।',
    descriptionEn:
      'A dedicated platform for garments sector job seekers in Bangladesh — combining verified job circulars, skill practice quizzes, interview preparation, and practical industry guides.',
    featuresBn: [
      'গার্মেন্টস সেক্টরের আপডেটেড জব সার্কুলার',
      'ডিপার্টমেন্ট-ভিত্তিক প্র্যাকটিস কুইজ ও প্রস্তুতি',
      'বাংলা ও ইংরেজিতে সহজ লার্নিং মডিউল',
      'আর্লি অ্যাক্সেস ও প্রোফাইল সেটআপ সাপোর্ট',
    ],
    featuresEn: [
      'Updated garments industry job circulars',
      'Department-focused skill quizzes & interview prep',
      'Clear Bangla & English learning modules',
      'Early access onboarding & profile setup support',
    ],
    category: 'own',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'manual',
    deliveryFileUrl: '',
    featured: true,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 5,
    active: true,
  },
  {
    id: 'gemini-subscription',
    slug: 'gemini-subscription',
    name: 'Gemini Subscription',
    taglineBn: 'Google Gemini প্রিমিয়াম AI অ্যাক্সেস — রিসার্চ, কোডিং ও কন্টেন্টের জন্য',
    taglineEn: 'Google Gemini premium AI access for deep research, coding & content workflows',
    descriptionBn:
      'উন্নত Google Gemini মডেলের প্রিমিয়াম সাবস্ক্রিপশন — লম্বা ডকুমেন্ট বিশ্লেষণ, দ্রুত কোডিং, রিসার্চ ও দৈনন্দিন প্রোডাক্টিভিটির জন্য নির্ভরযোগ্য সাপোর্টসহ অ্যাক্টিভেশন।',
    descriptionEn:
      'Premium access to advanced Google Gemini models for long-context analysis, coding, research, and daily productivity — delivered with clear activation instructions and WhatsApp support.',
    featuresBn: [
      'উন্নত Gemini প্রো মডেল ও লম্বা কনটেক্সট সুবিধা',
      'রিসার্চ, লেখালেখি ও কোডিংয়ের জন্য দ্রুত রেসপন্স',
      'অর্ডারের পর দ্রুত ম্যানুয়াল অ্যাক্টিভেশন প্রসেসিং',
      'সম্পূর্ণ মেয়াদ জুড়ে WhatsApp সাপোর্ট',
    ],
    featuresEn: [
      'Access to advanced Gemini Pro models & large context',
      'Fast assistance for research, writing & coding',
      'Prompt manual activation after order confirmation',
      'Dedicated WhatsApp support throughout the term',
    ],
    category: 'subscription',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'manual',
    deliveryFileUrl: '',
    featured: false,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 6,
    active: true,
  },
  {
    id: 'muse-ai-subscription',
    slug: 'muse-ai-subscription',
    name: 'Muse AI Subscription',
    taglineBn: 'Muse AI প্রিমিয়াম অ্যাক্সেস — লেখালেখি, রিসার্চ ও দৈনন্দিন AI কাজের জন্য',
    taglineEn: 'Muse AI premium access for writing, research & everyday AI workflows',
    descriptionBn:
      'বাংলাদেশ থেকে সহজ লোকাল পেমেন্টে Muse AI প্রিমিয়াম সাবস্ক্রিপশন। অর্ডার কনফার্মের পর সরাসরি ম্যানুয়াল প্রসেসিংয়ে অ্যাক্সেস ও WhatsApp সেটআপ সাপোর্ট পাবেন।',
    descriptionEn:
      'Get Muse AI premium subscription with easy local payment in Bangladesh. After order confirmation, access is delivered via direct manual processing with full WhatsApp setup support.',
    featuresBn: [
      'Muse AI প্রিমিয়াম প্ল্যান অ্যাক্সেস',
      'আন্তর্জাতিক কার্ড ছাড়াই লোকাল পেমেন্ট সুবিধা',
      'অর্ডারের পর দ্রুত ম্যানুয়াল ডেলিভারি প্রসেসিং',
      'সেটআপ ও ব্যবহারের জন্য সরাসরি WhatsApp সাপোর্ট',
    ],
    featuresEn: [
      'Muse AI premium plan access',
      'Easy local bKash/Nagad checkout without an international card',
      'Fast manual delivery & activation processing',
      'Direct WhatsApp support for onboarding & setup help',
    ],
    category: 'subscription',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'manual',
    deliveryFileUrl: '',
    featured: false,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 7,
    active: true,
  },
  {
    id: 'chatgpt-subscription',
    slug: 'chatgpt-subscription',
    name: 'ChatGPT Subscription',
    taglineBn: 'ChatGPT প্রিমিয়াম অ্যাক্সেস — ফাস্ট রেসপন্স, ইমেজ ও অ্যাডভান্সড AI মডেল',
    taglineEn: 'ChatGPT premium subscription for faster responses, image generation & top models',
    descriptionBn:
      'কাজ, পড়াশোনা, কোডিং ও ব্যবসার কন্টেন্ট তৈরির জন্য ChatGPT প্রিমিয়াম সাবস্ক্রিপশন — আন্তর্জাতিক কার্ড ছাড়াই বাংলাদেশ থেকে সহজে অর্ডার ও অ্যাক্টিভেশন।',
    descriptionEn:
      'ChatGPT premium subscription for work, study, programming, and business content — order easily from Bangladesh without needing an international card.',
    featuresBn: [
      'অ্যাডভান্সড ChatGPT মডেল ও উচ্চ ব্যবহার সীমা',
      'ফাইল বিশ্লেষণ, ইমেজ জেনারেশন ও কোডিং সহায়তা',
      'পেমেন্টের পর দ্রুত ম্যানুয়াল ডেলিভারি প্রসেসিং',
      'যেকোনো সমস্যায় WhatsApp-এ সরাসরি সাপোর্ট',
    ],
    featuresEn: [
      'Access to flagship ChatGPT models & higher limits',
      'File analysis, image generation & coding workflows',
      'Quick manual activation after payment confirms',
      'Direct WhatsApp support whenever you need help',
    ],
    category: 'subscription',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'manual',
    deliveryFileUrl: '',
    featured: false,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 8,
    active: true,
  },
  {
    id: 'claude-subscription',
    slug: 'claude-subscription',
    name: 'Claude Subscription',
    taglineBn: 'ডেভেলপার, রাইটার ও রিসার্চারদের জন্য Claude প্রিমিয়াম AI সাবস্ক্রিপশন',
    taglineEn: 'Claude premium AI subscription for developers, writers & deep technical reasoning',
    descriptionBn:
      'কোড আর্কিটেকচার, দীর্ঘ ডকুমেন্ট এডিটিং এবং নির্ভুল বিশ্লেষণের জন্য Claude প্রিমিয়াম অ্যাক্সেস — লোকাল পেমেন্ট ও নির্ভরযোগ্য সাপোর্টসহ সহজ অ্যাক্টিভেশন।',
    descriptionEn:
      'Premium Claude access tailored for software engineering, nuanced writing, and long-document analysis — pay locally and get clear manual activation with WhatsApp support.',
    featuresBn: [
      'উন্নত Claude মডেল ও লম্বা কোড/ডকুমেন্ট কনটেক্সট',
      'সফটওয়্যার ডেভেলপমেন্ট ও রাইটিংয়ে নির্ভুল আউটপুট',
      'দ্রুত ও নিরাপদ ম্যানুয়াল অ্যাক্টিভেশন প্রসেসিং',
      'সম্পূর্ণ মেয়াদ জুড়ে WhatsApp সাপোর্ট',
    ],
    featuresEn: [
      'Access to top Claude models with large context',
      'High-precision output for coding & structured writing',
      'Fast, careful manual activation after order',
      'Reliable WhatsApp support throughout the term',
    ],
    category: 'subscription',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'manual',
    deliveryFileUrl: '',
    featured: false,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 9,
    active: true,
  },
  {
    id: 'capcut-subscription',
    slug: 'capcut-subscription',
    name: 'CapCut Subscription',
    taglineBn: 'ভিডিও এডিটর ও কন্টেন্ট ক্রিয়েটরদের জন্য CapCut Pro সাবস্ক্রিপশন',
    taglineEn: 'CapCut Pro subscription for video editors, reels & commercial content creators',
    descriptionBn:
      'প্রো ইফেক্টস, অটো ক্যাপশন, ব্যাকগ্রাউন্ড রিমুভাল ও ওয়াটারমার্ক-ফ্রি 4K এক্সপোর্টসহ CapCut Pro সাবস্ক্রিপশন — রিলস, শর্টস ও ইউটিউব ভিডিও এডিটিং হবে আরও দ্রুত।',
    descriptionEn:
      'CapCut Pro subscription with pro effects, auto captions, AI background removal, and watermark-free 4K export — built for fast Reels, Shorts, and YouTube production.',
    featuresBn: [
      'সব প্রো টেমপ্লেট, ইফেক্টস ও অটো ক্যাপশন আনলক',
      'ওয়াটারমার্ক ছাড়াই হাই-কোয়ালিটি 4K এক্সপোর্ট',
      'পেমেন্ট কনফার্মের পর দ্রুত ম্যানুয়াল অ্যাক্টিভেশন',
      'মোবাইল ও ডেস্কটপ ব্যবহারে WhatsApp সাপোর্ট',
    ],
    featuresEn: [
      'Unlocks pro templates, effects & auto captions',
      'Watermark-free high-quality 4K video exports',
      'Prompt manual activation after order confirmation',
      'WhatsApp support for mobile & desktop setup',
    ],
    category: 'subscription',
    price: 0,
    oldPrice: 0,
    imageUrl: '',
    images: [],
    deliveryType: 'manual',
    deliveryFileUrl: '',
    featured: false,
    salesCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    sortOrder: 10,
    active: true,
  },
] as const;

const VALID_DELIVERY_TYPES: readonly DeliveryType[] = [
  'download',
  'license',
  'account',
  'manual',
];

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function asNonNegativeNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return value;
  }
  return fallback;
}

function asStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, maxLen));
}

export function normalizeProduct(id: string, raw: unknown): Product | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;

  const slug = asString(data.slug, id);
  const name = asString(data.name) || asString(data.nameEn) || asString(data.nameBn);
  if (!slug || !name) return null;

  const deliveryRaw = asString(data.deliveryType, 'manual') as DeliveryType;
  const deliveryType: DeliveryType = VALID_DELIVERY_TYPES.includes(deliveryRaw)
    ? deliveryRaw
    : 'manual';

  const fallbackTagline = asString(data.tagline);
  const taglineBn = asString(data.taglineBn, fallbackTagline);
  const taglineEn = asString(data.taglineEn, fallbackTagline);

  const rawImages = asStringArray(data.images, 10, 1000);
  const rawImageUrl = asString(data.imageUrl);
  const images = rawImages.length > 0 ? rawImages : rawImageUrl ? [rawImageUrl] : [];
  const imageUrl = images[0] || rawImageUrl;

  const ratingAvg = Math.min(5, asNonNegativeNumber(data.ratingAvg, 0));
  const ratingCount = Math.floor(asNonNegativeNumber(data.ratingCount, 0));

  const planName = asString(data.planName).slice(0, 160);
  const duration = asString(data.duration).slice(0, 160);
  const accountType = asString(data.accountType).slice(0, 160);
  const deliveryMethod = asString(data.deliveryMethod).slice(0, 160);
  const warranty = asString(data.warranty).slice(0, 160);
  const demoUrl = asString(data.demoUrl).slice(0, 1000);
  const demoPosterUrl = asString(data.demoPosterUrl).slice(0, 1000);
  const onboardingSteps = normalizeOnboardingSteps(data.onboardingSteps);

  return {
    id,
    slug,
    name,
    taglineBn,
    taglineEn,
    descriptionBn: asString(data.descriptionBn),
    descriptionEn: asString(data.descriptionEn),
    featuresBn: asStringArray(data.featuresBn, 20, 200),
    featuresEn: asStringArray(data.featuresEn, 20, 200),
    category: asString(data.category, 'own'),
    price: asNonNegativeNumber(data.price, 0),
    oldPrice: asNonNegativeNumber(data.oldPrice, 0),
    imageUrl,
    images,
    deliveryType,
    deliveryFileUrl: asString(data.deliveryFileUrl),
    featured: typeof data.featured === 'boolean' ? data.featured : false,
    salesCount: Math.floor(asNonNegativeNumber(data.salesCount, 0)),
    ratingAvg,
    ratingCount,
    sortOrder: asNonNegativeNumber(data.sortOrder, 0),
    active: typeof data.active === 'boolean' ? data.active : false,
    ...(planName ? { planName } : {}),
    ...(duration ? { duration } : {}),
    ...(accountType ? { accountType } : {}),
    ...(deliveryMethod ? { deliveryMethod } : {}),
    ...(warranty ? { warranty } : {}),
    ...(demoUrl ? { demoUrl } : {}),
    ...(demoPosterUrl ? { demoPosterUrl } : {}),
    ...(onboardingSteps.length > 0 ? { onboardingSteps } : {}),
  };
}
