import { ArrowUpRight, Clock, Flame, PackageCheck, Star, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useGrowth } from '../context/GrowthContext';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { useSettings } from '../context/SettingsContext';
import {
  formatFlashCountdown,
  getActiveFlashSaleForProduct,
  getRatingForProduct,
} from '../types/growthCampaigns';
import { getProductCategoryLabel, type Product } from '../types/product';
import { buildWhatsAppLink, computeDiscountPercent, formatTaka } from '../utils/format';
import { ProjectMedia } from './ProjectVisual';
import { sanitizeExternalUrl, WhatsAppIcon } from './SocialIcons';
import { WishlistHeartButton } from './WishlistHeartButton';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { payverify } = usePayVerifySettings();
  const { campaigns, ratingsMap, now } = useGrowth();

  const tagline = lang === 'bn' ? product.taglineBn || product.taglineEn : product.taglineEn || product.taglineBn;
  const categoryLabel = getProductCategoryLabel(product.category, lang);

  const hasPrice = Number.isFinite(product.price) && product.price > 0;
  const isManual = product.deliveryType === 'manual';
  const canClaimAuto = payverify.enabled && hasPrice && !isManual;
  const deliveryBadge = isManual
    ? t.store.deliveryBadges.manual
    : canClaimAuto
      ? t.store.deliveryBadges[product.deliveryType]
      : t.store.digitalAccessBadge;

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
  const realRating = getRatingForProduct(product, ratingsMap);

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp);
  const whatsappHref = whatsappBase
    ? buildWhatsAppLink(
        whatsappBase,
        t.store.whatsappPricePrefillTemplate.replace('{productName}', product.name)
      )
    : null;

  const detailPath = `/product/${product.slug}`;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] transition-all duration-250 hover:-translate-y-1 hover:border-[#2DD4BF]/45 hover:shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
      {/* 4:3 Image / Gradient Monogram Area */}
      <Link
        to={detailPath}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#0D1218] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2DD4BF]"
        aria-label={product.name}
      >
        <ProjectMedia
          name={product.name}
          imageUrl={product.imageUrl}
          zoomOnHover
        />

        {/* Subtle bottom scrim for badge contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#12181F]/80 via-[#12181F]/20 to-transparent"
        />

        {/* Top-left delivery badge */}
        <span
          className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-[10px] border px-2 py-1 text-[10.5px] font-semibold backdrop-blur-md sm:top-3 sm:left-3 sm:px-2.5 sm:text-[11.5px] ${
            canClaimAuto
              ? 'border-[#2DD4BF]/30 bg-[#0B0F14]/80 text-[#2DD4BF]'
              : 'border-white/[0.12] bg-[#0B0F14]/80 text-[#F4F1EA]/90'
          }`}
        >
          {canClaimAuto ? (
            <Zap className="h-3 w-3 shrink-0" aria-hidden="true" />
          ) : isManual ? (
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          ) : (
            <PackageCheck className="h-3 w-3 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
          )}
          <span className="truncate">{deliveryBadge}</span>
        </span>

        {/* Bottom-left live Flash Sale countdown badge */}
        {flashMatch && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-[10px] border border-[#E9A426]/45 bg-[#0B0F14]/90 px-2 py-1 text-[10.5px] font-bold text-[#E9A426] backdrop-blur-md tabular-nums sm:bottom-3 sm:left-3 sm:px-2.5 sm:text-[11.5px]">
            <Flame className="h-3 w-3 shrink-0 text-[#E9A426]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ফ্ল্যাশ' : 'FLASH'}</span>
            <span>{formatFlashCountdown(flashMatch.endsAt, now)}</span>
          </span>
        )}

        {/* Bottom-right computed discount badge (ONLY when discounted) */}
        {discountPercent > 0 && (
          <span className="font-display absolute right-2.5 bottom-2.5 inline-flex items-center rounded-[10px] bg-[#E9A426] px-2 py-1 text-[10.5px] font-extrabold text-[#0B0F14] shadow-md sm:right-3 sm:bottom-3 sm:px-2.5 sm:text-[11.5px]">
            -{discountPercent}
            {t.store.discountOffSuffix}
          </span>
        )}
      </Link>

      {/* Top-right wishlist heart toggle (outside Link so tap never navigates) */}
      <div className="absolute top-2.5 right-2.5 z-10 sm:top-3 sm:right-3">
        <WishlistHeartButton slug={product.slug} size="sm" />
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-5">
        {/* Category Label */}
        <span className="text-[11px] font-semibold tracking-[0.04em] text-[#2DD4BF] sm:text-[12px]">
          {categoryLabel}
        </span>

        {/* Product Name (never translated) */}
        <h3 className="font-display mt-1 text-[15px] font-bold leading-snug text-[#F4F1EA] sm:mt-1.5 sm:text-[18px]">
          <Link
            to={detailPath}
            className="line-clamp-2 transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {product.name}
          </Link>
        </h3>

        {/* Tagline (2 lines max) */}
        {tagline && (
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-[#9AA7B0] sm:mt-2 sm:text-[14px]">
            {tagline}
          </p>
        )}

        {/* Rating & Sales rows — STRICTLY rendered ONLY from real approved reviews / real sales */}
        {((realRating && realRating.count > 0) || product.salesCount > 0) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#9AA7B0]">
            {realRating && realRating.count > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-[#F4F1EA]">
                <Star className="h-3.5 w-3.5 fill-[#E9A426] text-[#E9A426]" aria-hidden="true" />
                <span className="tabular-nums">{realRating.avg.toFixed(1)}</span>
                <span className="text-[#9AA7B0]">({realRating.count})</span>
              </span>
            )}
            {product.salesCount > 0 && (
              <span className="tabular-nums">
                {product.salesCount} {t.store.salesSuffix}
              </span>
            )}
          </div>
        )}

        {/* Price Row + Full-Width Action CTA */}
        <div className="mt-auto pt-3.5 sm:pt-4">
          <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            {hasPrice ? (
              <>
                <span className="font-display text-[18px] font-extrabold text-[#E9A426] tabular-nums sm:text-[21px]">
                  {formatTaka(effectivePrice)}
                </span>
                {hasOldPrice && (
                  <span className="text-[12.5px] text-[#9AA7B0]/75 line-through tabular-nums sm:text-[14px]">
                    {formatTaka(compareOldPrice)}
                  </span>
                )}
              </>
            ) : (
              <span className="inline-flex items-center rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2.5 py-1 text-[11px] font-semibold text-[#E9A426] sm:px-3 sm:text-[12px]">
                {t.store.priceComingSoon}
              </span>
            )}
          </div>

          {hasPrice ? (
            <Link
              to={detailPath}
              className="bg-gradient-accent inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[14px] px-3 py-2 text-[13px] font-semibold text-[#0B0F14] shadow-[0_6px_22px_rgba(45,212,191,0.22)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(45,212,191,0.34)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:min-h-[44px] sm:px-4 sm:text-[14px]"
            >
              <span>{t.store.buyButton}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          ) : whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[14px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-2.5 py-2 text-center text-[12px] font-semibold text-[#2DD4BF] transition-colors duration-200 hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:min-h-[44px] sm:gap-2 sm:px-3.5 sm:text-[13.5px]"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.store.messageForPrice}</span>
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
