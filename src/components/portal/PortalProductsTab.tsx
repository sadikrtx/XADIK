import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  PlayCircle,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ProjectMedia } from '../ProjectVisual';
import { sanitizeExternalUrl, WhatsAppIcon } from '../SocialIcons';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import { submitPendingReview } from '../../services/reviewsService';
import { ACCOUNT_ACTIVATION_NOTE, type Order } from '../../types/order';
import {
  buildSupportWhatsAppUrl,
  computeOrderExpiryInfo,
  maskLicenseSecret,
  type CustomerProfile,
} from '../../types/portal';
import type { Product } from '../../types/product';
import type { Review } from '../../types/review';
import { formatOrderDate } from '../../utils/format';

interface PortalProductsTabProps {
  orders: Order[];
  products: Product[];
  profile: CustomerProfile | null;
  ownReviews?: Review[];
  customerUid?: string;
  customerName?: string;
  onToggleOnboardingStep: (productSlug: string, stepId: string, nextDone: boolean) => Promise<void>;
  onCopy: (value: string) => void;
  onOpenLinkOrderModal: () => void;
  onToast?: (msg: string) => void;
}

function ExpiryRing({
  progressPct,
  daysLeft,
  hasExpiry,
  status,
  lang,
}: {
  progressPct: number;
  daysLeft: number | null;
  hasExpiry: boolean;
  status: string;
  lang: 'bn' | 'en';
}) {
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const pct = hasExpiry ? Math.max(4, Math.min(100, progressPct)) : 100;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const strokeColor =
    status === 'expired'
      ? '#E9A426'
      : status === 'expiring'
      ? '#E9A426'
      : status === 'processing'
      ? '#9AA7B0'
      : '#2DD4BF';

  const centerText = !hasExpiry
    ? '∞'
    : daysLeft === null
    ? '—'
    : daysLeft < 0
    ? '০'
    : `${daysLeft}`;

  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
        <svg className="h-14 w-14 -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
          <circle
            cx="26"
            cy="26"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="4"
          />
          <circle
            cx="26"
            cy="26"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <span className="font-display absolute text-[12px] font-bold text-[#F4F1EA]">
          {centerText}
        </span>
      </div>
      <div className="text-[12px] leading-tight">
        <p className="font-semibold text-[#F4F1EA]">
          {status === 'processing'
            ? lang === 'bn'
              ? 'প্রসেসিং চলছে'
              : 'Processing'
            : !hasExpiry
            ? lang === 'bn'
              ? 'এককালীন / সীমাহীন'
              : 'One-time / Lifetime'
            : daysLeft !== null && daysLeft < 0
            ? lang === 'bn'
              ? `${Math.abs(daysLeft)} দিন আগে শেষ`
              : `Expired ${Math.abs(daysLeft)}d ago`
            : daysLeft === 0
            ? lang === 'bn'
              ? 'আজকেই মেয়াদ শেষ'
              : 'Expires today'
            : lang === 'bn'
            ? `আর ${daysLeft} দিন বাকি`
            : `${daysLeft} days left`}
        </p>
        <p className="mt-0.5 text-[#9AA7B0]">
          {hasExpiry
            ? lang === 'bn'
              ? 'সাবস্ক্রিপশন মেয়াদ'
              : 'Subscription term'
            : lang === 'bn'
            ? 'মেয়াদ সীমা নেই'
            : 'No expiry limit'}
        </p>
      </div>
    </div>
  );
}

export function PortalProductsTab({
  orders,
  products,
  profile,
  ownReviews = [],
  customerUid = '',
  customerName = '',
  onToggleOnboardingStep,
  onCopy,
  onOpenLinkOrderModal,
  onToast,
}: PortalProductsTabProps) {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [expandedOnboardingIds, setExpandedOnboardingIds] = useState<Record<string, boolean>>({});
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const handleOpenReviewModal = (order: Order) => {
    setReviewOrder(order);
    setReviewRating(5);
    setReviewText('');
    setReviewError(null);
  };

  const handleSubmitVerifiedReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reviewOrder || !customerUid || reviewBusy) return;
    const cleanText = reviewText.trim();
    if (cleanText.length < 10) {
      setReviewError(
        lang === 'bn'
          ? 'অন্তত ১০ অক্ষরের একটি রিভিউ লিখুন'
          : 'Please write at least 10 characters'
      );
      return;
    }

    setReviewBusy(true);
    setReviewError(null);
    try {
      await submitPendingReview({
        name: customerName.trim() || reviewOrder.buyerName || 'Verified Buyer',
        productId: reviewOrder.productId,
        productName: reviewOrder.productName,
        rating: reviewRating,
        text: cleanText,
        verifiedPurchase: true,
        orderId: reviewOrder.orderId,
        customerUid,
        source: 'portal',
      });
      setReviewOrder(null);
      setReviewText('');
      onToast?.(
        lang === 'bn'
          ? 'যাচাইকৃত রিভিউ জমা হয়েছে — অনুমোদনের পর প্রকাশ পাবে'
          : 'Verified review submitted for approval'
      );
    } catch {
      setReviewError(
        lang === 'bn'
          ? 'রিভিউ জমা দেওয়া যায়নি — আবার চেষ্টা করুন'
          : 'Could not submit review — please try again'
      );
    } finally {
      setReviewBusy(false);
    }
  };

  const ownedOrders = orders.filter(
    (o) => o.status === 'delivered' || o.status === 'paid' || o.status === 'pending'
  );

  // Highlighted post-purchase onboarding card for newest delivered product that has onboardingSteps
  const spotlightOrder = ownedOrders.find((order) => {
    if (order.status !== 'delivered') return false;
    const prod = products.find((p) => p.slug === order.productSlug || p.id === order.productId);
    return (prod?.onboardingSteps?.length ?? 0) > 0;
  });
  const spotlightProduct = spotlightOrder
    ? products.find((p) => p.slug === spotlightOrder.productSlug || p.id === spotlightOrder.productId)
    : undefined;

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp);

  const handleToggleStep = async (slug: string, stepId: string, nextDone: boolean) => {
    const busyId = `${slug}:${stepId}`;
    if (togglingKey === busyId) return;
    setTogglingKey(busyId);
    try {
      await onToggleOnboardingStep(slug, stepId, nextDone);
    } finally {
      setTogglingKey(null);
    }
  };

  if (ownedOrders.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0B0F14] text-[#2DD4BF]">
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="font-display mt-4 text-[18px] font-bold text-[#F4F1EA]">
          {lang === 'bn' ? 'এখনো কোনো প্রোডাক্ট যুক্ত হয়নি' : 'No purchased products yet'}
        </h3>
        <p className="mx-auto mt-2 max-w-[440px] text-[14px] leading-relaxed text-[#9AA7B0]">
          {lang === 'bn'
            ? 'আগে গেস্ট হিসেবে অর্ডার করে থাকলে অর্ডার আইডি ও মোবাইল নম্বর দিয়ে এখানে লিংক করুন, অথবা স্টোর থেকে নতুন প্রোডাক্ট দেখুন।'
            : 'If you checked out as a guest before, link your order with Order ID & phone, or browse the store.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenLinkOrderModal}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[14px] border border-white/[0.12] bg-[#0B0F14] px-5 text-[14px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            <span>{lang === 'bn' ? 'আগের অর্ডার লিংক করুন' : 'Link Past Order'}</span>
          </button>
          <Link
            to="/store"
            className="bg-gradient-accent inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 text-[14px] font-semibold text-[#0B0F14]"
          >
            <span>{lang === 'bn' ? 'ডিজিটাল স্টোর দেখুন' : 'Browse Store'}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Post-Purchase Onboarding Card when a delivered item has owner-configured steps */}
      {spotlightOrder && spotlightProduct && (spotlightProduct.onboardingSteps?.length ?? 0) > 0 && (
        <section className="rounded-[20px] border border-[#2DD4BF]/30 bg-gradient-to-br from-[#12181F] via-[#12181F] to-[#2DD4BF]/[0.06] p-5 sm:p-6">
          {(() => {
            const steps = spotlightProduct.onboardingSteps ?? [];
            const progressMap = profile?.onboardingProgress?.[spotlightProduct.slug] ?? {};
            const doneCount = steps.filter((s) => Boolean(progressMap[s.id])).length;
            const pct = Math.round((doneCount / Math.max(1, steps.length)) * 100);
            const helpUrl = buildSupportWhatsAppUrl(whatsappBase, {
              subject: lang === 'bn' ? 'অনবোর্ডিং সেটআপ সহায়তা' : 'Onboarding Setup Help',
              productName: spotlightProduct.name,
              orderId: spotlightOrder.orderId,
            });

            return (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 px-3 py-1 text-[11.5px] font-semibold text-[#2DD4BF]">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'শুরু করার গাইড · অনবোর্ডিং' : 'Post-Purchase Onboarding'}</span>
                    </span>
                    <h2 className="font-display mt-2.5 text-[18px] font-bold text-[#F4F1EA]">
                      {spotlightProduct.name} — {lang === 'bn' ? 'ধাপে ধাপে চালু করুন' : 'Step-by-step Setup'}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="font-display rounded-xl border border-white/[0.08] bg-[#0B0F14] px-3 py-1.5 text-[13px] font-bold text-[#2DD4BF]">
                      {doneCount}/{steps.length} · {pct}%
                    </span>
                    <a
                      href={helpUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5 text-[#2DD4BF]" />
                      <span>{lang === 'bn' ? 'সাহায্য লাগবে?' : 'Need help?'}</span>
                    </a>
                  </div>
                </div>

                <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {steps.map((step) => {
                    const checked = Boolean(progressMap[step.id]);
                    const guideUrl = sanitizeExternalUrl(step.linkUrl);
                    const vidUrl = sanitizeExternalUrl(step.videoUrl);
                    return (
                      <li
                        key={step.id}
                        className={`flex items-start gap-3 rounded-[14px] border p-3 transition-colors ${
                          checked
                            ? 'border-[#2DD4BF]/35 bg-[#2DD4BF]/[0.06]'
                            : 'border-white/[0.06] bg-[#0B0F14]/70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void handleToggleStep(spotlightProduct.slug, step.id, !checked)}
                          aria-pressed={checked}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                            checked
                              ? 'border-[#2DD4BF] bg-[#2DD4BF] text-[#0B0F14]'
                              : 'border-white/[0.2] bg-[#0B0F14] text-transparent hover:border-[#2DD4BF]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[13.5px] font-medium ${
                              checked ? 'text-[#9AA7B0] line-through' : 'text-[#F4F1EA]'
                            }`}
                          >
                            {lang === 'bn' ? step.titleBn : step.titleEn || step.titleBn}
                          </p>
                          {(guideUrl || vidUrl) && (
                            <div className="mt-1.5 flex flex-wrap gap-2">
                              {guideUrl && (
                                <a
                                  href={guideUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#2DD4BF] hover:underline"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  <span>{lang === 'bn' ? 'গাইড' : 'Guide'}</span>
                                </a>
                              )}
                              {vidUrl && (
                                <a
                                  href={vidUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#22D3EE] hover:underline"
                                >
                                  <PlayCircle className="h-3 w-3" />
                                  <span>{lang === 'bn' ? 'ভিডিও' : 'Video'}</span>
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            );
          })()}
        </section>
      )}

      {/* Product Cards Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {ownedOrders.map((order) => {
          const product = products.find(
            (p) => p.slug === order.productSlug || p.id === order.productId
          );
          const expiry = computeOrderExpiryInfo(order, product);
          const revealed = Boolean(revealedIds[order.orderId]);
          const onboardingOpen = Boolean(expandedOnboardingIds[order.orderId]);
          const rawDelivery =
            order.deliveryInfo.trim() ||
            (order.status === 'delivered' && order.deliveryType === 'account'
              ? ACCOUNT_ACTIVATION_NOTE[lang]
              : '');
          const isDownload = order.deliveryType === 'download';
          const downloadHref = isDownload ? sanitizeExternalUrl(order.deliveryInfo) : '';
          const demoHref = sanitizeExternalUrl(product?.demoUrl);
          const steps = product?.onboardingSteps ?? [];
          const progressMap = profile?.onboardingProgress?.[order.productSlug] ?? {};
          const doneCount = steps.filter((s) => Boolean(progressMap[s.id])).length;

          const statusBadge =
            expiry.status === 'expired'
              ? {
                  label: lang === 'bn' ? 'মেয়াদ শেষ' : 'Expired',
                  cls: 'border-[#E9A426]/40 bg-[#E9A426]/12 text-[#E9A426]',
                }
              : expiry.status === 'expiring'
              ? {
                  label: lang === 'bn' ? 'মেয়াদ প্রায় শেষ' : 'Expiring Soon',
                  cls: 'border-[#E9A426]/40 bg-[#E9A426]/12 text-[#E9A426]',
                }
              : order.status === 'delivered'
              ? {
                  label: lang === 'bn' ? 'চালু' : 'Active',
                  cls: 'border-[#2DD4BF]/35 bg-[#2DD4BF]/12 text-[#2DD4BF]',
                }
              : {
                  label: lang === 'bn' ? 'প্রসেসিং' : 'Processing',
                  cls: 'border-white/[0.12] bg-white/[0.06] text-[#9AA7B0]',
                };

          return (
            <article
              key={order.orderId}
              className="flex flex-col rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[14px] border border-white/[0.06] bg-[#0B0F14]">
                    <ProjectMedia
                      name={order.productName}
                      imageUrl={product?.imageUrl ?? ''}
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display truncate text-[16.5px] font-bold text-[#F4F1EA]">
                      {order.productName}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-[#9AA7B0]">
                      <span className="font-mono text-[#F4F1EA]/80">#{order.orderId}</span>
                      {product?.planName && (
                        <>
                          <span>·</span>
                          <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[11px] text-[#F4F1EA]">
                            {product.planName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11.5px] font-semibold ${statusBadge.cls}`}
                >
                  {statusBadge.label}
                </span>
              </div>

              {/* Expiry Ring + Date */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.05] bg-[#0B0F14]/70 px-3.5 py-3">
                <ExpiryRing
                  progressPct={expiry.progressPct}
                  daysLeft={expiry.daysLeft}
                  hasExpiry={expiry.hasExpiry}
                  status={expiry.status}
                  lang={lang}
                />
                <div className="text-right text-[12px] text-[#9AA7B0]">
                  <p>{lang === 'bn' ? 'অর্ডার তারিখ' : 'Ordered'}</p>
                  <p className="mt-0.5 font-medium text-[#F4F1EA]">
                    {formatOrderDate(order.createdAt, lang)}
                  </p>
                </div>
              </div>

              {/* Expired Grace State */}
              {expiry.status === 'expired' && (
                <div className="mt-3 rounded-[12px] border border-[#E9A426]/35 bg-[#E9A426]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#E9A426]">
                  {lang === 'bn'
                    ? 'মেয়াদ শেষ — রিনিউ করলেই চালু (আপনার সব ডেটা ও সেটিংস সুরক্ষিত আছে)'
                    : 'Expired — renew to reactivate immediately (your data stays safe)'}
                </div>
              )}

              {/* Delivery / Credential Reveal Box */}
              {order.status === 'delivered' && rawDelivery && (
                <div className="mt-3.5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/80 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#2DD4BF]">
                      {lang === 'bn' ? 'অ্যাক্সেস / লাইসেন্স' : 'Access / License'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedIds((prev) => ({
                            ...prev,
                            [order.orderId]: !prev[order.orderId],
                          }))
                        }
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.08] bg-[#12181F] px-2 text-[11.5px] text-[#9AA7B0] hover:text-[#F4F1EA]"
                      >
                        {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        <span>
                          {revealed
                            ? lang === 'bn'
                              ? 'লুকান'
                              : 'Hide'
                            : lang === 'bn'
                            ? 'দেখুন'
                            : 'Show'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopy(rawDelivery)}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[#2DD4BF]/30 bg-[#12181F] px-2 text-[11.5px] font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/10"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{lang === 'bn' ? 'কপি' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 font-mono text-[12.5px] break-all text-[#F4F1EA]">
                    {revealed ? rawDelivery : maskLicenseSecret(rawDelivery)}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="mt-4 flex flex-wrap items-center gap-2 pt-1">
                {order.productSlug && (
                  <Link
                    to={`/checkout/${order.productSlug}?renewFrom=${order.orderId}`}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[12px] px-3.5 text-[13px] font-semibold transition-transform hover:-translate-y-0.5 ${
                      expiry.status === 'expired' || expiry.status === 'expiring'
                        ? 'bg-gradient-accent text-[#0B0F14]'
                        : 'border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF] hover:bg-[#2DD4BF]/15'
                    }`}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'রিনিউ করুন' : 'Renew'}</span>
                  </Link>
                )}

                {downloadHref && (
                  <a
                    href={downloadHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
                  >
                    <Download className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    <span>{lang === 'bn' ? 'ডাউনলোড' : 'Download'}</span>
                  </a>
                )}

                {demoHref && (
                  <a
                    href={demoHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[13px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{lang === 'bn' ? 'লাইভ ডেমো' : 'Live Demo'}</span>
                  </a>
                )}

                {order.status === 'delivered' &&
                  (() => {
                    const alreadyReviewed =
                      Boolean(order.reviewSubmittedAt) ||
                      ownReviews.some(
                        (r) =>
                          Boolean(r.orderId) &&
                          r.orderId?.toUpperCase() === order.orderId.toUpperCase()
                      );
                    if (alreadyReviewed) {
                      return (
                        <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[12px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3 text-[12.5px] font-semibold text-[#2DD4BF]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'রিভিউ জমা হয়েছে' : 'Reviewed'}</span>
                        </span>
                      );
                    }
                    if (!customerUid) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => handleOpenReviewModal(order)}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#E9A426]/40 bg-[#E9A426]/12 px-3.5 text-[12.5px] font-semibold text-[#E9A426] hover:bg-[#E9A426]/20"
                      >
                        <Star className="h-3.5 w-3.5 fill-[#E9A426] text-[#E9A426]" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'রিভিউ দিন' : 'Write Review'}</span>
                      </button>
                    );
                  })()}

                {steps.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedOnboardingIds((prev) => ({
                        ...prev,
                        [order.orderId]: !prev[order.orderId],
                      }))
                    }
                    className="ml-auto inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.08] bg-[#0B0F14] px-3 text-[12.5px] font-medium text-[#9AA7B0] hover:text-[#F4F1EA]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2DD4BF]" />
                    <span>
                      {lang === 'bn' ? `অনবোর্ডিং (${doneCount}/${steps.length})` : `Setup (${doneCount}/${steps.length})`}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${onboardingOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                )}
              </div>

              {/* Collapsed-by-default Onboarding Steps Drawer inside Card */}
              {steps.length > 0 && onboardingOpen && (
                <div className="mt-3.5 space-y-2 border-t border-white/[0.06] pt-3.5">
                  {steps.map((step) => {
                    const checked = Boolean(progressMap[step.id]);
                    const guideUrl = sanitizeExternalUrl(step.linkUrl);
                    const vidUrl = sanitizeExternalUrl(step.videoUrl);
                    return (
                      <div
                        key={step.id}
                        className="flex items-start gap-2.5 rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 px-3 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => void handleToggleStep(order.productSlug, step.id, !checked)}
                          aria-pressed={checked}
                          className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 cursor-pointer items-center justify-center rounded border ${
                            checked
                              ? 'border-[#2DD4BF] bg-[#2DD4BF] text-[#0B0F14]'
                              : 'border-white/[0.2] text-transparent hover:border-[#2DD4BF]'
                          }`}
                        >
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </button>
                        <div className="min-w-0 flex-1 text-[12.5px]">
                          <p className={checked ? 'text-[#9AA7B0] line-through' : 'text-[#F4F1EA]'}>
                            {lang === 'bn' ? step.titleBn : step.titleEn || step.titleBn}
                          </p>
                          {(guideUrl || vidUrl) && (
                            <div className="mt-1 flex gap-3">
                              {guideUrl && (
                                <a
                                  href={guideUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] font-semibold text-[#2DD4BF] hover:underline"
                                >
                                  {lang === 'bn' ? 'গাইড লিংক' : 'Guide'}
                                </a>
                              )}
                              {vidUrl && (
                                <a
                                  href={vidUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] font-semibold text-[#22D3EE] hover:underline"
                                >
                                  {lang === 'bn' ? 'টিউটোরিয়াল' : 'Video'}
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Verified Review Popup Modal */}
      {reviewOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-review-modal-title"
          onClick={() => {
            if (!reviewBusy) setReviewOrder(null);
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0B0F14]/82 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-[20px] border border-white/[0.08] bg-[#12181F] p-5 shadow-[0_24px_64px_rgba(0,0,0,0.68)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'যাচাইকৃত ক্রেতা' : 'Verified Purchase'}</span>
                </span>
                <h3
                  id="portal-review-modal-title"
                  className="font-display mt-2 text-[18px] font-bold text-[#F4F1EA]"
                >
                  {lang === 'bn' ? 'প্রোডাক্ট রিভিউ দিন' : 'Rate & Review Product'}
                </h3>
                <p className="mt-0.5 text-[12.5px] text-[#9AA7B0]">
                  {reviewOrder.productName} · #{reviewOrder.orderId}
                </p>
              </div>
              <button
                type="button"
                disabled={reviewBusy}
                onClick={() => setReviewOrder(null)}
                aria-label="Close"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitVerifiedReview(e)} className="mt-5 space-y-4">
              <div>
                <span className="mb-2 block text-[13px] font-medium text-[#F4F1EA]">
                  {lang === 'bn' ? 'আপনার রেটিং' : 'Your Rating'}
                </span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((val) => {
                    const active = val <= reviewRating;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setReviewRating(val)}
                        aria-label={`${val} stars`}
                        aria-pressed={active}
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#0B0F14] hover:border-[#E9A426]/60"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            active
                              ? 'fill-[#E9A426] text-[#E9A426]'
                              : 'fill-transparent text-[#9AA7B0]/50'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="portal-review-text"
                  className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                >
                  {lang === 'bn' ? 'আপনার অভিজ্ঞতা লিখুন' : 'Your Review'}
                </label>
                <textarea
                  id="portal-review-text"
                  rows={4}
                  value={reviewText}
                  onChange={(e) => {
                    setReviewText(e.target.value);
                    if (reviewError && e.target.value.trim().length >= 10) {
                      setReviewError(null);
                    }
                  }}
                  placeholder={
                    lang === 'bn'
                      ? 'প্রোডাক্ট ব্যবহার করে কেমন লাগলো লিখুন (কমপক্ষে ১০ অক্ষর)…'
                      : 'Share how this product helped you (min 10 chars)…'
                  }
                  className="w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 py-2.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25"
                />
                {reviewError && (
                  <p role="alert" className="mt-1.5 text-[12.5px] text-[#F87171]">
                    {reviewError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={reviewBusy}
                className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[14.5px] font-bold text-[#0B0F14] disabled:opacity-60"
              >
                {reviewBusy
                  ? lang === 'bn'
                    ? 'জমা হচ্ছে…'
                    : 'Submitting…'
                  : lang === 'bn'
                    ? 'যাচাইকৃত রিভিউ জমা দিন'
                    : 'Submit Verified Review'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
