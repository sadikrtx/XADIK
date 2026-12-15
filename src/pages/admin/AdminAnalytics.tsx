import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Download,
  ExternalLink,
  FileJson,
  FlaskConical,
  Loader2,
  MousePointerClick,
  Pencil,
  Trophy,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { getSiteSettingsFresh, saveSiteSettings } from '../../services/adminService';
import {
  computeAbTestComparison,
  computeConversionFunnel,
  isAbVariantBReady,
  type AbHeroConfig,
  type AnalyticsEventRecord,
} from '../../types/brandSeoAnalytics';
import { PAYMENT_METHODS, type Order, type OrderStatus } from '../../types/order';
import { isValidGaMeasurementId, type SiteSettings } from '../../types/settings';
import {
  filterOrdersByDateRange,
  filterOrdersPreviousPeriod,
  type AdminDateRange,
} from '../../utils/adminGrowth';
import { formatTaka } from '../../utils/format';
import {
  AdminCollapsible,
  AdminEmptyState,
  adminInputClass,
  adminLabelClass,
  AdminModal,
  ToggleSwitch,
  type AdminToastPayload,
} from './adminUi';

interface AdminAnalyticsProps {
  orders: Order[];
  events?: AnalyticsEventRecord[];
  settings?: SiteSettings;
  googleAnalyticsId?: string;
  onOpenGaSettings?: () => void;
  onToast?: (payload: AdminToastPayload) => void;
}

export interface DailyRevenuePoint {
  key: string;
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
  paidOrders: number;
  deliveredOrders: number;
  paidRevenue: number;
  avgOrderValue: number;
  deliveryRatePct: number;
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

function computeDeltaPct(current: number, previous: number): number | null {
  if (previous <= 0) return current > 0 ? 100 : null;
  return Math.round(((current - previous) / previous) * 100);
}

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
    refunded: 0,
  };

  let paidRevenue = 0;
  let paidOrders = 0;
  const dailyMap = new Map<string, { revenue: number; paidOrders: number }>();
  const productMap = new Map<string, TopProductStat>();
  const methodCounts: Record<string, number> = {
    bkash: 0,
    nagad: 0,
    rocket: 0,
    upay: 0,
  };

  if (range === '7d' || range === '30d' || range === '90d') {
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 30;
    for (let i = days - 1; i >= 0; i -= 1) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      dailyMap.set(toLocalDateKey(dt), { revenue: 0, paidOrders: 0 });
    }
  } else if (range === 'today') {
    dailyMap.set(toLocalDateKey(now), { revenue: 0, paidOrders: 0 });
  }

  for (const order of scoped) {
    statusCounts[order.status] = (statusCounts[order.status] ?? 0) + 1;

    if (order.paymentMethod && order.paymentMethod in methodCounts) {
      methodCounts[order.paymentMethod] += 1;
    }

    const isPaid = order.status === 'paid' || order.status === 'delivered';
    if (isPaid) {
      const amt = Number.isFinite(order.amount) ? order.amount : 0;
      paidRevenue += amt;
      paidOrders += 1;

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

  const deliveredOrders = statusCounts.delivered;
  const avgOrderValue = paidOrders > 0 ? Math.round(paidRevenue / paidOrders) : 0;
  const deliveryRatePct = paidOrders > 0 ? Math.round((deliveredOrders / paidOrders) * 100) : 0;

  return {
    totalOrders: scoped.length,
    paidOrders,
    deliveredOrders,
    paidRevenue,
    avgOrderValue,
    deliveryRatePct,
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
  { id: '90d', label: '৯০ দিন' },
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
  { key: 'refunded', label: 'রিফান্ডেড', color: '#94A3B8' },
];

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function makeDefaultAbHero(): AbHeroConfig {
  return {
    enabled: false,
    headlineABn: '',
    headlineAEn: '',
    headlineAccentBn: '',
    headlineAccentEn: '',
    subtitleBn: '',
    subtitleEn: '',
    primaryCtaBn: '',
    primaryCtaEn: '',
  };
}

export function AdminAnalytics({
  orders,
  events = [],
  settings,
  googleAnalyticsId,
  onOpenGaSettings,
  onToast,
}: AdminAnalyticsProps) {
  const [range, setRange] = useState<AdminDateRange>('30d');
  const [activeDayKey, setActiveDayKey] = useState<string | null>(null);
  const [abModalOpen, setAbModalOpen] = useState(false);
  const [abDraft, setAbDraft] = useState<AbHeroConfig>(() => settings?.abHeroConfig ?? makeDefaultAbHero());
  const [savingAb, setSavingAb] = useState(false);

  const cleanGaId = (googleAnalyticsId ?? '').trim().toUpperCase();
  const hasRealGa = isValidGaMeasurementId(cleanGaId);

  const scopedEvents = useMemo(() => {
    if (range === 'all') return events;
    const now = new Date();
    const days = range === 'today' ? 1 : range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const cutoffMs = now.getTime() - days * 86_400_000;
    return events.filter((ev) => (ev.createdAt ? ev.createdAt.getTime() >= cutoffMs : true));
  }, [events, range]);

  const visitorFunnel = useMemo(() => computeConversionFunnel(scopedEvents), [scopedEvents]);
  const abSummary = useMemo(() => computeAbTestComparison(scopedEvents, 100), [scopedEvents]);
  const variantBConfigured = isAbVariantBReady(settings?.abHeroConfig);

  const pageClickBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        views: number;
        cta: number;
        whatsapp: number;
        demo: number;
        quote: number;
        checkout: number;
        purchase: number;
      }
    >();
    for (const ev of scopedEvents) {
      const key = ev.pagePath || '/';
      const cur = map.get(key) ?? {
        key,
        label: ev.targetLabel && ev.eventType !== 'view' ? ev.targetLabel : key,
        views: 0,
        cta: 0,
        whatsapp: 0,
        demo: 0,
        quote: 0,
        checkout: 0,
        purchase: 0,
      };
      if (ev.eventType === 'view') cur.views += 1;
      else if (ev.eventType === 'cta_click') cur.cta += 1;
      else if (ev.eventType === 'whatsapp_click') cur.whatsapp += 1;
      else if (ev.eventType === 'demo_book') cur.demo += 1;
      else if (ev.eventType === 'quote_submit') cur.quote += 1;
      else if (ev.eventType === 'checkout_start') cur.checkout += 1;
      else if (ev.eventType === 'purchase') cur.purchase += 1;
      map.set(key, cur);
    }
    return Array.from(map.values())
      .sort(
        (a, b) =>
          b.views + b.cta + b.whatsapp + b.demo + b.purchase -
          (a.views + a.cta + a.whatsapp + a.demo + a.purchase)
      )
      .slice(0, 15);
  }, [scopedEvents]);

  const openAbEditor = () => {
    setAbDraft(settings?.abHeroConfig ?? makeDefaultAbHero());
    setAbModalOpen(true);
  };

  const handleSaveAbConfig = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingAb) return;
    setSavingAb(true);
    try {
      const fresh = await getSiteSettingsFresh();
      await saveSiteSettings({
        ...fresh,
        abHeroConfig: abDraft,
      });
      setAbModalOpen(false);
      onToast?.('হিরো A/B টেস্ট সেটিংস সংরক্ষণ হয়েছে');
    } catch {
      onToast?.('A/B টেস্ট সংরক্ষণ করা যায়নি');
    } finally {
      setSavingAb(false);
    }
  };

  const stats = useMemo(() => computeAnalyticsSnapshot(orders, range), [orders, range]);

  const prevPeriodStats = useMemo(() => {
    const prevOrders = filterOrdersPreviousPeriod(orders, range);
    if (prevOrders.length === 0 && range === 'all') return null;
    const paid = prevOrders.filter((o) => o.status === 'paid' || o.status === 'delivered');
    const delivered = prevOrders.filter((o) => o.status === 'delivered').length;
    const revenue = paid.reduce((sum, o) => sum + (Number.isFinite(o.amount) ? o.amount : 0), 0);
    const aov = paid.length > 0 ? Math.round(revenue / paid.length) : 0;
    const deliveryRate = paid.length > 0 ? Math.round((delivered / paid.length) * 100) : 0;
    return { revenue, paidOrders: paid.length, aov, deliveryRate };
  }, [orders, range]);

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

  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let accumulatedFraction = 0;
  const donutSegments = STATUS_SLICES.map((slice) => {
    const count = stats.statusCounts[slice.key] ?? 0;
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

  const handleExportJson = () => {
    triggerDownload(
      JSON.stringify({ range, exportedAt: new Date().toISOString(), ...stats }, null, 2),
      `xadik-analytics-${range}.json`,
      'application/json;charset=utf-8;'
    );
    onToast?.('অ্যানালিটিক্স JSON ডাউনলোড হয়েছে');
  };

  const handleExportCsv = () => {
    const lines = ['Date,PaidOrders,RevenueBDT'];
    for (const pt of stats.dailySeries) {
      lines.push(`${pt.key},${pt.paidOrders},${pt.revenue}`);
    }
    triggerDownload(lines.join('\n'), `xadik-revenue-${range}.csv`, 'text/csv;charset=utf-8;');
    onToast?.('দৈনিক আয়ের CSV ডাউনলোড হয়েছে');
  };

  const comparisonCards = [
    {
      label: 'পেইড আয়',
      value: formatTaka(stats.paidRevenue),
      delta: prevPeriodStats ? computeDeltaPct(stats.paidRevenue, prevPeriodStats.revenue) : null,
      accent: 'text-[#E9A426]',
    },
    {
      label: 'পেইড অর্ডার',
      value: String(stats.paidOrders),
      delta: prevPeriodStats
        ? computeDeltaPct(stats.paidOrders, prevPeriodStats.paidOrders)
        : null,
      accent: 'text-[#2DD4BF]',
    },
    {
      label: 'গড় অর্ডার মূল্য',
      value: formatTaka(stats.avgOrderValue),
      delta: prevPeriodStats ? computeDeltaPct(stats.avgOrderValue, prevPeriodStats.aov) : null,
      accent: 'text-[#F4F1EA]',
    },
    {
      label: 'ডেলিভারি হার',
      value: `${stats.deliveryRatePct}%`,
      delta: prevPeriodStats
        ? computeDeltaPct(stats.deliveryRatePct, prevPeriodStats.deliveryRate)
        : null,
      accent: 'text-[#22D3EE]',
    },
  ];

  const funnelSteps = [
    {
      label: 'অর্ডার তৈরি',
      count: stats.totalOrders,
      pct: stats.totalOrders > 0 ? 100 : 0,
      barClass: 'bg-white/45',
    },
    {
      label: 'পেমেন্ট সম্পন্ন',
      count: stats.paidOrders,
      pct: stats.totalOrders > 0 ? Math.round((stats.paidOrders / stats.totalOrders) * 100) : 0,
      barClass: 'bg-[#22D3EE]',
    },
    {
      label: 'ডেলিভারি সম্পন্ন',
      count: stats.deliveredOrders,
      pct:
        stats.totalOrders > 0 ? Math.round((stats.deliveredOrders / stats.totalOrders) * 100) : 0,
      barClass: 'bg-[#2DD4BF]',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header + Date Filter Chips + Export */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">অ্যানালিটিক্স</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            বাস্তব অর্ডার ও পেমেন্ট ডেটা থেকে তুলনা, কনভার্সন ফানেল ও প্রোডাক্ট বিশ্লেষণ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={stats.dailySeries.length === 0}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.10] bg-[#12181F] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/45 hover:text-[#2DD4BF] disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.10] bg-[#12181F] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/45 hover:text-[#2DD4BF]"
          >
            <FileJson className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Date Range Presets */}
      <div className="admin-no-scrollbar flex gap-2 overflow-x-auto pb-0.5 sm:flex-wrap">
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

      {/* GA4 Connected Card OR "GA4 যুক্ত নয়" CTA Banner */}
      {hasRealGa ? (
        <section className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#2DD4BF]/25 bg-[#12181F] p-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                Google Analytics (GA4) সক্রিয়
              </h2>
              <span className="rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#2DD4BF]">
                {cleanGaId}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-[#9AA7B0]">
              ভিজিটর, পেজভিউ ও ট্রাফিক সোর্স দেখতে সরাসরি Google Analytics ড্যাশবোর্ড খুলুন।
            </p>
          </div>
          <a
            href="https://analytics.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-4 py-2 text-[13px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/20"
          >
            <span>GA4 খুলুন</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </section>
      ) : (
        <section className="flex flex-col justify-between gap-3 rounded-[18px] border border-[#E9A426]/35 bg-[#E9A426]/10 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E9A426]" aria-hidden="true" />
            <div>
              <p className="font-display text-[14px] font-bold text-[#F4F1EA]">
                GA4 যুক্ত নয় — ভিজিটর ট্র্যাকিং বন্ধ আছে
              </p>
              <p className="mt-0.5 text-[12px] text-[#E9A426]">
                পাবলিক ভিজিটর ও ট্রাফিক রিপোর্ট পেতে সাইট সেটিংসে Google Analytics ID (G-...) বসান।
              </p>
            </div>
          </div>
          {onOpenGaSettings && (
            <button
              type="button"
              onClick={onOpenGaSettings}
              className="bg-gradient-accent inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] px-4 py-2 text-[13px] font-bold text-[#0B0F14]"
            >
              GA4 যুক্ত করুন
            </button>
          )}
        </section>
      )}

      {/* Period Comparison KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {comparisonCards.map((card) => (
          <div
            key={card.label}
            className="rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4"
          >
            <p className="text-[12px] font-medium text-[#9AA7B0]">{card.label}</p>
            <p
              className={`font-display mt-2 text-[22px] font-extrabold tabular-nums ${card.accent}`}
            >
              {card.value}
            </p>
            {card.delta !== null && range !== 'all' ? (
              <p
                className={`mt-1.5 inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums ${
                  card.delta >= 0 ? 'text-[#2DD4BF]' : 'text-[#F87171]'
                }`}
              >
                {card.delta >= 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {card.delta >= 0 ? `+${card.delta}%` : `${card.delta}%`} আগের সময়ের তুলনায়
                </span>
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-[#9AA7B0]/70">নির্বাচিত সময়কাল</p>
            )}
          </div>
        ))}
      </div>

      {stats.totalOrders === 0 ? (
        <AdminEmptyState
          icon={BarChart3}
          title="এই সময়ে কোনো অর্ডার নেই"
          description="নির্বাচিত সময়ের মধ্যে কোনো অর্ডার রেকর্ড পাওয়া যায়নি। অন্য সময়সীমা বেছে দেখুন।"
        />
      ) : (
        <div className="space-y-5">
          {/* Wide Daily Revenue Chart + Status Donut */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <section className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                    দৈনিক আয় (পেইড ও ডেলিভার্ড)
                  </h2>
                  <p className="font-display mt-1 text-[24px] font-extrabold text-[#E9A426] tabular-nums">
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

              <div className="admin-no-scrollbar mt-6 overflow-x-auto pb-1">
                <div
                  className="flex h-[180px] items-end gap-1.5 sm:gap-2"
                  style={{
                    minWidth:
                      stats.dailySeries.length > 14 ? `${stats.dailySeries.length * 26}px` : '100%',
                  }}
                >
                  {stats.dailySeries.map((point) => {
                    const heightPct =
                      maxDailyRevenue > 0
                        ? Math.max(
                            point.revenue > 0 ? 10 : 3,
                            Math.round((point.revenue / maxDailyRevenue) * 100)
                          )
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

            {/* Status Donut */}
            <section className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-4">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">অর্ডার স্ট্যাটাস</h2>

              <div className="my-4 flex items-center justify-center">
                <div className="relative h-[146px] w-[146px]">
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
                    <span className="font-display text-[22px] font-extrabold text-[#F4F1EA] tabular-nums">
                      {stats.totalOrders}
                    </span>
                    <span className="text-[11px] text-[#9AA7B0]">মোট অর্ডার</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-white/[0.06] pt-3.5 text-[12px]">
                {donutSegments
                  .filter((s) => s.key !== 'refunded' || s.count > 0)
                  .map((seg) => (
                    <div key={seg.key} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[#9AA7B0]">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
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

          {/* Conversion Funnel + Top Products + Payment Split */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Real Order Conversion Funnel */}
            <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-4">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                অর্ডার কনভার্সন ফানেল
              </h2>
              <p className="mt-1 text-[12px] text-[#9AA7B0]">
                অর্ডার তৈরি থেকে ডেলিভারি পর্যন্ত বাস্তব রূপান্তর
              </p>

              <div className="mt-5 space-y-4">
                {funnelSteps.map((step) => (
                  <div key={step.label}>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-[#F4F1EA]">{step.label}</span>
                      <span className="font-display font-bold text-[#9AA7B0] tabular-nums">
                        {step.count} ({step.pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#0B0F14]">
                      <div
                        style={{ width: `${Math.max(step.count > 0 ? 6 : 0, step.pct)}%` }}
                        className={`h-full rounded-full ${step.barClass}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Top Products */}
            <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-4">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">শীর্ষ প্রোডাক্ট</h2>

              {stats.topProducts.length === 0 ? (
                <p className="mt-4 text-[13px] text-[#9AA7B0]">
                  এই সময়ে কোনো পেইড প্রোডাক্ট বিক্রি হয়নি।
                </p>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {stats.topProducts.slice(0, 5).map((item) => {
                    const widthPct = Math.max(
                      6,
                      Math.round((item.revenue / topProductMaxRev) * 100)
                    );
                    return (
                      <div key={item.productKey}>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[13px] font-semibold text-[#F4F1EA]">
                            {item.productName}
                          </span>
                          <span className="shrink-0 text-[12px] tabular-nums">
                            <span className="text-[#9AA7B0]">{item.units} · </span>
                            <span className="font-display font-bold text-[#E9A426]">
                              {formatTaka(item.revenue)}
                            </span>
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#0B0F14]">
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

            {/* Payment Split */}
            <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-4">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">পেমেন্ট মেথড</h2>
              <p className="mt-1 text-[12px] text-[#9AA7B0]">bKash, Nagad, Rocket ও Upay</p>

              <div className="mt-5 space-y-3.5">
                {stats.paymentSplit.map((m) => {
                  const pct =
                    m.count > 0 ? Math.max(8, Math.round((m.count / maxMethodCount) * 100)) : 0;
                  return (
                    <div key={m.id}>
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-display font-bold text-[#F4F1EA]">{m.label}</span>
                        <span className="font-semibold text-[#9AA7B0] tabular-nums">
                          {m.count}টি
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#0B0F14]">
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

      {/* Zero-PII Visitor Funnel & Hero A/B Comparison */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Site-wide Zero-PII Funnel */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-[16px] font-bold text-[#F4F1EA]">
                <MousePointerClick className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                <span>ভিজিটর কনভার্সন ফানেল (Zero-PII)</span>
              </h2>
              <p className="mt-1 text-[12px] text-[#9AA7B0]">
                ভিজিটর কোনো ব্যক্তিগত তথ্য ছাড়াই ক্লিক ও কনভার্সন গণনা (সর্বোচ্চ ২,০০০ ইভেন্ট)
              </p>
            </div>
            <span className="rounded-full border border-white/[0.08] bg-[#0B0F14] px-2.5 py-0.5 text-[11px] font-bold text-[#9AA7B0] tabular-nums">
              {scopedEvents.length} ইভেন্ট
            </span>
          </div>

          {scopedEvents.length === 0 ? (
            <p className="mt-5 text-[13px] text-[#9AA7B0]">
              এখনো কোনো পাবলিক ক্লিক/ভিউ ইভেন্ট জমা হয়নি। ভিজিটর পেজ দেখলে ও বাটনে ক্লিক করলে এখানে ফানেল দেখাবে।
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {visitorFunnel.map((step) => {
                const maxCount = Math.max(1, visitorFunnel[0]?.count ?? 1, step.count);
                const widthPct = step.count > 0 ? Math.max(6, Math.round((step.count / maxCount) * 100)) : 0;
                return (
                  <div key={step.id}>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-semibold text-[#F4F1EA]">{step.labelBn}</span>
                      <span className="font-mono font-bold text-[#9AA7B0] tabular-nums">
                        {step.count} {visitorFunnel[0]?.count > 0 ? `(${step.rateFromViewsPct}%)` : ''}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#0B0F14]">
                      {widthPct > 0 && (
                        <div
                          style={{ width: `${widthPct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE]"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Hero A/B Test Comparison */}
        <section className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-[16px] font-bold text-[#F4F1EA]">
                  <FlaskConical className="h-4 w-4 text-[#E9A426]" aria-hidden="true" />
                  <span>হিরো A/B টেস্ট (৫০/৫০ স্প্লিট)</span>
                </h2>
                <p className="mt-1 text-[12px] text-[#9AA7B0]">
                  প্রতি ভ্যারিয়েন্টে কমপক্ষে {abSummary.minViewsRequired} ভিউ হলে তবেই পরিসংখ্যানগত বিজয়ী দেখানো হবে
                </p>
              </div>
              <button
                type="button"
                onClick={openAbEditor}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3 py-1.5 text-[12px] font-bold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ভ্যারিয়েন্ট B এডিট</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-[14px] border border-white/[0.08] bg-[#0B0F14] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-[#2DD4BF]">ভ্যারিয়েন্ট A (মূল)</span>
                  {abSummary.winner === 'A' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#2DD4BF] px-2 py-0.5 text-[10px] font-extrabold text-[#0B0F14]">
                      <Trophy className="h-3 w-3" aria-hidden="true" />
                      বিজয়ী
                    </span>
                  )}
                </div>
                <p className="font-display mt-2 text-[22px] font-extrabold text-[#F4F1EA] tabular-nums">
                  {abSummary.variantA.ctrPct}%{' '}
                  <span className="text-[11.5px] font-medium text-[#9AA7B0]">CTR</span>
                </p>
                <p className="mt-1 text-[11.5px] text-[#9AA7B0] tabular-nums">
                  ভিউ: {abSummary.variantA.views} · CTA: {abSummary.variantA.ctaClicks} · অর্ডার:{' '}
                  {abSummary.variantA.purchases}
                </p>
              </div>

              <div className="rounded-[14px] border border-white/[0.08] bg-[#0B0F14] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-[#E9A426]">
                    ভ্যারিয়েন্ট B {variantBConfigured ? '(চালু)' : '(বন্ধ)'}
                  </span>
                  {abSummary.winner === 'B' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E9A426] px-2 py-0.5 text-[10px] font-extrabold text-[#0B0F14]">
                      <Trophy className="h-3 w-3" aria-hidden="true" />
                      বিজয়ী
                    </span>
                  )}
                </div>
                <p className="font-display mt-2 text-[22px] font-extrabold text-[#F4F1EA] tabular-nums">
                  {abSummary.variantB.ctrPct}%{' '}
                  <span className="text-[11.5px] font-medium text-[#9AA7B0]">CTR</span>
                </p>
                <p className="mt-1 text-[11.5px] text-[#9AA7B0] tabular-nums">
                  ভিউ: {abSummary.variantB.views} · CTA: {abSummary.variantB.ctaClicks} · অর্ডার:{' '}
                  {abSummary.variantB.purchases}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/80 px-3.5 py-2.5 text-[12px] text-[#9AA7B0]">
            {abSummary.hasMinimumSample ? (
              abSummary.winner === 'tie' ? (
                <span>
                  উভয় ভ্যারিয়েন্টের ফলাফল প্রায় সমান ({abSummary.variantA.ctrPct}% বনাম{' '}
                  {abSummary.variantB.ctrPct}%)।
                </span>
              ) : (
                <span className="font-semibold text-[#2DD4BF]">
                  ভ্যারিয়েন্ট {abSummary.winner} কমপক্ষে {abSummary.minViewsRequired} ভিউয়ের ভিত্তিতে এগিয়ে
                  আছে।
                </span>
              )
            ) : (
              <span>
                পর্যাপ্ত ডেটা এখনো সংগ্রহ হয়নি — নির্ভরযোগ্য তুলনার জন্য প্রতি ভ্যারিয়েন্টে{' '}
                {abSummary.minViewsRequired} ভিউ দরকার (A: {abSummary.variantA.views}/
                {abSummary.minViewsRequired}, B: {abSummary.variantB.views}/{abSummary.minViewsRequired})।
              </span>
            )}
          </div>
        </section>
      </div>

      {/* Per-Page Click Breakdown (Collapsed by Default) */}
      <AdminCollapsible
        title="পেজ ও প্রোডাক্ট অনুযায়ী ক্লিক ব্রেকডাউন"
        subtitle="কোন পেজ থেকে কয়টি ভিউ, WhatsApp, ডেমো ও কোট এসেছে"
        badge={`${pageClickBreakdown.length} পেজ`}
        defaultOpen={false}
      >
        {pageClickBreakdown.length === 0 ? (
          <p className="text-[13px] text-[#9AA7B0]">এখনো কোনো পেজ ইভেন্ট নেই।</p>
        ) : (
          <div className="admin-no-scrollbar overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[#9AA7B0]">
                  <th className="py-2 pr-3 font-semibold">পেজ পাথ</th>
                  <th className="px-2 py-2 font-semibold tabular-nums">ভিউ</th>
                  <th className="px-2 py-2 font-semibold tabular-nums">CTA</th>
                  <th className="px-2 py-2 font-semibold tabular-nums">WhatsApp</th>
                  <th className="px-2 py-2 font-semibold tabular-nums">ডেমো</th>
                  <th className="px-2 py-2 font-semibold tabular-nums">কোট</th>
                  <th className="px-2 py-2 font-semibold tabular-nums">অর্ডার</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] tabular-nums">
                {pageClickBreakdown.map((row) => (
                  <tr key={row.key}>
                    <td className="py-2.5 pr-3 font-mono text-[#F4F1EA]">{row.key}</td>
                    <td className="px-2 py-2.5 text-[#9AA7B0]">{row.views}</td>
                    <td className="px-2 py-2.5 text-[#2DD4BF]">{row.cta}</td>
                    <td className="px-2 py-2.5 text-[#25D366]">{row.whatsapp}</td>
                    <td className="px-2 py-2.5 text-[#F4F1EA]">{row.demo}</td>
                    <td className="px-2 py-2.5 text-[#E9A426]">{row.quote}</td>
                    <td className="px-2 py-2.5 font-bold text-[#2DD4BF]">{row.purchase}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCollapsible>

      {/* Variant B Editor Modal */}
      <AdminModal
        open={abModalOpen}
        title="হিরো ভ্যারিয়েন্ট B এডিট"
        subtitle="চালু করলে ৫০% ভিজিটর মূল হিরোর বদলে ভ্যারিয়েন্ট B দেখতে পাবেন"
        onClose={() => {
          if (!savingAb) setAbModalOpen(false);
        }}
        maxWidthClass="max-w-[620px]"
      >
        <form onSubmit={handleSaveAbConfig} className="space-y-4">
          <div className="flex items-center justify-between rounded-[14px] border border-white/[0.08] bg-[#0B0F14] px-4 py-3">
            <div>
              <p className="text-[13.5px] font-bold text-[#F4F1EA]">ভ্যারিয়েন্ট B সক্রিয় করুন</p>
              <p className="text-[12px] text-[#9AA7B0]">খালি ঘর থাকলে মূল হিরোর লেখা ফলো ব্যাক করবে</p>
            </div>
            <ToggleSwitch
              checked={abDraft.enabled}
              onChange={(next) => setAbDraft((p) => ({ ...p, enabled: next }))}
              label="ভ্যারিয়েন্ট B চালু"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ab-h1-bn" className={adminLabelClass}>
                শিরোনাম প্রথম অংশ (বাংলা)
              </label>
              <input
                id="ab-h1-bn"
                type="text"
                value={abDraft.headlineABn}
                onChange={(e) => setAbDraft((p) => ({ ...p, headlineABn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="ab-h1-en" className={adminLabelClass}>
                Headline Part 1 (EN)
              </label>
              <input
                id="ab-h1-en"
                type="text"
                value={abDraft.headlineAEn}
                onChange={(e) => setAbDraft((p) => ({ ...p, headlineAEn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ab-acc-bn" className={adminLabelClass}>
                হাইলাইট শিরোনাম (বাংলা)
              </label>
              <input
                id="ab-acc-bn"
                type="text"
                value={abDraft.headlineAccentBn}
                onChange={(e) => setAbDraft((p) => ({ ...p, headlineAccentBn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="ab-acc-en" className={adminLabelClass}>
                Accent Headline (EN)
              </label>
              <input
                id="ab-acc-en"
                type="text"
                value={abDraft.headlineAccentEn}
                onChange={(e) => setAbDraft((p) => ({ ...p, headlineAccentEn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ab-sub-bn" className={adminLabelClass}>
                সাবটাইটেল (বাংলা)
              </label>
              <textarea
                id="ab-sub-bn"
                rows={2}
                value={abDraft.subtitleBn}
                onChange={(e) => setAbDraft((p) => ({ ...p, subtitleBn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="ab-sub-en" className={adminLabelClass}>
                Subtitle (EN)
              </label>
              <textarea
                id="ab-sub-en"
                rows={2}
                value={abDraft.subtitleEn}
                onChange={(e) => setAbDraft((p) => ({ ...p, subtitleEn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ab-cta-bn" className={adminLabelClass}>
                প্রাইমারি CTA বাটন (বাংলা)
              </label>
              <input
                id="ab-cta-bn"
                type="text"
                value={abDraft.primaryCtaBn}
                onChange={(e) => setAbDraft((p) => ({ ...p, primaryCtaBn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
            <div>
              <label htmlFor="ab-cta-en" className={adminLabelClass}>
                Primary CTA (EN)
              </label>
              <input
                id="ab-cta-en"
                type="text"
                value={abDraft.primaryCtaEn}
                onChange={(e) => setAbDraft((p) => ({ ...p, primaryCtaEn: e.target.value }))}
                className={adminInputClass}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAbModalOpen(false)}
              className="inline-flex min-h-[42px] cursor-pointer items-center rounded-[12px] border border-white/[0.12] px-4 py-2 text-[13px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={savingAb}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[12px] px-5 py-2 text-[13.5px] font-bold text-[#0B0F14] disabled:opacity-60"
            >
              {savingAb && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>সেভ করুন</span>
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
