import { ArrowLeft, Phone, Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import type { Order } from '../../types/order';
import {
  groupOrdersIntoCustomers,
  sortCustomers,
  type CustomerSortMode,
} from '../../utils/adminGrowth';
import { formatOrderDate, formatTaka, normalizeOrderPhone } from '../../utils/format';
import {
  adminInputClass,
  DeliveryTypeLabel,
  OrderStatusPill,
} from './adminUi';

interface AdminCustomersProps {
  orders: Order[];
  onOpenOrder: (orderId: string) => void;
}

function formatShortDate(date: Date | null): string {
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
  }).format(date);
}

function getWhatsAppHref(phone: string): string {
  const clean = normalizeOrderPhone(phone);
  if (/^01[3-9][0-9]{8}$/.test(clean)) {
    return `https://wa.me/88${clean}`;
  }
  const digits = phone.replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : '';
}

export function AdminCustomers({ orders, onOpenOrder }: AdminCustomersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<CustomerSortMode>('recent');
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);

  const allCustomers = useMemo(() => groupOrdersIntoCustomers(orders), [orders]);

  const selectedCustomer = useMemo(
    () => (selectedPhone ? allCustomers.find((c) => c.phone === selectedPhone) ?? null : null),
    [allCustomers, selectedPhone]
  );

  const visibleCustomers = useMemo(() => {
    const raw = searchQuery.trim().toLowerCase();
    const normalizedPhoneQuery = raw ? normalizeOrderPhone(raw).toLowerCase() : '';

    const filtered = !raw
      ? allCustomers
      : allCustomers.filter((c) => {
          const nameMatch =
            c.latestName.toLowerCase().includes(raw) ||
            c.otherNames.some((n) => n.toLowerCase().includes(raw));
          const phoneMatch =
            c.phone.toLowerCase().includes(raw) ||
            (normalizedPhoneQuery.length >= 3 &&
              c.phone.toLowerCase().includes(normalizedPhoneQuery));
          return nameMatch || phoneMatch;
        });

    return sortCustomers(filtered, sortBy);
  }, [allCustomers, searchQuery, sortBy]);

  // Customer Detail View (inside Admin, no delete/edit of buyer data)
  if (selectedCustomer) {
    const initial = (selectedCustomer.latestName.trim().charAt(0) || 'ক').toUpperCase();
    const waHref = getWhatsAppHref(selectedCustomer.phone);

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSelectedPhone(null)}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>সব কাস্টমার</span>
        </button>

        {/* Customer Header Card */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div className="bg-gradient-accent font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[22px] font-extrabold text-[#0B0F14]">
                {initial}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display truncate text-[22px] font-extrabold text-[#F4F1EA]">
                    {selectedCustomer.latestName}
                  </h1>
                  {selectedCustomer.hasProcessingWaiting && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E9A426]/40 bg-[#E9A426]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#E9A426]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E9A426]" aria-hidden="true" />
                      প্রসেসিং বাকি
                    </span>
                  )}
                </div>
                <p className="mt-1 font-mono text-[14px] text-[#9AA7B0] tabular-nums">
                  {selectedCustomer.phone}
                </p>
                {selectedCustomer.otherNames.length > 0 && (
                  <p className="mt-1.5 text-[12px] text-[#9AA7B0]">
                    আগে ব্যবহৃত নাম: {selectedCustomer.otherNames.join(', ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`tel:${selectedCustomer.phone}`}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[14px] border border-white/[0.12] bg-[#0B0F14] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
              >
                <Phone className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                <span>কল করুন</span>
              </a>
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-gradient-accent inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[14px] px-4 py-2 text-[13px] font-bold text-[#0B0F14]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          {/* Stat Row */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-5 sm:grid-cols-4">
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 px-4 py-3">
              <p className="text-[12px] text-[#9AA7B0]">মোট অর্ডার</p>
              <p className="font-display mt-1 text-[20px] font-extrabold text-[#F4F1EA] tabular-nums">
                {selectedCustomer.totalOrders}
              </p>
            </div>
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 px-4 py-3">
              <p className="text-[12px] text-[#9AA7B0]">মোট খরচ</p>
              <p className="font-display mt-1 text-[20px] font-extrabold text-[#E9A426] tabular-nums">
                {formatTaka(selectedCustomer.totalSpent)}
              </p>
            </div>
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 px-4 py-3">
              <p className="text-[12px] text-[#9AA7B0]">ডেলিভার্ড</p>
              <p className="font-display mt-1 text-[20px] font-extrabold text-[#2DD4BF] tabular-nums">
                {selectedCustomer.deliveredCount}
              </p>
            </div>
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 px-4 py-3">
              <p className="text-[12px] text-[#9AA7B0]">পেন্ডিং / প্রসেসিং</p>
              <p className="font-display mt-1 text-[20px] font-extrabold text-[#F4F1EA] tabular-nums">
                {selectedCustomer.pendingCount + selectedCustomer.processingCount}
              </p>
            </div>
          </div>
        </section>

        {/* Full Order History */}
        <section className="space-y-3">
          <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">
            অর্ডার হিস্ট্রি ({selectedCustomer.orders.length})
          </h2>

          <div className="space-y-3">
            {selectedCustomer.orders.map((order) => (
              <button
                key={order.orderId}
                type="button"
                onClick={() => onOpenOrder(order.orderId)}
                className="flex w-full cursor-pointer flex-col gap-3 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4 text-left transition-colors hover:border-[#2DD4BF]/35 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-[15px] font-bold text-[#F4F1EA] tabular-nums">
                      {order.orderId}
                    </span>
                    <OrderStatusPill status={order.status} />
                    <DeliveryTypeLabel type={order.deliveryType} />
                  </div>
                  <p className="mt-1.5 text-[14px] font-medium text-[#F4F1EA]/90">
                    {order.productName}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#9AA7B0]">
                    নাম: {order.buyerName}
                    {order.couponCode ? ` · কুপন: ${order.couponCode}` : ''}
                  </p>
                </div>

                <div className="flex items-baseline justify-between border-t border-white/[0.06] pt-2.5 text-left sm:block sm:border-0 sm:pt-0 sm:text-right">
                  <p className="font-display text-[17px] font-extrabold text-[#E9A426] tabular-nums">
                    {formatTaka(order.amount)}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#9AA7B0] tabular-nums">
                    {formatOrderDate(order.createdAt)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // Buyer Board (Card Grid)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">কাস্টমার</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            মোবাইল নম্বর অনুযায়ী একত্রিত ক্রেতা বোর্ড ({allCustomers.length} জন)
          </p>
        </div>
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ক্রেতার নাম বা মোবাইল নম্বর (01... / +8801...) খুঁজুন…"
            className={`${adminInputClass} pl-10`}
          />
        </div>

        <select
          aria-label="কাস্টমার সাজান"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as CustomerSortMode)}
          className={`${adminInputClass} sm:w-[210px]`}
        >
          <option value="recent">শেষ অর্ডার আগে</option>
          <option value="spent">বেশি খরচ আগে</option>
          <option value="orders">বেশি অর্ডার আগে</option>
        </select>
      </div>

      {visibleCustomers.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-12 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.04] text-[#9AA7B0]">
            <Users className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-3 text-[14px] text-[#9AA7B0]">
            {allCustomers.length === 0
              ? 'এখনো কোনো কাস্টমার অর্ডার নেই।'
              : 'খোঁজার সাথে মিলে এমন কোনো কাস্টমার পাওয়া যায়নি।'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCustomers.map((customer) => {
            const initial = (customer.latestName.trim().charAt(0) || 'ক').toUpperCase();
            return (
              <button
                key={customer.phone}
                type="button"
                onClick={() => setSelectedPhone(customer.phone)}
                className="group relative flex cursor-pointer flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 text-left transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#2DD4BF]/40"
              >
                {customer.hasProcessingWaiting && (
                  <span
                    title="পেইড-প্রসেসিং অর্ডার বাকি আছে"
                    className="absolute top-4 right-4 h-2.5 w-2.5 rounded-full bg-[#E9A426] shadow-[0_0_10px_rgba(233,164,38,0.65)]"
                  />
                )}

                <div className="flex items-center gap-3.5 pr-5">
                  <span className="bg-gradient-accent font-display inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[16px] font-extrabold text-[#0B0F14]">
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display truncate text-[15px] font-semibold text-[#F4F1EA] group-hover:text-[#2DD4BF]">
                      {customer.latestName}
                    </h2>
                    <p className="mt-0.5 font-mono text-[13px] text-[#9AA7B0] tabular-nums">
                      {customer.phone}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-white/[0.06] pt-3.5 text-[12px] text-[#9AA7B0] tabular-nums">
                  <span>মোট অর্ডার {customer.totalOrders}</span>
                  <span className="text-white/20">·</span>
                  <span className="font-semibold text-[#E9A426]">
                    মোট খরচ {formatTaka(customer.totalSpent)}
                  </span>
                  <span className="text-white/20">·</span>
                  <span>শেষ অর্ডার {formatShortDate(customer.lastOrderAt)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
