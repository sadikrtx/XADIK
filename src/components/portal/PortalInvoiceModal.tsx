import { Check, Copy, Download, Printer, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import type { Order } from '../../types/order';
import { buildInvoiceHtmlDocument, maskPhone, maskTrxId } from '../../types/portal';
import { formatOrderDate, formatTaka } from '../../utils/format';

interface PortalInvoiceModalProps {
  order: Order | null;
  onClose: () => void;
  onCopied?: (msg: string) => void;
}

export function triggerInvoiceDownload(params: {
  order: Order;
  siteName: string;
  contactEmail?: string;
  contactPhone?: string;
  lang: 'bn' | 'en';
}) {
  const html = buildInvoiceHtmlDocument(params);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `xadik-invoice-${params.order.orderId}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PortalInvoiceModal({ order, onClose, onCopied }: PortalInvoiceModalProps) {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const [copiedId, setCopiedId] = useState(false);

  const siteName = settings.siteName?.trim() || 'XADIK';

  useEffect(() => {
    if (!order) return;
    document.body.classList.add('portal-printing');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('portal-printing');
      window.removeEventListener('keydown', onKey);
    };
  }, [order, onClose]);

  if (!order) return null;

  const originalAmount = order.amount + (order.discountAmount || 0);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(order.orderId);
      setCopiedId(true);
      onCopied?.(lang === 'bn' ? 'অর্ডার আইডি কপি হয়েছে' : 'Order ID copied');
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadHtml = () => {
    triggerInvoiceDownload({
      order,
      siteName,
      contactEmail: settings.contactEmail,
      contactPhone: settings.contactPhone,
      lang,
    });
    onCopied?.(lang === 'bn' ? 'ইনভয়েস ডাউনলোড শুরু হয়েছে' : 'Invoice download started');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-invoice-title"
      onClick={onClose}
    >
      <div
        className="portal-invoice-print max-h-[90vh] w-full max-w-[680px] overflow-y-auto rounded-[20px] border border-white/[0.08] bg-[#12181F] p-5 text-[#F4F1EA] shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="portal-print-hidden mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3.5 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'প্রিন্ট / PDF' : 'Print / PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="bg-gradient-accent inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] px-3.5 text-[13px] font-semibold text-[#0B0F14]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'ডাউনলোড (.html)' : 'Download (.html)'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Printable Invoice Body */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <p className="font-display text-[22px] font-extrabold tracking-[0.08em] text-[#2DD4BF]">
              {siteName}
            </p>
            <p className="mt-1 text-[12.5px] text-[#9AA7B0]">
              {lang === 'bn' ? 'অফিশিয়াল ডিজিটাল ইনভয়েস' : 'Official Digital Invoice'}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="flex items-center gap-2 sm:justify-end">
              <h2 id="portal-invoice-title" className="font-mono text-[17px] font-bold">
                #{order.orderId}
              </h2>
              <button
                type="button"
                onClick={() => void handleCopyId()}
                className="portal-print-hidden inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/[0.1] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#2DD4BF]"
                aria-label="Copy Order ID"
              >
                {copiedId ? <Check className="h-3.5 w-3.5 text-[#2DD4BF]" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="mt-1 text-[12.5px] text-[#9AA7B0]">
              {formatOrderDate(order.createdAt, lang)}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 p-4">
            <p className="text-[11px] font-semibold tracking-wider uppercase text-[#9AA7B0]">
              {lang === 'bn' ? 'ক্রেতার তথ্য' : 'Billed To'}
            </p>
            <p className="mt-1.5 text-[15px] font-semibold">{order.buyerName}</p>
            <p className="mt-0.5 text-[13px] text-[#9AA7B0]">{order.buyerEmail}</p>
            <p className="mt-0.5 font-mono text-[12.5px] text-[#9AA7B0]">{maskPhone(order.buyerPhone)}</p>
          </div>

          <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/70 p-4">
            <p className="text-[11px] font-semibold tracking-wider uppercase text-[#9AA7B0]">
              {lang === 'bn' ? 'পেমেন্ট বিবরণ' : 'Payment Details'}
            </p>
            <p className="mt-1.5 text-[14.5px] font-semibold uppercase">
              {order.paymentMethod || '—'}
            </p>
            <p className="mt-0.5 font-mono text-[13px] text-[#9AA7B0]">
              TrxID: {maskTrxId(order.trxId)}
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#2DD4BF]">
              {order.status === 'delivered'
                ? lang === 'bn'
                  ? 'স্ট্যাটাস: ডেলিভারি সম্পন্ন'
                  : 'Status: Delivered'
                : order.status === 'paid'
                ? lang === 'bn'
                  ? 'স্ট্যাটাস: পেমেন্ট সম্পন্ন'
                  : 'Status: Paid'
                : lang === 'bn'
                ? `স্ট্যাটাস: ${order.status}`
                : `Status: ${order.status}`}
            </p>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-[14px] border border-white/[0.06]">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-[#0B0F14]/90 text-[11.5px] uppercase text-[#9AA7B0]">
              <tr>
                <th className="px-4 py-3">{lang === 'bn' ? 'প্রোডাক্ট' : 'Product'}</th>
                <th className="px-4 py-3 text-right">{lang === 'bn' ? 'মূল্য' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] bg-[#0B0F14]/40">
              <tr>
                <td className="px-4 py-3.5 font-medium">{order.productName}</td>
                <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                  {formatTaka(originalAmount)}
                </td>
              </tr>
              {order.discountAmount > 0 && (
                <tr>
                  <td className="px-4 py-3 text-[#9AA7B0]">
                    {lang === 'bn' ? 'ডিসকাউন্ট' : 'Discount'}
                    {order.couponCode ? ` (${order.couponCode})` : ''}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#2DD4BF] tabular-nums">
                    -{formatTaka(order.discountAmount)}
                  </td>
                </tr>
              )}
              <tr className="bg-[#0B0F14]/80">
                <td className="font-display px-4 py-3.5 text-[15px] font-bold">
                  {lang === 'bn' ? 'মোট পরিশোধিত' : 'Total Paid'}
                </td>
                <td className="font-display px-4 py-3.5 text-right text-[17px] font-extrabold text-[#E9A426] tabular-nums">
                  {formatTaka(order.amount)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-center text-[12px] text-[#9AA7B0]/80">
          {lang === 'bn'
            ? 'নিরাপত্তার স্বার্থে মোবাইল নম্বর ও TrxID আংশিকভাবে মাস্ক করা হয়েছে।'
            : 'Phone number and TrxID are partially masked for security.'}
        </p>
      </div>
    </div>
  );
}
