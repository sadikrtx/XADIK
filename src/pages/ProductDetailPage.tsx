import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  Headphones,
  ShieldCheck,
  ShoppingBag,
  Star,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { ProductQaSection } from '../components/ProductQaSection';
import { ProjectMedia } from '../components/ProjectVisual';
import { RecentlyViewedStrip } from '../components/RecentlyViewedStrip';
import { sanitizeExternalUrl, WhatsAppIcon } from '../components/SocialIcons';
import { buildProductJsonLd, StructuredData } from '../components/StructuredData';
import { WishlistHeartButton } from '../components/WishlistHeartButton';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { useSettings } from '../context/SettingsContext';
import { useWishlist } from '../context/WishlistContext';
import { getCanonicalUrl, useSeo } from '../hooks/useSeo';
import { getProductBySlugFresh, getSeedProductBySlug } from '../services/productsService';
import { getProductCategoryLabel, type Product } from '../types/product';
import { buildWhatsAppLink, computeDiscountPercent, formatTaka } from '../utils/format';

export function ProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const { products } = useProducts();
  const { settings } = useSettings();
  const { recordRecentlyViewed } = useWishlist();

  const liveMatch = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug) ?? null,
    [products, slug]
  );

  const [freshProduct, setFreshProduct] = useState<Product | null>(null);
  const [freshDone, setFreshDone] = useState(false);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);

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
    }
  }, [product?.slug, product?.active, recordRecentlyViewed]);

  useSeo({
    title: product ? `${product.name} — ${siteName}` : `${t.productDetail.notFoundTitle} — ${siteName}`,
    description: tagline || description || undefined,
    image: product?.imageUrl || undefined,
    ogType: product ? 'product' : 'website',
  });

  const productJsonLd = useMemo(() => {
    if (!product) return null;
    return buildProductJsonLd(product, {
      url: getCanonicalUrl(),
      siteName,
      description: tagline || description,
    });
  }, [product, siteName, tagline, description]);

  const gallery = useMemo(() => {
    if (!product) return [] as string[];
    const list = product.images.filter((url) => Boolean(sanitizeExternalUrl(url)));
    if (list.length > 0) return list;
    const single = sanitizeExternalUrl(product.imageUrl);
    return single ? [single] : [];
  }, [product]);

  const activeImageUrl = gallery[selectedImageIdx] ?? gallery[0] ?? '';

  const relatedProducts = useMemo(() => {
    if (!product) return [] as Product[];
    return products
      .filter((p) => p.active && p.slug !== product.slug && p.category === product.category)
      .slice(0, 3);
  }, [products, product]);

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
  const deliveryBadge = t.store.deliveryBadges[product.deliveryType];
  const deliveryNote = t.productDetail.deliveryNotes[product.deliveryType];
  const isInstant = product.deliveryType !== 'manual';

  const hasPrice = Number.isFinite(product.price) && product.price > 0;
  const hasOldPrice = hasPrice && Number.isFinite(product.oldPrice) && product.oldPrice > product.price;
  const discountPercent = hasOldPrice ? computeDiscountPercent(product.price, product.oldPrice) : 0;

  const whatsappHref = whatsappBase
    ? buildWhatsAppLink(
        whatsappBase,
        t.store.whatsappPricePrefillTemplate.replace('{productName}', product.name)
      )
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
                  isInstant
                    ? 'border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]'
                    : 'border-white/[0.1] bg-white/[0.04] text-[#F4F1EA]/90'
                }`}
              >
                {isInstant ? (
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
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

            {/* Rating & Sales (show-only-if rules) */}
            {(product.ratingCount > 0 || product.salesCount > 0) && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px] text-[#9AA7B0]">
                {product.ratingCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4F1EA]">
                    <Star className="h-4 w-4 fill-[#E9A426] text-[#E9A426]" aria-hidden="true" />
                    <span className="tabular-nums">{product.ratingAvg.toFixed(1)}</span>
                    <span className="font-normal text-[#9AA7B0]">({product.ratingCount})</span>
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
              {hasPrice ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-display text-[30px] font-extrabold leading-none text-[#E9A426] tabular-nums sm:text-[34px]">
                    {formatTaka(product.price)}
                  </span>
                  {hasOldPrice && (
                    <span className="text-[17px] text-[#9AA7B0]/75 line-through tabular-nums">
                      {formatTaka(product.oldPrice)}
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

              {/* Primary CTA */}
              <div className="mt-4">
                {hasPrice ? (
                  <Link
                    to={`/checkout/${product.slug}`}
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
                    className="bg-gradient-accent inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full px-6 py-3.5 text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <WhatsAppIcon className="h-5 w-5 shrink-0" />
                    <span>{t.store.messageForPrice}</span>
                  </a>
                ) : null}
              </div>

              {/* Trust Row */}
              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/[0.06] pt-4 text-[12.5px] text-[#9AA7B0] sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{t.productDetail.trustPayVerify}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{t.productDetail.trustAutoDelivery}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Headphones className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{t.productDetail.trustWhatsappSupport}</span>
                </div>
              </div>
            </div>

            {/* Delivery Info Box */}
            <div className="mt-4 flex items-start gap-3 rounded-[16px] border border-[#2DD4BF]/20 bg-[#2DD4BF]/[0.05] p-4">
              {isInstant ? (
                <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
              ) : (
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="font-display text-[13.5px] font-bold text-[#F4F1EA]">
                  {t.productDetail.deliveryBoxTitle}
                </p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#9AA7B0]">{deliveryNote}</p>
              </div>
            </div>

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
                    {formatTaka(product.price)}
                  </span>
                  {hasOldPrice && (
                    <span className="text-[12px] text-[#9AA7B0]/70 line-through tabular-nums">
                      {formatTaka(product.oldPrice)}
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
