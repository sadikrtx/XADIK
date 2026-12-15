export type OwnServiceStatus = 'unchecked' | 'up' | 'slow' | 'down';

export interface ServiceStatusRecord {
  id: string;
  name: string;
  liveUrl: string;
  healthUrl: string;
  status: OwnServiceStatus;
  latencyMs: number | null;
  lastCheckedAt: Date | null;
  totalChecks30d: number;
  upChecks30d: number;
  uptime30d: number | null;
  sortOrder: number;
}

export interface StatusIncident {
  id: string;
  productId: string;
  productName: string;
  date: string; // YYYY-MM-DD
  noteBn: string;
  noteEn: string;
  resolved: boolean;
  createdAt: Date | null;
  resolvedAt: Date | null;
}

export type AggregateSystemStatus = 'unchecked' | 'all-up' | 'degraded' | 'down';

export const DEFAULT_OWN_SERVICES: readonly ServiceStatusRecord[] = [
  {
    id: 'payverify-bd',
    name: 'PayVerify BD',
    liveUrl: '',
    healthUrl: '',
    status: 'unchecked',
    latencyMs: null,
    lastCheckedAt: null,
    totalChecks30d: 0,
    upChecks30d: 0,
    uptime30d: null,
    sortOrder: 1,
  },
  {
    id: 'xadik-ai',
    name: 'XADIK AI',
    liveUrl: '',
    healthUrl: '',
    status: 'unchecked',
    latencyMs: null,
    lastCheckedAt: null,
    totalChecks30d: 0,
    upChecks30d: 0,
    uptime30d: null,
    sortOrder: 2,
  },
  {
    id: 'kenax-bd',
    name: 'KenaX BD',
    liveUrl: '',
    healthUrl: '',
    status: 'unchecked',
    latencyMs: null,
    lastCheckedAt: null,
    totalChecks30d: 0,
    upChecks30d: 0,
    uptime30d: null,
    sortOrder: 3,
  },
  {
    id: 'shromik-sathi',
    name: 'Shromik Sathi',
    liveUrl: '',
    healthUrl: '',
    status: 'unchecked',
    latencyMs: null,
    lastCheckedAt: null,
    totalChecks30d: 0,
    upChecks30d: 0,
    uptime30d: null,
    sortOrder: 4,
  },
  {
    id: 'garmex-bd',
    name: 'GarmeX BD',
    liveUrl: '',
    healthUrl: '',
    status: 'unchecked',
    latencyMs: null,
    lastCheckedAt: null,
    totalChecks30d: 0,
    upChecks30d: 0,
    uptime30d: null,
    sortOrder: 5,
  },
  {
    id: 'xona',
    name: 'Xona',
    liveUrl: '',
    healthUrl: '',
    status: 'unchecked',
    latencyMs: null,
    lastCheckedAt: null,
    totalChecks30d: 0,
    upChecks30d: 0,
    uptime30d: null,
    sortOrder: 6,
  },
  {
    id: 'sendx',
    name: 'SendX',
    liveUrl: '',
    healthUrl: '',
    status: 'unchecked',
    latencyMs: null,
    lastCheckedAt: null,
    totalChecks30d: 0,
    upChecks30d: 0,
    uptime30d: null,
    sortOrder: 7,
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

export function normalizeServiceStatus(
  id: string,
  raw: unknown,
  fallback?: ServiceStatusRecord
): ServiceStatusRecord {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawStatus = data.status;
  const status: OwnServiceStatus =
    rawStatus === 'up' || rawStatus === 'slow' || rawStatus === 'down' || rawStatus === 'unchecked'
      ? rawStatus
      : fallback?.status ?? 'unchecked';

  const totalChecks30d =
    typeof data.totalChecks30d === 'number' && Number.isFinite(data.totalChecks30d)
      ? Math.max(0, Math.floor(data.totalChecks30d))
      : fallback?.totalChecks30d ?? 0;

  const upChecks30d =
    typeof data.upChecks30d === 'number' && Number.isFinite(data.upChecks30d)
      ? Math.max(0, Math.min(totalChecks30d, Math.floor(data.upChecks30d)))
      : fallback?.upChecks30d ?? 0;

  let uptime30d: number | null = null;
  if (totalChecks30d > 0) {
    if (typeof data.uptime30d === 'number' && Number.isFinite(data.uptime30d)) {
      uptime30d = Math.max(0, Math.min(100, Math.round(data.uptime30d * 100) / 100));
    } else {
      uptime30d = Math.round((upChecks30d / totalChecks30d) * 10000) / 100;
    }
  }

  const latencyMs =
    typeof data.latencyMs === 'number' && Number.isFinite(data.latencyMs) && data.latencyMs >= 0
      ? Math.round(data.latencyMs)
      : null;

  return {
    id,
    name:
      typeof data.name === 'string' && data.name.trim().length > 0
        ? data.name.trim().slice(0, 100)
        : fallback?.name ?? id,
    liveUrl:
      typeof data.liveUrl === 'string'
        ? data.liveUrl.trim().slice(0, 500)
        : fallback?.liveUrl ?? '',
    healthUrl:
      typeof data.healthUrl === 'string'
        ? data.healthUrl.trim().slice(0, 500)
        : fallback?.healthUrl ?? '',
    status,
    latencyMs,
    lastCheckedAt: toDate(data.lastCheckedAt),
    totalChecks30d,
    upChecks30d,
    uptime30d,
    sortOrder:
      typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
        ? Math.max(0, Math.floor(data.sortOrder))
        : fallback?.sortOrder ?? 99,
  };
}

export function normalizeStatusIncident(id: string, raw: unknown): StatusIncident | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const noteBn = typeof data.noteBn === 'string' ? data.noteBn.trim().slice(0, 1000) : '';
  const noteEn = typeof data.noteEn === 'string' ? data.noteEn.trim().slice(0, 1000) : '';
  if (!noteBn && !noteEn) return null;

  const dateStr =
    typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date.trim())
      ? data.date.trim()
      : new Date().toISOString().slice(0, 10);

  return {
    id,
    productId: typeof data.productId === 'string' ? data.productId.trim().slice(0, 80) : 'all',
    productName:
      typeof data.productName === 'string' && data.productName.trim().length > 0
        ? data.productName.trim().slice(0, 100)
        : 'XADIK',
    date: dateStr,
    noteBn: noteBn || noteEn,
    noteEn: noteEn || noteBn,
    resolved: Boolean(data.resolved),
    createdAt: toDate(data.createdAt),
    resolvedAt: toDate(data.resolvedAt),
  };
}

/**
 * Computes aggregate status across own products.
 * Returns `'all-up'` ONLY when at least one real check exists and every checked service is `'up'`.
 * Never fakes an all-up state when no checks have run yet.
 */
export function computeAggregateStatus(services: ServiceStatusRecord[]): AggregateSystemStatus {
  const checked = services.filter((s) => s.status !== 'unchecked' && s.lastCheckedAt !== null);
  if (checked.length === 0) return 'unchecked';
  if (checked.some((s) => s.status === 'down')) return 'down';
  if (checked.some((s) => s.status === 'slow')) return 'degraded';
  return 'all-up';
}
