export type QuestionStatus = 'pending' | 'answered';

export interface ProductQuestion {
  id: string;
  productSlug: string;
  name: string;
  hasPhone: boolean;
  /** Only populated inside Admin from the owner-only private subcollection; NEVER stored on public docs. */
  privatePhone?: string;
  question: string;
  answer: string;
  status: QuestionStatus;
  createdAt: Date | null;
  answeredAt: Date | null;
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

export function normalizeQuestion(id: string, raw: unknown): ProductQuestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;

  const productSlug = typeof data.productSlug === 'string' ? data.productSlug.trim() : '';
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const question = typeof data.question === 'string' ? data.question.trim() : '';
  if (!productSlug || !name || !question) return null;

  const status: QuestionStatus = data.status === 'answered' ? 'answered' : 'pending';

  return {
    id,
    productSlug,
    name,
    hasPhone: Boolean(data.hasPhone),
    question,
    answer: typeof data.answer === 'string' ? data.answer.trim() : '',
    status,
    createdAt: toDate(data.createdAt),
    answeredAt: toDate(data.answeredAt),
  };
}
