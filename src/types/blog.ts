import type { Language } from './settings';

export type PostCategory = 'case-study' | 'guide' | 'news';

export const POST_CATEGORIES: readonly PostCategory[] = ['case-study', 'guide', 'news'] as const;

export interface BlogPost {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  excerptBn: string;
  excerptEn: string;
  bodyBn: string;
  bodyEn: string;
  coverImageUrl: string;
  category: PostCategory;
  relatedProjectSlug: string;
  seoDescription?: string;
  tags?: string[];
  published: boolean;
  publishedAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function getPostCategoryLabel(category: PostCategory, lang: Language): string {
  if (category === 'case-study') return lang === 'bn' ? 'কেস স্টাডি' : 'Case Study';
  if (category === 'guide') return lang === 'bn' ? 'গাইড' : 'Guide';
  return lang === 'bn' ? 'খবর' : 'News';
}

/**
 * Estimates reading time in minutes (~180 words per minute, minimum 1 min).
 */
export function estimateReadingMinutes(text: string): number {
  const plain = text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>-]/g, ' ')
    .trim();
  if (!plain) return 1;
  const words = plain.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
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

export function normalizePost(id: string, raw: unknown): BlogPost | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const slug =
    typeof data.slug === 'string' && data.slug.trim() ? data.slug.trim().toLowerCase() : id;
  if (!slug) return null;

  const titleBn = typeof data.titleBn === 'string' ? data.titleBn.trim() : '';
  const titleEn = typeof data.titleEn === 'string' ? data.titleEn.trim() : '';
  if (!titleBn && !titleEn) return null;

  const catRaw = typeof data.category === 'string' ? data.category : 'guide';
  const category: PostCategory =
    catRaw === 'case-study' || catRaw === 'guide' || catRaw === 'news' ? catRaw : 'guide';

  return {
    id,
    slug,
    titleBn: titleBn || titleEn,
    titleEn: titleEn || titleBn,
    excerptBn: typeof data.excerptBn === 'string' ? data.excerptBn.trim() : '',
    excerptEn: typeof data.excerptEn === 'string' ? data.excerptEn.trim() : '',
    bodyBn: typeof data.bodyBn === 'string' ? data.bodyBn : '',
    bodyEn: typeof data.bodyEn === 'string' ? data.bodyEn : '',
    coverImageUrl: typeof data.coverImageUrl === 'string' ? data.coverImageUrl.trim() : '',
    category,
    relatedProjectSlug:
      typeof data.relatedProjectSlug === 'string' ? data.relatedProjectSlug.trim() : '',
    seoDescription:
      typeof data.seoDescription === 'string' ? data.seoDescription.trim().slice(0, 300) : '',
    tags: Array.isArray(data.tags)
      ? data.tags
          .slice(0, 8)
          .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          .map((t) => t.trim().slice(0, 40))
      : [],
    published: Boolean(data.published),
    publishedAt: toDate(data.publishedAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}
