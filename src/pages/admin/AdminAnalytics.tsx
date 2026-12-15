import { BarChart3, ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PAYMENT_METHODS, type Order, type OrderStatus } from '../../types/order';
import { isValidGaMeasurementId } from '../../types/settings';
import { filterOrdersByDateRange, type AdminDateRange } from '../../utils/adminGrowth';
import { formatTaka } from '../../utils/format';

interface AdminAnalyticsProps {
  orders: Order[];
  googleAnalyticsId?: string;
}

export interface DailyRevenuePoint {
  key: string; // YYYY-MM-DD
  label: string;
  revenue: number;
  paidOrders: number;
}

export interface TopProductStat {
  productKey: string;
  productName: string;
  units: number;
  revenue: number;
}

export interface AnalyticsSnapshot {
  totalOrders: number;
  paidRevenue: number;
  dailySeries: DailyRevenuePoint[];
  bestDayKey: string | null;
  statusCounts: Record<OrderStatus, number>;
  topProducts: TopProductStat[];
  paymentSplit: Array<{ id: string; label: string; count: number; color: string }>;
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDayShort(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  if (!y || !m || !d) return key;
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(
    new Date(y, m - 1, d)
  );
}

/**
 * Pure analytics computation from real Firestore orders only — zero invented visitor counts.
 */
export function computeAnalyticsSnapshot(
  orders: Order[],
  range: AdminDateRange,
  now: Date = new Date()
): AnalyticsSnapshot {
  const scoped = filterOrdersByDateRange(orders, range, now);

  const statusCounts: Record<OrderStatus, number> = {
    delivered: 0,
    paid: 0,
    pending: 0,
    failed: 0,
  };

  let paidRevenue = 0;
  const dailyMap = new Map<string, { revenue: number; paidOrders: number }>();
  const productMap = new Map<string, TopProductStat>();
  const methodCounts: Record<string, number> = {
    bkash: 0,
    nagad: 0,
    rocket: 0,
    upay: 0,
  };

  // Pre-seed date buckets for 7d and 30d so daily bars show continuous timeline
  if (range === '7d' || range === '30d') {
    const days = range === '7d' ? 7 : 30;
    for (let i = days - 1; i >= 0; i -= 1) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      dailyMap.set(toLocalDateKey(dt), { revenue: 0, paidOrders: 0 });
    }
  } else if (range === 'today') {
    dailyMap.set(toLocalDateKey(now), { revenue: 0, paidOrders: 0 });
  }

  for (const order of scoped) {
    statusCounts[order.status] += 1;

    if (order.paymentMethod && order.paymentMethod in methodCounts) {
      methodCounts[order.paymentMethod] += 1;
    }

    const isPaid = order.status === 'paid' || order.status === 'delivered';
    if (isPaid) {
      const amt = Number.isFinite(order.amount) ? order.amount : 0;
      paidRevenue += amt;

      const dateRef = order.paidAt ?? order.createdAt;
      if (dateRef) {
        const key = toLocalDateKey(dateRef);
        const cur = dailyMap.get(key) ?? { revenue: 0, paidOrders: 0 };
        cur.revenue += amt;
        cur.paidOrders += 1;
        dailyMap.set(key, cur);
      }

      const pKey = order.productId || order.productSlug || order.productName;
      const existingProd = productMap.get(pKey);
      if (existingProd) {
        existingProd.units += 1;
        existingProd.revenue += amt;
      } else {
        productMap.set(pKey, {
          productKey: pKey,
          productName: order.productName || 'প্রোডাক্ট',
          units: 1,
          revenue: amt,
        });
      }
    }
  }

  const dailySeries: DailyRevenuePoint[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, stats]) => ({
      key,
      label: formatDayShort(key),
      revenue: stats.revenue,
      paidOrders: stats.paidOrders,
    }));

  let bestDayKey: string | null = null;
  let bestDayRevenue = 0;
  for (const pt of dailySeries) {
    if (pt.revenue > bestDayRevenue) {
      bestDayRevenue = pt.revenue;
      bestDayKey = pt.key;
    }
  }

  const topProducts = Array.from(productMap.values()).sort(
    (a, b) => b.revenue - a.revenue || b.units - a.units
  );

  const methodColors: Record<string, string> = {
    bkash: '#F472B6',
    nagad: '#FB923C',
    rocket: '#C084FC',
    upay: '#FACC15',
  };

  const paymentSplit = PAYMENT_METHODS.map((m) => ({
    id: m.id,
    label: m.label,
    count: methodCounts[m.id] ?? 0,
    color: methodColors[m.id] ?? '#2DD4BF',
  }));

  return {
    totalOrders: scoped.length,
    paidRevenue,
    dailySeries,
    bestDayKey,
    statusCounts,
    topProducts,
    paymentSplit,
  };
}

const DATE_CHIPS: { id: AdminDateRange; label: string }[] = [
  { id: 'today', label: 'আজ' },
  { id: '7d', label: '৭ দিন' },
  { id: '30d', label: '৩০ দিন' },
  { id: 'all', label: 'সব সময়' },
];

const STATUS_SLICES: Array<{
  key: OrderStatus;
  label: string;
  color: string;
}> = [
  { key: 'delivered', label: 'ডেলিভার্ড', color: '#2DD4BF' },
  { key: 'paid', label: 'পেইড (প্রসেসিং)', color: '#22D3EE' },
  { key: 'pending', label: 'পেন্ডিং', color: '#E9A426' },
  { key: 'failed', label: 'ফেইলড', color: '#F87171' },
];

export function AdminAnalytics({ orders, googleAnalyticsId }: AdminAnalyticsProps) {
  const [range, setRange] = useState<AdminDateRange>('30d');
  const [activeDayKey, setActiveDayKey] = useState<string | null>(null);
  const cleanGaId = (googleAnalyticsId ?? '').trim().toUpperCase();
  const hasRealGa = isValidGaMeasurementId(cleanGaId);

  const stats = useMemo(() => computeAnalyticsSnapshot(orders, range), [orders, range]);

  const maxDailyRevenue = useMemo(
    () => stats.dailySeries.reduce((m, p) => Math.max(m, p.revenue), 0),
    [stats.dailySeries]
  );

  const selectedDay = useMemo(() => {
    if (activeDayKey) {
      const found = stats.dailySeries.find((d) => d.key === activeDayKey);
      if (found) return found;
    }
    if (stats.bestDayKey) {
      return stats.dailySeries.find((d) => d.key === stats.bestDayKey) ?? null;
    }
    return stats.dailySeries[stats.dailySeries.length - 1] ?? null;
  }, [activeDayKey, stats.dailySeries, stats.bestDayKey]);

  // SVG Donut geometry
  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let accumulatedFraction = 0;
  const donutSegments = STATUS_SLICES.map((slice) => {
    const count = stats.statusCounts[slice.key];
    const fraction = stats.totalOrders > 0 ? count / stats.totalOrders : 0;
    const strokeDasharray = `${fraction * donutCircumference} ${donutCircumference}`;
    const strokeDashoffset = -accumulatedFraction * donutCircumference;
    accumulatedFraction += fraction;
    return {
      ...slice,
      count,
      pct: stats.totalOrders > 0 ? Math.round(fraction * 100) : 0,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const topProductMaxRev = stats.topProducts[0]?.revenue || 1;
  const maxMethodCount = stats.paymentSplit.reduce((m, item) => Math.max(m, item.count), 0) || 1;

  return (
    <div className="space-y-6">
      {/* Header + Date Filter Chips */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">অ্যানালিটিক্স</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            বাস্তব অর্ডার ও পেমেন্ট ডেটা থেকে দৈনিক আয়, স্ট্যাটাস ও প্রোডাক্ট বিশ্লেষণ
          </p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {DATE_CHIPS.map((chip) => {
            const active = range === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  setRange(chip.id);
                  setActiveDayKey(null);
                }}
                className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Real Google Analytics Card — rendered ONLY when a valid G-... ID is configured */}
      {hasRealGa && (
        <section className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#2DD4BF]/25 bg-[#12181F] p-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                ভিজিটর ও ট্রাফিক রিপোর্ট (Google Analytics)
              </h2>
              <span className="rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#2DD4BF]">
                {cleanGaId}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-[#9AA7B0]">
              পাবলিক সাইটের বাস্তব ভিজিটর, পেজভিউ ও ট্রাফিক সোর্স দেখতে সরাসরি Google Analytics ড্যাশবোর্ড খুলুন।
            </p>
          </div>
          <a
            href="https://analytics.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-4 py-2 text-[13px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/20"
          >
            <span>Google Analytics খুলুন</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </section>
      )}

      {/* Designed Empty State when no orders exist in selected range */}
      {stats.totalOrders === 0 ? (
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-16 text-center">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/[0.08] bg-[#0B0F14] text-[#2DD4BF]">
            <BarChart3 className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-display mt-4 text-[18px] font-bold text-[#F4F1EA]">
            এই সময়ে কোনো অর্ডার নেই
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] text-[#9AA7B0]">
            নির্বাচিত সময়ের মধ্যে কোনো অর্ডার রেকর্ড পাওয়া যায়নি। অন্য সময়সীমা বেছে দেখুন।
          </p>
        </section>
      ) : (
        /* Asymmetric Bento Layout */
        <div className="space-y-5">
          {/* Top Asymmetric Row: Wide Daily Revenue Bar Chart (8 cols) + Order Status Donut (4 cols) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                    দৈনিক আয় (পেইড ও ডেলিভার্ড)
                  </h2>
                  <p className="font-display mt-1 text-[26px] font-extrabold text-[#E9A426] tabular-nums">
                    {formatTaka(stats.paidRevenue)}
                  </p>
                </div>

                {selectedDay && (
                  <div className="rounded-[14px] border border-white/[0.08] bg-[#0B0F14] px-3.5 py-2 text-right tabular-nums">
                    <p className="text-[11px] font-medium text-[#9AA7B0]">
                      {selectedDay.label}
                      {selectedDay.key === stats.bestDayKey && selectedDay.revenue > 0
                        ? ' · সেরা দিন'
                        : ''}
                    </p>
                    <p className="font-display text-[15px] font-bold text-[#2DD4BF]">
                      {formatTaka(selectedDay.revenue)}
                    </p>
                    <p className="text-[11px] text-[#9AA7B0]">{selectedDay.paidOrders}টি পেইড</p>
                  </div>
                )}
              </div>

              {/* Pure CSS/HTML Interactive Bar Chart */}
              <div className="mt-6 overflow-x-auto pb-1">
                <div
                  className="flex h-[196px] items-end gap-1.5 sm:gap-2"
                  style={{
                    minWidth: stats.dailySeries.length > 14 ? `${stats.dailySeries.length * 26}px` : '100%',
                  }}
                >
                  {stats.dailySeries.map((point) => {
                    const heightPct =
                      maxDailyRevenue > 0
                        ? Math.max(point.revenue > 0 ? 10 : 3, Math.round((point.revenue / maxDailyRevenue) * 100))
                        : 3;
                    const isBest = point.key === stats.bestDayKey && point.revenue > 0;
                    const isSelected = selectedDay?.key === point.key;

                    return (
                      <button
                        key={point.key}
                        type="button"
                        onMouseEnter={() => setActiveDayKey(point.key)}
                        onFocus={() => setActiveDayKey(point.key)}
                        onClick={() => setActiveDayKey(point.key)}
                        title={`${point.label}: ${formatTaka(point.revenue)}`}
                        className="group flex h-full min-w-[18px] flex-1 cursor-pointer flex-col items-center justify-end gap-1.5 focus-visible:outline-none"
                      >
                        <div className="flex w-full flex-1 flex-col items-center justify-end">
                          {isBest && (
                            <span
                              className="mb-1.5 h-2 w-2 shrink-0 rounded-full bg-[#E9A426] shadow-[0_0_8px_rgba(233,164,38,0.8)]"
                              aria-label="সর্বোচ্চ আয়ের দিন"
                            />
                          )}
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full max-w-[34px] rounded-t-[8px] transition-opacity duration-150 ${
                              point.revenue > 0
                                ? isSelected
                                  ? 'bg-gradient-to-t from-[#2DD4BF] to-[#22D3EE] opacity-100'
                                  : 'bg-gradient-to-t from-[#2DD4BF]/70 to-[#22D3EE]/85 opacity-85 group-hover:opacity-100'
                                : 'bg-white/[0.06]'
                            }`}
                          />
                        </div>
                        <span
                          className={`truncate text-[10px] tabular-nums ${
                            isSelected ? 'font-bold text-[#F4F1EA]' : 'text-[#9AA7B0]/80'
                          }`}
                        >
                          {point.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Right: SVG Donut Chart of Order Status Share */}
            <section className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-4">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">অর্ডার স্ট্যাটাস</h2>

              <div className="my-4 flex items-center justify-center">
                <div className="relative h-[152px] w-[152px]">
                  <svg
                    viewBox="0 0 144 144"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label="অর্ডার স্ট্যাটাস ডোনাট চার্ট"
                  >
                    <circle
                      cx="72"
                      cy="72"
                      r={donutRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.06)"
                      strokeWidth="16"
                    />
                    {donutSegments.map(
                      (seg) =>
                        seg.count > 0 && (
                          <circle
                            key={seg.key}
                            cx="72"
                            cy="72"
                            r={donutRadius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="16"
                            strokeDasharray={seg.strokeDasharray}
                            strokeDashoffset={seg.strokeDashoffset}
                            strokeLinecap="butt"
                          />
                        )
                    )}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-display text-[24px] font-extrabold text-[#F4F1EA] tabular-nums">
                      {stats.totalOrders}
                    </span>
                    <span className="text-[11px] text-[#9AA7B0]">মোট অর্ডার</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-white/[0.06] pt-4 text-[13px]">
                {donutSegments.map((seg) => (
                  <div key={seg.key} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[#9AA7B0]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: seg.color }}
                        aria-hidden="true"
                      />
                      <span>{seg.label}</span>
                    </span>
                    <span className="font-display font-bold text-[#F4F1EA] tabular-nums">
                      {seg.count} <span className="font-normal text-[#9AA7B0]">({seg.pct}%)</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Bottom Asymmetric Row: Top Products (7 cols) + Payment Method Split (5 cols) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-7">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">শীর্ষ প্রোডাক্ট</h2>

              {stats.topProducts.length === 0 ? (
                <p className="mt-4 text-[14px] text-[#9AA7B0]">
                  এই সময়ে কোনো পেইড প্রোডাক্ট বিক্রি হয়নি।
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {stats.topProducts.slice(0, 6).map((item) => {
                    const widthPct = Math.max(
                      6,
                      Math.round((item.revenue / topProductMaxRev) * 100)
                    );
                    return (
                      <div key={item.productKey}>
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="truncate text-[14px] font-semibold text-[#F4F1EA]">
                            {item.productName}
                          </span>
                          <span className="shrink-0 text-[13px] tabular-nums">
                            <span className="text-[#9AA7B0]">{item.units} বিক্রি · </span>
                            <span className="font-display font-bold text-[#E9A426]">
                              {formatTaka(item.revenue)}
                            </span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#0B0F14]">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-5">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">পেমেন্ট মেথড</h2>
              <p className="mt-1 text-[12px] text-[#9AA7B0]">
                অর্ডার অনুযায়ী bKash, Nagad, Rocket ও Upay ব্যবহারের সংখ্যা
              </p>

              <div className="mt-5 space-y-4">
                {stats.paymentSplit.map((m) => {
                  const pct = m.count > 0 ? Math.max(8, Math.round((m.count / maxMethodCount) * 100)) : 0;
                  return (
                    <div key={m.id}>
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-display font-bold text-[#F4F1EA]">{m.label}</span>
                        <span className="font-semibold text-[#9AA7B0] tabular-nums">
                          {m.count}টি অর্ডার
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#0B0F14]">
                        {pct > 0 && (
                          <div
                            style={{ width: `${pct}%`, backgroundColor: m.color }}
                            className="h-full rounded-full"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
