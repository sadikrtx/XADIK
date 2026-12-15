import type { Order } from '../types/order';
import { normalizeOrderPhone } from './format';

export type AdminDateRange = 'today' | '7d' | '30d' | '90d' | 'all';

export interface CustomerRecord {
  phone: string;
  latestName: string;
  otherNames: string[];
  totalOrders: number;
  totalSpent: number;
  deliveredCount: number;
  pendingCount: number;
  processingCount: number;
  hasProcessingWaiting: boolean;
  lastOrderAt: Date | null;
  orders: Order[];
}

export type CustomerSortMode = 'recent' | 'spent' | 'orders';

/**
 * Filters orders by date range (`today` = local start of day, `7d`, `30d`, `90d`, `all`).
 */
export function filterOrdersByDateRange(
  orders: Order[],
  range: AdminDateRange,
  now: Date = new Date()
): Order[] {
  if (range === 'all') return orders;

  let cutoffMs = 0;
  if (range === 'today') {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    cutoffMs = startOfToday.getTime();
  } else if (range === '7d') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
    cutoffMs = start.getTime();
  } else if (range === '30d') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
    cutoffMs = start.getTime();
  } else if (range === '90d') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 89, 0, 0, 0, 0);
    cutoffMs = start.getTime();
  }

  return orders.filter((order) => {
    const ms = order.createdAt ? order.createdAt.getTime() : 0;
    return ms >= cutoffMs;
  });
}

/**
 * Filters orders belonging to the immediately preceding window of equal length for period-over-period comparisons.
 */
export function filterOrdersPreviousPeriod(
  orders: Order[],
  range: AdminDateRange,
  now: Date = new Date()
): Order[] {
  if (range === 'all') return [];
  const days = range === 'today' ? 1 : range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const currentStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - (days - 1),
    0,
    0,
    0,
    0
  );
  const prevStart = new Date(
    currentStart.getFullYear(),
    currentStart.getMonth(),
    currentStart.getDate() - days,
    0,
    0,
    0,
    0
  );
  const minMs = prevStart.getTime();
  const maxMs = currentStart.getTime();
  return orders.filter((order) => {
    const ms = order.createdAt ? order.createdAt.getTime() : 0;
    return ms >= minMs && ms < maxMs;
  });
}

/**
 * Groups orders into unique customers keyed by normalized BD phone (`01XXXXXXXXX`).
 * Uses the latest order's buyer name as primary and collects any distinct older names.
 */
export function groupOrdersIntoCustomers(orders: Order[]): CustomerRecord[] {
  const map = new Map<string, Order[]>();

  for (const order of orders) {
    const normalizedPhone = normalizeOrderPhone(order.buyerPhone);
    const key = normalizedPhone || order.buyerPhone.trim() || 'unknown';
    const existing = map.get(key);
    if (existing) {
      existing.push(order);
    } else {
      map.set(key, [order]);
    }
  }

  const customers: CustomerRecord[] = [];

  for (const [phone, groupOrders] of map.entries()) {
    const sortedOrders = [...groupOrders].sort((a, b) => {
      const aMs = a.createdAt ? a.createdAt.getTime() : 0;
      const bMs = b.createdAt ? b.createdAt.getTime() : 0;
      return bMs - aMs;
    });

    const latestOrder = sortedOrders[0];
    const latestName = latestOrder?.buyerName?.trim() || 'ক্রেতা';

    const seenNames = new Set<string>([latestName.toLowerCase()]);
    const otherNames: string[] = [];
    for (const o of sortedOrders) {
      const candidate = o.buyerName.trim();
      if (!candidate) continue;
      const lowered = candidate.toLowerCase();
      if (!seenNames.has(lowered)) {
        seenNames.add(lowered);
        otherNames.push(candidate);
      }
    }

    let totalSpent = 0;
    let deliveredCount = 0;
    let pendingCount = 0;
    let processingCount = 0;

    for (const o of sortedOrders) {
      if (o.status === 'paid' || o.status === 'delivered') {
        totalSpent += Number.isFinite(o.amount) ? o.amount : 0;
      }
      if (o.status === 'delivered') deliveredCount += 1;
      if (o.status === 'pending') pendingCount += 1;
      if (o.status === 'paid') processingCount += 1;
    }

    customers.push({
      phone,
      latestName,
      otherNames,
      totalOrders: sortedOrders.length,
      totalSpent,
      deliveredCount,
      pendingCount,
      processingCount,
      hasProcessingWaiting: processingCount > 0,
      lastOrderAt: latestOrder?.createdAt ?? null,
      orders: sortedOrders,
    });
  }

  return customers;
}

export function sortCustomers(
  customers: CustomerRecord[],
  sortBy: CustomerSortMode
): CustomerRecord[] {
  const list = [...customers];
  if (sortBy === 'spent') {
    list.sort(
      (a, b) =>
        b.totalSpent - a.totalSpent ||
        b.totalOrders - a.totalOrders ||
        (b.lastOrderAt?.getTime() ?? 0) - (a.lastOrderAt?.getTime() ?? 0)
    );
  } else if (sortBy === 'orders') {
    list.sort(
      (a, b) =>
        b.totalOrders - a.totalOrders ||
        b.totalSpent - a.totalSpent ||
        (b.lastOrderAt?.getTime() ?? 0) - (a.lastOrderAt?.getTime() ?? 0)
    );
  } else {
    list.sort((a, b) => (b.lastOrderAt?.getTime() ?? 0) - (a.lastOrderAt?.getTime() ?? 0));
  }
  return list;
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export const ORDERS_CSV_HEADERS = [
  'orderId',
  'date',
  'buyerName',
  'buyerPhone',
  'buyerEmail',
  'productName',
  'amount',
  'discountAmount',
  'couponCode',
  'status',
  'method',
  'trxId',
] as const;

/**
 * Generates UTF-8 BOM-prefixed CSV text for Excel-friendly Bangla support.
 */
export function buildOrdersCsv(orders: Order[]): string {
  const lines: string[] = [ORDERS_CSV_HEADERS.join(',')];

  for (const o of orders) {
    const isoDate = o.createdAt ? o.createdAt.toISOString() : '';
    const row = [
      o.orderId,
      isoDate,
      o.buyerName,
      o.buyerPhone,
      o.buyerEmail,
      o.productName,
      o.amount,
      o.discountAmount || 0,
      o.couponCode || '',
      o.status,
      o.paymentMethod || '',
      o.trxId || '',
    ].map(escapeCsvCell);

    lines.push(row.join(','));
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildOrdersCsvFilename(now: Date = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `xadik-orders-${yyyy}-${mm}-${dd}.csv`;
}

export interface AgingProcessingOrder {
  order: Order;
  hoursWaiting: number;
}

/**
 * Returns orders stuck in `paid` (processing) status longer than `agingHours`.
 */
export function getAgingProcessingOrders(
  orders: Order[],
  agingHours: number,
  now: Date = new Date()
): AgingProcessingOrder[] {
  const thresholdMs = Math.max(1, agingHours) * 60 * 60 * 1000;
  const nowMs = now.getTime();
  const result: AgingProcessingOrder[] = [];

  for (const order of orders) {
    if (order.status !== 'paid') continue;
    const refDate = order.paidAt ?? order.createdAt;
    if (!refDate) continue;
    const elapsedMs = nowMs - refDate.getTime();
    if (elapsedMs >= thresholdMs) {
      result.push({
        order,
        hoursWaiting: Math.floor(elapsedMs / (60 * 60 * 1000)),
      });
    }
  }

  result.sort((a, b) => b.hoursWaiting - a.hoursWaiting);
  return result;
}

export interface AbandonedFollowUpOrder {
  order: Order;
  minutesWaiting: number;
}

/**
 * Returns ONLY `pending` orders older than `thresholdMinutes` (default 60 minutes = 1 hour).
 * Explicitly excludes `failed`, `paid`, and `delivered` orders.
 */
export function getAbandonedFollowUpOrders(
  orders: Order[],
  thresholdMinutes: number = 60,
  now: Date = new Date()
): AbandonedFollowUpOrder[] {
  const thresholdMs = Math.max(1, thresholdMinutes) * 60 * 1000;
  const nowMs = now.getTime();
  const result: AbandonedFollowUpOrder[] = [];

  for (const order of orders) {
    if (order.status !== 'pending') continue;
    if (!order.createdAt) continue;
    const elapsedMs = nowMs - order.createdAt.getTime();
    if (elapsedMs >= thresholdMs) {
      result.push({
        order,
        minutesWaiting: Math.floor(elapsedMs / (60 * 1000)),
      });
    }
  }

  result.sort((a, b) => b.minutesWaiting - a.minutesWaiting);
  return result;
}

/**
 * Builds a one-tap manual WhatsApp follow-up URL (`wa.me`) with a polite Bangla message
 * referencing the buyer's product name and order ID. Never auto-sends.
 */
export function buildFollowUpWhatsAppUrl(order: Pick<Order, 'buyerPhone' | 'productName' | 'orderId'>): string {
  const normalized = normalizeOrderPhone(order.buyerPhone);
  const digits = normalized.replace(/\D/g, '');
  const intl = digits.startsWith('01') && digits.length === 11 ? `88${digits}` : digits;
  const productLabel = order.productName.trim() || 'ডিজিটাল প্রোডাক্ট';
  const text = `আসসালামু আলাইকুম! XADIK থেকে বলছি — আপনার "${productLabel}" (অর্ডার ${order.orderId}) পেমেন্টটি এখনো সম্পন্ন হয়নি। পেমেন্ট করতে বা অর্ডার নিয়ে কোনো সমস্যা হলে জানাবেন, আমি সাহায্য করছি।`;
  if (!intl) {
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

