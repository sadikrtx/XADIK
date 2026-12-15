import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Circle,
  Clock,
  CreditCard,
  Download,
  FilePlus2,
  KeyRound,
  Mail,
  MessageSquareQuote,
  Package,
  Plus,
  Rocket,
  ShoppingBag,
  Star,
  Ticket,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AdminMessage } from '../../services/adminService';
import type { AlertSettings, Coupon } from '../../types/adminGrowth';
import type { BlogPost } from '../../types/blog';
import { hasOwnerConfiguredReferralRates } from '../../types/growthCampaigns';
import type { Order } from '../../types/order';
import type { Product } from '../../types/product';
import type { PortfolioProject } from '../../types/project';
import type { Review } from '../../types/review';
import type { PayVerifySettings } from '../../types/payverify';
import type { SiteSettings } from '../../types/settings';
import {
  filterOrdersByDateRange,
  type AdminDateRange,
  type AgingProcessingOrder,
} from '../../utils/adminGrowth';
import { formatOrderDate, formatTaka } from '../../utils/format';
import {
  AdminCollapsible,
  AdminEmptyState,
  OrderStatusPill,
  type AdminTabId,
} from './adminUi';

export interface AdminNavOptions {
  section?: string;
  openCreate?: boolean;
  openAffiliates?: boolean;
}

interface AdminDashboardProps {
  orders: Order[];
  messages: AdminMessage[];
  products: Product[];
  projects: PortfolioProject[];
  reviews: Review[];
  coupons: Coupon[];
  posts: BlogPost[];
  settings: SiteSettings;
  payverify: PayVerifySettings;
  alertSettings: AlertSettings;
  agingOrders: AgingProcessingOrder[];
  lowStockProducts: Array<{ product: Product; unusedCount: number }>;
  followUpCount: number;
  pendingQuestionsCount: number;
  configuredHealthUrlsCount?: number;
  updatesCount?: number;
  pendingPayoutsCount?: number;
  campaignsCount?: number;
  landingPagesCount?: number;
  abTestEnabled?: boolean;
  onNavigate: (tab: AdminTabId, options?: AdminNavOptions) => void;
  onOpenOrder: (orderId: string) => void;
  onOpenFollowUpOrders: () => void;
  onOpenMessage: (messageId: string) => void;
}

const DATE_RANGE_CHIPS: Array<{ id: AdminDateRange; label: string }> = [
  { id: 'today', label: 'আজ' },
  { id: '7d', label: '৭ দিন' },
  { id: '30d', label: '৩০ দিন' },
  { id: 'all', label: 'সব' },
];

function isValidGaId(value?: string): boolean {
  const clean = (value ?? '').trim();
  return /^(G-[A-Z0-9]{4,}|GT-[A-Z0-9]{4,}|AW-[0-9]{4,})$/i.test(clean);
}

export function AdminDashboard({
  orders,
  messages,
  products,
  projects,
  reviews,
  coupons,
  posts,
  settings,
  payverify,
  alertSettings,
  agingOrders,
  lowStockProducts,
  followUpCount,
  pendingQuestionsCount,
  configuredHealthUrlsCount = 0,
  updatesCount = 0,
  pendingPayoutsCount = 0,
  campaignsCount = 0,
  landingPagesCount = 0,
  abTestEnabled = false,
  onNavigate,
  onOpenOrder,
  onOpenFollowUpOrders,
  onOpenMessage,
}: AdminDashboardProps) {
  const [dateRange, setDateRange] = useState<AdminDateRange>('all');
  const [chartDays, setChartDays] = useState<7 | 30>(7);

  const rangedOrders = useMemo(
    () => filterOrdersByDateRange(orders, dateRange),
    [orders, dateRange]
  );

  const totalOrders = rangedOrders.length;
  const deliveredCount = rangedOrders.filter((o) => o.status === 'delivered').length;
  const processingCount = rangedOrders.filter((o) => o.status === 'paid').length;
  const pendingCount = rangedOrders.filter((o) => o.status === 'pending').length;
  const failedCount = rangedOrders.filter((o) => o.status === 'failed').length;
  const refundedCount = rangedOrders.filter((o) => o.status === 'refunded').length;

  const totalSales = rangedOrders
    .filter((o) => o.status === 'paid' || o.status === 'delivered')
    .reduce((sum, o) => sum + (Number.isFinite(o.amount) ? o.amount : 0), 0);

  const unpricedProductsCount = useMemo(
    () => products.filter((p) => !Number.isFinite(p.price) || p.price <= 0).length,
    [products]
  );

  const activeProductsCount = products.filter((p) => p.active).length;
  const activeProjectsCount = projects.filter((p) => p.active).length;
  const unreadMessages = messages.filter((m) => m.status === 'unread').length;
  const pendingReviews = reviews.filter((r) => r.status === 'pending').length;
  const approvedReviews = reviews.filter((r) => r.status === 'approved').length;

  const latestOrders = orders.slice(0, 5);
  const latestMessages = messages.slice(0, 3);

  // Real 12-item Launch Checklist — zero fake flags, computed strictly from live Firestore data
  const launchChecklist = useMemo(() => {
    const filledSocials = Object.values(settings.socials ?? {}).filter(
      (v) => typeof v === 'string' && v.trim().length > 0
    ).length;

    return [
      {
        id: 'product-prices',
        label: 'সব প্রোডাক্টের দাম সেট করা',
        done: products.length > 0 && unpricedProductsCount === 0,
        hint:
          unpricedProductsCount > 0
            ? `${unpricedProductsCount}টি বাকি`
            : products.length === 0
              ? 'প্রোডাক্ট যোগ করুন'
              : 'সম্পন্ন',
        onClick: () => onNavigate('products'),
      },
      {
        id: 'payverify',
        label: 'PayVerify চালু ও Worker URL যুক্ত',
        done: payverify.enabled && payverify.deliveryWorkerUrl.trim().length > 0,
        hint: payverify.enabled ? 'চালু' : 'বন্ধ আছে',
        onClick: () => onNavigate('payverify-settings'),
      },
      {
        id: 'logo',
        label: 'সাইট লোগো সেট করা',
        done: Boolean(settings.siteLogoUrl?.trim()),
        hint: settings.siteLogoUrl?.trim() ? 'সেট আছে' : 'বাকি',
        onClick: () => onNavigate('site-settings', { section: 'brand' }),
      },
      {
        id: 'hero-photo',
        label: 'হিরো সেকশন ছবি সেট করা',
        done: Boolean(settings.heroPhotoUrl?.trim()),
        hint: settings.heroPhotoUrl?.trim() ? 'সেট আছে' : 'বাকি',
        onClick: () => onNavigate('site-settings', { section: 'hero' }),
      },
      {
        id: 'about-photo',
        label: 'আমার সম্পর্কে ছবি সেট করা',
        done: Boolean(settings.aboutPhotoUrl?.trim()),
        hint: settings.aboutPhotoUrl?.trim() ? 'সেট আছে' : 'বাকি',
        onClick: () => onNavigate('site-settings', { section: 'about' }),
      },
      {
        id: 'contact-socials',
        label: 'ইমেইল ও কমপক্ষে ২টি সোশ্যাল লিংক',
        done: Boolean(settings.contactEmail?.trim()) && filledSocials >= 2,
        hint: `${filledSocials}টি লিংক`,
        onClick: () => onNavigate('site-settings', { section: 'contact' }),
      },
      {
        id: 'ga4',
        label: 'Google Analytics (GA4) যুক্ত করা',
        done: isValidGaId(settings.googleAnalyticsId),
        hint: isValidGaId(settings.googleAnalyticsId) ? 'যুক্ত' : 'যুক্ত নয়',
        onClick: () => onNavigate('site-settings', { section: 'analytics' }),
      },
      {
        id: 'refund-policy',
        label: 'রিফান্ড পলিসি লেখা',
        done: Boolean(
          (settings.refundPolicyBn ?? '').trim() || (settings.refundPolicyEn ?? '').trim()
        ),
        hint:
          (settings.refundPolicyBn ?? '').trim() || (settings.refundPolicyEn ?? '').trim()
            ? 'যুক্ত'
            : 'বাকি',
        onClick: () => onNavigate('site-settings', { section: 'refund' }),
      },
      {
        id: 'first-coupon',
        label: 'প্রথম ডিসকাউন্ট কুপন তৈরি',
        done: coupons.length > 0,
        hint: coupons.length > 0 ? `${coupons.length}টি কুপন` : 'বাকি',
        onClick: () => onNavigate('coupons', { openCreate: true }),
      },
      {
        id: 'first-order',
        label: 'প্রথম পেইড বা ডেলিভার্ড অর্ডার',
        done: orders.some((o) => o.status === 'paid' || o.status === 'delivered'),
        hint: orders.some((o) => o.status === 'paid' || o.status === 'delivered')
          ? 'সম্পন্ন'
          : 'অপেক্ষমাণ',
        onClick: () => onNavigate('orders'),
      },
      {
        id: 'blog-ready',
        label: 'প্রথম ব্লগ পোস্ট বা নেভ সেটিংস',
        done: posts.some((p) => p.published) || settings.showBlogInNav === false,
        hint: posts.some((p) => p.published)
          ? `${posts.filter((p) => p.published).length}টি প্রকাশিত`
          : 'সেটিংস দেখুন',
        onClick: () => onNavigate('blog'),
      },
      {
        id: 'alert-channel',
        label: 'অ্যালার্ট চ্যানেল (Webhook বা ইমেইল)',
        done: Boolean(
          alertSettings.webhookUrl.trim() ||
            (alertSettings.emailAlertEnabled && (alertSettings.alertEmail ?? '').trim())
        ),
        hint:
          alertSettings.webhookUrl.trim() ||
          (alertSettings.emailAlertEnabled && (alertSettings.alertEmail ?? '').trim())
            ? 'সক্রিয়'
            : 'সেট করা নেই',
        onClick: () => onNavigate('alerts'),
      },
      {
        id: 'demo-urls',
        label: 'ডেমো URL বসানো',
        done: products.some((p) => Boolean(p.demoUrl?.trim())),
        hint: (() => {
          const ownCount = products.filter((p) => p.category === 'own').length;
          const demoCount = products.filter((p) => Boolean(p.demoUrl?.trim())).length;
          if (demoCount > 0) {
            return ownCount > 0 ? `${demoCount}/${ownCount} যুক্ত` : `${demoCount}টি যুক্ত`;
          }
          return 'বাকি';
        })(),
        onClick: () => onNavigate('products'),
      },
      {
        id: 'voice-demo-url',
        label: 'ভয়েস ডেমো URL',
        done: Boolean(settings.voiceDemoUrl?.trim()),
        hint: settings.voiceDemoUrl?.trim() ? 'যুক্ত' : 'বাকি',
        onClick: () => onNavigate('site-settings', { section: 'proof-tools' }),
      },
      {
        id: 'ai-chat-endpoint',
        label: 'AI চ্যাট এন্ডপয়েন্ট',
        done: Boolean(settings.aiChatEndpoint?.trim()),
        hint: settings.aiChatEndpoint?.trim() ? 'যুক্ত' : 'FAQ মোড',
        onClick: () => onNavigate('site-settings', { section: 'ai-chat' }),
      },
      {
        id: 'quote-pricing',
        label: 'কোট বিল্ডার মূল্য সেট',
        done: Boolean(
          settings.quoteSettings &&
            (Object.values(settings.quoteSettings.basePrices ?? {}).some((v) => v > 0) ||
              (settings.quoteSettings.features ?? []).some((f) => f.price > 0))
        ),
        hint:
          settings.quoteSettings &&
          (Object.values(settings.quoteSettings.basePrices ?? {}).some((v) => v > 0) ||
            (settings.quoteSettings.features ?? []).some((f) => f.price > 0))
            ? 'সেট আছে'
            : 'বাকি',
        onClick: () => onNavigate('site-settings', { section: 'quote-settings' }),
      },
      {
        id: 'status-health-urls',
        label: 'সিস্টেম স্ট্যাটাস হেলথ URL যুক্ত',
        done: configuredHealthUrlsCount > 0,
        hint: configuredHealthUrlsCount > 0 ? `${configuredHealthUrlsCount}/7 সেট` : 'বাকি',
        onClick: () => onNavigate('status'),
      },
      {
        id: 'changelog-roadmap',
        label: 'প্রথম আপডেট বা রোডম্যাপ যুক্ত',
        done: updatesCount > 0,
        hint: updatesCount > 0 ? `${updatesCount}টি আইটেম` : 'বাকি',
        onClick: () => onNavigate('updates'),
      },
      {
        id: 'onboarding-steps',
        label: 'প্রোডাক্ট অনবোর্ডিং ধাপ যুক্ত',
        done: products.some((p) => (p.onboardingSteps?.length ?? 0) > 0),
        hint: (() => {
          const count = products.filter((p) => (p.onboardingSteps?.length ?? 0) > 0).length;
          return count > 0 ? `${count}টি প্রোডাক্ট` : 'বাকি';
        })(),
        onClick: () => onNavigate('products'),
      },
      {
        id: 'renewal-channels',
        label: 'রিনিউয়াল রিমাইন্ডার চ্যানেল সেটিংস',
        done: Boolean(settings.renewalSettings),
        hint: settings.renewalSettings ? 'সেট আছে' : 'কিউ অনলি',
        onClick: () => onNavigate('site-settings', { section: 'renewal-channels' }),
      },
      {
        id: 'referral-settings',
        label: 'রেফারেল ও প্রথম অর্ডার কুপন সেট',
        done:
          hasOwnerConfiguredReferralRates(settings.referralSettings).anyConfigured ||
          Boolean(
            settings.firstOrderCouponSettings?.enabled &&
              (settings.firstOrderCouponSettings?.value ?? 0) > 0
          ),
        hint: hasOwnerConfiguredReferralRates(settings.referralSettings).anyConfigured
          ? 'হার সেট'
          : 'ট্র্যাকিং অনলি',
        onClick: () => onNavigate('site-settings', { section: 'referral-settings' }),
      },
      {
        id: 'first-campaign',
        label: 'প্রথম ফ্ল্যাশ সেল বা বান্ডেল',
        done: campaignsCount > 0,
        hint: campaignsCount > 0 ? `${campaignsCount}টি` : 'বাকি',
        onClick: () => onNavigate('campaigns', { openCreate: true }),
      },
      {
        id: 'story-timeline',
        label: 'আমার গল্প টাইমলাইন যুক্ত',
        done: (settings.storyTimeline?.length ?? 0) > 0,
        hint: (settings.storyTimeline?.length ?? 0) > 0 ? `${settings.storyTimeline?.length}টি অধ্যায়` : 'বাকি',
        onClick: () => onNavigate('story'),
      },
      {
        id: 'landing-pages',
        label: 'SEO ল্যান্ডিং পেজ তৈরি',
        done: landingPagesCount > 0,
        hint: landingPagesCount > 0 ? `${landingPagesCount}টি পেজ` : 'বাকি',
        onClick: () => onNavigate('landing-pages'),
      },
      {
        id: 'ab-hero',
        label: 'Hero A/B ভ্যারিয়েন্ট B সেট',
        done: abTestEnabled,
        hint: abTestEnabled ? 'চালু' : 'বাকি',
        onClick: () => onNavigate('analytics'),
      },
      {
        id: 'json-backup',
        label: 'সাইট সেটিংস JSON ব্যাকআপ',
        done: Boolean(settings.lastBackupAt),
        hint: settings.lastBackupAt ? 'নেওয়া আছে' : 'বাকি',
        onClick: () => onNavigate('site-settings', { section: 'backup' }),
      },
    ];
  }, [
    settings,
    products,
    unpricedProductsCount,
    payverify.enabled,
    payverify.deliveryWorkerUrl,
    coupons.length,
    orders,
    posts,
    alertSettings,
    configuredHealthUrlsCount,
    updatesCount,
    campaignsCount,
    landingPagesCount,
    abTestEnabled,
    onNavigate,
  ]);

  const checklistDoneCount = launchChecklist.filter((i) => i.done).length;
  const checklistPct = Math.round((checklistDoneCount / launchChecklist.length) * 100);

  // Real 7/30-day daily revenue mini bar chart
  const revenueBars = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const buckets: Array<{ key: string; label: string; amount: number; count: number }> = [];
    const indexByKey = new Map<string, number>();

    for (let i = chartDays - 1; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86_400_000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
      }).format(d);
      indexByKey.set(key, buckets.length);
      buckets.push({ key, label, amount: 0, count: 0 });
    }

    for (const order of orders) {
      if (order.status !== 'paid' && order.status !== 'delivered') continue;
      const ms = order.createdAt ? order.createdAt.getTime() : 0;
      if (!Number.isFinite(ms) || ms <= 0) continue;
      const d = new Date(ms);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const idx = indexByKey.get(key);
      if (idx !== undefined) {
        buckets[idx].amount += Number.isFinite(order.amount) ? order.amount : 0;
        buckets[idx].count += 1;
      }
    }

    const maxAmount = buckets.reduce((max, b) => Math.max(max, b.amount), 0);
    const totalAmount = buckets.reduce((sum, b) => sum + b.amount, 0);
    return { buckets, maxAmount, totalAmount };
  }, [orders, chartDays]);

  const backupReminderDays = settings.backupReminderDays ?? 14;
  const backupOverdue =
    Boolean(settings.lastBackupAt) &&
    Date.now() - (settings.lastBackupAt ?? 0) > backupReminderDays * 86_400_000;

  const hasWarnings =
    unpricedProductsCount > 0 ||
    !payverify.enabled ||
    agingOrders.length > 0 ||
    lowStockProducts.length > 0 ||
    followUpCount > 0 ||
    pendingPayoutsCount > 0 ||
    backupOverdue;

  const todayFormatted = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const kpiCards = [
    {
      label: 'মোট বিক্রি',
      value: formatTaka(totalSales),
      meta: `${deliveredCount} ডেলিভার্ড`,
      icon: Banknote,
      valueClass: 'text-[#E9A426]',
      iconBg: 'bg-[#E9A426]/12 text-[#E9A426]',
      targetTab: 'orders' as AdminTabId,
    },
    {
      label: 'মোট অর্ডার',
      value: String(totalOrders),
      meta: `${processingCount} প্রসেসিং বাকি`,
      icon: ShoppingBag,
      valueClass: processingCount > 0 ? 'text-[#2DD4BF]' : 'text-[#F4F1EA]',
      iconBg: 'bg-[#2DD4BF]/12 text-[#2DD4BF]',
      targetTab: 'orders' as AdminTabId,
    },
    {
      label: 'প্রোডাক্ট ও প্রজেক্ট',
      value: `${activeProductsCount} / ${activeProjectsCount}`,
      meta: `মোট ${products.length} প্রোডাক্ট · ${projects.length} প্রজেক্ট`,
      icon: Package,
      valueClass: 'text-[#F4F1EA]',
      iconBg: 'bg-[#22D3EE]/12 text-[#22D3EE]',
      targetTab: 'products' as AdminTabId,
    },
    {
      label: 'ইনবক্স ও রিভিউ',
      value: String(unreadMessages + pendingReviews + pendingQuestionsCount),
      meta: `${unreadMessages} মেসেজ · ${pendingReviews} রিভিউ · ${pendingQuestionsCount} প্রশ্ন`,
      icon: Mail,
      valueClass:
        unreadMessages + pendingReviews + pendingQuestionsCount > 0
          ? 'text-[#2DD4BF]'
          : 'text-[#F4F1EA]',
      iconBg: 'bg-[#2DD4BF]/12 text-[#2DD4BF]',
      targetTab: (unreadMessages > 0
        ? 'messages'
        : pendingReviews > 0
          ? 'reviews'
          : 'questions') as AdminTabId,
    },
  ];

  const statusBreakdown = [
    { label: 'ডেলিভার্ড', count: deliveredCount, barClass: 'bg-[#2DD4BF]', textClass: 'text-[#2DD4BF]' },
    { label: 'প্রসেসিং', count: processingCount, barClass: 'bg-[#22D3EE]', textClass: 'text-[#22D3EE]' },
    { label: 'পেন্ডিং', count: pendingCount, barClass: 'bg-[#E9A426]', textClass: 'text-[#E9A426]' },
    { label: 'ফেইলড', count: failedCount, barClass: 'bg-[#F87171]', textClass: 'text-[#F87171]' },
    ...(refundedCount > 0
      ? [{ label: 'রিফান্ডেড', count: refundedCount, barClass: 'bg-white/40', textClass: 'text-[#9AA7B0]' }]
      : []),
  ];

  return (
    <div className="space-y-5">
      {/* Header + Quick Create Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[12px] font-medium text-[#9AA7B0] tabular-nums">{todayFormatted}</p>
          <h1 className="font-display mt-1 text-[24px] font-extrabold tracking-[-0.02em] text-[#F4F1EA] sm:text-[26px]">
            ড্যাশবোর্ড ওভারভিউ
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            স্টোরের অর্ডার, বিক্রি, লঞ্চ প্রস্তুতি ও ইনবক্সের রিয়েল-টাইম অবস্থা
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('products', { openCreate: true })}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] bg-gradient-accent px-3.5 py-2 text-[13px] font-bold text-[#0B0F14] transition-opacity hover:opacity-95"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>নতুন প্রোডাক্ট</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('coupons', { openCreate: true })}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
          >
            <Ticket className="h-4 w-4 text-[#E9A426]" aria-hidden="true" />
            <span>নতুন কুপন</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('blog', { openCreate: true })}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
          >
            <FilePlus2 className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            <span>ব্লগ পোস্ট</span>
          </button>
        </div>
      </div>

      {/* Warning Strip — Blockers + Operational Alerts */}
      {hasWarnings && (
        <section
          aria-label="জরুরি সতর্কতা"
          className="rounded-[20px] border border-[#E9A426]/35 bg-[#E9A426]/10 p-4 sm:p-5"
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#E9A426]/20 text-[#E9A426]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                দৃষ্টি দেওয়া প্রয়োজন
              </h2>
              <p className="text-[12px] text-[#E9A426]">
                লাইভ স্টোর ও অর্ডার সচল রাখতে নিচের বিষয়গুলো দ্রুত সমাধান করুন
              </p>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {unpricedProductsCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#E9A426]/30 bg-[#0B0F14]/75 px-3.5 py-3 text-left transition-colors hover:border-[#E9A426]/65"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <Package className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#F4F1EA] tabular-nums">
                      {unpricedProductsCount}টি প্রোডাক্টের দাম সেট হয়নি
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#E9A426]">
                      দাম ০ টাকা থাকলে প্রোডাক্ট চালু করা যাবে না
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
              </button>
            )}

            {!payverify.enabled && (
              <button
                type="button"
                onClick={() => onNavigate('payverify-settings')}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#E9A426]/30 bg-[#0B0F14]/75 px-3.5 py-3 text-left transition-colors hover:border-[#E9A426]/65"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#F4F1EA]">
                      PayVerify বন্ধ — পেমেন্ট চালু নেই
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#E9A426]">
                      চেকআউট সচল করতে PayVerify সেটিংস কনফিগার করুন
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
              </button>
            )}

            {agingOrders.map((item) => (
              <button
                key={`aging-${item.order.orderId}`}
                type="button"
                onClick={() => onOpenOrder(item.order.orderId)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#E9A426]/25 bg-[#0B0F14]/70 px-3.5 py-3 text-left transition-colors hover:border-[#E9A426]/60"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#F4F1EA] tabular-nums">
                      {item.order.orderId} · {item.order.productName}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#E9A426] tabular-nums">
                      {item.hoursWaiting} ঘণ্টা ধরে প্রসেসিংয়ে অপেক্ষমাণ
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
              </button>
            ))}

            {lowStockProducts.map((item) => (
              <button
                key={`stock-${item.product.id}`}
                type="button"
                onClick={() => onNavigate('licenses')}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#E9A426]/25 bg-[#0B0F14]/70 px-3.5 py-3 text-left transition-colors hover:border-[#E9A426]/60"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#F4F1EA]">
                      {item.product.name}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#E9A426] tabular-nums">
                      মাত্র {item.unusedCount}টি লাইসেন্স কী স্টকে বাকি
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
              </button>
            ))}

            {followUpCount > 0 && (
              <button
                type="button"
                onClick={onOpenFollowUpOrders}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#E9A426]/25 bg-[#0B0F14]/70 px-3.5 py-3 text-left transition-colors hover:border-[#E9A426]/60"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#F4F1EA] tabular-nums">
                      ফলো-আপ বাকি: {followUpCount}টি পেন্ডিং অর্ডার
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#E9A426]">
                      ১+ ঘণ্টা আগে শুরু হয়েছে — WhatsApp-এ ফলো-আপ করুন
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
              </button>
            )}

            {pendingPayoutsCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('customers', { openAffiliates: true })}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#E9A426]/30 bg-[#0B0F14]/75 px-3.5 py-3 text-left transition-colors hover:border-[#E9A426]/65"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#F4F1EA] tabular-nums">
                      অ্যাফিলিয়েট পেআউট রিকোয়েস্ট: {pendingPayoutsCount}টি বাকি
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#E9A426]">
                      গ্রাহকদের পেআউট যাচাই ও অনুমোদন করতে অ্যাফিলিয়েট ট্যাব দেখুন
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
              </button>
            )}

            {backupOverdue && (
              <button
                type="button"
                onClick={() => onNavigate('site-settings', { section: 'backup' })}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#E9A426]/30 bg-[#0B0F14]/75 px-3.5 py-3 text-left transition-colors hover:border-[#E9A426]/65"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <Download className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#F4F1EA]">
                      JSON ব্যাকআপ রিমাইন্ডার ({backupReminderDays}+ দিন)
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#E9A426]">
                      সেটিংসের নিরাপদ কপি রাখতে একটি নতুন JSON ব্যাকআপ ডাউনলোড করুন
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* Launch Checklist (x/12) — Real Firestore Computation */}
      <AdminCollapsible
        storageKey="xadik_admin_launch_checklist"
        defaultOpen={checklistDoneCount < launchChecklist.length}
        title="লঞ্চ চেকলিস্ট"
        subtitle="প্রতিটি ধাপ লাইভ ডাটা থেকে স্বয়ংক্রিয়ভাবে যাচাই করা — ক্লিক করে সরাসরি সেটিংসে যান"
        badge={`${checklistDoneCount}/${launchChecklist.length} (${checklistPct}%)`}
      >
        <div className="mb-4 flex items-center gap-3">
          <Rocket className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#0B0F14]">
            <div
              className="h-full rounded-full bg-gradient-accent transition-all duration-300"
              style={{ width: `${checklistPct}%` }}
            />
          </div>
          <span className="font-display text-[12px] font-bold text-[#2DD4BF] tabular-nums">
            {checklistDoneCount}/{launchChecklist.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {launchChecklist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`flex min-h-[44px] cursor-pointer items-center justify-between gap-2.5 rounded-[12px] border px-3 py-2.5 text-left transition-colors ${
                item.done
                  ? 'border-[#2DD4BF]/20 bg-[#2DD4BF]/[0.05] hover:border-[#2DD4BF]/40'
                  : 'border-white/[0.06] bg-[#0B0F14]/70 hover:border-[#E9A426]/40'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-[#9AA7B0]/55" aria-hidden="true" />
                )}
                <span
                  className={`truncate text-[12px] font-semibold ${
                    item.done ? 'text-[#F4F1EA]' : 'text-[#9AA7B0]'
                  }`}
                >
                  {item.label}
                </span>
              </span>
              <span
                className={`shrink-0 text-[11px] font-semibold tabular-nums ${
                  item.done ? 'text-[#2DD4BF]' : 'text-[#E9A426]'
                }`}
              >
                {item.hint}
              </span>
            </button>
          ))}
        </div>
      </AdminCollapsible>

      {/* Date Range Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="ড্যাশবোর্ড সময়সীমা ফিল্টার"
          className="admin-no-scrollbar flex items-center gap-2 overflow-x-auto"
        >
          {DATE_RANGE_CHIPS.map((chip) => {
            const active = dateRange === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setDateRange(chip.id)}
                className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3.5 py-1 text-[13px] font-semibold transition-colors ${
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

        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#2DD4BF] hover:underline"
        >
          <span>বিস্তারিত অ্যানালিটিক্স</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* 4 Clickable KPI Stat Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.targetTab)}
              className="group flex cursor-pointer flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4 text-left transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#2DD4BF]/30 sm:p-5"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="truncate text-[13px] font-medium text-[#9AA7B0]">
                  {card.label}
                </span>
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${card.iconBg}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-3.5">
                <p
                  className={`font-display text-[22px] font-extrabold leading-tight tabular-nums sm:text-[26px] ${card.valueClass}`}
                >
                  {card.value}
                </p>
                <p className="mt-1.5 truncate text-[12px] text-[#9AA7B0] tabular-nums">
                  {card.meta}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Revenue Mini Bar Chart (7d / 30d) + Order Status Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                দৈনিক বিক্রির ট্রেন্ড
              </h2>
              <p className="mt-0.5 text-[12px] text-[#9AA7B0] tabular-nums">
                গত {chartDays} দিনে মোট {formatTaka(revenueBars.totalAmount)}
              </p>
            </div>
            <div className="inline-flex rounded-[10px] border border-white/[0.08] bg-[#0B0F14] p-0.5">
              {([7, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setChartDays(days)}
                  className={`cursor-pointer rounded-[8px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                    chartDays === days
                      ? 'bg-gradient-accent text-[#0B0F14]'
                      : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                  }`}
                >
                  {days === 7 ? '৭ দিন' : '৩০ দিন'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex h-[112px] items-end gap-1.5 rounded-[14px] border border-white/[0.04] bg-[#0B0F14]/70 px-3 pt-4 pb-2.5">
            {revenueBars.buckets.map((bucket) => {
              const heightPct =
                revenueBars.maxAmount > 0
                  ? Math.max(bucket.amount > 0 ? 12 : 4, (bucket.amount / revenueBars.maxAmount) * 100)
                  : 4;
              return (
                <div
                  key={bucket.key}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                  title={`${bucket.label}: ${formatTaka(bucket.amount)} (${bucket.count} অর্ডার)`}
                >
                  <div
                    className={`w-full rounded-t-[5px] transition-all ${
                      bucket.amount > 0
                        ? 'bg-gradient-to-t from-[#2DD4BF]/70 to-[#22D3EE] group-hover:opacity-100'
                        : 'bg-white/[0.06]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#9AA7B0] tabular-nums">
            <span>{revenueBars.buckets[0]?.label}</span>
            <span>{revenueBars.buckets[revenueBars.buckets.length - 1]?.label}</span>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 lg:col-span-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                অর্ডার স্ট্যাটাস বিশ্লেষণ
              </h2>
              <span className="text-[12px] text-[#9AA7B0] tabular-nums">
                মোট {totalOrders}টি অর্ডার
              </span>
            </div>

            <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-[#0B0F14]">
              {totalOrders > 0 ? (
                statusBreakdown.map((item) => {
                  if (item.count === 0) return null;
                  const pct = (item.count / totalOrders) * 100;
                  return (
                    <div
                      key={item.label}
                      style={{ width: `${pct}%` }}
                      className={`h-full ${item.barClass}`}
                      title={`${item.label}: ${item.count}`}
                    />
                  );
                })
              ) : (
                <div className="h-full w-full bg-white/[0.04]" />
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {statusBreakdown.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-2 rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/55 px-3 py-2 text-[12px]"
              >
                <span className="flex items-center gap-2 text-[#9AA7B0]">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${item.barClass}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className={`font-display font-bold tabular-nums ${item.textClass}`}>
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Latest 5 Orders (7 cols) */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">
              সর্বশেষ ৫টি অর্ডার
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#2DD4BF] hover:underline"
            >
              <span>সব দেখুন</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {latestOrders.length === 0 ? (
            <div className="mt-4">
              <AdminEmptyState
                icon={ShoppingBag}
                title="এখনো কোনো অর্ডার আসেনি"
                description="স্টোরে অর্ডার এলে অথবা ম্যানুয়াল অর্ডার যোগ করলে এখানে দেখাবে।"
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-white/[0.06]">
              {latestOrders.map((order) => (
                <button
                  key={order.orderId}
                  type="button"
                  onClick={() => onOpenOrder(order.orderId)}
                  className="-mx-2 flex w-[calc(100%+16px)] cursor-pointer flex-col gap-2 rounded-[12px] px-2 py-3 text-left transition-colors hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-[14px] font-bold text-[#F4F1EA] tabular-nums">
                        {order.orderId}
                      </span>
                      <OrderStatusPill status={order.status} />
                    </div>
                    <p className="mt-1 truncate text-[13px] text-[#9AA7B0]">
                      {order.productName} · {order.buyerName} ({order.buyerPhone})
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:block sm:shrink-0 sm:text-right">
                    <p className="font-display text-[15px] font-bold text-[#E9A426] tabular-nums">
                      {formatTaka(order.amount)}
                    </p>
                    <p className="text-[12px] text-[#9AA7B0] tabular-nums sm:mt-0.5">
                      {formatOrderDate(order.createdAt)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right: Latest Messages + Reviews Queue (5 cols) */}
        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#E9A426]/12 text-[#E9A426]">
                  <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                    রিভিউ মডারেশন
                  </h2>
                  <p className="text-[12px] text-[#9AA7B0] tabular-nums">
                    {approvedReviews} অনুমোদিত · {pendingReviews} পেন্ডিং
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('reviews')}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
              >
                <Star className="h-3.5 w-3.5 text-[#E9A426]" aria-hidden="true" />
                <span>দেখুন</span>
              </button>
            </div>
          </section>

          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">
                সর্বশেষ ৩টি মেসেজ
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('messages')}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#2DD4BF] hover:underline"
              >
                <span>সব দেখুন</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {latestMessages.length === 0 ? (
              <div className="mt-4">
                <AdminEmptyState
                  icon={Mail}
                  title="এখনো কোনো মেসেজ আসেনি"
                  description="যোগাযোগ বা ডেমো বুকিং ফর্ম থেকে মেসেজ এলে এখানে দেখাবে।"
                />
              </div>
            ) : (
              <div className="mt-4 divide-y divide-white/[0.06]">
                {latestMessages.map((msg) => (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => onOpenMessage(msg.id)}
                    className="-mx-2 block w-[calc(100%+16px)] cursor-pointer rounded-[12px] px-2 py-3 text-left transition-colors hover:bg-white/[0.03]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {msg.status === 'unread' && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-[#2DD4BF]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="font-display truncate text-[14px] font-bold text-[#F4F1EA]">
                          {msg.name}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#9AA7B0] tabular-nums">
                        {formatOrderDate(msg.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#9AA7B0]">
                      {msg.message}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
