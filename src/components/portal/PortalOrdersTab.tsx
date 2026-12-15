import { CheckCircle2, Clock, Copy, Download, FileText, Link2, ReceiptText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import type { Order } from '../../types/order';
import { maskTrxId } from '../../types/portal';
import { formatOrderDate, formatTaka } from '../../utils/format';
import { PortalInvoiceModal, triggerInvoiceDownload } from './PortalInvoiceModal';

interface PortalOrdersTabProps {
  orders: Order[];
  onCopy: (value: string) => void;
  onOpenLinkOrderModal: () => void;
  onToast: (msg: string) => void;
}

export function PortalOrdersTab({
  orders,
  onCopy,
  onOpenLinkOrderModal,
  onToast,
}: PortalOrdersTabProps) {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const [selectedId, setSelectedId] = useState<string>('');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const siteName = settings.siteName?.trim() || 'XADIK';

  useEffect(() => {
    if (orders.length > 0 && !orders.some((o) => o.orderId === selectedId)) {
      setSelectedId(orders[0].orderId);
    }
  }, [orders, selectedId]);

  const activeOrder = orders.find((o) => o.orderId === selectedId) ?? orders[0] ?? null;

  if (!activeOrder) {
    return (
      <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-12 text-center">
        <ReceiptText className="mx-auto h-8 w-8 text-[#2DD4BF]" aria-hidden="true" />
        <h3 className="font-display mt-3 text-[18px] font-bold text-[#F4F1EA]">
          {lang === 'bn' ? 'কোনো অর্ডার পাওয়া যায়নি' : 'No orders found'}
        </h3>
        <p className="mx-auto mt-1.5 max-w-[420px] text-[13.5px] text-[#9AA7B0]">
          {lang === 'bn'
            ? 'আগের কেনা কোনো অর্ডার এখানে না দেখালে অর্ডার আইডি ও মোবাইল নম্বর দিয়ে লিংক করুন।'
            : 'If a previous guest order is missing, link it using your Order ID and phone number.'}
        </p>
        <button
          type="button"
          onClick={onOpenLinkOrderModal}
          className="bg-gradient-accent mt-5 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-5 text-[14px] font-semibold text-[#0B0F14]"
        >
          <Link2 className="h-4 w-4" />
          <span>{lang === 'bn' ? 'অর্ডার লিংক করুন' : 'Link Order'}</span>
        </button>
      </div>
    );
  }

  const timelineSteps = [
    {
      label: lang === 'bn' ? 'অর্ডার তৈরি' : 'Order Created',
      done: true,
      date: activeOrder.createdAt,
    },
    {
      label: lang === 'bn' ? 'পেমেন্ট সম্পন্ন' : 'Payment Confirmed',
      done: Boolean(activeOrder.paidAt || activeOrder.status === 'paid' || activeOrder.status === 'delivered'),
      date: activeOrder.paidAt,
    },
    {
      label:
        activeOrder.status === 'delivered'
          ? lang === 'bn'
            ? 'ডেলিভারি সম্পন্ন'
            : 'Delivered'
          : lang === 'bn'
          ? 'অ্যাক্টিভেশন প্রসেসিং'
          : 'Processing',
      done: activeOrder.status === 'delivered',
      date: activeOrder.deliveredAt,
    },
  ];

  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left List */}
        <div className="space-y-2.5 lg:col-span-5">
          <div className="flex items-center justify-between px-1">
            <p className="text-[12.5px] font-semibold uppercase tracking-wider text-[#9AA7B0]">
              {lang === 'bn' ? `সব অর্ডার (${orders.length})` : `All Orders (${orders.length})`}
            </p>
            <button
              type="button"
              onClick={onOpenLinkOrderModal}
              className="inline-flex cursor-pointer items-center gap-1 text-[12.5px] font-semibold text-[#2DD4BF] hover:underline"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>{lang === 'bn' ? 'অর্ডার যুক্ত করুন' : 'Link Order'}</span>
            </button>
          </div>

          <div className="space-y-2">
            {orders.map((order) => {
              const selected = order.orderId === activeOrder.orderId;
              return (
                <button
                  key={order.orderId}
                  type="button"
                  onClick={() => setSelectedId(order.orderId)}
                  className={`w-full cursor-pointer rounded-[16px] border p-4 text-left transition-colors ${
                    selected
                      ? 'border-[#2DD4BF]/50 bg-[#12181F]'
                      : 'border-white/[0.06] bg-[#12181F]/65 hover:border-white/[0.14]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13px] font-bold text-[#F4F1EA]">
                      #{order.orderId}
                    </span>
                    <span className="font-display text-[14.5px] font-bold text-[#E9A426] tabular-nums">
                      {formatTaka(order.amount)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[14px] font-medium text-[#F4F1EA]">
                    {order.productName}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[12px] text-[#9AA7B0]">
                    <span>{formatOrderDate(order.createdAt, lang)}</span>
                    <span
                      className={
                        order.status === 'delivered'
                          ? 'text-[#2DD4BF]'
                          : order.status === 'paid'
                          ? 'text-[#E9A426]'
                          : 'text-[#9AA7B0]'
                      }
                    >
                      {order.status === 'delivered'
                        ? lang === 'bn'
                          ? 'ডেলিভারড'
                          : 'Delivered'
                        : order.status === 'paid'
                        ? lang === 'bn'
                          ? 'পেইড'
                          : 'Paid'
                        : order.status}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Detail Panel */}
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-mono text-[18px] font-bold text-[#F4F1EA]">
                  #{activeOrder.orderId}
                </h3>
                <button
                  type="button"
                  onClick={() => onCopy(activeOrder.orderId)}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.1] bg-[#0B0F14] px-2 text-[11.5px] text-[#9AA7B0] hover:text-[#2DD4BF]"
                >
                  <Copy className="h-3 w-3" />
                  <span>{lang === 'bn' ? 'কপি' : 'Copy'}</span>
                </button>
              </div>
              <p className="mt-1 text-[14.5px] font-semibold text-[#F4F1EA]">
                {activeOrder.productName}
              </p>
              {activeOrder.renewedFromOrderId && (
                <p className="mt-1 text-[12px] text-[#2DD4BF]">
                  {lang === 'bn'
                    ? `রিনিউয়াল অর্ডার (পূর্ববর্তী #${activeOrder.renewedFromOrderId})`
                    : `Renewal of #${activeOrder.renewedFromOrderId}`}
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-[11.5px] uppercase tracking-wider text-[#9AA7B0]">
                {lang === 'bn' ? 'মোট পরিমাণ' : 'Total'}
              </p>
              <p className="font-display text-[22px] font-extrabold text-[#E9A426] tabular-nums">
                {formatTaka(activeOrder.amount)}
              </p>
            </div>
          </div>

          {/* Payment Status Timeline */}
          <div className="mt-5">
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[#9AA7B0]">
              {lang === 'bn' ? 'পেমেন্ট টাইমলাইন' : 'Payment Timeline'}
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {timelineSteps.map((step) => (
                <div
                  key={step.label}
                  className={`rounded-[14px] border p-3 ${
                    step.done
                      ? 'border-[#2DD4BF]/30 bg-[#2DD4BF]/[0.06]'
                      : 'border-white/[0.06] bg-[#0B0F14]/70'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0 text-[#9AA7B0]" />
                    )}
                    <span className="text-[13px] font-semibold text-[#F4F1EA]">{step.label}</span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-[#9AA7B0]">
                    {step.date ? formatOrderDate(step.date, lang) : lang === 'bn' ? 'অপেক্ষমাণ' : 'Pending'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Metadata */}
          <dl className="mt-5 grid grid-cols-2 gap-3 text-[13px]">
            <div className="rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 p-3">
              <dt className="text-[11.5px] text-[#9AA7B0]">
                {lang === 'bn' ? 'পেমেন্ট মাধ্যম' : 'Method'}
              </dt>
              <dd className="mt-1 font-semibold uppercase text-[#F4F1EA]">
                {activeOrder.paymentMethod || '—'}
              </dd>
            </div>
            <div className="rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 p-3">
              <dt className="text-[11.5px] text-[#9AA7B0]">TrxID</dt>
              <dd className="mt-1 font-mono font-semibold text-[#F4F1EA]">
                {maskTrxId(activeOrder.trxId)}
              </dd>
            </div>
          </dl>

          {/* Invoice Buttons */}
          <div className="mt-5 flex flex-wrap gap-3 border-t border-white/[0.06] pt-4">
            <button
              type="button"
              onClick={() => setInvoiceOrder(activeOrder)}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[14px] border border-white/[0.12] bg-[#0B0F14] px-4 text-[13.5px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
            >
              <FileText className="h-4 w-4 text-[#2DD4BF]" />
              <span>{lang === 'bn' ? 'ইনভয়েস দেখুন / প্রিন্ট' : 'View / Print Invoice'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerInvoiceDownload({
                  order: activeOrder,
                  siteName,
                  contactEmail: settings.contactEmail,
                  contactPhone: settings.contactPhone,
                  lang,
                });
                onToast(lang === 'bn' ? 'ইনভয়েস ডাউনলোড হয়েছে' : 'Invoice downloaded');
              }}
              className="bg-gradient-accent inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-5 text-[13.5px] font-semibold text-[#0B0F14]"
            >
              <Download className="h-4 w-4" />
              <span>{lang === 'bn' ? 'ইনভয়েস ডাউনলোড' : 'Download Invoice'}</span>
            </button>
          </div>
        </div>
      </div>

      <PortalInvoiceModal
        order={invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
        onCopied={onToast}
      />
    </>
  );
}
