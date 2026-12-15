import { ArrowLeft, CheckCircle2, Download, Phone, Search, Send, Tag, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import {
  completeOrderDelivery,
  markOrderFailed,
  markOrderPaidManual,
  updateOrderDeliveryInfo,
} from '../../services/adminService';
import type { AlertSettings } from '../../types/adminGrowth';
import { getPaymentMethodLabel, type Order, type OrderStatus } from '../../types/order';
import {
  buildFollowUpWhatsAppUrl,
  buildOrdersCsv,
  buildOrdersCsvFilename,
  getAbandonedFollowUpOrders,
} from '../../utils/adminGrowth';
import { formatOrderDate, formatTaka, normalizeOrderPhone } from '../../utils/format';
import {
  AdminCopyChip,
  adminInputClass,
  adminLabelClass,
  ConfirmDialog,
  DeliveryTypeLabel,
  OrderStatusPill,
} from './adminUi';

export type OrderFilter = 'all' | OrderStatus | 'follow-up';

type PendingOwnerAction =
  | { type: 'deliver' }
  | { type: 'update-delivery' }
  | { type: 'mark-paid' }
  | { type: 'mark-failed' }
  | null;

interface AdminOrdersProps {
  orders: Order[];
  selectedOrderId: string | null;
  alertSettings?: AlertSettings;
  externalFilter?: OrderFilter | null;
  onConsumeExternalFilter?: () => void;
  onSelectOrder: (orderId: string | null) => void;
  onToast: (message: string) => void;
}

export function AdminOrders({
  orders,
  selectedOrderId,
  alertSettings,
  externalFilter,
  onConsumeExternalFilter,
  onSelectOrder,
  onToast,
}: AdminOrdersProps) {
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deliveryDraft, setDeliveryDraft] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingOwnerAction>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (externalFilter) {
      setFilter(externalFilter);
      onConsumeExternalFilter?.();
    }
  }, [externalFilter, onConsumeExternalFilter]);

  const followUpOrders = useMemo(() => getAbandonedFollowUpOrders(orders, 60), [orders]);
  const followUpIdSet = useMemo(
    () => new Set(followUpOrders.map((item) => item.order.orderId)),
    [followUpOrders]
  );

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.orderId === selectedOrderId) ?? null
    : null;

  useEffect(() => {
    if (selectedOrder) {
      setDeliveryDraft(selectedOrder.deliveryInfo || '');
    }
  }, [selectedOrder?.orderId, selectedOrder?.deliveryInfo]);

  const executeOwnerAction = async () => {
    if (!selectedOrder || !pendingAction) return;
    setBusy(true);
    try {
      if (pendingAction.type === 'deliver') {
        await completeOrderDelivery(selectedOrder.orderId, deliveryDraft);
        onToast('ডেলিভারি সম্পন্ন হয়েছে');
      } else if (pendingAction.type === 'update-delivery') {
        await updateOrderDeliveryInfo(selectedOrder.orderId, deliveryDraft);
        onToast('ডেলিভারি তথ্য আপডেট হয়েছে');
      } else if (pendingAction.type === 'mark-paid') {
        await markOrderPaidManual(
          selectedOrder.orderId,
          alertSettings
            ? { newOrder: alertSettings.newOrder, webhookUrl: alertSettings.webhookUrl }
            : undefined
        );
        onToast('অর্ডার পেইড হিসেবে মার্ক হয়েছে');
      } else if (pendingAction.type === 'mark-failed') {
        await markOrderFailed(selectedOrder.orderId);
        onToast('অর্ডার ফেইলড হিসেবে মার্ক হয়েছে');
      }
      setPendingAction(null);
    } catch {
      onToast('অ্যাকশন সম্পন্ন করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusy(false);
    }
  };

  // Order Detail Full View inside Admin (NO delete action)
  if (selectedOrder) {
    const confirmMeta =
      pendingAction?.type === 'deliver'
        ? {
            title: 'ডেলিভারি সম্পন্ন করবেন?',
            desc: `অর্ডার ${selectedOrder.orderId} এর স্ট্যাটাস "ডেলিভার্ড" করা হবে এবং উপরের ডেলিভারি তথ্য সেভ হবে।`,
            label: 'ডেলিভারি সম্পন্ন করুন',
            danger: false,
          }
        : pendingAction?.type === 'update-delivery'
        ? {
            title: 'ডেলিভারি তথ্য আপডেট করবেন?',
            desc: `অর্ডার ${selectedOrder.orderId} এর ডেলিভারি তথ্য নতুন লেখা দিয়ে আপডেট করা হবে।`,
            label: 'আপডেট করুন',
            danger: false,
          }
        : pendingAction?.type === 'mark-paid'
        ? {
            title: 'পেইড হিসেবে মার্ক করবেন?',
            desc: `অর্ডার ${selectedOrder.orderId} পেইড করা হবে এবং প্রোডাক্টের বিক্রি সংখ্যা +1 বাড়বে (শুধু একবার)।`,
            label: 'পেইড মার্ক করুন',
            danger: false,
          }
        : pendingAction?.type === 'mark-failed'
        ? {
            title: 'ফেইলড মার্ক করবেন?',
            desc: `অর্ডার ${selectedOrder.orderId} এর স্ট্যাটাস "ফেইলড" করা হবে।`,
            label: 'ফেইলড মার্ক করুন',
            danger: true,
          }
        : null;

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => onSelectOrder(null)}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>সব অর্ডার</span>
        </button>

        {/* Order Header Card */}
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-[22px] font-extrabold text-[#F4F1EA] tabular-nums">
                  {selectedOrder.orderId}
                </h1>
                <OrderStatusPill status={selectedOrder.status} />
                {selectedOrder.referralCode && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-1 text-[11px] font-bold leading-none text-[#2DD4BF]">
                    <Tag className="h-3 w-3" aria-hidden="true" />
                    <span>রেফারেল</span>
                  </span>
                )}
                <AdminCopyChip
                  value={selectedOrder.orderId}
                  onCopied={() => onToast('অর্ডার আইডি কপি হয়েছে')}
                />
              </div>
              <p className="mt-1.5 text-[14px] text-[#9AA7B0]">
                {selectedOrder.productName} · <DeliveryTypeLabel type={selectedOrder.deliveryType} />
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[12px] text-[#9AA7B0]">মোট পরিমাণ</p>
              <p className="font-display text-[24px] font-extrabold text-[#E9A426] tabular-nums">
                {formatTaka(selectedOrder.amount)}
              </p>
            </div>
          </div>

          <dl className="mt-6 divide-y divide-white/[0.06] text-[14px]">
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">ক্রেতার নাম</dt>
              <dd className="font-semibold text-[#F4F1EA]">{selectedOrder.buyerName}</dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">মোবাইল নম্বর</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <a
                  href={`tel:${selectedOrder.buyerPhone}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#2DD4BF] tabular-nums hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{selectedOrder.buyerPhone}</span>
                </a>
                <AdminCopyChip
                  value={selectedOrder.buyerPhone}
                  onCopied={() => onToast('ফোন নম্বর কপি হয়েছে')}
                />
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">ইমেইল</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <span className="break-all text-[#F4F1EA]">{selectedOrder.buyerEmail}</span>
                <AdminCopyChip
                  value={selectedOrder.buyerEmail}
                  onCopied={() => onToast('ইমেইল কপি হয়েছে')}
                />
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">পেমেন্ট মেথড</dt>
              <dd className="font-semibold text-[#F4F1EA]">
                {selectedOrder.paymentMethod
                  ? getPaymentMethodLabel(selectedOrder.paymentMethod)
                  : '—'}
              </dd>
            </div>

            {(selectedOrder.couponCode || selectedOrder.discountAmount > 0 || selectedOrder.referralCode) && (
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#9AA7B0]">
                  {selectedOrder.referralCode ? 'রেফারেল ও ছাড়' : 'কুপন ও ছাড়'}
                </dt>
                <dd className="flex flex-wrap items-center gap-2">
                  {selectedOrder.referralCode && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#2DD4BF]">
                      রেফারেল
                    </span>
                  )}
                  {(selectedOrder.referralCode || selectedOrder.couponCode) && (
                    <span className="rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2.5 py-0.5 font-mono text-[12px] font-bold text-[#E9A426]">
                      {selectedOrder.referralCode || selectedOrder.couponCode}
                    </span>
                  )}
                  {selectedOrder.discountAmount > 0 && (
                    <span className="font-display font-bold text-[#E9A426] tabular-nums">
                      -{formatTaka(selectedOrder.discountAmount)}
                    </span>
                  )}
                </dd>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">PayVerify সেশন আইডি</dt>
              <dd className="break-all font-mono text-[13px] text-[#F4F1EA]">
                {selectedOrder.payverifySessionId || '—'}
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">TrxID</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <span className="break-all font-mono text-[13px] text-[#F4F1EA]">
                  {selectedOrder.trxId || '—'}
                </span>
                {selectedOrder.trxId && (
                  <AdminCopyChip
                    value={selectedOrder.trxId}
                    onCopied={() => onToast('TrxID কপি হয়েছে')}
                  />
                )}
              </dd>
            </div>

            {selectedOrder.sender && (
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#9AA7B0]">সেন্ডার নম্বর</dt>
                <dd className="font-mono text-[13px] text-[#F4F1EA] tabular-nums">
                  {selectedOrder.sender}
                </dd>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">অর্ডার তৈরি</dt>
              <dd className="text-[#F4F1EA] tabular-nums">
                {formatOrderDate(selectedOrder.createdAt)}
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">পেমেন্ট সময়</dt>
              <dd className="text-[#F4F1EA] tabular-nums">
                {formatOrderDate(selectedOrder.paidAt)}
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">ডেলিভারি সময়</dt>
              <dd className="text-[#F4F1EA] tabular-nums">
                {formatOrderDate(selectedOrder.deliveredAt)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Owner Delivery & Status Actions */}
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
            ডেলিভারি ও স্ট্যাটাস অ্যাকশন
          </h2>

          <div className="mt-4">
            <label htmlFor="order-delivery-info" className={adminLabelClass}>
              ডেলিভারি তথ্য (ডাউনলোড লিংক / লাইসেন্স কী / অ্যাকাউন্ট নোট)
            </label>
            <textarea
              id="order-delivery-info"
              rows={4}
              value={deliveryDraft}
              onChange={(e) => setDeliveryDraft(e.target.value)}
              placeholder="ডেলিভারি লিংক, লাইসেন্স কী বা নোট লিখুন…"
              className={adminInputClass}
            />
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {selectedOrder.status === 'paid' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setPendingAction({ type: 'deliver' })}
                className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] disabled:opacity-60 sm:w-auto"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>ডেলিভারি সম্পন্ন করুন</span>
              </button>
            )}

            {selectedOrder.status === 'delivered' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setPendingAction({ type: 'update-delivery' })}
                className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] disabled:opacity-60 sm:w-auto"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>আবার ডেলিভারি তথ্য পাঠান / আপডেট করুন</span>
              </button>
            )}

            {selectedOrder.status === 'pending' && (
              <>
                {followUpIdSet.has(selectedOrder.orderId) && buildFollowUpWhatsAppUrl(selectedOrder) && (
                  <a
                    href={buildFollowUpWhatsAppUrl(selectedOrder)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[14px] border border-[#2DD4BF]/45 bg-[#2DD4BF]/12 px-4 py-2.5 text-[14px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/20 sm:w-auto"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>WhatsApp ফলো-আপ</span>
                  </a>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingAction({ type: 'mark-paid' })}
                  className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] disabled:opacity-60 sm:w-auto"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>পেইড হিসেবে মার্ক করুন</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingAction({ type: 'mark-failed' })}
                  className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-2.5 text-[14px] font-semibold text-[#F87171] hover:bg-[#F87171]/20 disabled:opacity-60 sm:w-auto"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  <span>ফেইলড মার্ক করুন</span>
                </button>
              </>
            )}
          </div>
        </div>

        <ConfirmDialog
          open={Boolean(confirmMeta)}
          title={confirmMeta?.title ?? ''}
          description={confirmMeta?.desc ?? ''}
          confirmLabel={confirmMeta?.label ?? 'নিশ্চিত করুন'}
          danger={confirmMeta?.danger}
          busy={busy}
          onConfirm={() => void executeOwnerAction()}
          onCancel={() => setPendingAction(null)}
        />
      </div>
    );
  }

  // Orders List View
  const rawQuery = searchQuery.trim().toLowerCase();
  const normalizedPhoneQuery = rawQuery ? normalizeOrderPhone(rawQuery).toLowerCase() : '';

  const filteredOrders = orders.filter((o) => {
    if (filter === 'follow-up') {
      if (!followUpIdSet.has(o.orderId)) return false;
    } else if (filter !== 'all' && o.status !== filter) {
      return false;
    }
    if (!rawQuery) return true;
    const matchId = o.orderId.toLowerCase().includes(rawQuery);
    const matchName = o.buyerName.toLowerCase().includes(rawQuery);
    const matchPhone =
      o.buyerPhone.toLowerCase().includes(rawQuery) ||
      (normalizedPhoneQuery.length >= 4 && o.buyerPhone.toLowerCase().includes(normalizedPhoneQuery));
    return matchId || matchName || matchPhone;
  });

  const filterChips: { id: OrderFilter; label: string; count?: number }[] = [
    { id: 'all', label: 'সব' },
    { id: 'pending', label: 'পেন্ডিং' },
    { id: 'follow-up', label: 'ফলো-আপ', count: followUpOrders.length },
    { id: 'paid', label: 'পেইড-প্রসেসিং' },
    { id: 'delivered', label: 'ডেলিভার্ড' },
    { id: 'failed', label: 'ফেইলড' },
  ];

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) return;
    const csv = buildOrdersCsv(filteredOrders);
    const filename = buildOrdersCsvFilename();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast(`${filteredOrders.length}টি অর্ডার CSV ডাউনলোড হয়েছে`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">অর্ডার</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            সব অর্ডার দেখুন, পেমেন্ট যাচাই করুন এবং ডেলিভারি সম্পন্ন করুন
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredOrders.length === 0}
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 self-start rounded-[14px] border border-white/[0.10] bg-[#12181F] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
        >
          <Download className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
          <span>CSV ডাউনলোড</span>
        </button>
      </div>

      {/* Filter Chips + Search */}
      <div className="space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                <span>{chip.label}</span>
                {chip.count && chip.count > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums ${
                      active ? 'bg-[#0B0F14]/20 text-[#0B0F14]' : 'bg-[#E9A426]/20 text-[#E9A426]'
                    }`}
                  >
                    {chip.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="অর্ডার আইডি, ফোন নম্বর (01...) বা ক্রেতার নাম খুঁজুন…"
            className={`${adminInputClass} pl-10`}
          />
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-8 text-center text-[14px] text-[#9AA7B0]">
          কোনো অর্ডার পাওয়া যায়নি।
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isFollowUp = followUpIdSet.has(order.orderId);
            const followUpWaHref = isFollowUp ? buildFollowUpWhatsAppUrl(order) : '';

            return (
              <div
                key={order.orderId}
                role="button"
                tabIndex={0}
                onClick={() => onSelectOrder(order.orderId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectOrder(order.orderId);
                  }
                }}
                className="flex w-full cursor-pointer flex-col gap-3 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4 text-left transition-colors hover:border-[#2DD4BF]/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-[15px] font-bold text-[#F4F1EA] tabular-nums">
                      {order.orderId}
                    </span>
                    <OrderStatusPill status={order.status} />
                    <DeliveryTypeLabel type={order.deliveryType} />
                    {order.referralCode && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#2DD4BF]">
                        রেফারেল
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[14px] font-medium text-[#F4F1EA]/90">
                    {order.productName}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#9AA7B0]">
                    {order.buyerName} · <span className="tabular-nums">{order.buyerPhone}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-2.5 text-left sm:flex-nowrap sm:justify-end sm:border-0 sm:pt-0 sm:text-right">
                  {followUpWaHref && (
                    <a
                      href={followUpWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-3.5 py-1.5 text-[12px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/22"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                      <span>WhatsApp ফলো-আপ</span>
                    </a>
                  )}
                  <div>
                    <p className="font-display text-[17px] font-extrabold text-[#E9A426] tabular-nums">
                      {formatTaka(order.amount)}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#9AA7B0] tabular-nums">
                      {formatOrderDate(order.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
