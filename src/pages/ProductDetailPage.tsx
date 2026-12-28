import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Headphones,
  Layers,
  MessageCircle,
  PackageCheck,
  Scale,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LiveDemoPhoneFrame } from '../components/LiveDemoPhoneFrame';
import {
  GhostParallaxWord,
  InnerScrollProgressBar,
  MagneticCta,
  MOTION_EASE,
  RevealBlock,
  useIsStaticMotion,
  usePriceCountUp,
  WordMaskTitle,
} from '../components/MotionPrimitives';
import { SceneBackdrop, TiltGlassFrame } from '../components/PageSceneShell';
import { ProductCard } from '../components/ProductCard';
import { ProductQaSection } from '../components/ProductQaSection';
import { ProjectMedia, sanitizeProjectImageUrl } from '../components/ProjectVisual';
import { RecentlyViewedStrip } from '../components/RecentlyViewedStrip';
import { RoiCalculator, type RoiCalculatorMode } from '../components/RoiCalculator';
import { sanitizeExternalUrl, WhatsAppIcon } from '../components/SocialIcons';
import { buildProductJsonLd, StructuredData } from '../components/StructuredData';
import { WishlistHeartButton } from '../components/WishlistHeartButton';
import { XonaVoiceDemo } from '../components/XonaVoiceDemo';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useGrowth } from '../context/GrowthContext';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { useProducts } from '../context/ProductsContext';
import { useSettings } from '../context/SettingsContext';
import { useWishlist } from '../context/WishlistContext';
import { getCanonicalUrl, useSeo } from '../hooks/useSeo';
import { resolveProductSlugTitle } from '../utils/routeSeo';
import { trackPublicEvent } from '../services/brandSeoService';
import { getProductBySlugFresh, getSeedProductBySlug } from '../services/productsService';
import { subscribeToProductApprovedReviews } from '../services/reviewsService';
import {
  formatFlashCountdown,
  getActiveBundles,
  getActiveFlashSaleForProduct,
  getRatingForProduct,
} from '../types/growthCampaigns';
import { getProductCategoryLabel, type Product } from '../types/product';
import type { Review } from '../types/review';
import { buildWhatsAppLink, computeDiscountPercent, formatTaka } from '../utils/format';
import { subscribeScroll } from '../utils/scrollHub';

export function ProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const { products } = useProducts();
  const { settings } = useSettings();
  const { payverify } = usePayVerifySettings();
  const { recordRecentlyViewed } = useWishlist();
  const { openDemoModal } = useDemoBooking();
  const { campaigns, ratingsMap, now } = useGrowth();
  const staticMotion = useIsStaticMotion();

  const liveMatch = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug) ?? null,
    [products, slug]
  );

  const [freshProduct, setFreshProduct] = useState<Product | null>(null);
  const [freshDone, setFreshDone] = useState(false);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [productReviews, setProductReviews] = useState<Review[]>([]);
  const [linkCopied, setLinkCopied] = useState(false);
  const [showMobileSticky, setShowMobileSticky] = useState(false);
  const [relatedActiveIdx, setRelatedActiveIdx] = useState(0);
  const relatedScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeScroll((snap) => {
      const next = snap.y > 320;
      setShowMobileSticky((prev) => (prev === next ? prev : next));
    });
  }, []);

  useEffect(() => {
    if (!linkCopied) return;
    const timer = window.setTimeout(() => setLinkCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [linkCopied]);

  const handleShareClick = async () => {
    if (typeof window === 'undefined') return;
    const shareUrl = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setLinkCopied(true);
        return;
      }
    } catch {
      // Fallback below
    }
    try {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setLinkCopied(true);
    } catch {
      // Ignore silently
    }
  };

  useEffect(() => {
    let active = true;
    setFreshDone(false);
    setSelectedImageIdx(0);

    void getProductBySlugFresh(slug).then((found) => {
      if (!active) return;
      setFreshProduct(found);
      setFreshDone(true);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  // Prefer live onSnapshot product (updates prices in real time), fall back to fresh fetch or seed match
  const product = liveMatch ?? (freshProduct && freshProduct.active ? freshProduct : null) ?? getSeedProductBySlug(slug);
  const siteName = settings.siteName?.trim() || 'XADIK';

  const tagline = product
    ? lang === 'bn'
      ? product.taglineBn || product.taglineEn
      : product.taglineEn || product.taglineBn
    : '';
  const description = product
    ? lang === 'bn'
      ? product.descriptionBn || product.descriptionEn
      : product.descriptionEn || product.descriptionBn
    : '';
  const features = product
    ? lang === 'bn'
      ? product.featuresBn.length > 0
        ? product.featuresBn
        : product.featuresEn
      : product.featuresEn.length > 0
      ? product.featuresEn
      : product.featuresBn
    : [];

  useEffect(() => {
    if (product?.slug && product.active) {
      recordRecentlyViewed(product.slug);
      void trackPublicEvent({
        eventType: 'view',
        pagePath: `/product/${product.slug}`,
        targetId: product.slug,
        targetLabel: product.name,
        dedupeSessionKey: `prod-${product.slug}`,
      });
    }
  }, [product?.slug, product?.name, product?.active, recordRecentlyViewed]);

  useEffect(() => {
    if (!product) {
      setProductReviews([]);
      return;
    }
    const unsub = subscribeToProductApprovedReviews(
      product.id,
      product.slug,
      product.name,
      setProductReviews
    );
    return () => unsub();
  }, [product?.id, product?.slug, product?.name]);

  const approvedReviewAvg = useMemo(() => {
    if (productReviews.length === 0) return 0;
    const sum = productReviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / productReviews.length;
  }, [productReviews]);

  const realRatingSummary = product ? getRatingForProduct(product, ratingsMap) : null;
  const effectiveRatingCount =
    productReviews.length > 0 ? productReviews.length : realRatingSummary?.count ?? 0;
  const effectiveRatingAvg =
    productReviews.length > 0 ? approvedReviewAvg : realRatingSummary?.avg ?? 0;

  const slugFallbackTitle = useMemo(() => resolveProductSlugTitle(slug), [slug]);

  useSeo({
    title: product
      ? `${product.name} — ${siteName}`
      : !freshDone && slugFallbackTitle
        ? `${slugFallbackTitle} — ${siteName}`
        : `${t.productDetail.notFoundTitle} — ${siteName}`,
    description: tagline || description || undefined,
    image: sanitizeProjectImageUrl(product?.imageUrl) || undefined,
    ogType: product ? 'product' : 'website',
  });

  const productJsonLd = useMemo(() => {
    if (!product) return null;
    return buildProductJsonLd(product, {
      url: getCanonicalUrl(),
      siteName,
      description: tagline || description,
      realRatingAvg: productReviews.length > 0 ? approvedReviewAvg : 0,
      realRatingCount: productReviews.length,
    });
  }, [product, siteName, tagline, description, productReviews.length, approvedReviewAvg]);

  const gallery = useMemo(() => {
    if (!product) return [] as string[];
    const list = product.images.filter((url) => Boolean(sanitizeProjectImageUrl(url)));
    if (list.length > 0) return list;
    const single = sanitizeProjectImageUrl(product.imageUrl);
    return single ? [single] : [];
  }, [product]);

  const activeImageUrl = gallery[selectedImageIdx] ?? gallery[0] ?? '';

  const relatedProducts = useMemo(() => {
    if (!product) return [] as Product[];
    return products
      .filter((p) => p.active && p.slug !== product.slug && p.category === product.category)
      .slice(0, 3);
  }, [products, product]);

  const matchingBundles = useMemo(() => {
    if (!product) return [];
    return getActiveBundles(campaigns, products, now).filter((b) =>
      b.products.some((p) => p.slug === product.slug)
    );
  }, [campaigns, products, now, product]);

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp);

  // Call price count-up unconditionally before early returns (rules of hooks)
  const rawPrice = product && Number.isFinite(product.price) && product.price > 0 ? product.price : 0;
  const rawFlash = rawPrice > 0 && product ? getActiveFlashSaleForProduct(product, campaigns, now) : null;
  const rawEffectivePrice = rawFlash ? rawFlash.effectivePrice : rawPrice;
  const animatedPrice = usePriceCountUp(rawEffectivePrice, 560);

  if (!product && !freshDone) {
    return (
      <div className="min-h-screen bg-[#0B0F14] pt-[96px] pb-20">
        <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-5">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="aspect-[4/3] w-full animate-pulse rounded-[20px] bg-[#12181F]" />
            <div className="space-y-4">
              <div className="h-6 w-36 animate-pulse rounded-full bg-[#12181F]" />
              <div className="h-10 w-3/4 animate-pulse rounded-xl bg-[#12181F]" />
              <div className="h-20 w-full animate-pulse rounded-xl bg-[#12181F]" />
              <div className="h-12 w-full animate-pulse rounded-[14px] bg-[#12181F]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#0B0F14] pt-[110px] pb-24">
        <div className="mx-auto max-w-[560px] px-4 text-center sm:px-5">
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-8 sm:p-10">
            <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
              {t.productDetail.notFoundTitle}
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#9AA7B0]">
              {t.productDetail.notFoundSubtitle}
            </p>
            <Link
              to="/store"
              className="bg-gradient-accent mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.productDetail.backToStore}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const categoryLabel = getProductCategoryLabel(product.category, lang);
  const hasPrice = Number.isFinite(product.price) && product.price > 0;
  const isManual = product.deliveryType === 'manual';
  const canClaimAuto = payverify.enabled && hasPrice && !isManual;

  const deliveryBadge = isManual
    ? t.store.deliveryBadges.manual
    : canClaimAuto
      ? t.store.deliveryBadges[product.deliveryType]
      : t.store.digitalAccessBadge;

  const deliveryNote = !hasPrice
    ? t.productDetail.deliveryNotes.inquiryPending
    : isManual
      ? t.productDetail.deliveryNotes.manual
      : payverify.enabled
        ? t.productDetail.deliveryNotes[product.deliveryType]
        : t.productDetail.deliveryNotes.directManual;

  const showSpecBlock = product.category === 'subscription' || isManual;
  const specRows = showSpecBlock
    ? [
        { key: 'planName', label: t.productDetail.specs.planName, value: product.planName?.trim() || '' },
        { key: 'duration', label: t.productDetail.specs.duration, value: product.duration?.trim() || '' },
        { key: 'accountType', label: t.productDetail.specs.accountType, value: product.accountType?.trim() || '' },
        { key: 'deliveryMethod', label: t.productDetail.specs.deliveryMethod, value: product.deliveryMethod?.trim() || '' },
        { key: 'warranty', label: t.productDetail.specs.warranty, value: product.warranty?.trim() || '' },
      ].filter((row) => row.value.length > 0)
    : [];

  const flashMatch = hasPrice ? getActiveFlashSaleForProduct(product, campaigns, now) : null;
  const effectivePrice = flashMatch ? flashMatch.effectivePrice : product.price;
  const compareOldPrice = flashMatch
    ? product.price
    : hasPrice && Number.isFinite(product.oldPrice) && product.oldPrice > product.price
      ? product.oldPrice
      : 0;
  const hasOldPrice = hasPrice && compareOldPrice > effectivePrice;
  const discountPercent = flashMatch
    ? flashMatch.discountPercent
    : hasOldPrice
      ? computeDiscountPercent(effectivePrice, compareOldPrice)
      : 0;

  const whatsappHref = whatsappBase
    ? buildWhatsAppLink(
        whatsappBase,
        t.store.whatsappPricePrefillTemplate.replace('{productName}', product.name)
      )
    : null;

  const slugLower = product.slug.toLowerCase();
  const nameLower = product.name.toLowerCase();
  const isOwnProduct =
    product.category === 'own' ||
    ['payverify-bd', 'xadik-ai', 'kenax-bd', 'shromik-sathi', 'garmex-bd'].includes(slugLower);
  const showXonaVoice = slugLower === 'xadik-ai';
  const productRoiMode: RoiCalculatorMode | null =
    slugLower === 'payverify-bd'
      ? 'payverify'
      : slugLower === 'xadik-ai'
        ? 'xadik-ai'
        : slugLower.includes('sendx') || slugLower.includes('sms') || nameLower.includes('sendx')
          ? 'sms'
          : null;
  const compareInfo =
    slugLower === 'payverify-bd'
      ? {
          to: '/compare/payverify',
          titleBn: 'ম্যানুয়াল পেমেন্ট চেক বনাম PayVerify BD',
          titleEn: 'Manual Payment Check vs PayVerify BD',
          subtitleBn: 'সময়, ভুল TrxID, রাতের অর্ডার ও খরচ পাশাপাশি তুলনা করে দেখুন।',
          subtitleEn: 'Compare verification time, wrong TrxIDs, night orders, and cost side by side.',
        }
      : slugLower === 'xadik-ai'
        ? {
            to: '/compare/xadik-ai',
            titleBn: 'হিউম্যান মডারেটর বনাম XADIK AI',
            titleEn: 'Human Moderator vs XADIK AI',
            subtitleBn: '২৪/৭ সাপোর্ট, বেতন খরচ, উত্তর দেওয়ার গতি ও ছুটি পাশাপাশি দেখুন।',
            subtitleEn: 'Compare 24/7 coverage, monthly salary cost, response speed, and leave.',
          }
        : null;

  return (
    <article className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[88px] pb-0 sm:pt-[104px]">
      <InnerScrollProgressBar />
      <StructuredData id="product-detail" data={productJsonLd} />
      <SceneBackdrop tone="marigold" grid />
      <GhostParallaxWord word={product.name.split(/\s+/)[0] || product.name} />

      <div className="relative z-10 mx-auto w-full max-w-[1160px] px-4 pb-28 sm:px-5 md:pb-24">
        {/* Breadcrumb */}
        <motion.nav
          aria-label="Breadcrumb"
          initial={staticMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: staticMotion ? 0 : 0.34, ease: MOTION_EASE }}
          className="mb-5 flex flex-wrap items-center gap-1.5 text-[13.5px] text-[#9AA7B0]"
        >
          <Link
            to="/store"
            className="transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {t.productDetail.breadcrumbStore}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9AA7B0]/60" aria-hidden="true" />
          <span className="truncate font-medium text-[#F4F1EA]">{product.name}</span>
        </motion.nav>

        {/* Giant Editorial Header matching Home scene rhythm */}
        <header className="mb-8 border-b border-white/[0.08] pb-7 sm:mb-10 sm:pb-9">
          <motion.div
            initial={staticMotion ? false : { opacity: 0, scale: 0.94, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: staticMotion ? 0 : 0.38, ease: MOTION_EASE }}
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]"
          >
            <span aria-hidden="true" className="h-px w-6 bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE]" />
            <span>{categoryLabel}</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium normal-case tracking-normal text-[#F4F1EA]/85">
              {canClaimAuto ? (
                <Zap className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              ) : isManual ? (
                <Clock className="h-3.5 w-3.5 text-[#E9A426]" aria-hidden="true" />
              ) : (
                <PackageCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              )}
              <span>{deliveryBadge}</span>
            </span>
          </motion.div>

          <div className="mt-4 flex items-start justify-between gap-3 sm:gap-4">
            <WordMaskTitle
              text={product.name}
              as="h1"
              delay={0.04}
              className="font-display text-[clamp(2.1rem,5.4vw,3.65rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]"
            />
            <div className="mt-1 flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleShareClick}
                aria-label={
                  linkCopied
                    ? lang === 'bn'
                      ? 'লিংক কপি হয়েছে'
                      : 'Link copied'
                    : lang === 'bn'
                      ? 'লিংক শেয়ার করুন'
                      : 'Share link'
                }
                className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                  linkCopied
                    ? 'border-[#2DD4BF]/55 bg-[#2DD4BF]/15 text-[#2DD4BF]'
                    : 'border-white/[0.12] bg-[#12181F] text-[#9AA7B0] hover:border-[#2DD4BF]/45 hover:text-[#2DD4BF]'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {linkCopied ? (
                    <motion.span
                      key="copied"
                      initial={staticMotion ? false : { scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={staticMotion ? undefined : { scale: 0.6, opacity: 0 }}
                      transition={{ duration: 0.18, ease: MOTION_EASE }}
                      className="inline-flex"
                    >
                      <Check className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="share"
                      initial={staticMotion ? false : { scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={staticMotion ? undefined : { scale: 0.8, opacity: 0 }}
                      transition={{ duration: 0.16, ease: MOTION_EASE }}
                      className="inline-flex"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
              <WishlistHeartButton slug={product.slug} size="md" />
            </div>
          </div>

          {tagline && (
            <motion.p
              initial={staticMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: staticMotion ? 0 : 0.44, delay: staticMotion ? 0 : 0.14, ease: MOTION_EASE }}
              className="mt-3.5 max-w-[66ch] text-[16px] leading-[1.68] text-[#9AA7B0] sm:text-[17.5px]"
            >
              {tagline}
            </motion.p>
          )}

          {(effectiveRatingCount > 0 || product.salesCount > 0) && (
            <motion.div
              initial={staticMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: staticMotion ? 0 : 0.4, delay: staticMotion ? 0 : 0.2, ease: MOTION_EASE }}
              className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[14px] text-[#9AA7B0]"
            >
              {effectiveRatingCount > 0 && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4F1EA]">
                  <Star className="h-4 w-4 fill-[#E9A426] text-[#E9A426]" aria-hidden="true" />
                  <span className="tabular-nums">{effectiveRatingAvg.toFixed(1)}</span>
                  <span className="font-normal text-[#9AA7B0]">({effectiveRatingCount})</span>
                </span>
              )}
              {product.salesCount > 0 && (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF] quote-node-pulse" />
                  <span>
                    {product.salesCount} {t.store.salesSuffix}
                  </span>
                </span>
              )}
            </motion.div>
          )}
        </header>

        {/* Main 2-column Product Section */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] lg:items-start lg:gap-12">
          {/* Left: Big Visual Panel with 3D Tilt & Specular Glare (sticky on desktop) */}
          <motion.div
            initial={staticMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: staticMotion ? 0 : 0.52, delay: staticMotion ? 0 : 0.08, ease: MOTION_EASE }}
            className="min-w-0 lg:sticky lg:top-[96px]"
          >
            <div className="relative">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-[34px] bg-[radial-gradient(circle_at_35%_25%,rgba(45,212,191,0.22)_0%,rgba(233,164,38,0.12)_55%,transparent_76%)] opacity-85"
              />
              <TiltGlassFrame
                maxDeg={6}
                className="glass-instrument relative overflow-hidden rounded-[24px] border border-white/[0.12] shadow-[0_28px_72px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.12)]"
              >
                <div className="min-h-[320px] w-full bg-[#0A0E14] sm:aspect-[4/3]">
                  <ProjectMedia
                    name={product.name}
                    slug={product.slug}
                    imageUrl={activeImageUrl}
                    category={categoryLabel}
                    chips={features.slice(0, 3)}
                    badgeText={
                      hasPrice
                        ? formatTaka(effectivePrice)
                        : product.category === 'own'
                          ? lang === 'bn'
                            ? 'ফ্রি ডেমো'
                            : 'Demo Ready'
                          : undefined
                    }
                    variant="showcase"
                    priority
                  />
                </div>
              </TiltGlassFrame>
            </div>

            {/* Interactive thumbnails ONLY if multiple images exist */}
            {gallery.length > 1 && (
              <div className="mt-3.5 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                {gallery.map((imgUrl, idx) => {
                  const isSelected = idx === selectedImageIdx;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImageIdx(idx)}
                      aria-label={`${product.name} ${idx + 1}`}
                      aria-pressed={isSelected}
                      className={`aspect-[4/3] cursor-pointer overflow-hidden rounded-[12px] border bg-[#12181F] transition-all duration-200 ${
                        isSelected
                          ? 'border-[#2DD4BF] ring-1 ring-[#2DD4BF]/50'
                          : 'border-white/[0.08] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* Right: Glass Purchase Module, Specs, Delivery, Features, CTA */}
          <motion.div
            initial={staticMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: staticMotion ? 0 : 0.5, delay: staticMotion ? 0 : 0.14, ease: MOTION_EASE }}
            className="min-w-0"
          >
            {/* Glass Purchase Module */}
            <div className="glass-instrument glass-panel rounded-[24px] border border-white/[0.11] p-5 shadow-[0_24px_64px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.12)] sm:p-6">
              {flashMatch && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#E9A426]/35 bg-[#E9A426]/10 px-3 py-2 text-[12.5px] font-bold text-[#E9A426]">
                  <span className="inline-flex items-center gap-1.5">
                    <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {(lang === 'bn'
                        ? flashMatch.campaign.titleBn || flashMatch.campaign.titleEn
                        : flashMatch.campaign.titleEn || flashMatch.campaign.titleBn) ||
                        (lang === 'bn' ? 'ফ্ল্যাশ সেল' : 'Flash Sale')}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums">
                    {lang === 'bn' ? 'শেষ হতে বাকি ' : 'Ends in '}
                    {formatFlashCountdown(flashMatch.endsAt, now)}
                  </span>
                </div>
              )}

              {hasPrice ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-display text-[30px] font-extrabold leading-none text-[#E9A426] tabular-nums sm:text-[34px]">
                    {formatTaka(animatedPrice)}
                  </span>
                  {hasOldPrice && (
                    <span className="relative inline-block text-[17px] text-[#9AA7B0]/75 tabular-nums">
                      <span>{formatTaka(compareOldPrice)}</span>
                      <motion.span
                        aria-hidden="true"
                        initial={staticMotion ? false : { scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: staticMotion ? 0 : 0.48, delay: staticMotion ? 0 : 0.28, ease: MOTION_EASE }}
                        className="pointer-events-none absolute top-1/2 -left-0.5 -right-0.5 h-[1.5px] origin-left bg-[#9AA7B0]/85"
                      />
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <motion.span
                      initial={staticMotion ? false : { scale: 0.78, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: staticMotion ? 0 : 0.34, delay: staticMotion ? 0 : 0.32, ease: MOTION_EASE }}
                      className="font-display inline-flex items-center rounded-full bg-[#E9A426] px-2.5 py-1 text-[12px] font-extrabold text-[#0B0F14]"
                    >
                      -{discountPercent}
                      {t.store.discountOffSuffix}
                    </motion.span>
                  )}
                </div>
              ) : (
                <span className="inline-flex items-center rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-3.5 py-1.5 text-[13.5px] font-semibold text-[#E9A426]">
                  {t.store.priceComingSoon}
                </span>
              )}

              {/* Primary CTA + Optional Free Demo CTA for own-built products */}
              <div className="mt-4 flex flex-col gap-2.5">
                {hasPrice ? (
                  <MagneticCta strength={5}>
                    <Link
                      to={`/checkout/${product.slug}`}
                      onClick={() => {
                        void trackPublicEvent({
                          eventType: 'cta_click',
                          pagePath: `/product/${product.slug}`,
                          targetId: product.slug,
                          targetLabel: product.name,
                        });
                      }}
                      className="bg-gradient-accent btn-shine demo-cta-pulse inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[16px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.32)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.42)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                    >
                      <ShoppingBag className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{t.productDetail.buyNowButton}</span>
                    </Link>
                  </MagneticCta>
                ) : whatsappHref ? (
                  <MagneticCta strength={5}>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        void trackPublicEvent({
                          eventType: 'whatsapp_click',
                          pagePath: `/product/${product.slug}`,
                          targetId: product.slug,
                          targetLabel: product.name,
                        });
                      }}
                      className="bg-gradient-accent btn-shine demo-cta-pulse inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                    >
                      <WhatsAppIcon className="h-5 w-5 shrink-0" />
                      <span>{t.store.messageForPrice}</span>
                    </a>
                  </MagneticCta>
                ) : null}

                {product.category === 'own' && (
                  <button
                    type="button"
                    onClick={() => {
                      void trackPublicEvent({
                        eventType: 'cta_click',
                        pagePath: `/product/${product.slug}`,
                        targetId: `demo-${product.slug}`,
                        targetLabel: product.name,
                      });
                      openDemoModal(product.name);
                    }}
                    className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#2DD4BF]/40 bg-[#0B0F14]/80 px-5 py-2.5 text-[14.5px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <CalendarCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span>{t.demoBooking.productCtaButton}</span>
                  </button>
                )}
              </div>

              {/* Trust Row */}
              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/[0.06] pt-4 text-[12.5px] text-[#9AA7B0] sm:grid-cols-3">
                <motion.div
                  initial={staticMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: staticMotion ? 0 : 0.34, delay: staticMotion ? 0 : 0.24, ease: MOTION_EASE }}
                  className="flex items-center gap-2"
                >
                  {payverify.enabled && hasPrice ? (
                    <>
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                      <span>{t.productDetail.trustPayVerify}</span>
                    </>
                  ) : hasPrice ? (
                    <>
                      <MessageCircle className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                      <span>{t.productDetail.trustDirectOrder}</span>
                    </>
                  ) : (
                    <>
                      <MessageCircle className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                      <span>{t.productDetail.trustPriceComingSoon}</span>
                    </>
                  )}
                </motion.div>
                <motion.div
                  initial={staticMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: staticMotion ? 0 : 0.34, delay: staticMotion ? 0 : 0.31, ease: MOTION_EASE }}
                  className="flex items-center gap-2"
                >
                  {canClaimAuto ? (
                    <>
                      <Zap className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                      <span>{t.productDetail.trustAutoDelivery}</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                      <span>{t.productDetail.trustManualDelivery}</span>
                    </>
                  )}
                </motion.div>
                <motion.div
                  initial={staticMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: staticMotion ? 0 : 0.34, delay: staticMotion ? 0 : 0.38, ease: MOTION_EASE }}
                  className="flex items-center gap-2"
                >
                  <Headphones className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{t.productDetail.trustWhatsappSupport}</span>
                </motion.div>
              </div>
            </div>

            {/* Optional Subscription / Manual Specs Block (only when at least 1 field has owner-entered text) */}
            {specRows.length > 0 && (
              <div className="glass-instrument mt-4 rounded-[20px] border border-white/[0.08] p-4 sm:p-5">
                <h2 className="font-display text-[14px] font-bold text-[#F4F1EA]">
                  {t.productDetail.specs.title}
                </h2>
                <dl className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {specRows.map((row) => (
                    <div
                      key={row.key}
                      className="rounded-[12px] border border-white/[0.06] bg-[#0B0F14]/75 px-3.5 py-2.5"
                    >
                      <dt className="text-[11.5px] font-medium text-[#9AA7B0]">{row.label}</dt>
                      <dd className="mt-0.5 text-[13.5px] font-semibold text-[#F4F1EA]">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Delivery Info Box */}
            <div className="mt-4 flex items-start gap-3 rounded-[16px] border border-[#2DD4BF]/20 bg-[#2DD4BF]/[0.05] p-4">
              {canClaimAuto ? (
                <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
              ) : (
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="font-display text-[13.5px] font-bold text-[#F4F1EA]">
                  {t.productDetail.deliveryBoxTitle}
                </p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#9AA7B0]">{deliveryNote}</p>
                <Link
                  to="/refund-policy"
                  className="mt-2 inline-block text-[12.5px] font-medium text-[#2DD4BF] underline decoration-[#2DD4BF]/40 underline-offset-4 transition-colors hover:decoration-[#2DD4BF]"
                >
                  {t.footer.refundPolicy} →
                </Link>
              </div>
            </div>

            {/* Active Bundle Upsell Card */}
            {matchingBundles.length > 0 && (
              <div className="mt-4 space-y-3">
                {matchingBundles.map((bundle) => {
                  const title =
                    lang === 'bn'
                      ? bundle.campaign.titleBn || bundle.campaign.titleEn
                      : bundle.campaign.titleEn || bundle.campaign.titleBn;
                  return (
                    <div
                      key={bundle.campaign.id}
                      className="rounded-[16px] border border-[#E9A426]/30 bg-[#12181F] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#E9A426]">
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'বান্ডেল অফার' : 'Bundle Offer'}</span>
                        </span>
                        {bundle.savingsPercent > 0 && (
                          <span className="rounded-[8px] bg-[#E9A426] px-2 py-0.5 text-[11px] font-extrabold text-[#0B0F14] tabular-nums">
                            -{bundle.savingsPercent}%
                          </span>
                        )}
                      </div>
                      <p className="font-display mt-1.5 text-[15px] font-bold text-[#F4F1EA]">
                        {title || bundle.products.map((p) => p.name).join(' + ')}
                      </p>
                      <p className="mt-1 text-[12.5px] text-[#9AA7B0]">
                        {bundle.products.map((p) => p.name).join(' + ')}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-baseline gap-2 tabular-nums">
                          <span className="font-display text-[18px] font-extrabold text-[#E9A426]">
                            {formatTaka(bundle.bundlePrice)}
                          </span>
                          {bundle.originalTotal > bundle.bundlePrice && (
                            <span className="text-[12.5px] text-[#9AA7B0] line-through">
                              {formatTaka(bundle.originalTotal)}
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/checkout/${bundle.products[0].slug}?bundle=${encodeURIComponent(bundle.campaign.id)}`}
                          className="bg-gradient-accent inline-flex min-h-[38px] items-center gap-1.5 rounded-[12px] px-3.5 py-1.5 text-[12.5px] font-bold text-[#0B0F14]"
                        >
                          <span>{lang === 'bn' ? 'বান্ডেল কিনুন' : 'Buy Bundle'}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 4 Features List */}
            {features.length > 0 && (
              <div className="mt-6">
                <h2 className="font-display text-[17px] font-bold text-[#F4F1EA]">
                  {t.productDetail.featuresTitle}
                </h2>
                <ul className="mt-3 space-y-2.5">
                  {features.slice(0, 6).map((feat, idx) => (
                    <motion.li
                      key={`${feat}-${idx}`}
                      initial={staticMotion ? false : { opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{
                        duration: staticMotion ? 0 : 0.34,
                        delay: staticMotion ? 0 : idx * 0.05,
                        ease: MOTION_EASE,
                      }}
                      className="flex items-start gap-2.5 text-[14.5px] leading-snug text-[#F4F1EA]/90"
                    >
                      <motion.span
                        initial={staticMotion ? false : { scale: 0.5, opacity: 0 }}
                        whileInView={{ scale: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{
                          duration: staticMotion ? 0 : 0.28,
                          delay: staticMotion ? 0 : idx * 0.05 + 0.06,
                          ease: MOTION_EASE,
                        }}
                        className="mt-0.5 inline-flex shrink-0"
                      >
                        <Check
                          className="h-4 w-4 text-[#2DD4BF]"
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                      </motion.span>
                      <span>{feat}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}
          </motion.div>
        </div>

        {/* Full Description */}
        {description && (
          <RevealBlock>
            <section className="glass-instrument mt-12 rounded-[24px] border border-white/[0.08] p-5 sm:p-8">
              <h2 className="font-display text-[21px] font-bold text-[#F4F1EA]">
                {t.productDetail.descriptionTitle}
              </h2>
              <p className="mt-3 max-w-[78ch] whitespace-pre-line text-[15.5px] leading-[1.78] text-[#9AA7B0]">
                {description}
              </p>
            </section>
          </RevealBlock>
        )}

        {/* Interactive Live Demo inside Phone Frame (own products or any product with a saved demoUrl) */}
        {(isOwnProduct || Boolean(sanitizeExternalUrl(product.demoUrl))) && (
          <RevealBlock>
            <section
            aria-label={lang === 'bn' ? 'লাইভ ডেমো' : 'Live Demo'}
            className="glass-instrument mt-10 rounded-[24px] border border-white/[0.08] p-5 sm:p-8"
          >
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:gap-10">
              <div className="min-w-0">
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                  {lang === 'bn' ? 'ইন্টারঅ্যাক্টিভ লাইভ ডেমো' : 'INTERACTIVE LIVE DEMO'}
                </p>
                <h2 className="font-display mt-2 text-[22px] font-extrabold leading-tight text-[#F4F1EA] sm:text-[26px]">
                  {lang === 'bn'
                    ? `${product.name} সরাসরি ব্যবহার করে দেখুন`
                    : `Try ${product.name} directly`}
                </h2>
                <p className="mt-2.5 max-w-[54ch] text-[14.5px] leading-[1.7] text-[#9AA7B0]">
                  {lang === 'bn'
                    ? 'কেনার আগে মোবাইল ফ্রেমে বাস্তব ইন্টারফেস যাচাই করুন। ট্যাপ করার আগে কোনো ভারী ফ্রেম লোড হয় না।'
                    : 'Inspect the real interface inside a phone frame before buying. Nothing loads until you tap.'}
                </p>
                {features.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {features.slice(0, 3).map((feat, idx) => (
                      <li
                        key={`demo-feat-${idx}`}
                        className="flex items-start gap-2 text-[13.5px] text-[#F4F1EA]/90"
                      >
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]"
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex justify-center">
                <LiveDemoPhoneFrame
                  productName={product.name}
                  productSlug={product.slug}
                  tagline={tagline}
                  demoUrl={product.demoUrl}
                  posterUrl={product.demoPosterUrl}
                  fallbackImageUrl={activeImageUrl}
                  features={features.slice(0, 3)}
                  badgeText={
                    hasPrice
                      ? formatTaka(effectivePrice)
                      : lang === 'bn'
                        ? 'ডেমো'
                        : 'Demo'
                  }
                  compact
                />
              </div>
            </div>
          </section>
          </RevealBlock>
        )}

        {/* Xona AI Voice Demo Card (on XADIK AI product page) */}
        {showXonaVoice && (
          <RevealBlock className="mt-10">
            <XonaVoiceDemo variant="card" />
          </RevealBlock>
        )}

        {/* Honest ROI Calculator Card (PayVerify, XADIK AI, or SendX/SMS) */}
        {productRoiMode && (
          <RevealBlock className="mt-10">
            <RoiCalculator variant="card" mode={productRoiMode} />
          </RevealBlock>
        )}

        {/* Side-by-Side Comparison Link Card (PayVerify BD & XADIK AI) */}
        {compareInfo && (
          <RevealBlock>
            <section className="glass-instrument mt-8 rounded-[24px] border border-[#2DD4BF]/25 p-5 sm:p-6">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                    <Scale className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#2DD4BF]">
                      {lang === 'bn' ? 'পাশাপাশি তুলনা' : 'SIDE-BY-SIDE COMPARISON'}
                    </p>
                    <h2 className="font-display mt-1 text-[17px] font-extrabold text-[#F4F1EA] sm:text-[18.5px]">
                      {lang === 'bn' ? compareInfo.titleBn : compareInfo.titleEn}
                    </h2>
                    <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
                      {lang === 'bn' ? compareInfo.subtitleBn : compareInfo.subtitleEn}
                    </p>
                  </div>
                </div>
                <Link
                  to={compareInfo.to}
                  className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-[14px] border border-[#2DD4BF]/45 bg-[#2DD4BF]/12 px-5 py-2.5 text-[14px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/20 sm:w-auto"
                >
                  <span>{lang === 'bn' ? 'তুলনা দেখুন' : 'View Comparison'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </RevealBlock>
        )}

        {/* Real Approved Product Reviews (strictly hidden when 0 approved reviews exist) */}
        {productReviews.length > 0 && (
          <RevealBlock>
            <section className="glass-instrument mt-10 rounded-[24px] border border-white/[0.08] p-5 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                  {t.productReviews.eyebrow}
                </p>
                <h2 className="font-display mt-1.5 text-[20px] font-bold text-[#F4F1EA]">
                  {t.productReviews.title}
                </h2>
              </div>
              <div className="flex items-center gap-2.5 rounded-[14px] border border-[#E9A426]/25 bg-[#E9A426]/10 px-4 py-2">
                <Star className="h-5 w-5 fill-[#E9A426] text-[#E9A426]" aria-hidden="true" />
                <span className="font-display text-[18px] font-extrabold text-[#E9A426] tabular-nums">
                  {approvedReviewAvg.toFixed(1)}
                </span>
                <span className="text-[13px] text-[#9AA7B0]">
                  {t.productReviews.reviewsCountTemplate.replace(
                    '{n}',
                    String(productReviews.length)
                  )}
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {productReviews.map((rev, idx) => (
                <motion.article
                  key={rev.id}
                  initial={staticMotion ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{
                    duration: staticMotion ? 0 : 0.4,
                    delay: staticMotion ? 0 : Math.min(idx, 5) * 0.06,
                    ease: MOTION_EASE,
                  }}
                  className="flex flex-col justify-between rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/80 p-5"
                >
                  <div>
                    <div className="flex items-center gap-1" aria-label={`${rev.rating} / 5`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= rev.rating
                              ? 'fill-[#E9A426] text-[#E9A426]'
                              : 'fill-transparent text-white/[0.16]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-[14.5px] leading-[1.7] text-[#F4F1EA]/90">
                      “{rev.text}”
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                    <p className="font-display text-[13.5px] font-semibold text-[#F4F1EA]">
                      {rev.name}
                    </p>
                    {rev.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'যাচাইকৃত ক্রেতা' : 'Verified Buyer'}</span>
                      </span>
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          </section>
          </RevealBlock>
        )}

        {/* Product Changelog & Roadmap Link */}
        <RevealBlock>
          <div className="glass-instrument mt-8 flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-white/[0.08] px-5 py-4">
            <div>
              <p className="font-display text-[15px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'নতুন যা এলো' : "What's New"}
              </p>
              <p className="mt-0.5 text-[13px] text-[#9AA7B0]">
                {lang === 'bn'
                  ? `${product.name}-এর সর্বশেষ আপডেট, ফিক্স ও রোডম্যাপ দেখুন।`
                  : `View the latest updates, fixes, and roadmap for ${product.name}.`}
              </p>
            </div>
            <Link
              to={`/changelog?product=${encodeURIComponent(product.slug)}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-4 py-2 text-[13px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/15"
            >
              <span>{lang === 'bn' ? 'আপডেট দেখুন' : 'View Updates'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </RevealBlock>

        {/* Product Questions & Answers */}
        <RevealBlock>
          <ProductQaSection productSlug={product.slug} />
        </RevealBlock>

        {/* Related Products (same category, max 3; snap carousel on mobile with dots, 3-col grid desktop) */}
        {relatedProducts.length > 0 && (
          <RevealBlock>
            <section className="mt-14 border-t border-white/[0.08] pt-10">
              <WordMaskTitle
                text={t.productDetail.relatedTitle}
                as="h2"
                immediate={false}
                className="font-display text-[22px] font-bold text-[#F4F1EA] sm:text-[26px]"
              />
              <div
                ref={relatedScrollRef}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  if (el.clientWidth <= 0) return;
                  const idx = Math.round(el.scrollLeft / (el.clientWidth * 0.85));
                  setRelatedActiveIdx(Math.max(0, Math.min(relatedProducts.length - 1, idx)));
                }}
                className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-6 [&::-webkit-scrollbar]:hidden"
              >
                {relatedProducts.map((rel, idx) => (
                  <motion.div
                    key={rel.id}
                    initial={staticMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.08 }}
                    transition={{
                      duration: staticMotion ? 0 : 0.42,
                      delay: staticMotion ? 0 : idx * 0.07,
                      ease: MOTION_EASE,
                    }}
                    className="w-[85vw] max-w-[320px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                  >
                    <ProductCard product={rel} showcase />
                  </motion.div>
                ))}
              </div>
              {relatedProducts.length > 1 && (
                <div className="mt-3 flex items-center justify-center gap-1.5 sm:hidden" aria-hidden="true">
                  {relatedProducts.map((rel, idx) => (
                    <span
                      key={rel.id}
                      className={`h-1.5 rounded-full transition-all duration-200 ${
                        idx === relatedActiveIdx ? 'w-5 bg-[#2DD4BF]' : 'w-1.5 bg-white/20'
                      }`}
                    />
                  ))}
                </div>
              )}
            </section>
          </RevealBlock>
        )}

        {/* Recently Viewed (excluding current product, shown only if >= 2 active items) */}
        <RecentlyViewedStrip excludeSlug={product.slug} />
      </div>

      {/* Mobile Sticky Buy Bar — slides up smoothly after scrolling past hero, sits cleanly above safe-area bottom */}
      <AnimatePresence>
        {(hasPrice || whatsappHref) && showMobileSticky && (
          <motion.div
            initial={staticMotion ? { opacity: 1 } : { y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={staticMotion ? { opacity: 0 } : { y: '100%', opacity: 0 }}
            transition={{ duration: staticMotion ? 0 : 0.28, ease: MOTION_EASE }}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.1] bg-[#0B0F14]/96 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_36px_rgba(0,0,0,0.48)] lg:hidden"
          >
          <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-[#9AA7B0]">{product.name}</p>
              {hasPrice ? (
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-[19px] font-extrabold text-[#E9A426] tabular-nums">
                    {formatTaka(effectivePrice)}
                  </span>
                  {hasOldPrice && (
                    <span className="text-[12px] text-[#9AA7B0]/70 line-through tabular-nums">
                      {formatTaka(compareOldPrice)}
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-[12.5px] font-semibold text-[#E9A426]">
                  {t.store.priceComingSoon}
                </span>
              )}
            </div>

            {hasPrice ? (
              <Link
                to={`/checkout/${product.slug}`}
                onClick={() => {
                  void trackPublicEvent({
                    eventType: 'cta_click',
                    pagePath: `/product/${product.slug}`,
                    targetId: product.slug,
                    targetLabel: product.name,
                  });
                }}
                className="bg-gradient-accent inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[14px] font-semibold text-[#0B0F14] shadow-[0_6px_22px_rgba(45,212,191,0.28)]"
              >
                <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.productDetail.buyNowButton}</span>
              </Link>
            ) : whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void trackPublicEvent({
                    eventType: 'whatsapp_click',
                    pagePath: `/product/${product.slug}`,
                    targetId: product.slug,
                    targetLabel: product.name,
                  });
                }}
                className="bg-gradient-accent inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[13.5px] font-semibold text-[#0B0F14]"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                <span>{t.store.messageForPrice}</span>
              </a>
            ) : null}
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
