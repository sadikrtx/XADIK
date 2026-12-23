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
  ShieldCheck,
  ShoppingBag,
  Star,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LiveDemoPhoneFrame } from '../components/LiveDemoPhoneFrame';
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

export function ProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const { products } = useProducts();
  const { settings } = useSettings();
  const { payverify } = usePayVerifySettings();
  const { recordRecentlyViewed } = useWishlist();
  const { openDemoModal } = useDemoBooking();
  const { campaigns, ratingsMap, now } = useGrowth();

  const liveMatch = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug) ?? null,
    [products, slug]
  );

  const [freshProduct, setFreshProduct] = useState<Product | null>(null);
  const [freshDone, setFreshDone] = useState(false);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [productReviews, setProductReviews] = useState<Review[]>([]);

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

  const slugFallbackTitle = useMemo(() => {
    const raw = slug.trim();
    if (!raw) return '';
    return raw.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
  }, [slug]);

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
    <article className="relative min-h-screen bg-[#0B0F14] pt-[84px] pb-0 sm:pt-[96px]">
      <StructuredData id="product-detail" data={productJsonLd} />
      <div className="mx-auto w-full max-w-[1160px] px-4 pb-16 sm:px-5 md:pb-24">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[13.5px] text-[#9AA7B0]">
          <Link
            to="/store"
            className="transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {t.productDetail.breadcrumbStore}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9AA7B0]/60" aria-hidden="true" />
          <span className="truncate font-medium text-[#F4F1EA]">{product.name}</span>
        </nav>

        {/* Main 2-column Product Section */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,50fr)_minmax(0,50fr)] lg:items-start lg:gap-12">
          {/* Left: Gallery */}
          <div className="min-w-0">
            <div className="overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F]">
              <div className="aspect-[4/3] w-full bg-[#0D1218]">
                <ProjectMedia
                  name={product.name}
                  imageUrl={activeImageUrl}
                  priority
                />
              </div>
            </div>

            {/* Interactive thumbnails ONLY if multiple images exist */}
            {gallery.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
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
          </div>

          {/* Right: Info, Price, Delivery, Features, CTA */}
          <div className="min-w-0">
            {/* Category + Delivery Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#12181F] px-3 py-1 text-[12px] font-semibold text-[#2DD4BF]">
                {categoryLabel}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold ${
                  canClaimAuto
                    ? 'border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]'
                    : 'border-white/[0.1] bg-white/[0.04] text-[#F4F1EA]/90'
                }`}
              >
                {canClaimAuto ? (
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isManual ? (
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <PackageCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                )}
                <span>{deliveryBadge}</span>
              </span>
            </div>

            {/* Name + Wishlist Toggle */}
            <div className="mt-3.5 flex items-start justify-between gap-3">
              <h1 className="font-display text-[clamp(1.7rem,4vw,2.45rem)] font-extrabold leading-[1.15] text-[#F4F1EA] [text-wrap:balance]">
                {product.name}
              </h1>
              <WishlistHeartButton slug={product.slug} size="md" />
            </div>

            {/* Rating & Sales (real approved reviews / sales only) */}
            {(effectiveRatingCount > 0 || product.salesCount > 0) && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px] text-[#9AA7B0]">
                {effectiveRatingCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4F1EA]">
                    <Star className="h-4 w-4 fill-[#E9A426] text-[#E9A426]" aria-hidden="true" />
                    <span className="tabular-nums">{effectiveRatingAvg.toFixed(1)}</span>
                    <span className="font-normal text-[#9AA7B0]">({effectiveRatingCount})</span>
                  </span>
                )}
                {product.salesCount > 0 && (
                  <span className="tabular-nums">
                    {product.salesCount} {t.store.salesSuffix}
                  </span>
                )}
              </div>
            )}

            {/* Tagline */}
            {tagline && (
              <p className="mt-3 text-[15.5px] leading-[1.65] text-[#9AA7B0] sm:text-[16.5px]">
                {tagline}
              </p>
            )}

            {/* Price Block */}
            <div className="mt-5 rounded-[16px] border border-white/[0.06] bg-[#12181F] p-4 sm:p-5">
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
                    {formatTaka(effectivePrice)}
                  </span>
                  {hasOldPrice && (
                    <span className="text-[17px] text-[#9AA7B0]/75 line-through tabular-nums">
                      {formatTaka(compareOldPrice)}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="font-display inline-flex items-center rounded-full bg-[#E9A426] px-2.5 py-1 text-[12px] font-extrabold text-[#0B0F14]">
                      -{discountPercent}
                      {t.store.discountOffSuffix}
                    </span>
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
                    className="bg-gradient-accent inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[16px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.32)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <ShoppingBag className="h-5 w-5 shrink-0" aria-hidden="true" />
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
                    className="bg-gradient-accent inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <WhatsAppIcon className="h-5 w-5 shrink-0" />
                    <span>{t.store.messageForPrice}</span>
                  </a>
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
                    className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#2DD4BF]/40 bg-[#0B0F14]/80 px-5 py-2.5 text-[14.5px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <CalendarCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span>{t.demoBooking.productCtaButton}</span>
                  </button>
                )}
              </div>

              {/* Trust Row */}
              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/[0.06] pt-4 text-[12.5px] text-[#9AA7B0] sm:grid-cols-3">
                <div className="flex items-center gap-2">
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
                </div>
                <div className="flex items-center gap-2">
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
                </div>
                <div className="flex items-center gap-2">
                  <Headphones className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{t.productDetail.trustWhatsappSupport}</span>
                </div>
              </div>
            </div>

            {/* Optional Subscription / Manual Specs Block (only when at least 1 field has owner-entered text) */}
            {specRows.length > 0 && (
              <div className="mt-4 rounded-[16px] border border-white/[0.06] bg-[#12181F] p-4 sm:p-5">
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
                    <li
                      key={`${feat}-${idx}`}
                      className="flex items-start gap-2.5 text-[14.5px] leading-snug text-[#F4F1EA]/90"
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
              </div>
            )}
          </div>
        </div>

        {/* Full Description */}
        {description && (
          <section className="mt-12 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-8">
            <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
              {t.productDetail.descriptionTitle}
            </h2>
            <p className="mt-3 max-w-[78ch] whitespace-pre-line text-[15.5px] leading-[1.78] text-[#9AA7B0]">
              {description}
            </p>
          </section>
        )}

        {/* Interactive Live Demo inside Phone Frame (own products or any product with a saved demoUrl) */}
        {(isOwnProduct || Boolean(sanitizeExternalUrl(product.demoUrl))) && (
          <section
            aria-label={lang === 'bn' ? 'লাইভ ডেমো' : 'Live Demo'}
            className="mt-10 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-8"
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
                  tagline={tagline}
                  demoUrl={product.demoUrl}
                  posterUrl={product.demoPosterUrl}
                  fallbackImageUrl={activeImageUrl}
                  compact
                />
              </div>
            </div>
          </section>
        )}

        {/* Xona AI Voice Demo Card (on XADIK AI product page) */}
        {showXonaVoice && (
          <div className="mt-10">
            <XonaVoiceDemo variant="card" />
          </div>
        )}

        {/* Honest ROI Calculator Card (PayVerify, XADIK AI, or SendX/SMS) */}
        {productRoiMode && (
          <div className="mt-10">
            <RoiCalculator variant="card" mode={productRoiMode} />
          </div>
        )}

        {/* Side-by-Side Comparison Link Card (PayVerify BD & XADIK AI) */}
        {compareInfo && (
          <section className="mt-8 rounded-[20px] border border-[#2DD4BF]/25 bg-[#12181F] p-5 sm:p-6">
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
        )}

        {/* Real Approved Product Reviews (strictly hidden when 0 approved reviews exist) */}
        {productReviews.length > 0 && (
          <section className="mt-10 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-8">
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
              {productReviews.map((rev) => (
                <article
                  key={rev.id}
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
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Product Changelog & Roadmap Link */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-white/[0.06] bg-[#12181F] px-5 py-4">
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

        {/* Product Questions & Answers */}
        <ProductQaSection productSlug={product.slug} />

        {/* Related Products (same category, max 3) */}
        {relatedProducts.length > 0 && (
          <section className="mt-14 border-t border-white/[0.06] pt-10">
            <h2 className="font-display text-[22px] font-bold text-[#F4F1EA]">
              {t.productDetail.relatedTitle}
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed (excluding current product, shown only if >= 2 active items) */}
        <RecentlyViewedStrip excludeSlug={product.slug} />
      </div>

      {/* Mobile Sticky Buy Bar — positioned sticky inside <article>, so it naturally unsticks before Footer and NEVER covers Footer */}
      {(hasPrice || whatsappHref) && (
        <div className="sticky bottom-0 z-30 border-t border-white/[0.08] bg-[#0B0F14]/95 px-4 py-3 backdrop-blur-md lg:hidden">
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
        </div>
      )}
    </article>
  );
}
