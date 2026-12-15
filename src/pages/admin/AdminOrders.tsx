import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Send,
  ShoppingBag,
  Tag,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { WhatsAppIcon } from '../../components/SocialIcons';
import {
  completeOrderDelivery,
  createManualOrder,
  markOrderFailed,
  markOrderPaidManual,
  refundOrder,
  updateOrderDeliveryInfo,
} from '../../services/adminService';
import type { AlertSettings } from '../../types/adminGrowth';
import {
  getPaymentMethodLabel,
  type Order,
  type OrderStatus,
  type PaymentMethod,
} from '../../types/order';
import type { Product } from '../../types/product';
import {
  buildFollowUpWhatsAppUrl,
  buildOrdersCsv,
  buildOrdersCsvFilename,
  filterOrdersByDateRange,
  getAbandonedFollowUpOrders,
  type AdminDateRange,
} from '../../utils/adminGrowth';
import { formatOrderDate, formatTaka, normalizeOrderPhone } from '../../utils/format';
import {
  AdminCopyChip,
  AdminEmptyState,
  adminInputClass,
  adminLabelClass,
  AdminModal,
  ConfirmDialog,
  DeliveryTypeLabel,
  OrderStatusPill,
  type AdminToastPayload,
} from './adminUi';

export type OrderFilter = 'all' | OrderStatus | 'follow-up';

type PendingOwnerAction =
  | { type: 'deliver' }
  | { type: 'update-delivery' }
  | { type: 'mark-paid' }
  | { type: 'mark-failed' }
  | { type: 'refund' }
  | null;

interface AdminOrdersProps {
  orders: Order[];
  products: Product[];
  selectedOrderId: string | null;
  alertSettings?: AlertSettings;
  externalFilter?: OrderFilter | null;
  onConsumeExternalFilter?: () => void;
  onSelectOrder: (orderId: string | null) => void;
  onToast: (payload: AdminToastPayload) => void;
}

const DATE_PRESETS: Array<{ id: AdminDateRange; label: string }> = [
  { id: 'today', label: 'আজ' },
  { id: '7d', label: '৭ দিন' },
  { id: '30d', label: '৩০ দিন' },
  { id: 'all', label: 'সব সময়' },
];

export function AdminOrders({
  orders,
  products,
  selectedOrderId,
  alertSettings,
  externalFilter,
  onConsumeExternalFilter,
  onSelectOrder,
  onToast,
}: AdminOrdersProps) {
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [dateRange, setDateRange] = useState<AdminDateRange>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deliveryDraft, setDeliveryDraft] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingOwnerAction>(null);
  const [busy, setBusy] = useState(false);

  // Manual Order Modal state
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualProductId, setManualProductId] = useState('');
  const [manualBuyerName, setManualBuyerName] = useState('');
  const [manualBuyerPhone, setManualBuyerPhone] = useState('');
  const [manualBuyerEmail, setManualBuyerEmail] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualMethod, setManualMethod] = useState<PaymentMethod | ''>('bkash');
  const [manualTrxId, setManualTrxId] = useState('');
  const [manualStatus, setManualStatus] = useState<'paid' | 'delivered'>('delivered');
  const [manualDeliveryInfo, setManualDeliveryInfo] = useState('');
  const [creatingManual, setCreatingManual] = useState(false);

  useEffect(() => {
    if (externalFilter) {
      setFilter(externalFilter);
      onConsumeExternalFilter?.();
    }
  }, [externalFilter, onConsumeExternalFilter]);

  const rangedOrders = useMemo(
    () => filterOrdersByDateRange(orders, dateRange),
    [orders, dateRange]
  );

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
      } else if (pendingAction.type === 'refund') {
        await refundOrder(selectedOrder.orderId);
        onToast('অর্ডার রিফান্ড হিসেবে মার্ক হয়েছে');
      }
      setPendingAction(null);
    } catch {
      onToast('অ্যাকশন সম্পন্ন করা যায়নি — আবার চেষ্টা করুন');
    } finally {
      setBusy(false);
    }
  };

  const openManualModal = () => {
    const first = products[0];
    setManualProductId(first?.id ?? '');
    setManualAmount(first && first.price > 0 ? String(first.price) : '');
    setManualBuyerName('');
    setManualBuyerPhone('');
    setManualBuyerEmail('');
    setManualMethod('bkash');
    setManualTrxId('');
    setManualStatus('delivered');
    setManualDeliveryInfo('');
    setManualModalOpen(true);
  };

  const handleCreateManualOrder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (creatingManual) return;
    const prod = products.find((p) => p.id === manualProductId);
    const amountNum = Number(manualAmount);
    if (!prod || !manualBuyerName.trim() || !manualBuyerPhone.trim() || !Number.isFinite(amountNum) || amountNum < 0) {
      return;
    }

    setCreatingManual(true);
    try {
      const createdId = await createManualOrder({
        product: prod,
        amount: Math.round(amountNum),
        buyerName: manualBuyerName,
        buyerPhone: manualBuyerPhone,
        buyerEmail: manualBuyerEmail,
        paymentMethod: manualMethod,
        trxId: manualTrxId,
        status: manualStatus,
        deliveryInfo: manualDeliveryInfo,
      });
      setManualModalOpen(false);
      onToast(`ম্যানুয়াল অর্ডার ${createdId} তৈরি হয়েছে`);
      onSelectOrder(createdId);
    } catch {
      onToast('ম্যানুয়াল অর্ডার তৈরি করা যায়নি');
    } finally {
      setCreatingManual(false);
    }
  };

  // Order Detail Full View inside Admin (with Status Timeline, Printable Invoice & Refund)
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
              : pendingAction?.type === 'refund'
                ? {
                    title: 'রিফান্ড হিসেবে মার্ক করবেন?',
                    desc: `অর্ডার ${selectedOrder.orderId} (${formatTaka(selectedOrder.amount)}) রিফান্ডেড করা হবে এবং মোট বিক্রির হিসাব থেকে বাদ যাবে।`,
                    label: 'রিফান্ড নিশ্চিত করুন',
                    danger: true,
                  }
                : null;

    const timelineSteps = [
      {
        label: 'অর্ডার তৈরি',
        time: formatOrderDate(selectedOrder.createdAt),
        done: true,
        accent: 'bg-[#2DD4BF] text-[#0B0F14]',
      },
      {
        label: selectedOrder.status === 'failed' ? 'পেমেন্ট ব্যর্থ' : 'পেমেন্ট সম্পন্ন',
        time:
          selectedOrder.paidAt
            ? formatOrderDate(selectedOrder.paidAt)
            : selectedOrder.status === 'failed'
              ? 'ব্যর্থ'
              : 'অপেক্ষমাণ',
        done:
          selectedOrder.status === 'paid' ||
          selectedOrder.status === 'delivered' ||
          selectedOrder.status === 'refunded',
        failed: selectedOrder.status === 'failed',
        accent:
          selectedOrder.status === 'failed'
            ? 'bg-[#F87171] text-[#0B0F14]'
            : 'bg-[#22D3EE] text-[#0B0F14]',
      },
      {
        label: selectedOrder.status === 'refunded' ? 'রিফান্ড সম্পন্ন' : 'ডেলিভারি সম্পন্ন',
        time:
          selectedOrder.status === 'refunded'
            ? formatOrderDate(selectedOrder.refundedAt ?? selectedOrder.deliveredAt)
            : selectedOrder.deliveredAt
              ? formatOrderDate(selectedOrder.deliveredAt)
              : 'বাকি',
        done: selectedOrder.status === 'delivered' || selectedOrder.status === 'refunded',
        accent:
          selectedOrder.status === 'refunded'
            ? 'bg-[#E9A426] text-[#0B0F14]'
            : 'bg-[#2DD4BF] text-[#0B0F14]',
      },
    ];

    return (
      <div className="space-y-5">
        <div className="admin-print-hidden flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectOrder(null)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-[14px] font-semibold text-[#9AA7B0] hover:text-[#2DD4BF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>সব অর্ডার</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[12px] border border-white/[0.10] bg-[#12181F] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/45 hover:text-[#2DD4BF]"
          >
            <Printer className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <span>ইনভয়েস প্রিন্ট</span>
          </button>
        </div>

        {/* Printable Invoice + Detail Card */}
        <div className="admin-invoice-print rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-[22px] font-extrabold text-[#F4F1EA] tabular-nums">
                  {selectedOrder.orderId}
                </h1>
                <OrderStatusPill status={selectedOrder.status} />
                {selectedOrder.manualOrder && (
                  <span className="rounded-full border border-white/[0.12] bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-semibold text-[#9AA7B0]">
                    ম্যানুয়াল
                  </span>
                )}
                {selectedOrder.referralCode && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2.5 py-1 text-[11px] font-bold leading-none text-[#2DD4BF]">
                    <Tag className="h-3 w-3" aria-hidden="true" />
                    <span>রেফারেল</span>
                  </span>
                )}
                <span className="admin-print-hidden">
                  <AdminCopyChip
                    value={selectedOrder.orderId}
                    onCopied={() => onToast('অর্ডার আইডি কপি হয়েছে')}
                  />
                </span>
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

          {/* Visual Status Timeline */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/70 p-3.5 sm:grid-cols-3">
            {timelineSteps.map((step, idx) => (
              <div key={step.label} className="flex items-center gap-3">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                    step.done || step.failed
                      ? step.accent
                      : 'border border-white/[0.12] bg-[#12181F] text-[#9AA7B0]'
                  }`}
                >
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : step.failed ? (
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[#F4F1EA]">{step.label}</p>
                  <p className="truncate text-[11px] text-[#9AA7B0] tabular-nums">{step.time}</p>
                </div>
              </div>
            ))}
          </div>

          <dl className="mt-5 divide-y divide-white/[0.06] text-[14px]">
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
                <span className="admin-print-hidden">
                  <AdminCopyChip
                    value={selectedOrder.buyerPhone}
                    onCopied={() => onToast('ফোন নম্বর কপি হয়েছে')}
                  />
                </span>
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">ইমেইল</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <span className="break-all text-[#F4F1EA]">{selectedOrder.buyerEmail || '—'}</span>
                {selectedOrder.buyerEmail && (
                  <span className="admin-print-hidden">
                    <AdminCopyChip
                      value={selectedOrder.buyerEmail}
                      onCopied={() => onToast('ইমেইল কপি হয়েছে')}
                    />
                  </span>
                )}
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

            {(selectedOrder.couponCode ||
              selectedOrder.discountAmount > 0 ||
              selectedOrder.referralCode) && (
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#9AA7B0]">
                  {selectedOrder.referralCode ? 'রেফারেল ও ছাড়' : 'কুপন ও ছাড়'}
                </dt>
                <dd className="flex flex-wrap items-center gap-2">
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
                  <span className="admin-print-hidden">
                    <AdminCopyChip
                      value={selectedOrder.trxId}
                      onCopied={() => onToast('TrxID কপি হয়েছে')}
                    />
                  </span>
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
          </dl>
        </div>

        {/* Owner Delivery & Status Actions */}
        <div className="admin-print-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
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
                <span>ডেলিভারি তথ্য আপডেট করুন</span>
              </button>
            )}

            {(selectedOrder.status === 'paid' || selectedOrder.status === 'delivered') && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setPendingAction({ type: 'refund' })}
                className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-[#E9A426]/40 bg-[#E9A426]/12 px-4 py-2.5 text-[14px] font-semibold text-[#E9A426] hover:bg-[#E9A426]/20 disabled:opacity-60 sm:w-auto"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>রিফান্ড করুন</span>
              </button>
            )}

            {selectedOrder.status === 'pending' && (
              <>
                {followUpIdSet.has(selectedOrder.orderId) &&
                  buildFollowUpWhatsAppUrl(selectedOrder) && (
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

  const statusCounts = {
    all: rangedOrders.length,
    paid: rangedOrders.filter((o) => o.status === 'paid').length,
    pending: rangedOrders.filter((o) => o.status === 'pending').length,
    'follow-up': rangedOrders.filter((o) => followUpIdSet.has(o.orderId)).length,
    delivered: rangedOrders.filter((o) => o.status === 'delivered').length,
    failed: rangedOrders.filter((o) => o.status === 'failed').length,
    refunded: rangedOrders.filter((o) => o.status === 'refunded').length,
  };

  const filteredOrders = rangedOrders.filter((o) => {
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
      (normalizedPhoneQuery.length >= 4 &&
        o.buyerPhone.toLowerCase().includes(normalizedPhoneQuery));
    return matchId || matchName || matchPhone;
  });

  const filterChips: { id: OrderFilter; label: string; count: number }[] = [
    { id: 'all', label: 'সব', count: statusCounts.all },
    { id: 'paid', label: 'পেইড-প্রসেসিং', count: statusCounts.paid },
    { id: 'pending', label: 'পেন্ডিং', count: statusCounts.pending },
    { id: 'follow-up', label: 'ফলো-আপ', count: statusCounts['follow-up'] },
    { id: 'delivered', label: 'ডেলিভার্ড', count: statusCounts.delivered },
    { id: 'failed', label: 'ফেইলড', count: statusCounts.failed },
    { id: 'refunded', label: 'রিফান্ডেড', count: statusCounts.refunded },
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

  const manualValid =
    Boolean(manualProductId) &&
    manualBuyerName.trim().length > 0 &&
    manualBuyerPhone.trim().length >= 6 &&
    manualAmount.trim() !== '' &&
    Number(manualAmount) >= 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">অর্ডার</h1>
          <p className="mt-1 text-[14px] text-[#9AA7B0]">
            অর্ডার যাচাই, ডেলিভারি, ম্যানুয়াল অর্ডার ও ইনভয়েস প্রিন্ট পরিচালনা করুন
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openManualModal}
            className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-[14px] px-4 py-2 text-[13px] font-bold text-[#0B0F14]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>ম্যানুয়াল অর্ডার</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredOrders.length === 0}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.10] bg-[#12181F] px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Date Range Presets + Status Chips (with counts) + Search */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="admin-no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {DATE_PRESETS.map((preset) => {
              const active = dateRange === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setDateRange(preset.id)}
                  className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-[10px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                    active
                      ? 'border border-[#2DD4BF]/40 bg-[#2DD4BF]/14 text-[#2DD4BF]'
                      : 'border border-white/[0.06] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                  }`}
                >
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="admin-no-scrollbar flex gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums ${
                    active
                      ? 'bg-[#0B0F14]/20 text-[#0B0F14]'
                      : (chip.id === 'paid' || chip.id === 'follow-up') && chip.count > 0
                        ? 'bg-[#E9A426]/20 text-[#E9A426]'
                        : 'bg-white/[0.06] text-[#9AA7B0]'
                  }`}
                >
                  {chip.count}
                </span>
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
        <AdminEmptyState
          icon={ShoppingBag}
          title="কোনো অর্ডার পাওয়া যায়নি"
          description="ফিল্টার বা সময়সীমা বদলে দেখুন অথবা WhatsApp/অফলাইন বিক্রির জন্য ম্যানুয়াল অর্ডার যোগ করুন।"
          actionLabel="ম্যানুয়াল অর্ডার যোগ করুন"
          onAction={openManualModal}
        />
      ) : (
        <div className="space-y-2.5">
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
                className="flex w-full cursor-pointer flex-col gap-3 rounded-[18px] border border-white/[0.06] bg-[#12181F] p-4 text-left transition-colors hover:border-[#2DD4BF]/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-[15px] font-bold text-[#F4F1EA] tabular-nums">
                      {order.orderId}
                    </span>
                    <OrderStatusPill status={order.status} />
                    <DeliveryTypeLabel type={order.deliveryType} />
                    {order.manualOrder && (
                      <span className="rounded-full border border-white/[0.10] bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold text-[#9AA7B0]">
                        ম্যানুয়াল
                      </span>
                    )}
                    {order.referralCode && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-2 py-0.5 text-[11px] font-bold text-[#2DD4BF]">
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

      {/* Manual Order Modal */}
      <AdminModal
        open={manualModalOpen}
        title="নতুন ম্যানুয়াল অর্ডার"
        subtitle="WhatsApp বা সরাসরি পেমেন্টে বিক্রি হওয়া অর্ডার রেকর্ড করুন"
        onClose={() => setManualModalOpen(false)}
      >
        <form onSubmit={handleCreateManualOrder} className="space-y-4">
          <div>
            <label htmlFor="manual-prod" className={adminLabelClass}>
              প্রোডাক্ট *
            </label>
            <select
              id="manual-prod"
              value={manualProductId}
              onChange={(e) => {
                const nextId = e.target.value;
                setManualProductId(nextId);
                const match = products.find((p) => p.id === nextId);
                if (match && match.price > 0) setManualAmount(String(match.price));
              }}
              className={adminInputClass}
            >
              {products.length === 0 && <option value="">কোনো প্রোডাক্ট নেই</option>}
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatTaka(p.price)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="manual-name" className={adminLabelClass}>
                ক্রেতার নাম *
              </label>
              <input
                id="manual-name"
                type="text"
                required
                value={manualBuyerName}
                onChange={(e) => setManualBuyerName(e.target.value)}
                placeholder="যেমন: তানভীর আহমেদ"
                className={adminInputClass}
              />
            </div>

            <div>
              <label htmlFor="manual-phone" className={adminLabelClass}>
                মোবাইল নম্বর *
              </label>
              <input
                id="manual-phone"
                type="tel"
                required
                value={manualBuyerPhone}
                onChange={(e) => setManualBuyerPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className={adminInputClass}
              />
            </div>

            <div>
              <label htmlFor="manual-email" className={adminLabelClass}>
                ইমেইল (ঐচ্ছিক)
              </label>
              <input
                id="manual-email"
                type="email"
                value={manualBuyerEmail}
                onChange={(e) => setManualBuyerEmail(e.target.value)}
                placeholder="buyer@example.com"
                className={adminInputClass}
              />
            </div>

            <div>
              <label htmlFor="manual-amount" className={adminLabelClass}>
                পরিমাণ (৳) *
              </label>
              <input
                id="manual-amount"
                type="number"
                min={0}
                required
                value={manualAmount}
                onChange={(e) => setManualAmount(e.target.value)}
                className={`${adminInputClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="manual-method" className={adminLabelClass}>
                পেমেন্ট মেথড
              </label>
              <select
                id="manual-method"
                value={manualMethod}
                onChange={(e) => setManualMethod(e.target.value as PaymentMethod | '')}
                className={adminInputClass}
              >
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="rocket">Rocket</option>
                <option value="upay">Upay</option>
                <option value="">নগদ / ব্যাংক</option>
              </select>
            </div>

            <div>
              <label htmlFor="manual-status" className={adminLabelClass}>
                স্ট্যাটাস
              </label>
              <select
                id="manual-status"
                value={manualStatus}
                onChange={(e) => setManualStatus(e.target.value as 'paid' | 'delivered')}
                className={adminInputClass}
              >
                <option value="delivered">ডেলিভার্ড</option>
                <option value="paid">পেইড (প্রসেসিং)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="manual-trx" className={adminLabelClass}>
              TrxID (ঐচ্ছিক)
            </label>
            <input
              id="manual-trx"
              type="text"
              value={manualTrxId}
              onChange={(e) => setManualTrxId(e.target.value)}
              placeholder="যেমন: BK9A2X81..."
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="manual-delivery" className={adminLabelClass}>
              ডেলিভারি তথ্য / নোট (ঐচ্ছিক)
            </label>
            <textarea
              id="manual-delivery"
              rows={3}
              value={manualDeliveryInfo}
              onChange={(e) => setManualDeliveryInfo(e.target.value)}
              placeholder="লাইসেন্স কী বা ডাউনলোড লিংক…"
              className={adminInputClass}
            />
          </div>

          {!manualValid && (
            <p className="text-[12px] text-[#E9A426]">
              প্রোডাক্ট, ক্রেতার নাম, ফোন নম্বর ও সঠিক পরিমাণ দিলে সাবমিট চালু হবে।
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setManualModalOpen(false)}
              className="inline-flex min-h-[42px] cursor-pointer items-center rounded-[12px] border border-white/[0.12] px-4 text-[13px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={!manualValid || creatingManual}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center rounded-[12px] px-5 text-[13px] font-bold text-[#0B0F14] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {creatingManual ? 'তৈরি হচ্ছে…' : 'অর্ডার যোগ করুন'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
