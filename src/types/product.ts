export type DeliveryType = 'download' | 'license' | 'account' | 'manual';

export type ProductCategory =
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
  sortOrder: number;
  active: boolean;
}

export interface LicenseKeyDoc {
  id: string;
  key: string;
  usedBy: string;
  usedAt?: Date | null;
  createdAt?: Date | null;
}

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
    category: asString(data.category, 'ai-tools'),
    price: asNonNegativeNumber(data.price, 0),
    oldPrice: asNonNegativeNumber(data.oldPrice, 0),
    imageUrl,
    images,
    deliveryType,
    deliveryFileUrl: asString(data.deliveryFileUrl),
    featured: typeof data.featured === 'boolean' ? data.featured : false,
    salesCount: Math.floor(asNonNegativeNumber(data.salesCount, 0)),
    sortOrder: asNonNegativeNumber(data.sortOrder, 0),
    active: typeof data.active === 'boolean' ? data.active : false,
  };
}
