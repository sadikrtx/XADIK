import { motion } from 'framer-motion';
import { ArrowRight, Clock, Flame, PackageCheck, Star, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
import { MOTION_EASE, useIsStaticMotion } from './MotionPrimitives';
import { ProjectMedia, resolveProductVisualPalette } from './ProjectVisual';
import { sanitizeExternalUrl, WhatsAppIcon } from './SocialIcons';
import { WishlistHeartButton } from './WishlistHeartButton';

interface ProductCardProps {
  product: Product;
  /** Large asymmetric showcase tile styling used on Home store preview */
  featuredHero?: boolean;
  /** Marks cards sitting together in Row 1 so both share exact visual frame height */
  row1?: boolean;
  /** Showcase presentation with roomier typography and >=48px mobile tap targets */
  showcase?: boolean;
}

/** One-shot marigold price count-up triggered when card enters viewport */
function InViewMarigoldPrice({
  amount,
  sizeClass,
}: {
  amount: number;
  sizeClass: string;
}) {
  const staticMotion = useIsStaticMotion();
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(() => (staticMotion ? amount : Math.round(amount * 0.45)));
  const triggeredRef = useRef(false);

  useEffect(() => {
    const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
    if (staticMotion || safe <= 0) {
      setDisplay(safe);
      return;
    }

    const el = spanRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setDisplay(safe);
      return;
    }

    const runCount = () => {
      if (triggeredRef.current) return;
      triggeredRef.current = true;
      const from = Math.round(safe * 0.45);
      const diff = safe - from;
      const duration = 520;
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(Math.round(from + diff * eased));
        if (p < 1) requestAnimationFrame(tick);
        else setDisplay(safe);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          runCount();
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [amount, staticMotion]);

  return (
    <span
      ref={spanRef}
      className={`font-display font-extrabold leading-none text-[#E9A426] tabular-nums ${sizeClass}`}
    >
      {formatTaka(display)}
    </span>
  );
}

export function ProductCard({
  product,
  featuredHero = false,
  row1 = false,
  showcase = false,
}: ProductCardProps) {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { payverify } = usePayVerifySettings();
  const { campaigns, ratingsMap, now } = useGrowth();
  const staticMotion = useIsStaticMotion();

  const tagline =
    lang === 'bn'
      ? product.taglineBn || product.taglineEn
      : product.taglineEn || product.taglineBn;
  const categoryLabel = getProductCategoryLabel(product.category, lang);
  const palette = resolveProductVisualPalette(product.slug, product.name, 'teal');

  const cardFeatures = (
    lang === 'bn'
      ? product.featuresBn.length > 0
        ? product.featuresBn
        : product.featuresEn
      : product.featuresEn.length > 0
        ? product.featuresEn
        : product.featuresBn
  )
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, featuredHero ? 3 : 2);

  const hasPrice = Number.isFinite(product.price) && product.price > 0;
  const isManual = product.deliveryType === 'manual';
  const canClaimAuto = payverify.enabled && hasPrice && !isManual;
  const deliveryText = isManual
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
  const hasCustomImage = Boolean(product.imageUrl && product.imageUrl.trim());

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp);
  const whatsappHref = whatsappBase
    ? buildWhatsAppLink(
        whatsappBase,
        t.store.whatsappPricePrefillTemplate.replace('{productName}', product.name)
      )
    : null;

  const detailPath = `/product/${product.slug}`;
  const isRow1 = row1 || featuredHero;

  return (
    <article className="store-card-shell store-card-v2 group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-white/[0.08]">
      {/* Visual Panel Top: zoom 1.04 + diagonal shine sweep + rotating glow ring (when no Admin image) */}
      <Link
        to={detailPath}
        className={`store-panel-shine relative block w-full shrink-0 overflow-hidden bg-[#0A0E14] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2DD4BF] ${
          isRow1
            ? 'h-[220px] sm:h-[250px] lg:h-[276px]'
            : showcase
              ? 'h-[212px] sm:h-[232px]'
              : 'h-[208px] sm:h-[220px]'
        }`}
        aria-label={product.name}
      >
        <div className="h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
          <ProjectMedia
            name={product.name}
            slug={product.slug}
            imageUrl={product.imageUrl}
            category={categoryLabel}
            variant="card"
            showLabel={false}
          />
        </div>

        {/* Subtle rotating dashed glow ring over generated panels (paused off-screen via performanceMode.ts) */}
        {!hasCustomImage && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-45"
          >
            <div
              className="panel-glow-spin h-[240px] w-[240px] rounded-full border border-dashed"
              style={{ borderColor: palette.ring }}
            />
          </div>
        )}

        {/* Measured bottom scrim for seamless blend into glass card body */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#10161E] via-[#10161E]/38 to-transparent"
        />

        {/* Bottom-left live Flash Sale countdown badge (ONLY during an active campaign) */}
        {flashMatch && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-[10px] border border-[#E9A426]/45 bg-[#0B0F14]/94 px-2.5 py-1 text-[11px] font-bold text-[#E9A426] tabular-nums">
            <Flame className="h-3.5 w-3.5 shrink-0 text-[#E9A426]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ফ্ল্যাশ' : 'FLASH'}</span>
            <span>{formatFlashCountdown(flashMatch.endsAt, now)}</span>
          </span>
        )}

        {/* Bottom-right computed discount badge (ONLY when real discount exists) */}
        {discountPercent > 0 && (
          <span className="font-display absolute right-3 bottom-3 inline-flex items-center rounded-[10px] bg-[#E9A426] px-2.5 py-1 text-[11px] font-extrabold text-[#0B0F14] shadow-md tabular-nums">
            -{discountPercent}
            {t.store.discountOffSuffix}
          </span>
        )}
      </Link>

      {/* Top-right wishlist heart toggle (6-dot burst + marigold fill, >=44px touch target) */}
      <div className="absolute top-3 right-3 z-10">
        <WishlistHeartButton
          slug={product.slug}
          size="md"
          className="!h-11 !w-11 !rounded-full shadow-[0_6px_18px_rgba(0,0,0,0.4)]"
        />
      </div>

      {/* Body */}
      <div className={`flex flex-1 flex-col ${showcase ? 'p-5 sm:p-6' : 'p-4 sm:p-5'}`}>
        {/* Metadata kicker: Category chip · Honest delivery */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[12px] text-[#9AA7B0]">
          <span className="rounded-md border border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.08] px-2 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
            {categoryLabel}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#F4F1EA]/80">
            {canClaimAuto ? (
              <Zap className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            ) : isManual ? (
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#E9A426]" aria-hidden="true" />
            ) : (
              <PackageCheck className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            )}
            <span>{deliveryText}</span>
          </span>
        </div>

        {/* Product Name (never translated) */}
        <h3
          className={`font-display mt-2.5 font-bold leading-snug text-[#F4F1EA] ${
            featuredHero
              ? 'text-[21px] sm:text-[24px] lg:text-[26px]'
              : showcase
                ? 'text-[20px] sm:text-[22px]'
                : 'text-[17.5px] sm:text-[18.5px]'
          }`}
        >
          <Link
            to={detailPath}
            className="line-clamp-2 transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {product.name}
          </Link>
        </h3>

        {/* Tagline (2 lines max) */}
        {tagline && (
          <p
            className={`mt-2 line-clamp-2 leading-relaxed text-[#9AA7B0] ${
              featuredHero ? 'max-w-[54ch] text-[14px] sm:text-[15px]' : 'text-[13.5px] sm:text-[14px]'
            }`}
          >
            {tagline}
          </p>
        )}

        {/* Feature Chips (FULL text wrap — NEVER truncated!) */}
        {cardFeatures.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {cardFeatures.map((feat, idx) => (
              <span
                key={`${product.slug}-cf-${idx}`}
                className={`rounded-[9px] border px-2 py-1 text-[11px] font-medium leading-[1.3] break-words whitespace-normal ${palette.chipClass}`}
              >
                {feat}
              </span>
            ))}
          </div>
        )}

        {/* Rating & Sales rows — STRICTLY rendered ONLY from real approved reviews / real sales */}
        {((realRating && realRating.count > 0) || product.salesCount > 0) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#9AA7B0]">
            {realRating && realRating.count > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-[#F4F1EA]">
                <Star className="h-3.5 w-3.5 fill-[#E9A426] text-[#E9A426]" aria-hidden="true" />
                <span className="tabular-nums">{realRating.avg.toFixed(1)}</span>
                <span className="text-[#9AA7B0]">({realRating.count})</span>
              </span>
            )}
            {product.salesCount > 0 && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <span
                  aria-hidden="true"
                  className="status-dot-pulse inline-block h-1.5 w-1.5 rounded-full bg-[#2DD4BF] text-[#2DD4BF]"
                />
                <span>
                  {product.salesCount} {t.store.salesSuffix}
                </span>
              </span>
            )}
          </div>
        )}

        {/* Aligned Footer Row: Marigold Price Count-Up + Draw Old-Price Strike + Buy Shine + "বিস্তারিত" Ghost Link */}
        <div className="mt-auto space-y-3.5 border-t border-white/[0.06] pt-4">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            {hasPrice ? (
              <>
                <InViewMarigoldPrice
                  amount={effectivePrice}
                  sizeClass={
                    featuredHero
                      ? 'text-[25px] sm:text-[27px]'
                      : showcase
                        ? 'text-[23px] sm:text-[25px]'
                        : 'text-[21px] sm:text-[22px]'
                  }
                />
                {hasOldPrice && (
                  <span className="relative inline-block text-[13.5px] text-[#9AA7B0]/72 tabular-nums">
                    <span>{formatTaka(compareOldPrice)}</span>
                    <motion.span
                      aria-hidden="true"
                      initial={staticMotion ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 'some' }}
                      transition={{ duration: staticMotion ? 0 : 0.45, delay: staticMotion ? 0 : 0.16, ease: MOTION_EASE }}
                      className="absolute inset-x-0 top-1/2 h-[1.5px] origin-left bg-[#F87171]/85"
                    />
                  </span>
                )}
              </>
            ) : (
              <span className="text-[13px] font-semibold text-[#E9A426]">
                {t.store.priceComingSoon}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {hasPrice ? (
              <Link
                to={detailPath}
                className="group/buy bg-gradient-accent btn-shine inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-[14px] px-4 py-2.5 text-[14px] font-semibold whitespace-nowrap text-[#0B0F14] shadow-[0_6px_22px_rgba(45,212,191,0.24)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <span>{t.store.buyButton}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover/buy:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            ) : whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-[14px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-2.5 text-[13.5px] font-semibold whitespace-nowrap text-[#2DD4BF] transition-colors duration-200 hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.store.messageForPrice}</span>
              </a>
            ) : null}

            <Link
              to={detailPath}
              className="footer-link-slide inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[12px] border border-white/[0.12] px-3.5 text-[13px] font-semibold whitespace-nowrap text-[#F4F1EA]/85 transition-colors duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] lg:min-h-0 lg:rounded-none lg:border-0 lg:px-0 lg:py-1.5 lg:text-[#9AA7B0]"
            >
              {lang === 'bn' ? 'বিস্তারিত' : 'Details'}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
