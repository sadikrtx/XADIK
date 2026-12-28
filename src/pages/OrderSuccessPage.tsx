import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, Check, Clock, Copy, Download } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SceneBackdrop } from '../components/PageSceneShell';
import { ReferralShareCard } from '../components/ReferralShareCard';
import { sanitizeExternalUrl } from '../components/SocialIcons';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import { trackPublicEvent } from '../services/brandSeoService';
import { subscribeToOrder } from '../services/ordersService';
import {
  ACCOUNT_ACTIVATION_NOTE,
  getPaymentMethodLabel,
  type Order,
} from '../types/order';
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

function TealCheckCircle({ reducedMotion }: { reducedMotion: boolean | null }) {
  return (
    <motion.div
      initial={reducedMotion ? false : { scale: 0.82, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.36, ease: EASE_CURVE }}
      className="mx-auto flex h-16 w-16 items-center justify-center"
    >
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <motion.circle
          cx="32"
          cy="32"
          r="30"
          fill="rgba(45, 212, 191, 0.12)"
          stroke="#2DD4BF"
          strokeWidth="2.5"
          initial={reducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: reducedMotion ? 0 : 0.48, ease: EASE_CURVE }}
        />
        <motion.path
          d="M21 33L28.5 40.5L43.5 24.5"
          stroke="#2DD4BF"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: reducedMotion ? 0 : 0.36, delay: reducedMotion ? 0 : 0.28, ease: EASE_CURVE }}
        />
      </svg>
    </motion.div>
  );
}

export function OrderSuccessPage() {
  const { orderId = '' } = useParams<{ orderId: string }>();
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();

  const [order, setOrder] = useState<Order | null>(null);
  const siteName = settings.siteName?.trim() || 'XADIK';

  const cleanOrderId = order?.orderId || decodeURIComponent(orderId).trim();
  useSeo({
    title: cleanOrderId ? `${cleanOrderId} — ${siteName}` : `Order — ${siteName}`,
  });
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);

    const unsubscribe = subscribeToOrder(
      orderId,
      (nextOrder, isMissing) => {
        setOrder(nextOrder);
        setNotFound(isMissing);
        setLoading(false);
      },
      () => {
        setNotFound(true);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [orderId]);

  useEffect(() => {
    if (!order || (order.status !== 'paid' && order.status !== 'delivered')) return;
    void trackPublicEvent({
      eventType: 'purchase',
      pagePath: `/order-success/${order.orderId}`,
      targetId: order.productSlug || order.productId,
      targetLabel: order.productName,
      dedupeSessionKey: `order-${order.orderId}`,
    });
  }, [order?.orderId, order?.status, order?.productSlug, order?.productId, order?.productName]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-5 pt-[112px] pb-14 md:pb-24">
        <div className="skeleton-shimmer mx-auto h-16 w-16 rounded-full bg-white/[0.06]" />
        <div className="skeleton-shimmer mx-auto mt-5 h-9 w-64 rounded-lg bg-white/[0.06]" />
        <div className="skeleton-shimmer mt-8 h-[280px] rounded-[20px] border border-white/[0.06] bg-[#12181F]" />
      </div>
    );
  }

  if (notFound || !order) {
    return (
      <section className="mx-auto flex min-h-[65vh] w-full max-w-[720px] flex-col items-center justify-center px-5 pt-[112px] pb-16 text-center">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_CURVE }}
          className="w-full max-w-md rounded-[20px] border border-white/[0.06] bg-[#12181F] px-7 py-10"
        >
          <h1 className="font-display text-[clamp(1.5rem,4vw,2rem)] font-extrabold text-[#F4F1EA]">
            {t.orderSuccess.notFoundTitle}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#9AA7B0]">
            {t.orderSuccess.notFoundSubtitle}
          </p>
          <Link
            to="/store"
            className="bg-gradient-accent mt-7 inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {t.orderSuccess.moreProducts}
          </Link>
        </motion.div>
      </section>
    );
  }

  const isConfirmed = order.status === 'paid' || order.status === 'delivered';
  const downloadHref =
    order.status === 'delivered' && order.deliveryType === 'download'
      ? sanitizeExternalUrl(order.deliveryInfo)
      : null;

  // If account deliveryInfo matches the built-in constant in either language, switch smoothly on BN/EN toggle
  const resolvedAccountNote =
    order.deliveryInfo === ACCOUNT_ACTIVATION_NOTE.bn ||
    order.deliveryInfo === ACCOUNT_ACTIVATION_NOTE.en ||
    !order.deliveryInfo
      ? ACCOUNT_ACTIVATION_NOTE[lang]
      : order.deliveryInfo;

  const displayDate = formatOrderDate(order.paidAt || order.createdAt, lang);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14]">
      <SceneBackdrop tone="emerald" grid />
      <section className="relative z-10 mx-auto w-full max-w-[740px] px-4 pt-[108px] pb-16 sm:px-5 sm:pt-[116px] md:pb-24">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0.45, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_CURVE }}
          className="space-y-6"
        >
        {/* Top Status Header */}
        <header className="text-center">
          {isConfirmed && (
            <>
              <TealCheckCircle reducedMotion={prefersReducedMotion} />
              <h1 className="font-display mt-5 text-[clamp(1.75rem,4.5vw,2.4rem)] font-extrabold leading-tight text-[#F4F1EA]">
                {t.orderSuccess.paidTitle}
              </h1>
            </>
          )}

          {order.status === 'pending' && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 text-[#E9A426]">
                <Clock className="h-8 w-8" aria-hidden="true" />
              </div>
              <h1 className="font-display mt-5 text-[clamp(1.6rem,4vw,2.2rem)] font-extrabold leading-tight text-[#F4F1EA]">
                {t.orderSuccess.pendingTitle}
              </h1>
              <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#9AA7B0]">
                {t.orderSuccess.pendingSubtitle}
              </p>
              {order.productSlug && (
                <Link
                  to={`/checkout/${order.productSlug}`}
                  className="bg-gradient-accent mt-6 inline-flex min-h-[46px] items-center justify-center whitespace-nowrap rounded-full px-7 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  {t.orderSuccess.backToCheckout}
                </Link>
              )}
            </>
          )}

          {order.status === 'failed' && (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#F87171]/35 bg-[#F87171]/12 text-[#F87171]">
                <AlertCircle className="h-8 w-8" aria-hidden="true" />
              </div>
              <h1 className="font-display mt-5 text-[clamp(1.6rem,4vw,2.2rem)] font-extrabold leading-tight text-[#F4F1EA]">
                {t.orderSuccess.failedTitle}
              </h1>
              <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#9AA7B0]">
                {t.orderSuccess.failedSubtitle}
              </p>
              {order.productSlug && (
                <Link
                  to={`/checkout/${order.productSlug}`}
                  className="bg-gradient-accent mt-6 inline-flex min-h-[46px] items-center justify-center whitespace-nowrap rounded-full px-7 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  {t.orderSuccess.payAgain}
                </Link>
              )}
            </>
          )}
        </header>

        {/* Order Card */}
        <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6">
          <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
            {t.orderSuccess.orderDetailsTitle}
          </h2>

          <dl className="mt-5 divide-y divide-white/[0.06] text-[15px]">
            <div className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0">
              <dt className="text-[#9AA7B0]">{t.orderSuccess.productLabel}</dt>
              <dd className="font-semibold text-[#F4F1EA]">{order.productName}</dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">{t.orderSuccess.orderIdLabel}</dt>
              <dd className="flex items-center gap-2.5">
                <span className="font-display font-bold text-[#F4F1EA] tabular-nums">
                  {order.orderId}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    if (await copyTextSafe(order.orderId)) {
                      showToast(t.orderSuccess.copiedToast);
                    }
                  }}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.10] bg-[#0B0F14] px-3 py-1.5 text-[13px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.orderSuccess.copyButton}</span>
                </button>
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-[#9AA7B0]">{t.orderSuccess.amountPaidLabel}</dt>
              <dd className="font-display font-extrabold text-[#E9A426] tabular-nums">
                {formatTaka(order.amount)}
              </dd>
            </div>

            {order.paymentMethod && (
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#9AA7B0]">{t.orderSuccess.methodLabel}</dt>
                <dd className="font-semibold text-[#F4F1EA]">
                  {getPaymentMethodLabel(order.paymentMethod)}
                </dd>
              </div>
            )}

            {order.trxId && (
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-[#9AA7B0]">{t.orderSuccess.trxIdLabel}</dt>
                <dd className="font-mono text-[14px] text-[#F4F1EA] break-all">
                  {order.trxId}
                </dd>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 py-3 last:pb-0">
              <dt className="text-[#9AA7B0]">{t.orderSuccess.dateLabel}</dt>
              <dd className="text-[#F4F1EA] tabular-nums">{displayDate}</dd>
            </div>
          </dl>
        </div>

        {/* Delivery Box (shown for paid / delivered orders) */}
        {isConfirmed && (
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6">
            <h2 className="font-display text-[16px] font-bold text-[#F4F1EA]">
              {t.orderSuccess.deliveryTitle}
            </h2>

            {/* Delivered + Download */}
            {order.status === 'delivered' && order.deliveryType === 'download' && downloadHref && (
              <div className="mt-4 space-y-3">
                <a
                  href={downloadHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-gradient-accent inline-flex min-h-[50px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-3.5 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{t.orderSuccess.downloadButton}</span>
                </a>
                <p className="text-[14px] leading-relaxed text-[#9AA7B0]">
                  {t.orderSuccess.downloadSaveNote}
                </p>
              </div>
            )}

            {/* Delivered + License */}
            {order.status === 'delivered' && order.deliveryType === 'license' && order.deliveryInfo && (
              <div className="mt-4 space-y-2.5">
                <p className="text-[13px] font-medium text-[#9AA7B0]">
                  {t.orderSuccess.licenseKeyLabel}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#2DD4BF]/30 bg-[#0B0F14] p-4">
                  <code className="font-mono text-[15px] font-semibold text-[#F4F1EA] break-all">
                    {order.deliveryInfo}
                  </code>
                  <button
                    type="button"
                    onClick={async () => {
                      if (await copyTextSafe(order.deliveryInfo)) {
                        showToast(t.orderSuccess.copiedToast);
                      }
                    }}
                    className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[12px] border border-white/[0.12] bg-[#12181F] px-4 py-2 text-[14px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{t.orderSuccess.copyButton}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Delivered + Account */}
            {order.status === 'delivered' && order.deliveryType === 'account' && (
              <div className="mt-4 rounded-[14px] border border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.07] p-4">
                <p className="text-[13px] font-semibold text-[#2DD4BF]">
                  {t.orderSuccess.accountActivatedLabel}
                </p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#F4F1EA]">
                  {resolvedAccountNote}
                </p>
              </div>
            )}

            {/* Paid (manual / awaiting file / empty license pool) -> Marigold processing box */}
            {(order.status === 'paid' ||
              (order.status === 'delivered' &&
                order.deliveryType === 'download' &&
                !downloadHref)) && (
              <div className="mt-4 rounded-[14px] border border-[#E9A426]/30 bg-[#E9A426]/10 p-4 text-[15px] leading-relaxed text-[#F4F1EA]">
                {t.orderSuccess.processingNote}
              </div>
            )}
          </div>
        )}

        {/* Referral Share Card — shown ONLY after order is delivered */}
        {order.status === 'delivered' && (
          <ReferralShareCard order={order} onCopied={showToast} />
        )}

        {/* Bottom Buttons Row */}
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Link
            to="/my-purchases"
            className="bg-gradient-accent inline-flex min-h-[48px] flex-1 items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {t.orderSuccess.viewMyPurchases}
          </Link>
          <Link
            to="/store"
            className="inline-flex min-h-[48px] flex-1 items-center justify-center whitespace-nowrap rounded-[14px] border border-white/[0.16] bg-transparent px-6 py-3 text-[15px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {t.orderSuccess.moreProducts}
          </Link>
        </div>
      </motion.div>

      {/* Copy Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease: EASE_CURVE }}
            className="fixed bottom-5 left-1/2 z-[70] flex w-[min(calc(100vw-32px),320px)] -translate-x-1/2 items-center gap-3 rounded-[16px] border border-[rgba(45,212,191,0.35)] bg-[#12181F] px-4 py-3 text-[14px] font-medium text-[#F4F1EA] shadow-[0_18px_48px_rgba(0,0,0,0.55)] sm:right-6 sm:left-auto sm:w-auto sm:translate-x-0"
          >
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(45,212,191,0.16)] text-[#2DD4BF]">
              <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
      </section>
    </div>
  );
}
