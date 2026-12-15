import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Download,
  Loader2,
  ReceiptText,
  Search,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ReferralShareCard } from '../components/ReferralShareCard';
import { sanitizeExternalUrl } from '../components/SocialIcons';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import { lookupBuyerOrder } from '../services/ordersService';
import { ACCOUNT_ACTIVATION_NOTE, type Order, type OrderStatus } from '../types/order';
import { formatOrderDate, formatTaka } from '../utils/format';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

async function copyTextSafe(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function StatusBadge({ status, label }: { status: OrderStatus; label: string }) {
  const styles: Record<OrderStatus, string> = {
    delivered: 'border-[#2DD4BF]/35 bg-[#2DD4BF]/12 text-[#2DD4BF]',
    paid: 'border-[#E9A426]/35 bg-[#E9A426]/12 text-[#E9A426]',
    pending: 'border-white/[0.14] bg-white/[0.06] text-[#9AA7B0]',
    failed: 'border-[#F87171]/35 bg-[#F87171]/12 text-[#F87171]',
    refunded: 'border-[#E9A426]/35 bg-[#E9A426]/12 text-[#E9A426]',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-[12px] font-semibold ${styles[status]}`}
    >
      {label}
    </span>
  );
}

export function MyPurchasesPage() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();

  const [phone, setPhone] = useState('');
  const [orderId, setOrderId] = useState('');
  const [searching, setSearching] = useState(false);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);
  const [foundOrder, setFoundOrder] = useState<Order | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const siteName = settings.siteName?.trim() || 'XADIK';

  useSeo({
    title: `${t.myPurchases.title} — ${siteName}`,
    description: t.myPurchases.subtitle,
  });

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const handleCopy = async (value: string) => {
    const ok = await copyTextSafe(value);
    if (ok) {
      showToast(t.myPurchases.copiedToast);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (searching) return;

    setSearching(true);
    setNotFoundError(null);
    setFoundOrder(null);

    try {
      const matched = await lookupBuyerOrder(orderId, phone);
      if (!matched) {
        setNotFoundError(t.myPurchases.notFoundError);
      } else {
        setFoundOrder(matched);
      }
    } catch {
      setNotFoundError(t.myPurchases.notFoundError);
    } finally {
      setSearching(false);
    }
  };

  const deliveryText = foundOrder
    ? foundOrder.deliveryInfo.trim() ||
      (foundOrder.deliveryType === 'account' ? ACCOUNT_ACTIVATION_NOTE[lang] : '')
    : '';
  const downloadHref =
    foundOrder && foundOrder.deliveryType === 'download'
      ? sanitizeExternalUrl(foundOrder.deliveryInfo)
      : null;

  return (
    <div className="min-h-screen bg-[#0B0F14] pt-[90px] pb-20 sm:pt-[104px] md:pb-28">
      <div className="mx-auto w-full max-w-[680px] px-4 sm:px-5">
        <Link
          to="/store"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.myPurchases.backToStore}</span>
        </Link>

        {/* Header */}
        <header className="mt-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-[#12181F] px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
            <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.myPurchases.eyebrow}</span>
          </span>
          <h1 className="font-display mt-3.5 text-[clamp(1.85rem,4.5vw,2.6rem)] font-extrabold leading-[1.15] text-[#F4F1EA]">
            {t.myPurchases.title}
          </h1>
          <p className="mt-2.5 text-[15px] leading-[1.65] text-[#9AA7B0]">
            {t.myPurchases.subtitle}
          </p>
        </header>

        {/* Lookup Form Card */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-7 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-7"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lookup-phone"
                className="mb-1.5 block text-[14px] font-medium text-[#F4F1EA]"
              >
                {t.myPurchases.phoneLabel}
              </label>
              <input
                id="lookup-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (notFoundError) setNotFoundError(null);
                }}
                placeholder={t.myPurchases.phonePlaceholder}
                className="min-h-[46px] w-full rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-4 py-2.5 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/55 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px]"
              />
            </div>

            <div>
              <label
                htmlFor="lookup-order-id"
                className="mb-1.5 block text-[14px] font-medium text-[#F4F1EA]"
              >
                {t.myPurchases.orderIdLabel}
              </label>
              <input
                id="lookup-order-id"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={orderId}
                onChange={(e) => {
                  setOrderId(e.target.value.toUpperCase());
                  if (notFoundError) setNotFoundError(null);
                }}
                placeholder={t.myPurchases.orderIdPlaceholder}
                className="min-h-[46px] w-full rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-4 py-2.5 font-mono text-[16px] uppercase tracking-wider text-[#F4F1EA] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#9AA7B0]/55 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px]"
              />
            </div>
          </div>

          {notFoundError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-[13.5px] leading-relaxed text-[#FCA5A5]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
              <span>{notFoundError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={searching}
            className="bg-gradient-accent mt-5 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {searching ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{t.myPurchases.searchingButton}</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{t.myPurchases.submitButton}</span>
              </>
            )}
          </button>
        </form>

        {/* Matched Order Result Card */}
        <AnimatePresence mode="wait">
          {foundOrder && (
            <motion.section
              key={foundOrder.orderId}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE_CURVE }}
              className="mt-6 rounded-[20px] border border-white/[0.08] bg-[#12181F] p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
                <div>
                  <p className="text-[12px] font-semibold tracking-wider uppercase text-[#9AA7B0]">
                    {t.myPurchases.resultTitle}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-mono text-[18px] font-bold text-[#F4F1EA]">
                      {foundOrder.orderId}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(foundOrder.orderId)}
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.1] bg-[#0B0F14] px-2 text-[12px] font-medium text-[#9AA7B0] transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.myPurchases.copyButton}</span>
                    </button>
                  </div>
                </div>

                <StatusBadge
                  status={foundOrder.status}
                  label={
                    foundOrder.status === 'refunded'
                      ? lang === 'bn'
                        ? 'রিফান্ডেড'
                        : 'Refunded'
                      : t.myPurchases.statusLabels[foundOrder.status]
                  }
                />
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-3.5 text-[14.5px] sm:grid-cols-3">
                <div className="rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 p-3.5 sm:col-span-3">
                  <dt className="text-[12px] font-medium text-[#9AA7B0]">
                    {t.myPurchases.productLabel}
                  </dt>
                  <dd className="font-display mt-1 text-[16px] font-bold text-[#F4F1EA]">
                    {foundOrder.productName}
                  </dd>
                </div>

                <div className="rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 p-3.5">
                  <dt className="text-[12px] font-medium text-[#9AA7B0]">
                    {t.myPurchases.amountLabel}
                  </dt>
                  <dd className="font-display mt-1 text-[16px] font-extrabold text-[#E9A426] tabular-nums">
                    {formatTaka(foundOrder.amount)}
                  </dd>
                </div>

                <div className="rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 p-3.5 sm:col-span-2">
                  <dt className="text-[12px] font-medium text-[#9AA7B0]">
                    {t.myPurchases.dateLabel}
                  </dt>
                  <dd className="mt-1 text-[14.5px] font-medium text-[#F4F1EA]">
                    {formatOrderDate(foundOrder.createdAt, lang)}
                  </dd>
                </div>
              </dl>

              {/* Status-Specific Delivery Area */}
              {foundOrder.status === 'delivered' && (
                <div className="mt-5 rounded-[16px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/[0.06] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-[14px] font-bold text-[#2DD4BF]">
                      {t.myPurchases.deliveryLabel}
                    </p>
                    {deliveryText && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(deliveryText)}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#2DD4BF]/35 bg-[#0B0F14] px-3 py-1 text-[12.5px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/15"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.myPurchases.copyButton}</span>
                      </button>
                    )}
                  </div>

                  {deliveryText && (
                    <div className="mt-3 overflow-x-auto rounded-[12px] border border-white/[0.08] bg-[#0B0F14] p-3.5 font-mono text-[13.5px] leading-relaxed break-all text-[#F4F1EA]">
                      {deliveryText}
                    </div>
                  )}

                  {downloadHref && (
                    <a
                      href={downloadHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-gradient-accent mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14.5px] font-semibold text-[#0B0F14] sm:w-auto"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>{t.myPurchases.downloadButton}</span>
                    </a>
                  )}
                </div>
              )}

              {foundOrder.status === 'delivered' && (
                <div className="mt-5">
                  <ReferralShareCard order={foundOrder} onCopied={showToast} />
                </div>
              )}

              {foundOrder.status === 'paid' && (
                <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-[#E9A426]/30 bg-[#E9A426]/[0.07] p-4 text-[14px] leading-relaxed text-[#F4F1EA]/90">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                  <p>{t.myPurchases.processingNote}</p>
                </div>
              )}

              {foundOrder.status === 'pending' && (
                <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-white/[0.08] bg-[#0B0F14]/70 p-4 text-[14px] leading-relaxed text-[#9AA7B0]">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#9AA7B0]" aria-hidden="true" />
                  <p>{t.myPurchases.pendingNote}</p>
                </div>
              )}

              {foundOrder.status === 'failed' && (
                <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-[#F87171]/30 bg-[#F87171]/[0.08] p-4 text-[14px] leading-relaxed text-[#FCA5A5]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
                  <p>{t.myPurchases.failedNote}</p>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Copy Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-5 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2.5 rounded-[14px] border border-[#2DD4BF]/35 bg-[#12181F] px-4 py-2.5 text-[13.5px] font-medium text-[#F4F1EA] shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
          >
            <Check className="h-4 w-4 text-[#2DD4BF]" strokeWidth={2.5} aria-hidden="true" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
