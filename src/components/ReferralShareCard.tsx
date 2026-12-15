import { Check, Copy, Gift } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ensureReferralCouponForDeliveredOrder } from '../services/couponsService';
import type { Order } from '../types/order';
import { buildReferralWhatsAppUrl, getReferralCodeForPhone } from '../utils/referral';
import { WhatsAppIcon } from './SocialIcons';

interface ReferralShareCardProps {
  order: Pick<Order, 'orderId' | 'buyerPhone' | 'status'> & { productName?: string };
  onCopied?: (msg: string) => void;
}

/**
 * Rendered ONLY on delivered orders (OrderSuccessPage + MyPurchasesPage).
 * Shows the buyer's personal `REF-XXXX` 5% referral code with Copy and WhatsApp share actions.
 * Honest copy only — no cashback or points promises.
 */
export function ReferralShareCard({ order, onCopied }: ReferralShareCardProps) {
  const { lang, t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const code = order.status === 'delivered' ? getReferralCodeForPhone(order.buyerPhone) : '';

  useEffect(() => {
    if (!code || order.status !== 'delivered') return;
    void ensureReferralCouponForDeliveredOrder(order);
  }, [code, order.orderId, order.buyerPhone, order.status]);

  if (!code) {
    return null;
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const whatsappUrl = buildReferralWhatsAppUrl(
    code,
    order.productName?.trim() || 'XADIK Store',
    origin,
    lang
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onCopied?.(t.referral.copiedToast);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="rounded-[20px] border border-[#E9A426]/30 bg-[#12181F] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border border-[#E9A426]/35 bg-[#E9A426]/12 text-[#E9A426]">
          <Gift className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[16.5px] font-bold text-[#F4F1EA]">
            {t.referral.title}
          </h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[#9AA7B0]">
            {t.referral.subtitle}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3 rounded-[14px] border border-white/[0.08] bg-[#0B0F14] px-4 py-3 sm:flex-1">
          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-[#9AA7B0]">
              {t.referral.codeLabel}
            </span>
            <span className="font-mono text-[18px] font-extrabold tracking-wider text-[#E9A426]">
              {code}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.12] bg-[#12181F] px-3 py-1.5 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                <span className="text-[#2DD4BF]">{t.referral.copiedToast}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.referral.copyButton}</span>
              </>
            )}
          </button>
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-[14px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-2.5 text-[14px] font-semibold text-[#2DD4BF] transition-colors hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/18"
        >
          <WhatsAppIcon className="h-4 w-4 shrink-0" />
          <span>{t.referral.shareWhatsapp}</span>
        </a>
      </div>
    </div>
  );
}
