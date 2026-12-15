import {
  ArrowLeft,
  Crown,
  LayoutGrid,
  List,
  Mail,
  Phone,
  Save,
  Search,
  StickyNote,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import { saveCustomerNote, type AdminMessage } from '../../services/adminService';
import type { Order } from '../../types/order';
import {
  groupOrdersIntoCustomers,
  sortCustomers,
  type CustomerRecord as CustomerSummary,
  type CustomerSortMode,
} from '../../utils/adminGrowth';
import { formatOrderDate, formatTaka, normalizeOrderPhone } from '../../utils/format';
import {
  AdminEmptyState,
  adminInputClass,
  DeliveryTypeLabel,
  OrderStatusPill,
  type AdminToastPayload,
} from './adminUi';

interface AdminCustomersProps {
  orders: Order[];
  messages: AdminMessage[];
  customerNotes: Record<string, string>;
  onOpenOrder: (orderId: string) => void;
  onToast: (payload: AdminToastPayload) => void;
}

type CustomerSegment = 'all' | 'new' | 'repeat' | 'vip';

function getSegment(c: CustomerSummary): 'new' | 'repeat' | 'vip' {
  if (c.totalOrders >= 3 || c.totalSpent >= 3000) return 'vip';
  if (c.totalOrders >= 2) return 'repeat';
  return 'new';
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

export function AdminCustomers({
  orders,
  messages,
  customerNotes,
  onOpenOrder,
  onToast,
}: AdminCustomersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [segment, setSegment] = useState<CustomerSegment>('all');
  const [sortBy, setSortBy] = useState<CustomerSortMode>('recent');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const allCustomers = useMemo(() => groupOrdersIntoCustomers(orders), [orders]);

  const selectedCustomer = useMemo(
    () => (selectedPhone ? allCustomers.find((c) => c.phone === selectedPhone) ?? null : null),
    [allCustomers, selectedPhone]
  );

  useEffect(() => {
    if (selectedCustomer) {
      setNoteDraft(customerNotes[selectedCustomer.phone] ?? '');
    }
  }, [selectedCustomer?.phone, customerNotes]);

  const segmentCounts = useMemo(() => {
    const counts = { all: allCustomers.length, new: 0, repeat: 0, vip: 0 };
    for (const c of allCustomers) {
      counts[getSegment(c)] += 1;
    }
    return counts;
  }, [allCustomers]);

  const visibleCustomers = useMemo(() => {
    const raw = searchQuery.trim().toLowerCase();
    const normalizedPhoneQuery = raw ? normalizeOrderPhone(raw).toLowerCase() : '';

    const filtered = allCustomers.filter((c) => {
      if (segment !== 'all' && getSegment(c) !== segment) return false;
      if (!raw) return true;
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
  }, [allCustomers, searchQuery, segment, sortBy]);

  const handleSaveNote = async () => {
    if (!selectedCustomer || savingNote) return;
    setSavingNote(true);
    try {
      await saveCustomerNote(selectedCustomer.phone, noteDraft);
      onToast('কাস্টমার নোট সংরক্ষণ হয়েছে');
    } catch {
      onToast('নোট সংরক্ষণ করা যায়নি');
    } finally {
      setSavingNote(false);
    }
  };

  // Customer Detail View
  if (selectedCustomer) {
    const initial = (selectedCustomer.latestName.trim().charAt(0) || 'ক').toUpperCase();
    const waHref = getWhatsAppHref(selectedCustomer.phone);
    const seg = getSegment(selectedCustomer);
    const savedNote = customerNotes[selectedCustomer.phone] ?? '';
    const noteDirty = noteDraft.trim() !== savedNote.trim();

    const matchedMessages = messages.filter((m) => {
      const normalized = normalizeOrderPhone(m.phone || '');
      return normalized && normalized === selectedCustomer.phone;
    });

    return (
      <div className="space-y-5">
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
                  {seg === 'vip' && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#E9A426]/40 bg-[#E9A426]/14 px-2.5 py-0.5 text-[11px] font-bold text-[#E9A426]">
                      <Crown className="h-3 w-3" aria-hidden="true" />
                      <span>VIP</span>
                    </span>
                  )}
                  {seg === 'repeat' && (
                    <span className="rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#2DD4BF]">
                      রিপিট ক্রেতা
                    </span>
                  )}
                  {selectedCustomer.hasProcessingWaiting && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E9A426]/40 bg-[#E9A426]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#E9A426]">
                      প্রসেসিং বাকি
                    </span>
                  )}
                </div>
                <p className="mt-1 font-mono text-[14px] text-[#9AA7B0] tabular-nums">
                  {selectedCustomer.phone}
                </p>
                {selectedCustomer.otherNames.length > 0 && (
                  <p className="mt-1 text-[12px] text-[#9AA7B0]">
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

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-5 sm:grid-cols-4">
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 px-4 py-3">
              <p className="text-[12px] text-[#9AA7B0]">মোট অর্ডার</p>
              <p className="font-display mt-1 text-[20px] font-extrabold text-[#F4F1EA] tabular-nums">
                {selectedCustomer.totalOrders}
              </p>
            </div>
            <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 px-4 py-3">
              <p className="text-[12px] text-[#9AA7B0]">মোট খরচ (LTV)</p>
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
              <p className="text-[12px] text-[#9AA7B0]">শেষ অর্ডার</p>
              <p className="font-display mt-1 text-[16px] font-extrabold text-[#F4F1EA] tabular-nums">
                {formatShortDate(selectedCustomer.lastOrderAt)}
              </p>
            </div>
          </div>
        </section>

        {/* Owner Private Notes */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <StickyNote className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
                ওনার নোট (শুধু অ্যাডমিনে দেখাবে)
              </h2>
            </div>
            <button
              type="button"
              disabled={!noteDirty || savingNote}
              onClick={() => void handleSaveNote()}
              className="bg-gradient-accent inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] px-3.5 py-1.5 text-[12px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{savingNote ? 'সেভ হচ্ছে…' : 'নোট সেভ'}</span>
            </button>
          </div>
          <textarea
            rows={3}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="এই কাস্টমার সম্পর্কে কোনো বিশেষ নোট (যেমন: রেগুলার ক্রেতা, বিশেষ ছাড় বা সাপোর্ট নোট)…"
            className={`${adminInputClass} mt-3`}
          />
        </section>

        {/* Full Order History */}
        <section className="space-y-3">
          <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">
            অর্ডার হিস্ট্রি ({selectedCustomer.orders.length})
          </h2>

          <div className="space-y-2.5">
            {selectedCustomer.orders.map((order) => (
              <button
                key={order.orderId}
                type="button"
                onClick={() => onOpenOrder(order.orderId)}
                className="flex w-full cursor-pointer flex-col gap-3 rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4 text-left transition-colors hover:border-[#2DD4BF]/35 sm:flex-row sm:items-center sm:justify-between"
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

        {/* Matched Messages */}
        {matchedMessages.length > 0 && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-[16px] font-bold text-[#F4F1EA]">
              <Mail className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>মেসেজ হিস্ট্রি ({matchedMessages.length})</span>
            </h2>
            <div className="space-y-2.5">
              {matchedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-[16px] border border-white/[0.06] bg-[#12181F] p-4"
                >
                  <div className="flex items-center justify-between gap-2 text-[12px] text-[#9AA7B0]">
                    <span className="font-semibold text-[#F4F1EA]">{msg.name}</span>
                    <span className="tabular-nums">{formatOrderDate(msg.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#9AA7B0]">
                    {msg.message}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const segmentChips: Array<{ id: CustomerSegment; label: string; count: number }> = [
    { id: 'all', label: 'সব', count: segmentCounts.all },
    { id: 'vip', label: 'VIP', count: segmentCounts.vip },
    { id: 'repeat', label: 'রিপিট', count: segmentCounts.repeat },
    { id: 'new', label: 'নতুন', count: segmentCounts.new },
  ];

  // Buyer Board
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">কাস্টমার</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            মোবাইল নম্বর অনুযায়ী একত্রিত ক্রেতা তালিকা, LTV ও নোট ({allCustomers.length} জন)
          </p>
        </div>

        <div className="inline-flex rounded-[12px] border border-white/[0.08] bg-[#12181F] p-1">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-label="টেবিল ভিউ"
            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[9px] transition-colors ${
              viewMode === 'table'
                ? 'bg-gradient-accent text-[#0B0F14]'
                : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            aria-label="কার্ড ভিউ"
            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[9px] transition-colors ${
              viewMode === 'cards'
                ? 'bg-gradient-accent text-[#0B0F14]'
                : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Segment Chips + Search & Sort */}
      <div className="space-y-3">
        <div className="admin-no-scrollbar flex items-center gap-2 overflow-x-auto">
          {segmentChips.map((chip) => {
            const active = segment === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSegment(chip.id)}
                className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums ${
                    active ? 'bg-[#0B0F14]/20 text-[#0B0F14]' : 'bg-white/[0.06] text-[#9AA7B0]'
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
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
            <option value="spent">বেশি খরচ (LTV) আগে</option>
            <option value="orders">বেশি অর্ডার আগে</option>
          </select>
        </div>
      </div>

      {visibleCustomers.length === 0 ? (
        <AdminEmptyState
          icon={Users}
          title={
            allCustomers.length === 0
              ? 'এখনো কোনো কাস্টমার অর্ডার নেই'
              : 'খোঁজার সাথে মিলে এমন কাস্টমার নেই'
          }
          description="স্টোরে অর্ডার এলে মোবাইল নম্বর অনুযায়ী ক্রেতাদের প্রোফাইল এখানে স্বয়ংক্রিয়ভাবে তৈরি হবে।"
        />
      ) : viewMode === 'table' ? (
        <div className="overflow-hidden rounded-[18px] border border-white/[0.06] bg-[#12181F]">
          <div className="admin-no-scrollbar overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.06] bg-[#0B0F14]/50 text-[11px] font-semibold text-[#9AA7B0] uppercase">
                  <th className="px-4 py-3">ক্রেতা</th>
                  <th className="px-4 py-3">সেগমেন্ট</th>
                  <th className="px-4 py-3 text-right">অর্ডার</th>
                  <th className="px-4 py-3 text-right">মোট খরচ (LTV)</th>
                  <th className="px-4 py-3 text-right">শেষ অর্ডার</th>
                  <th className="px-4 py-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-[13px]">
                {visibleCustomers.map((customer) => {
                  const seg = getSegment(customer);
                  const waHref = getWhatsAppHref(customer.phone);
                  const hasNote = Boolean((customerNotes[customer.phone] ?? '').trim());
                  return (
                    <tr
                      key={customer.phone}
                      onClick={() => setSelectedPhone(customer.phone)}
                      className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-display font-bold text-[#F4F1EA]">
                            {customer.latestName}
                          </span>
                          {hasNote && (
                            <StickyNote
                              className="h-3.5 w-3.5 text-[#2DD4BF]"
                              aria-label="নোট আছে"
                            />
                          )}
                        </div>
                        <p className="font-mono text-[12px] text-[#9AA7B0] tabular-nums">
                          {customer.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {seg === 'vip' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E9A426]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#E9A426]">
                            <Crown className="h-3 w-3" />
                            VIP
                          </span>
                        ) : seg === 'repeat' ? (
                          <span className="rounded-full bg-[#2DD4BF]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                            রিপিট
                          </span>
                        ) : (
                          <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#9AA7B0]">
                            নতুন
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#F4F1EA] tabular-nums">
                        {customer.totalOrders}
                      </td>
                      <td className="px-4 py-3 text-right font-display font-bold text-[#E9A426] tabular-nums">
                        {formatTaka(customer.totalSpent)}
                      </td>
                      <td className="px-4 py-3 text-right text-[12px] text-[#9AA7B0] tabular-nums">
                        {formatShortDate(customer.lastOrderAt)}
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-[10px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-2.5 py-1 text-[12px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                          >
                            <WhatsAppIcon className="h-3.5 w-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCustomers.map((customer) => {
            const initial = (customer.latestName.trim().charAt(0) || 'ক').toUpperCase();
            const seg = getSegment(customer);
            return (
              <button
                key={customer.phone}
                type="button"
                onClick={() => setSelectedPhone(customer.phone)}
                className="group relative flex cursor-pointer flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 text-left transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#2DD4BF]/40"
              >
                <div className="flex items-center gap-3.5 pr-5">
                  <span className="bg-gradient-accent font-display inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[16px] font-extrabold text-[#0B0F14]">
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display truncate text-[15px] font-semibold text-[#F4F1EA] group-hover:text-[#2DD4BF]">
                        {customer.latestName}
                      </h2>
                      {seg === 'vip' && (
                        <Crown className="h-3.5 w-3.5 shrink-0 text-[#E9A426]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[13px] text-[#9AA7B0] tabular-nums">
                      {customer.phone}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-white/[0.06] pt-3.5 text-[12px] text-[#9AA7B0] tabular-nums">
                  <span>অর্ডার {customer.totalOrders}</span>
                  <span className="text-white/20">·</span>
                  <span className="font-semibold text-[#E9A426]">
                    LTV {formatTaka(customer.totalSpent)}
                  </span>
                  <span className="text-white/20">·</span>
                  <span>{formatShortDate(customer.lastOrderAt)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
