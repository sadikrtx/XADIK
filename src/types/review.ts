export type ReviewStatus = 'pending' | 'approved';

export interface Review {
  id: string;
  name: string;
  productId: string;
  productName: string;
  rating: number;
  text: string;
  status: ReviewStatus;
  featured?: boolean;
  reply?: string;
  createdAt: Date | null;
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

export function normalizeReview(id: string, raw: unknown): Review | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;

  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const text = typeof data.text === 'string' ? data.text.trim() : '';
  if (!name || !text) return null;

  const rawRating =
    typeof data.rating === 'number' && Number.isFinite(data.rating)
      ? Math.round(data.rating)
      : 5;
  const rating = Math.max(1, Math.min(5, rawRating));

  const status: ReviewStatus = data.status === 'approved' ? 'approved' : 'pending';

  return {
    id,
    name: name.slice(0, 120),
    productId: typeof data.productId === 'string' ? data.productId.trim().slice(0, 128) : '',
    productName: typeof data.productName === 'string' ? data.productName.trim().slice(0, 140) : '',
    rating,
    text: text.slice(0, 1000),
    status,
    ...(typeof data.featured === 'boolean' ? { featured: data.featured } : {}),
    ...(typeof data.reply === 'string' && data.reply.trim()
      ? { reply: data.reply.trim().slice(0, 1000) }
      : {}),
    createdAt: toDate(data.createdAt),
  };
}
