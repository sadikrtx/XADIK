import {
  ArrowLeft,
  Award,
  CalendarClock,
  Check,
  CheckCircle2,
  Crown,
  LayoutGrid,
  LifeBuoy,
  List,
  Mail,
  PackageCheck,
  Phone,
  RefreshCw,
  Save,
  Search,
  StickyNote,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import { saveCustomerNote, type AdminMessage } from '../../services/adminService';
import {
  updateCommissionStatusAdmin,
  updatePayoutRequestStatusAdmin,
} from '../../services/growthService';
import { updateOrderRenewalAdmin } from '../../services/portalService';
import {
  hasOwnerConfiguredReferralRates,
  type AffiliateProfile,
  type CommissionStatus,
  type PayoutRequest,
  type PayoutStatus,
  type ReferralCommission,
} from '../../types/growthCampaigns';
import type { Order } from '../../types/order';
import {
  buildRenewalWhatsAppUrl,
  computeOnboardingCompletion,
  computeOrderExpiryInfo,
  DEFAULT_RENEWAL_SETTINGS,
  getRenewalMilestone,
  type CustomerProfile,
  type OrderExpiryInfo,
  type RenewalReminderSettings,
  type SupportTicket,
} from '../../types/portal';
import type { Product } from '../../types/product';
import type { ReferralSettings } from '../../types/settings';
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

export type CustomerBoardTab = 'customers' | 'renewals' | 'affiliates';

interface AdminCustomersProps {
  orders: Order[];
  products: Product[];
  messages: AdminMessage[];
  customerNotes: Record<string, string>;
  customerProfiles?: CustomerProfile[];
  supportTickets?: SupportTicket[];
  renewalSettings?: RenewalReminderSettings;
  affiliateProfiles?: AffiliateProfile[];
  commissions?: ReferralCommission[];
  payouts?: PayoutRequest[];
  referralSettings?: ReferralSettings;
  initialBoardTab?: CustomerBoardTab | null;
  onConsumeInitialBoardTab?: () => void;
  onOpenOrder: (orderId: string) => void;
  onToast: (payload: AdminToastPayload) => void;
}

type CustomerSegment = 'all' | 'new' | 'repeat' | 'vip';
type RenewalFilterChip = 'all' | '0d' | '1d' | '3d' | '7d' | '30d' | 'expired';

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

function toDateInputValue(d: Date | null): string {
  if (!d) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function expiryBadge(expiry: OrderExpiryInfo) {
  if (!expiry.hasExpiry || expiry.daysLeft === null) {
    return (
      <span className="rounded-full border border-white/[0.1] bg-[#0B0F14] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA7B0]">
        মেয়াদ নির্ধারিত নয়
      </span>
    );
  }
  if (expiry.daysLeft < 0) {
    return (
      <span className="rounded-full border border-[#F87171]/40 bg-[#F87171]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#F87171]">
        মেয়াদ শেষ ({Math.abs(expiry.daysLeft)} দিন আগে)
      </span>
    );
  }
  if (expiry.daysLeft <= 7) {
    return (
      <span className="rounded-full border border-[#E9A426]/45 bg-[#E9A426]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#E9A426]">
        {expiry.daysLeft === 0 ? 'আজই শেষ' : `${expiry.daysLeft} দিন বাকি`}
      </span>
    );
  }
  return (
    <span className="rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#2DD4BF]">
      {expiry.daysLeft} দিন বাকি
    </span>
  );
}

export function AdminCustomers({
  orders,
  products,
  messages,
  customerNotes,
  customerProfiles = [],
  supportTickets = [],
  renewalSettings = DEFAULT_RENEWAL_SETTINGS,
  affiliateProfiles = [],
  commissions = [],
  payouts = [],
  referralSettings,
  initialBoardTab = null,
  onConsumeInitialBoardTab,
  onOpenOrder,
  onToast,
}: AdminCustomersProps) {
  const [boardTab, setBoardTab] = useState<CustomerBoardTab>(initialBoardTab || 'customers');
  const [renewalFilter, setRenewalFilter] = useState<RenewalFilterChip>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [segment, setSegment] = useState<CustomerSegment>('all');
  const [sortBy, setSortBy] = useState<CustomerSortMode>('recent');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [expiryDrafts, setExpiryDrafts] = useState<Record<string, string>>({});
  const [busyRenewalOrderId, setBusyRenewalOrderId] = useState<string | null>(null);

  const [payoutFilter, setPayoutFilter] = useState<'all' | PayoutStatus>('all');
  const [commissionFilter, setCommissionFilter] = useState<'all' | CommissionStatus>('all');
  const [payoutNotes, setPayoutNotes] = useState<Record<string, string>>({});
  const [busyPayoutId, setBusyPayoutId] = useState<string | null>(null);
  const [busyCommissionId, setBusyCommissionId] = useState<string | null>(null);

  useEffect(() => {
    if (initialBoardTab) {
      setSelectedPhone(null);
      setBoardTab(initialBoardTab);
      onConsumeInitialBoardTab?.();
    }
  }, [initialBoardTab, onConsumeInitialBoardTab]);

  const allCustomers = useMemo(() => groupOrdersIntoCustomers(orders), [orders]);

  const productByKey = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) {
      map.set(p.id, p);
      if (p.slug) map.set(p.slug, p);
    }
    return map;
  }, [products]);

  const renewalQueueItems = useMemo(() => {
    const list: Array<{
      order: Order;
      product?: Product;
      expiry: OrderExpiryInfo;
      daysLeft: number;
      milestone: string;
    }> = [];

    for (const order of orders) {
      if (order.status !== 'delivered') continue;
      const product = productByKey.get(order.productSlug) || productByKey.get(order.productId);
      const expiry = computeOrderExpiryInfo(order, product);
      if (!expiry.hasExpiry || expiry.daysLeft === null || expiry.daysLeft > 30) continue;
      const milestone = getRenewalMilestone(expiry.daysLeft) ?? '30d';
      list.push({
        order,
        product,
        expiry,
        daysLeft: expiry.daysLeft,
        milestone,
      });
    }

    list.sort((a, b) => a.daysLeft - b.daysLeft);
    return list;
  }, [orders, productByKey]);

  const filteredRenewals = useMemo(() => {
    return renewalQueueItems.filter((item) => {
      if (renewalFilter === '0d') return item.daysLeft === 0;
      if (renewalFilter === '1d') return item.daysLeft >= 0 && item.daysLeft <= 1;
      if (renewalFilter === '3d') return item.daysLeft >= 0 && item.daysLeft <= 3;
      if (renewalFilter === '7d') return item.daysLeft >= 0 && item.daysLeft <= 7;
      if (renewalFilter === '30d') return item.daysLeft >= 0 && item.daysLeft <= 30;
      if (renewalFilter === 'expired') return item.daysLeft < 0;
      return true;
    });
  }, [renewalQueueItems, renewalFilter]);

  const renewalConversionStats = useMemo(() => {
    const remindedOrders = orders.filter((o) => (o.renewalReminderCount ?? 0) > 0 || Boolean(o.renewalReminderSentAt));
    const renewedSourceIds = new Set(
      orders.map((o) => o.renewedFromOrderId).filter((id): id is string => Boolean(id))
    );
    const convertedCount = remindedOrders.filter((o) => renewedSourceIds.has(o.orderId)).length;
    const ratePct =
      remindedOrders.length > 0 ? Math.round((convertedCount / remindedOrders.length) * 100) : 0;
    return {
      remindedCount: remindedOrders.length,
      convertedCount,
      ratePct,
    };
  }, [orders]);

  const selectedCustomer = useMemo(
    () => (selectedPhone ? allCustomers.find((c) => c.phone === selectedPhone) ?? null : null),
    [allCustomers, selectedPhone]
  );

  useEffect(() => {
    if (selectedCustomer) {
      setNoteDraft(customerNotes[selectedCustomer.phone] ?? '');
      const initialDates: Record<string, string> = {};
      for (const order of selectedCustomer.orders) {
        if (order.status !== 'delivered') continue;
        const product = productByKey.get(order.productSlug) || productByKey.get(order.productId);
        const expiry = computeOrderExpiryInfo(order, product);
        initialDates[order.orderId] = toDateInputValue(order.expiresAt ?? expiry.expiresAt);
      }
      setExpiryDrafts(initialDates);
    }
  }, [selectedCustomer?.phone, customerNotes, productByKey]);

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

  const handleSaveOrderExpiry = async (orderId: string, clear = false) => {
    if (busyRenewalOrderId) return;
    const rawDate = (expiryDrafts[orderId] || '').trim();
    if (!clear && !rawDate) {
      onToast('একটি মেয়াদের তারিখ বেছে নিন অথবা মুছুন');
      return;
    }
    const nextDate = clear ? null : new Date(`${rawDate}T23:59:59`);
    if (nextDate && Number.isNaN(nextDate.getTime())) {
      onToast('সঠিক তারিখ দিন');
      return;
    }
    setBusyRenewalOrderId(orderId);
    try {
      await updateOrderRenewalAdmin(orderId, { expiresAt: nextDate });
      if (clear) {
        setExpiryDrafts((prev) => ({ ...prev, [orderId]: '' }));
      }
      onToast(clear ? 'ম্যানুয়াল মেয়াদ সরানো হয়েছে' : 'মেয়াদ আপডেট হয়েছে');
    } catch {
      onToast('মেয়াদ আপডেট করা যায়নি');
    } finally {
      setBusyRenewalOrderId(null);
    }
  };

  const handleMarkReminderSent = async (orderId: string, milestone: string) => {
    if (busyRenewalOrderId) return;
    setBusyRenewalOrderId(orderId);
    try {
      await updateOrderRenewalAdmin(orderId, { markReminderSent: { milestone } });
      onToast(`অর্ডার ${orderId}-এ রিমাইন্ডার লগ সংরক্ষিত হয়েছে`);
    } catch {
      onToast('রিমাইন্ডার লগ সেভ করা যায়নি');
    } finally {
      setBusyRenewalOrderId(null);
    }
  };

  const handleUpdatePayoutStatus = async (payout: PayoutRequest, status: PayoutStatus) => {
    if (busyPayoutId) return;
    setBusyPayoutId(payout.id);
    const note = (payoutNotes[payout.id] ?? payout.adminNote ?? '').trim();
    try {
      await updatePayoutRequestStatusAdmin(payout.id, status, note);
      onToast(
        status === 'paid'
          ? 'পেআউট পেইড হিসেবে মার্ক হয়েছে'
          : status === 'approved'
            ? 'পেআউট অনুমোদিত হয়েছে'
            : 'পেআউট রিকোয়েস্ট বাতিল হয়েছে'
      );
    } catch {
      onToast('পেআউট স্ট্যাটাস আপডেট করা যায়নি');
    } finally {
      setBusyPayoutId(null);
    }
  };

  const handleUpdateCommissionStatus = async (
    commission: ReferralCommission,
    status: CommissionStatus
  ) => {
    if (busyCommissionId) return;
    setBusyCommissionId(commission.id);
    try {
      await updateCommissionStatusAdmin(commission.orderId, status);
      onToast(
        status === 'approved'
          ? `অর্ডার #${commission.orderId} কমিশন অনুমোদিত`
          : status === 'paid'
            ? `অর্ডার #${commission.orderId} কমিশন পেইড`
            : `অর্ডার #${commission.orderId} কমিশন রিভার্সড`
      );
    } catch {
      onToast('কমিশন স্ট্যাটাস আপডেট করা যায়নি');
    } finally {
      setBusyCommissionId(null);
    }
  };

  const pendingPayouts = useMemo(
    () => payouts.filter((p) => p.status === 'pending'),
    [payouts]
  );

  const affiliateStats = useMemo(() => {
    const pendingPayoutAmount = pendingPayouts.reduce((sum, p) => sum + p.amount, 0);
    const paidOutAmount = payouts
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + p.amount, 0);
    const activeCommissionTotal = commissions
      .filter((c) => c.status !== 'reversed')
      .reduce((sum, c) => sum + c.commissionAmount, 0);
    const pendingCommissionTotal = commissions
      .filter((c) => c.status === 'pending')
      .reduce((sum, c) => sum + c.commissionAmount, 0);
    return {
      pendingPayoutAmount,
      paidOutAmount,
      activeCommissionTotal,
      pendingCommissionTotal,
    };
  }, [pendingPayouts, payouts, commissions]);

  const visiblePayouts = useMemo(() => {
    const filtered =
      payoutFilter === 'all' ? payouts : payouts.filter((p) => p.status === payoutFilter);
    return [...filtered].sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (a.status !== 'pending' && b.status === 'pending') return 1;
      return (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);
    });
  }, [payouts, payoutFilter]);

  const visibleCommissions = useMemo(() => {
    if (commissionFilter === 'all') return commissions;
    return commissions.filter((c) => c.status === commissionFilter);
  }, [commissions, commissionFilter]);

  // Customer Detail View
  if (selectedCustomer) {
    const initial = (selectedCustomer.latestName.trim().charAt(0) || 'ক').toUpperCase();
    const waHref = getWhatsAppHref(selectedCustomer.phone);
    const seg = getSegment(selectedCustomer);
    const savedNote = customerNotes[selectedCustomer.phone] ?? '';
    const noteDirty = noteDraft.trim() !== savedNote.trim();

    const customerUids = new Set(
      selectedCustomer.orders
        .map((o) => o.customerUid)
        .filter((uid): uid is string => Boolean(uid))
    );
    const customerOrderIds = new Set(selectedCustomer.orders.map((o) => o.orderId));
    const matchedProfile =
      customerProfiles.find(
        (prof) =>
          customerUids.has(prof.uid) ||
          prof.linkedOrderIds.some((id) => customerOrderIds.has(id)) ||
          (prof.phone && normalizeOrderPhone(prof.phone) === selectedCustomer.phone)
      ) ?? null;

    const deliveredOrders = selectedCustomer.orders.filter((o) => o.status === 'delivered');
    const onboardingStats = matchedProfile
      ? computeOnboardingCompletion(matchedProfile, selectedCustomer.orders, products)
      : null;

    const matchedTickets = supportTickets.filter(
      (tk) =>
        (matchedProfile && tk.customerUid === matchedProfile.uid) ||
        customerUids.has(tk.customerUid) ||
        (tk.customerPhone && normalizeOrderPhone(tk.customerPhone) === selectedCustomer.phone)
    );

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

        {/* Owned Products & Manual Expiry Override */}
        {deliveredOrders.length > 0 && (
          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
            <div className="flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <h2 className="font-display text-[15.5px] font-bold text-[#F4F1EA]">
                অর্জিত প্রোডাক্ট ও মেয়াদ ({deliveredOrders.length})
              </h2>
            </div>

            <div className="mt-3.5 space-y-2.5">
              {deliveredOrders.map((order) => {
                const prod = productByKey.get(order.productSlug) || productByKey.get(order.productId);
                const expiry = computeOrderExpiryInfo(order, prod);
                const draftVal = expiryDrafts[order.orderId] ?? '';
                const isBusy = busyRenewalOrderId === order.orderId;
                return (
                  <div
                    key={order.orderId}
                    className="flex flex-col gap-3 rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-3.5 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[14px] font-bold text-[#F4F1EA]">
                          {order.productName}
                        </span>
                        <span className="font-mono text-[11.5px] text-[#9AA7B0]">
                          #{order.orderId}
                        </span>
                        {expiryBadge(expiry)}
                      </div>
                      <p className="mt-1 text-[12px] text-[#9AA7B0]">
                        মেয়াদ: {expiry.expiresAt ? formatShortDate(expiry.expiresAt) : 'লাইফটাইম / অনির্ধারিত'}
                        {order.expiresAt ? ' (ম্যানুয়াল সেট)' : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="date"
                        aria-label={`${order.orderId} মেয়াদ`}
                        value={draftVal}
                        onChange={(e) =>
                          setExpiryDrafts((prev) => ({
                            ...prev,
                            [order.orderId]: e.target.value,
                          }))
                        }
                        className="min-h-[36px] rounded-[10px] border border-white/[0.1] bg-[#12181F] px-2.5 py-1 text-[12.5px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSaveOrderExpiry(order.orderId, false)}
                        className="bg-gradient-accent inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[10px] px-3 py-1.5 text-[12px] font-bold text-[#0B0F14] disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>সেভ</span>
                      </button>
                      {order.expiresAt && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveOrderExpiry(order.orderId, true)}
                          className="inline-flex min-h-[36px] cursor-pointer items-center rounded-[10px] border border-white/[0.12] px-2.5 py-1.5 text-[12px] font-semibold text-[#9AA7B0] hover:text-[#F87171] disabled:opacity-50"
                        >
                          মুছুন
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Onboarding Progress + Portal Sync */}
        <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <h2 className="font-display text-[15.5px] font-bold text-[#F4F1EA]">
                অনবোর্ডিং অগ্রগতি
              </h2>
            </div>
            {onboardingStats && onboardingStats.totalSteps > 0 && (
              <span className="rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-0.5 text-[11.5px] font-bold text-[#2DD4BF] tabular-nums">
                {onboardingStats.completedSteps}/{onboardingStats.totalSteps} ({onboardingStats.percent}%)
              </span>
            )}
          </div>

          {!matchedProfile ? (
            <p className="mt-2.5 text-[13px] text-[#9AA7B0]">
              পোর্টাল অ্যাকাউন্ট যুক্ত নয় — ক্রেতা এখনো ক্লায়েন্ট পোর্টালে সাইন-ইন করেননি।
            </p>
          ) : onboardingStats && onboardingStats.totalSteps === 0 ? (
            <p className="mt-2.5 text-[13px] text-[#9AA7B0]">
              পোর্টাল যুক্ত ({matchedProfile.email || matchedProfile.uid}) — অর্জিত প্রোডাক্টে এখনো কোনো অনবোর্ডিং ধাপ যোগ করা হয়নি।
            </p>
          ) : onboardingStats ? (
            <div className="mt-3 space-y-2">
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="bg-gradient-accent h-full rounded-full transition-all"
                  style={{ width: `${onboardingStats.percent}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {Object.entries(onboardingStats.bySlug).map(([slug, stat]) => (
                  <span
                    key={slug}
                    className="rounded-full border border-white/[0.08] bg-[#0B0F14] px-2.5 py-1 text-[11.5px] text-[#9AA7B0] tabular-nums"
                  >
                    {slug}: {stat.done}/{stat.total}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {/* Support Tickets History */}
        {matchedTickets.length > 0 && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-[16px] font-bold text-[#F4F1EA]">
              <LifeBuoy className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>সাপোর্ট টিকেট ({matchedTickets.length})</span>
            </h2>
            <div className="space-y-2.5">
              {matchedTickets.map((tk) => (
                <div
                  key={tk.id}
                  className="rounded-[16px] border border-white/[0.06] bg-[#12181F] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <span className="font-semibold text-[#F4F1EA]">{tk.subject}</span>
                    <span className="rounded-full border border-white/[0.1] bg-[#0B0F14] px-2 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                      {tk.status === 'answered'
                        ? 'উত্তর পেয়েছেন'
                        : tk.status === 'closed'
                          ? 'বন্ধ'
                          : 'খোলা'}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-[#9AA7B0]">
                    {tk.productName}
                    {tk.orderId ? ` · অর্ডার ${tk.orderId}` : ''} ·{' '}
                    {formatOrderDate(tk.updatedAt || tk.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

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

  const renewalChips: Array<{ id: RenewalFilterChip; label: string; count: number }> = [
    { id: 'all', label: 'সব', count: renewalQueueItems.length },
    { id: '0d', label: 'আজ (০ দিন)', count: renewalQueueItems.filter((i) => i.daysLeft === 0).length },
    {
      id: '1d',
      label: '১ দিন',
      count: renewalQueueItems.filter((i) => i.daysLeft >= 0 && i.daysLeft <= 1).length,
    },
    {
      id: '3d',
      label: '৩ দিন',
      count: renewalQueueItems.filter((i) => i.daysLeft >= 0 && i.daysLeft <= 3).length,
    },
    {
      id: '7d',
      label: '৭ দিন',
      count: renewalQueueItems.filter((i) => i.daysLeft >= 0 && i.daysLeft <= 7).length,
    },
    {
      id: '30d',
      label: '৩০ দিন',
      count: renewalQueueItems.filter((i) => i.daysLeft >= 0 && i.daysLeft <= 30).length,
    },
    {
      id: 'expired',
      label: 'মেয়াদ শেষ',
      count: renewalQueueItems.filter((i) => i.daysLeft < 0).length,
    },
  ];

  const smsConfigured = Boolean(renewalSettings.smsEnabled && renewalSettings.smsEndpoint.trim());
  const emailConfigured = Boolean(
    renewalSettings.emailEnabled && renewalSettings.emailEndpoint.trim()
  );

  // Buyer Board + Renewal Queue
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
            কাস্টমার ও রিনিউয়াল
          </h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            মোবাইল নম্বর অনুযায়ী একত্রিত ক্রেতা তালিকা, LTV, অনবোর্ডিং ও রিনিউয়াল কিউ ({allCustomers.length} জন)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-[12px] border border-white/[0.08] bg-[#12181F] p-1">
            <button
              type="button"
              onClick={() => setBoardTab('customers')}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                boardTab === 'customers'
                  ? 'bg-gradient-accent text-[#0B0F14]'
                  : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>কাস্টমার তালিকা</span>
            </button>
            <button
              type="button"
              onClick={() => setBoardTab('renewals')}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                boardTab === 'renewals'
                  ? 'bg-gradient-accent text-[#0B0F14]'
                  : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>রিনিউয়াল কিউ</span>
              {renewalQueueItems.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums ${
                    boardTab === 'renewals'
                      ? 'bg-[#0B0F14]/20 text-[#0B0F14]'
                      : 'bg-[#E9A426]/20 text-[#E9A426]'
                  }`}
                >
                  {renewalQueueItems.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setBoardTab('affiliates')}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                boardTab === 'affiliates'
                  ? 'bg-gradient-accent text-[#0B0F14]'
                  : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span>অ্যাফিলিয়েট ও পেআউট</span>
              {pendingPayouts.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums ${
                    boardTab === 'affiliates'
                      ? 'bg-[#0B0F14]/20 text-[#0B0F14]'
                      : 'bg-[#E9A426]/20 text-[#E9A426]'
                  }`}
                >
                  {pendingPayouts.length}
                </span>
              )}
            </button>
          </div>

          {boardTab === 'customers' && (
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
          )}
        </div>
      </div>

      {boardTab === 'affiliates' ? (
        <div className="space-y-5">
          {!hasOwnerConfiguredReferralRates(referralSettings).anyConfigured && (
            <div className="rounded-[16px] border border-[#E9A426]/30 bg-[#E9A426]/10 px-4 py-3 text-[13px] text-[#E9A426]">
              কমিশন ও ক্রেতা ডিসকাউন্ট হার এখন ০ / বন্ধ — প্রোগ্রামটি ট্র্যাকিং-অনলি মোডে রয়েছে। সাইট সেটিংস থেকে রেফারেল হার সেট করুন।
            </div>
          )}

          {/* Affiliate KPI Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4">
              <p className="text-[12px] text-[#9AA7B0]">সক্রিয় অ্যাফিলিয়েট</p>
              <p className="font-display mt-1 text-[22px] font-extrabold text-[#F4F1EA] tabular-nums">
                {affiliateProfiles.length} জন
              </p>
            </div>
            <div className="rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4">
              <p className="text-[12px] text-[#9AA7B0]">মোট কমিশন (পেন্ডিংসহ)</p>
              <p className="font-display mt-1 text-[22px] font-extrabold text-[#2DD4BF] tabular-nums">
                {formatTaka(affiliateStats.activeCommissionTotal)}
              </p>
              {affiliateStats.pendingCommissionTotal > 0 && (
                <p className="mt-0.5 text-[11px] text-[#9AA7B0] tabular-nums">
                  পেন্ডিং: {formatTaka(affiliateStats.pendingCommissionTotal)}
                </p>
              )}
            </div>
            <div className="rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4">
              <p className="text-[12px] text-[#9AA7B0]">পেন্ডিং পেআউট রিকোয়েস্ট</p>
              <p className="font-display mt-1 text-[22px] font-extrabold text-[#E9A426] tabular-nums">
                {formatTaka(affiliateStats.pendingPayoutAmount)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#9AA7B0] tabular-nums">
                {pendingPayouts.length}টি অনুরোধ
              </p>
            </div>
            <div className="rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4">
              <p className="text-[12px] text-[#9AA7B0]">মোট পেইড পেআউট</p>
              <p className="font-display mt-1 text-[22px] font-extrabold text-[#F4F1EA] tabular-nums">
                {formatTaka(affiliateStats.paidOutAmount)}
              </p>
            </div>
          </div>

          {/* Payout Requests Queue */}
          <section className="space-y-3 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#E9A426]" aria-hidden="true" />
                <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                  পেআউট রিকোয়েস্ট কিউ ({payouts.length})
                </h2>
              </div>
              <div className="admin-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                {(
                  [
                    { id: 'all', label: 'সব' },
                    { id: 'pending', label: 'পেন্ডিং' },
                    { id: 'approved', label: 'অনুমোদিত' },
                    { id: 'paid', label: 'পেইড' },
                    { id: 'rejected', label: 'বাতিল' },
                  ] as Array<{ id: 'all' | PayoutStatus; label: string }>
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setPayoutFilter(chip.id)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                      payoutFilter === chip.id
                        ? 'bg-gradient-accent text-[#0B0F14]'
                        : 'border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {visiblePayouts.length === 0 ? (
              <AdminEmptyState
                icon={Wallet}
                title="কোনো পেআউট রিকোয়েস্ট নেই"
                description="গ্রাহক পোর্টালের রেফারেল ওয়ালেট থেকে উত্তোলনের অনুরোধ করলে এখানে দেখা যাবে।"
              />
            ) : (
              <div className="space-y-3">
                {visiblePayouts.map((p) => {
                  const isBusy = busyPayoutId === p.id;
                  const noteVal = payoutNotes[p.id] ?? p.adminNote;
                  return (
                    <div
                      key={p.id}
                      className="space-y-3 rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-[15px] font-bold text-[#F4F1EA]">
                              {p.customerName || p.affiliateCode}
                            </span>
                            <span className="rounded-full border border-white/[0.08] bg-[#12181F] px-2 py-0.5 font-mono text-[11px] text-[#9AA7B0]">
                              {p.affiliateCode}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                p.status === 'paid'
                                  ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
                                  : p.status === 'approved'
                                    ? 'bg-[#22D3EE]/15 text-[#22D3EE]'
                                    : p.status === 'rejected'
                                      ? 'bg-[#F87171]/15 text-[#F87171]'
                                      : 'bg-[#E9A426]/15 text-[#E9A426]'
                              }`}
                            >
                              {p.status === 'paid'
                                ? 'পেইড'
                                : p.status === 'approved'
                                  ? 'অনুমোদিত'
                                  : p.status === 'rejected'
                                    ? 'বাতিল'
                                    : 'পেন্ডিং'}
                            </span>
                          </div>
                          <p className="mt-1 text-[13px] text-[#9AA7B0] tabular-nums">
                            {p.method === 'nagad' ? 'Nagad' : 'bKash'}:{' '}
                            <span className="font-mono font-semibold text-[#F4F1EA]">
                              {p.accountNumber}
                            </span>{' '}
                            · {formatShortDate(p.createdAt)}
                          </p>
                        </div>

                        <p className="font-display text-[20px] font-extrabold text-[#E9A426] tabular-nums">
                          {formatTaka(p.amount)}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <input
                          type="text"
                          value={noteVal}
                          onChange={(e) =>
                            setPayoutNotes((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          placeholder="অ্যাডমিন নোট বা TrxID (ঐচ্ছিক)..."
                          className={`${adminInputClass} sm:max-w-[320px]`}
                        />

                        <div className="flex flex-wrap items-center gap-2">
                          {p.status === 'pending' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleUpdatePayoutStatus(p, 'approved')}
                              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[10px] border border-[#22D3EE]/40 bg-[#22D3EE]/12 px-3 py-1.5 text-[12px] font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>অনুমোদন</span>
                            </button>
                          )}
                          {(p.status === 'pending' || p.status === 'approved') && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleUpdatePayoutStatus(p, 'paid')}
                              className="bg-gradient-accent inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[10px] px-3 py-1.5 text-[12px] font-bold text-[#0B0F14] disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>পেইড মার্ক</span>
                            </button>
                          )}
                          {(p.status === 'pending' || p.status === 'approved') && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleUpdatePayoutStatus(p, 'rejected')}
                              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[10px] border border-[#F87171]/35 bg-[#F87171]/10 px-3 py-1.5 text-[12px] font-semibold text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>বাতিল</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Referral Commissions Ledger */}
          <section className="space-y-3 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                রেফারেল কমিশন লেজার ({commissions.length})
              </h2>
              <div className="admin-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                {(
                  [
                    { id: 'all', label: 'সব' },
                    { id: 'pending', label: 'পেন্ডিং' },
                    { id: 'approved', label: 'অনুমোদিত' },
                    { id: 'paid', label: 'পেইড' },
                    { id: 'reversed', label: 'রিভার্সড' },
                  ] as Array<{ id: 'all' | CommissionStatus; label: string }>
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setCommissionFilter(chip.id)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
                      commissionFilter === chip.id
                        ? 'bg-gradient-accent text-[#0B0F14]'
                        : 'border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {visibleCommissions.length === 0 ? (
              <p className="py-4 text-[13px] text-[#9AA7B0]">
                এখনো কোনো রেফারেল কমিশন এন্ট্রি তৈরি হয়নি।
              </p>
            ) : (
              <div className="admin-no-scrollbar overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[11px] font-semibold text-[#9AA7B0] uppercase">
                      <th className="py-2.5 pr-3">অর্ডার</th>
                      <th className="px-3 py-2.5">কোড</th>
                      <th className="px-3 py-2.5">প্রোডাক্ট</th>
                      <th className="px-3 py-2.5 text-right">অর্ডার মূল্য</th>
                      <th className="px-3 py-2.5 text-right">কমিশন</th>
                      <th className="px-3 py-2.5">স্ট্যাটাস</th>
                      <th className="py-2.5 pl-3 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {visibleCommissions.map((c) => {
                      const isBusy = busyCommissionId === c.id;
                      return (
                        <tr key={c.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 pr-3 font-mono font-semibold">
                            <button
                              type="button"
                              onClick={() => onOpenOrder(c.orderId)}
                              className="cursor-pointer text-[#2DD4BF] hover:underline"
                            >
                              #{c.orderId}
                            </button>
                          </td>
                          <td className="px-3 py-3 font-mono text-[12px] text-[#F4F1EA]">
                            {c.referralCode}
                          </td>
                          <td className="px-3 py-3 text-[#F4F1EA]/90">{c.productName || '—'}</td>
                          <td className="px-3 py-3 text-right text-[#9AA7B0] tabular-nums">
                            {formatTaka(c.orderAmount)}
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-[#E9A426] tabular-nums">
                            {formatTaka(c.commissionAmount)}
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                c.status === 'paid'
                                  ? 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
                                  : c.status === 'approved'
                                    ? 'bg-[#22D3EE]/15 text-[#22D3EE]'
                                    : c.status === 'reversed'
                                      ? 'bg-[#F87171]/15 text-[#F87171]'
                                      : 'bg-[#E9A426]/15 text-[#E9A426]'
                              }`}
                            >
                              {c.status === 'paid'
                                ? 'পেইড'
                                : c.status === 'approved'
                                  ? 'অনুমোদিত'
                                  : c.status === 'reversed'
                                    ? 'রিভার্সড'
                                    : 'পেন্ডিং'}
                            </span>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              {c.status === 'pending' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleUpdateCommissionStatus(c, 'approved')}
                                  className="cursor-pointer rounded-[8px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-2 py-1 text-[11px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 disabled:opacity-50"
                                >
                                  অনুমোদন
                                </button>
                              )}
                              {(c.status === 'pending' || c.status === 'approved') && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleUpdateCommissionStatus(c, 'paid')}
                                  className="cursor-pointer rounded-[8px] border border-white/[0.12] bg-[#0B0F14] px-2 py-1 text-[11px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 disabled:opacity-50"
                                >
                                  পেইড
                                </button>
                              )}
                              {c.status !== 'reversed' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleUpdateCommissionStatus(c, 'reversed')}
                                  className="cursor-pointer rounded-[8px] border border-[#F87171]/30 bg-[#F87171]/10 px-2 py-1 text-[11px] font-semibold text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-50"
                                >
                                  রিভার্স
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Affiliate Directory */}
          <section className="space-y-3 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
              অ্যাফিলিয়েট ডিরেক্টরি ({affiliateProfiles.length})
            </h2>
            {affiliateProfiles.length === 0 ? (
              <p className="py-3 text-[13px] text-[#9AA7B0]">
                গ্রাহক পোর্টালে প্রোফাইল ও রেফারেল ট্যাব ওপেন করলে অ্যাফিলিয়েট কোড তৈরি হয়।
              </p>
            ) : (
              <div className="admin-no-scrollbar overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[11px] font-semibold text-[#9AA7B0] uppercase">
                      <th className="py-2.5 pr-3">নাম</th>
                      <th className="px-3 py-2.5">কোড</th>
                      <th className="px-3 py-2.5 text-right">ক্লিক</th>
                      <th className="px-3 py-2.5 text-right">সাইন-আপ</th>
                      <th className="px-3 py-2.5 text-right">পেইড অর্ডার</th>
                      <th className="py-2.5 pl-3 text-right">মোট আয়</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {affiliateProfiles.map((prof) => (
                      <tr key={prof.code} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 pr-3 font-semibold text-[#F4F1EA]">
                          {prof.displayName || 'পোর্টাল ক্রেতা'}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[12px] text-[#2DD4BF]">
                          {prof.code}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#9AA7B0] tabular-nums">
                          {prof.clicks}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#9AA7B0] tabular-nums">
                          {prof.signups}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-[#F4F1EA] tabular-nums">
                          {prof.paidOrders}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-bold text-[#E9A426] tabular-nums">
                          {formatTaka(prof.totalEarned)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : boardTab === 'renewals' ? (
        <div className="space-y-4">
          {/* Renewal Stats + Channel Status */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4">
              <p className="text-[12px] text-[#9AA7B0]">৩০ দিনের মধ্যে মেয়াদ</p>
              <p className="font-display mt-1 text-[22px] font-extrabold text-[#E9A426] tabular-nums">
                {renewalQueueItems.length}টি অর্ডার
              </p>
            </div>

            <div className="rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4">
              <p className="text-[12px] text-[#9AA7B0]">রিনিউয়াল কনভার্সন (বাস্তব)</p>
              <p className="font-display mt-1 text-[22px] font-extrabold text-[#2DD4BF] tabular-nums">
                {renewalConversionStats.ratePct}%{' '}
                <span className="text-[12px] font-medium text-[#9AA7B0]">
                  ({renewalConversionStats.convertedCount}/{renewalConversionStats.remindedCount})
                </span>
              </p>
            </div>

            <div className="rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4">
              <p className="text-[12px] text-[#9AA7B0]">রিমাইন্ডার চ্যানেল</p>
              <p className="mt-1.5 text-[12.5px] font-medium text-[#F4F1EA]">
                WhatsApp: {renewalSettings.whatsappManualEnabled ? 'ম্যানুয়াল কিউ চালু' : 'বন্ধ'}
              </p>
              <p className="mt-0.5 text-[11.5px] text-[#9AA7B0]">
                SMS (SendX): {smsConfigured ? 'কনফিগার করা' : 'কনফিগার করা নেই — কিউ অনলি'} · Email:{' '}
                {emailConfigured ? 'কনফিগার করা' : 'কনফিগার করা নেই — কিউ অনলি'}
              </p>
            </div>
          </div>

          <div className="admin-no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {renewalChips.map((chip) => {
              const active = renewalFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setRenewalFilter(chip.id)}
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

          {filteredRenewals.length === 0 ? (
            <AdminEmptyState
              icon={RefreshCw}
              title="রিনিউয়াল কিউ এখন খালি"
              description="আগামী ৩০ দিনের মধ্যে মেয়াদ শেষ হবে বা মেয়াদোত্তীর্ণ কোনো ডেলিভার্ড অর্ডার নেই।"
            />
          ) : (
            <div className="space-y-3">
              {filteredRenewals.map(({ order, expiry, daysLeft, milestone }) => {
                const waUrl = buildRenewalWhatsAppUrl(order, order.productName, daysLeft);
                const isBusy = busyRenewalOrderId === order.orderId;
                return (
                  <div
                    key={order.orderId}
                    className="flex flex-col gap-3 rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenOrder(order.orderId)}
                          className="font-display cursor-pointer text-[15px] font-bold text-[#F4F1EA] hover:text-[#2DD4BF] tabular-nums"
                        >
                          #{order.orderId}
                        </button>
                        {expiryBadge(expiry)}
                        {(order.renewalReminderCount ?? 0) > 0 && (
                          <span className="rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF] tabular-nums">
                            রিমাইন্ডার {order.renewalReminderCount} বার
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[14px] font-semibold text-[#F4F1EA]">
                        {order.productName} · {order.buyerName}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#9AA7B0] tabular-nums">
                        {order.buyerPhone} · মেয়াদ: {formatShortDate(expiry.expiresAt)}
                        {order.lastReminderMilestone ? ` · শেষ লগ: ${order.lastReminderMilestone}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-gradient-accent inline-flex min-h-[38px] items-center gap-1.5 rounded-[12px] px-3.5 py-1.5 text-[12.5px] font-bold text-[#0B0F14]"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5" />
                        <span>রিমাইন্ডার</span>
                      </a>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleMarkReminderSent(order.orderId, milestone)}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3 py-1.5 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>রিমাইন্ডার পাঠানো হয়েছে</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>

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
        </>
      )}
    </div>
  );
}
