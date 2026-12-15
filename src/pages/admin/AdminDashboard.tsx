import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Clock,
  FolderKanban,
  KeyRound,
  Mail,
  MessageSquareQuote,
  Package,
  Settings,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AdminMessage } from '../../services/adminService';
import type { Order } from '../../types/order';
import type { Product } from '../../types/product';
import type { PortfolioProject } from '../../types/project';
import type { Review } from '../../types/review';
import {
  filterOrdersByDateRange,
  type AdminDateRange,
  type AgingProcessingOrder,
} from '../../utils/adminGrowth';
import { formatOrderDate, formatTaka } from '../../utils/format';
import { OrderStatusPill, type AdminTabId } from './adminUi';

interface AdminDashboardProps {
  orders: Order[];
  messages: AdminMessage[];
  products: Product[];
  projects: PortfolioProject[];
  reviews: Review[];
  agingOrders: AgingProcessingOrder[];
  lowStockProducts: Array<{ product: Product; unusedCount: number }>;
  followUpCount: number;
  onNavigateTab: (tab: AdminTabId) => void;
  onOpenOrder: (orderId: string) => void;
  onOpenFollowUpOrders: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenMessage: (messageId: string) => void;
}

const DATE_RANGE_CHIPS: Array<{ id: AdminDateRange; label: string }> = [
  { id: 'today', label: 'আজ' },
  { id: '7d', label: '৭ দিন' },
  { id: '30d', label: '৩০ দিন' },
  { id: 'all', label: 'সব' },
];

export function AdminDashboard({
  orders,
  messages,
  products,
  projects,
  reviews,
  agingOrders,
  lowStockProducts,
  followUpCount,
  onNavigateTab,
  onOpenOrder,
  onOpenFollowUpOrders,
  onOpenProduct,
  onOpenMessage,
}: AdminDashboardProps) {
  const [dateRange, setDateRange] = useState<AdminDateRange>('all');

  const rangedOrders = useMemo(
    () => filterOrdersByDateRange(orders, dateRange),
    [orders, dateRange]
  );

  const totalOrders = rangedOrders.length;
  const deliveredCount = rangedOrders.filter((o) => o.status === 'delivered').length;
  const processingCount = rangedOrders.filter((o) => o.status === 'paid').length;
  const pendingCount = rangedOrders.filter((o) => o.status === 'pending').length;
  const failedCount = rangedOrders.filter((o) => o.status === 'failed').length;

  const totalSales = rangedOrders
    .filter((o) => o.status === 'paid' || o.status === 'delivered')
    .reduce((sum, o) => sum + (Number.isFinite(o.amount) ? o.amount : 0), 0);

  const activeProductsCount = products.filter((p) => p.active).length;
  const activeProjectsCount = projects.filter((p) => p.active).length;
  const unreadMessages = messages.filter((m) => m.status === 'unread').length;
  const pendingReviews = reviews.filter((r) => r.status === 'pending').length;
  const approvedReviews = reviews.filter((r) => r.status === 'approved').length;

  const latestOrders = orders.slice(0, 5);
  const latestMessages = messages.slice(0, 3);
  const hasWarnings =
    agingOrders.length > 0 || lowStockProducts.length > 0 || followUpCount > 0;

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
      value: String(unreadMessages + pendingReviews),
      meta: `${unreadMessages} অপঠিত মেসেজ · ${pendingReviews} পেন্ডিং রিভিউ`,
      icon: Mail,
      valueClass: unreadMessages + pendingReviews > 0 ? 'text-[#2DD4BF]' : 'text-[#F4F1EA]',
      iconBg: 'bg-[#2DD4BF]/12 text-[#2DD4BF]',
      targetTab: (unreadMessages > 0 ? 'messages' : 'reviews') as AdminTabId,
    },
  ];

  const statusBreakdown = [
    { label: 'ডেলিভার্ড', count: deliveredCount, barClass: 'bg-[#2DD4BF]', textClass: 'text-[#2DD4BF]' },
    { label: 'পেইড-প্রসেসিং', count: processingCount, barClass: 'bg-[#22D3EE]', textClass: 'text-[#22D3EE]' },
    { label: 'পেন্ডিং', count: pendingCount, barClass: 'bg-[#E9A426]', textClass: 'text-[#E9A426]' },
    { label: 'ফেইলড', count: failedCount, barClass: 'bg-[#F87171]', textClass: 'text-[#F87171]' },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Quick Action Shortcuts */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[12px] font-medium text-[#9AA7B0] tabular-nums">{todayFormatted}</p>
          <h1 className="font-display mt-1 text-[24px] font-extrabold tracking-[-0.02em] text-[#F4F1EA] sm:text-[26px]">
            ড্যাশবোর্ড ওভারভিউ
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            স্টোরের অর্ডার, বিক্রি, প্রজেক্ট ও ইনবক্সের রিয়েল-টাইম অবস্থা
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('products')}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
          >
            <Package className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <span>প্রোডাক্ট</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('projects')}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
          >
            <FolderKanban className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            <span>প্রজেক্ট</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('site-settings')}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
          >
            <Settings className="h-4 w-4 text-[#9AA7B0]" aria-hidden="true" />
            <span>সেটিংস</span>
          </button>
        </div>
      </div>

      {/* Marigold Warnings Strip — ONLY rendered when aging processing orders or low license keys exist */}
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
                দৃষ্টি দেওয়া প্রয়োজন
              </h2>
              <p className="text-[12px] text-[#E9A426]">
                অ্যালার্ট সেটিংস অনুযায়ী নিচের আইটেমগুলো দ্রুত দেখা দরকার
              </p>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                      {item.hoursWaiting} ঘণ্টা ধরে প্রসেসিংয়ে অপেক্ষমাণ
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
                onClick={() => onOpenProduct(item.product.id)}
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
          </div>
        </section>
      )}

      {/* Date Range Filter Chips for Dashboard Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="ড্যাশবোর্ড সময়সীমা ফিল্টার"
          className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
          onClick={() => onNavigateTab('analytics')}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#2DD4BF] hover:underline"
        >
          <span>বিস্তারিত অ্যানালিটিক্স</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* 4 Interactive KPI Stat Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigateTab(card.targetTab)}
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

      {/* Order Status Breakdown Visual Bar (Real Firestore Counts) */}
      <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
            অর্ডার স্ট্যাটাস বিশ্লেষণ
          </h2>
          <span className="text-[12px] text-[#9AA7B0] tabular-nums">মোট {totalOrders}টি অর্ডার</span>
        </div>

        {/* Stacked proportional bar */}
        <div className="mt-3.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[#0B0F14]">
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

        <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {statusBreakdown.map((item) => (
            <div key={item.label} className="flex items-center justify-between gap-2 text-[13px]">
              <span className="flex items-center gap-2 text-[#9AA7B0]">
                <span className={`h-2 w-2 shrink-0 rounded-full ${item.barClass}`} aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              <span className={`font-display font-bold tabular-nums ${item.textClass}`}>
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Latest 5 Orders (7 cols) */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">
              সর্বশেষ ৫টি অর্ডার
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#2DD4BF] hover:underline"
            >
              <span>সব দেখুন</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {latestOrders.length === 0 ? (
            <div className="mt-4 rounded-[14px] border border-dashed border-white/[0.08] bg-[#0B0F14]/50 px-4 py-8 text-center">
              <p className="text-[14px] text-[#9AA7B0]">এখনো কোনো অর্ডার আসেনি।</p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-white/[0.06]">
              {latestOrders.map((order) => (
                <button
                  key={order.orderId}
                  type="button"
                  onClick={() => onOpenOrder(order.orderId)}
                  className="-mx-2 flex w-[calc(100%+16px)] cursor-pointer flex-col gap-2 rounded-[12px] px-2 py-3.5 text-left transition-colors hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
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
        <div className="space-y-6 lg:col-span-5">
          {/* Reviews Moderation Quick Card */}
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
                onClick={() => onNavigateTab('reviews')}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3 py-1.5 text-[12px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
              >
                <Star className="h-3.5 w-3.5 text-[#E9A426]" aria-hidden="true" />
                <span>দেখুন</span>
              </button>
            </div>
          </section>

          {/* Latest 3 Messages */}
          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">
                সর্বশেষ ৩টি মেসেজ
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('messages')}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#2DD4BF] hover:underline"
              >
                <span>সব দেখুন</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {latestMessages.length === 0 ? (
              <div className="mt-4 rounded-[14px] border border-dashed border-white/[0.08] bg-[#0B0F14]/50 px-4 py-7 text-center">
                <p className="text-[14px] text-[#9AA7B0]">এখনো কোনো মেসেজ আসেনি।</p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-white/[0.06]">
                {latestMessages.map((msg) => (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => onOpenMessage(msg.id)}
                    className="-mx-2 block w-[calc(100%+16px)] cursor-pointer rounded-[12px] px-2 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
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
