export type ProjectStatus = 'live' | 'coming-soon' | 'android';

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface PortfolioProject {
  slug: string;
  name: string;
  taglineBn: string;
  taglineEn: string;
  descriptionBn: string;
  descriptionEn: string;
  featuresBn: string[];
  featuresEn: string[];
  tech: string[];
  liveUrl: string;
  status: ProjectStatus;
  imageUrl: string;
  galleryImages?: string[];
  resultsBn?: string[];
  resultsEn?: string[];
  problemBn?: string;
  problemEn?: string;
  solutionBn?: string;
  solutionEn?: string;
  resultBn?: string;
  resultEn?: string;
  client?: string;
  timeline?: string;
  role?: string;
  metrics?: ProjectMetric[];
  category?: string;
  featured?: boolean;
  sortOrder: number;
  active: boolean;
}

export const SEED_PROJECTS: PortfolioProject[] = [
  {
    slug: 'payverify-bd',
    name: 'PayVerify BD',
    taglineBn: 'bKash/Nagad পেমেন্ট অটো-ভেরিফাই — SMS মিললেই অর্ডার কনফার্ম',
    taglineEn:
      'Auto-verified bKash/Nagad payments — the order confirms the moment the SMS matches',
    descriptionBn:
      'মার্চেন্টদের জন্য পেমেন্ট অটোমেশন সিস্টেম। কাস্টমার পেমেন্ট করলে বিক্রেতার ফোনে আসা SMS দিয়ে পেমেন্ট অটো-ভেরিফাই হয়, ওয়েবহুক দিয়ে অর্ডার সাথে সাথে কনফার্ম হয়ে যায় — স্ক্রিনশট যাচাইয়ের ঝামেলা নেই।',
    descriptionEn:
      "A payment automation system for merchants. When a customer pays, the payment is auto-verified from the SMS on the seller's phone and a webhook confirms the order instantly — no screenshot checking.",
    featuresBn: [
      'SMS দিয়ে অটো-ভেরিফাই',
      'মাল্টি-টেন্যান্ট মার্চেন্ট অ্যাকাউন্ট',
      'অটো ওয়েবহুক ও অর্ডার কনফার্ম',
      'Android অ্যাপ দিয়ে ফোন পেয়ারিং',
    ],
    featuresEn: [
      'Auto-verification via SMS',
      'Multi-tenant merchant accounts',
      'Auto webhook & order confirmation',
      'Phone pairing via Android app',
    ],
    tech: ['React', 'Cloudflare Workers', 'Firestore', 'Android'],
    liveUrl: 'https://pay-verify-bd.web.app',
    status: 'live',
    imageUrl: '',
    sortOrder: 1,
    active: true,
  },
  {
    slug: 'xadik-ai',
    name: 'XADIK AI',
    taglineBn: 'দোকানের জন্য AI কাস্টমার এজেন্ট — প্রশ্নের উত্তর দেয়, অর্ডারও নেয়',
    taglineEn: 'An AI customer agent for stores — answers questions and even takes orders',
    descriptionBn:
      'ওয়েবসাইটে বসানো AI চ্যাট এজেন্ট, যেটা দোকানের নিজের প্রোডাক্ট আর তথ্য শিখে কাস্টমারের প্রশ্নের উত্তর দেয়, প্রয়োজনে অর্ডার নেয়, আর মালিকের দেওয়া পারমিশনের বাইরে কিছু করে না।',
    descriptionEn:
      "An AI chat agent for store websites that learns the store's own products and information, answers customer questions, takes orders when needed, and never acts beyond the owner's permissions.",
    featuresBn: [
      'নিজের প্রোডাক্ট শিখে উত্তর দেয়',
      'চ্যাট থেকেই অর্ডার নেয়',
      'পারমিশন-ভিত্তিক কাজ',
      'মাল্টি-টেন্যান্ট — অনেক দোকানের জন্য',
    ],
    featuresEn: [
      'Answers learned from your own products',
      'Takes orders inside the chat',
      'Permission-based actions',
      'Multi-tenant — built for many stores',
    ],
    tech: ['React', 'Gemini AI', 'Cloudflare Workers', 'Firestore'],
    liveUrl: 'https://xadik-ai.web.app',
    status: 'live',
    imageUrl: '',
    sortOrder: 2,
    active: true,
  },
  {
    slug: 'kenax-bd',
    name: 'KenaX BD',
    taglineBn: 'সম্পূর্ণ কাস্টম ই-কমার্স ওয়েবসাইট — অর্ডার, স্টক, স্টাফ, রিপোর্ট এক ড্যাশবোর্ডে',
    taglineEn:
      'A fully custom e-commerce website — orders, stock, staff and reports in one dashboard',
    descriptionBn:
      'নিজের ব্র্যান্ডের সম্পূর্ণ ই-কমার্স সিস্টেম: স্টোরফ্রন্ট, অর্ডার ম্যানেজমেন্ট, ইনভেন্টরি, স্টাফ পারমিশন, কুরিয়ার আর রিপোর্ট — সব এক জায়গায়, কোনো মাসিক প্ল্যাটফর্ম ফি ছাড়া।',
    descriptionEn:
      'A complete e-commerce system under your own brand: storefront, order management, inventory, staff permissions, couriers and reports — all in one place, with no monthly platform fee.',
    featuresBn: [
      'অর্ডার ও ইনভেন্টরি ম্যানেজমেন্ট',
      'স্টাফ রোল ও পারমিশন',
      'ল্যান্ডিং পেজ ও ক্যাম্পেইন টুলস',
      'WhatsApp ও ইমেইল অ্যালার্ট',
    ],
    featuresEn: [
      'Order & inventory management',
      'Staff roles & permissions',
      'Landing pages & campaign tools',
      'WhatsApp & email alerts',
    ],
    tech: ['React', 'Firestore', 'Cloudflare Workers', 'Firebase Hosting'],
    liveUrl: 'https://gen-lang-client-0077501500.web.app',
    status: 'live',
    imageUrl: '',
    sortOrder: 3,
    active: true,
  },
  {
    slug: 'shromik-sathi',
    name: 'Shromik Sathi',
    taglineBn: 'গার্মেন্টস শ্রমিকদের সহকারী অ্যাপ — হাজিরা, ওভারটাইম আর বেতনের হিসাব নিজের হাতে',
    taglineEn:
      'An assistant app for garments workers — attendance, overtime and salary, tracked by the worker',
    descriptionBn:
      'গার্মেন্টস শ্রমিকদের জন্য বানানো অ্যাপ, যেখানে তারা নিজের হাজিরা, ওভারটাইম আর বেতনের হিসাব নিজে রাখতে পারে — মাস শেষে কারখানার হিসাবের সাথে মিলিয়ে দেখা সহজ হয়।',
    descriptionEn:
      "An app built for garments workers to track their own attendance, overtime and salary — so at month's end they can easily match it against the factory's accounts.",
    featuresBn: [
      'হাজিরা ও ওভারটাইম ট্র্যাকিং',
      'বেতনের হিসাব ও তুলনা',
      'সম্পূর্ণ বাংলায়',
      'মোবাইল-ফার্স্ট সহজ ডিজাইন',
    ],
    featuresEn: [
      'Attendance & overtime tracking',
      'Salary calculation & comparison',
      'Fully in Bangla',
      'Mobile-first, simple design',
    ],
    tech: ['React', 'Firebase', 'Firestore'],
    liveUrl: 'https://gen-lang-client-0524311670.web.app',
    status: 'live',
    imageUrl: '',
    sortOrder: 4,
    active: true,
  },
  {
    slug: 'garmex-bd',
    name: 'GarmeX BD',
    taglineBn: 'গার্মেন্টস চাকরিপ্রার্থীদের প্ল্যাটফর্ম — শেখা, কুইজ আর চাকরির সার্কুলার',
    taglineEn: 'A platform for garments job seekers — learning, quizzes and job circulars',
    descriptionBn:
      'গার্মেন্টস সেক্টরে নতুনদের জন্য প্ল্যাটফর্ম: কাজ শেখা, ইন্টারভিউ প্রশ্ন-উত্তর, কুইজ, কোন ফ্যাক্টরিতে কোন পোস্টে নিয়োগ চলছে, ফ্যাক্টরির তথ্য আর লোকেশন — সব এক জায়গায়।',
    descriptionEn:
      'A platform for newcomers to the garments sector: learning the work, interview Q&A, quizzes, which factory is hiring for which post, factory information and locations — all in one place.',
    featuresBn: [
      'গার্মেন্টস কাজ শেখা ও আলোচনা',
      'ইন্টারভিউ প্রশ্ন-উত্তর ও কুইজ',
      'চাকরির সার্কুলার',
      'ফ্যাক্টরি তথ্য ও লোকেশন',
    ],
    featuresEn: [
      'Garments learning & discussion',
      'Interview Q&A & quizzes',
      'Job circulars',
      'Factory info & locations',
    ],
    tech: ['React', 'Firebase', 'Firestore'],
    liveUrl: '',
    status: 'coming-soon',
    imageUrl: '',
    sortOrder: 5,
    active: true,
  },
  {
    slug: 'rannaghar',
    name: 'Rannaghar',
    taglineBn: 'বাংলা রেসিপি Android অ্যাপ — অফলাইনেও চলে, অনলাইনে সিঙ্ক হয়',
    taglineEn: 'A Bangla recipe Android app — works offline, syncs when online',
    descriptionBn:
      'রান্নার রেসিপি, উপকরণ, ধাপ, রিভিউ আর কমিউনিটি শেয়ারিংসহ Android অ্যাপ। অফলাইনে পুরোপুরি চলে, অনলাইনে এলেই ডেটা সিঙ্ক হয়ে যায়।',
    descriptionEn:
      'An Android app with cooking recipes, ingredients, steps, reviews and community sharing. It works fully offline and syncs its data as soon as the user comes online.',
    featuresBn: [
      'অফলাইন-ফার্স্ট ডিজাইন',
      'রেসিপি, রিভিউ ও কমিউনিটি',
      'অনলাইনে অটো-সিঙ্ক',
      'অ্যাডমিন প্যানেল',
    ],
    featuresEn: [
      'Offline-first design',
      'Recipes, reviews & community',
      'Auto-sync when online',
      'Admin panel',
    ],
    tech: ['Android', 'Firebase', 'Firestore'],
    liveUrl: '',
    status: 'android',
    imageUrl: '',
    sortOrder: 6,
    active: true,
  },
];

const VALID_STATUSES: ProjectStatus[] = ['live', 'coming-soon', 'android'];

function normalizeStringArray(raw: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, maxItems)
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, maxLen));
}

export function normalizeProject(raw: unknown, fallbackId: string): PortfolioProject | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;

  const slug =
    typeof data.slug === 'string' && data.slug.trim().length > 0
      ? data.slug.trim().slice(0, 80)
      : fallbackId;

  const name = typeof data.name === 'string' ? data.name.trim().slice(0, 100) : '';
  if (!slug || !name) return null;

  const status: ProjectStatus =
    typeof data.status === 'string' && VALID_STATUSES.includes(data.status as ProjectStatus)
      ? (data.status as ProjectStatus)
      : 'live';

  const sortOrder =
    typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
      ? data.sortOrder
      : 999;

  const galleryImages = normalizeStringArray(
    Array.isArray(data.galleryImages) ? data.galleryImages : data.images,
    8,
    1000
  );
  const fallbackResults = normalizeStringArray(data.results, 3, 180);
  const resultsBn = normalizeStringArray(data.resultsBn, 3, 180);
  const resultsEn = normalizeStringArray(data.resultsEn, 3, 180);
  const problemBn = typeof data.problemBn === 'string' ? data.problemBn.trim().slice(0, 2000) : '';
  const problemEn = typeof data.problemEn === 'string' ? data.problemEn.trim().slice(0, 2000) : '';
  const solutionBn = typeof data.solutionBn === 'string' ? data.solutionBn.trim().slice(0, 2000) : '';
  const solutionEn = typeof data.solutionEn === 'string' ? data.solutionEn.trim().slice(0, 2000) : '';
  const resultBn = typeof data.resultBn === 'string' ? data.resultBn.trim().slice(0, 2000) : '';
  const resultEn = typeof data.resultEn === 'string' ? data.resultEn.trim().slice(0, 2000) : '';
  const client = typeof data.client === 'string' ? data.client.trim().slice(0, 140) : '';
  const timeline = typeof data.timeline === 'string' ? data.timeline.trim().slice(0, 100) : '';
  const role = typeof data.role === 'string' ? data.role.trim().slice(0, 120) : '';
  const metrics: ProjectMetric[] = Array.isArray(data.metrics)
    ? data.metrics
        .slice(0, 6)
        .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
        .map((m) => ({
          label: typeof m.label === 'string' ? m.label.trim().slice(0, 80) : '',
          value: typeof m.value === 'string' ? m.value.trim().slice(0, 40) : '',
        }))
        .filter((m) => m.label.length > 0 && m.value.length > 0)
    : [];
  const category =
    typeof data.category === 'string' && data.category.trim().length > 0
      ? data.category.trim().slice(0, 40)
      : undefined;

  return {
    slug,
    name,
    taglineBn: typeof data.taglineBn === 'string' ? data.taglineBn.slice(0, 300) : '',
    taglineEn: typeof data.taglineEn === 'string' ? data.taglineEn.slice(0, 300) : '',
    descriptionBn: typeof data.descriptionBn === 'string' ? data.descriptionBn.slice(0, 1500) : '',
    descriptionEn: typeof data.descriptionEn === 'string' ? data.descriptionEn.slice(0, 1500) : '',
    featuresBn: normalizeStringArray(data.featuresBn, 10, 200),
    featuresEn: normalizeStringArray(data.featuresEn, 10, 200),
    tech: normalizeStringArray(data.tech, 12, 60),
    liveUrl: typeof data.liveUrl === 'string' ? data.liveUrl.trim().slice(0, 500) : '',
    status,
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl.trim().slice(0, 1000) : '',
    ...(galleryImages.length > 0 ? { galleryImages } : {}),
    ...(resultsBn.length > 0
      ? { resultsBn }
      : fallbackResults.length > 0
        ? { resultsBn: fallbackResults }
        : {}),
    ...(resultsEn.length > 0
      ? { resultsEn }
      : fallbackResults.length > 0
        ? { resultsEn: fallbackResults }
        : {}),
    ...(problemBn ? { problemBn } : {}),
    ...(problemEn ? { problemEn } : {}),
    ...(solutionBn ? { solutionBn } : {}),
    ...(solutionEn ? { solutionEn } : {}),
    ...(resultBn ? { resultBn } : {}),
    ...(resultEn ? { resultEn } : {}),
    ...(client ? { client } : {}),
    ...(timeline ? { timeline } : {}),
    ...(role ? { role } : {}),
    ...(metrics.length > 0 ? { metrics } : {}),
    ...(category ? { category } : {}),
    ...(typeof data.featured === 'boolean' ? { featured: data.featured } : {}),
    sortOrder,
    active: typeof data.active === 'boolean' ? data.active : true,
  };
}

/**
 * Resolves a project's domain category for Related Projects matching (explicit Admin category first,
 * otherwise inferred cleanly from slug/tech/status without mutating saved data).
 */
export function inferProjectCategory(project: PortfolioProject): string {
  if (project.category && project.category.trim()) {
    return project.category.trim().toLowerCase();
  }
  const slug = project.slug.toLowerCase();
  if (slug.includes('shromik') || slug.includes('garmex')) return 'garments';
  if (slug.includes('payverify') || slug.includes('kenax') || slug.includes('xadik')) {
    return 'business-automation';
  }
  if (project.status === 'android' || project.tech.some((t) => /android/i.test(t))) {
    return 'mobile-app';
  }
  if (project.tech.some((t) => /ai|gemini/i.test(t))) return 'ai-tools';
  return 'web-app';
}

/**
 * Generates clean, collision-resistant 2-character monograms from a product or project name:
 * e.g. "PayVerify BD" -> "PV", "KenaX BD Customized..." -> "KX", "ChatGPT Subscription" -> "CG",
 * "Claude Subscription" -> "CL", "CapCut Subscription" -> "CC", "Gemini Subscription" -> "GE",
 * "Muse AI Subscription" -> "MA", "Shromik Sathi" -> "SS", "Rannaghar" -> "RA".
 */
const MONOGRAM_FILLER_WORDS = new Set([
  'subscription',
  'plan',
  'pro',
  'plus',
  'bd',
  'customized',
  'e-commerce',
  'ecommerce',
  'website',
  'app',
  'the',
  'for',
  'of',
]);

export function getProjectMonogram(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9\u0980-\u09FF]/g, ''))
    .filter((w) => w.length > 0);
  if (words.length === 0) return 'XD';

  const coreWords = words.filter((w) => !MONOGRAM_FILLER_WORDS.has(w.toLowerCase()));
  const target = coreWords.length > 0 ? coreWords : words;

  if (target.length === 1) {
    const word = target[0];
    // Extract internal camelCase/PascalCase uppercase letters (e.g. PayVerify -> PV, KenaX -> KX, ChatGPT -> CG, CapCut -> CC, GarmeX -> GX)
    const upperMatches = word.match(/[A-Z]/g);
    if (upperMatches && upperMatches.length >= 2 && word !== word.toUpperCase()) {
      return `${upperMatches[0]}${upperMatches[1]}`;
    }
    if (word.length >= 2) {
      return word.slice(0, 2).toUpperCase();
    }
    return word.toUpperCase();
  }

  return `${target[0].charAt(0)}${target[1].charAt(0)}`.toUpperCase();
}
