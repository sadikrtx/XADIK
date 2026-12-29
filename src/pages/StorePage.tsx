import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpDown,
  ChevronDown,
  Layers,
  PackageSearch,
  ReceiptText,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HowToBuyStrip } from '../components/HowToBuyStrip';
import { GhostParallaxWord, MOTION_EASE, useIsStaticMotion } from '../components/MotionPrimitives';
import { PageSceneHero, SceneBackdrop } from '../components/PageSceneShell';
import { PaymentProofWall } from '../components/PaymentProofWall';
import { ProductCard } from '../components/ProductCard';
import { RecentlyViewedStrip } from '../components/RecentlyViewedStrip';
import { useGrowth } from '../context/GrowthContext';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import { getActiveBundles } from '../types/growthCampaigns';
import { formatTaka } from '../utils/format';

type CategoryFilter = 'all' | 'own' | 'subscription';
type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'newest';

function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="glass-instrument flex flex-col overflow-hidden rounded-[22px] border border-white/[0.08]"
    >
      <div className="skeleton-shimmer aspect-[4/3] w-full bg-white/[0.04]" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="skeleton-shimmer h-3 w-28 rounded bg-white/[0.06]" />
        <div className="skeleton-shimmer h-5 w-3/4 rounded bg-white/[0.08]" />
        <div className="skeleton-shimmer h-3.5 w-full rounded bg-white/[0.05]" />
        <div className="mt-auto border-t border-white/[0.06] pt-4">
          <div className="skeleton-shimmer mb-3.5 h-6 w-28 rounded bg-white/[0.07]" />
          <div className="skeleton-shimmer h-12 w-full rounded-[14px] bg-white/[0.07]" />
        </div>
      </div>
    </div>
  );
}

export function StorePage() {
  const { lang, t } = useLanguage();
  const { products, loading } = useProducts();
  const { settings } = useSettings();
  const { campaigns, now } = useGrowth();
  const prefersReducedMotion = useReducedMotion();
  const staticMotion = useIsStaticMotion();

  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [sortFocused, setSortFocused] = useState(false);

  const siteName = settings.siteName?.trim() || 'XADIK';

  const activeBundles = useMemo(
    () => getActiveBundles(campaigns, products, now),
    [campaigns, products, now]
  );

  useSeo({
    title: `${t.store.pageTitle} — ${siteName}`,
    description: t.store.pageSubtitle,
  });

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = products.filter((p) => {
      if (category === 'own' && p.category !== 'own') return false;
      if (category === 'subscription' && p.category !== 'subscription') return false;

      if (q) {
        const haystack = `${p.name} ${p.taglineBn} ${p.taglineEn}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...matched];
    sorted.sort((a, b) => {
      if (sortBy === 'price-asc') {
        const aPriced = a.price > 0;
        const bPriced = b.price > 0;
        if (aPriced && !bPriced) return -1;
        if (!aPriced && bPriced) return 1;
        if (aPriced && bPriced && a.price !== b.price) return a.price - b.price;
        return a.sortOrder - b.sortOrder;
      }
      if (sortBy === 'price-desc') {
        const aPriced = a.price > 0;
        const bPriced = b.price > 0;
        if (aPriced && !bPriced) return -1;
        if (!aPriced && bPriced) return 1;
        if (aPriced && bPriced && a.price !== b.price) return b.price - a.price;
        return a.sortOrder - b.sortOrder;
      }
      if (sortBy === 'newest') {
        return b.sortOrder - a.sortOrder || a.name.localeCompare(b.name);
      }
      // popular (default): higher salesCount first, then featured, then sortOrder
      if (b.salesCount !== a.salesCount) return b.salesCount - a.salesCount;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

    return sorted;
  }, [products, searchQuery, category, sortBy]);

  const hasActiveFilters = searchQuery.trim().length > 0 || category !== 'all' || sortBy !== 'popular';

  const resetFilters = () => {
    setSearchQuery('');
    setCategory('all');
    setSortBy('popular');
  };

  const categoryChips: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: t.store.categoryAll },
    { id: 'own', label: t.store.categoryOwn },
    { id: 'subscription', label: t.store.categorySubscription },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[88px] pb-20 sm:pt-[104px] md:pb-28">
      <SceneBackdrop tone="marigold" grid />
      <GhostParallaxWord word={lang === 'bn' ? 'স্টোর' : 'STORE'} />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        {/* Page Header */}
        <PageSceneHero
          eyebrow={t.store.eyebrow}
          title={t.store.pageTitle}
          subtitle={t.store.pageSubtitle}
          tone="marigold"
          action={
            <Link
              to="/my-purchases"
              className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-full border border-white/[0.15] bg-[#12181F]/92 px-5 py-2.5 text-[14px] font-semibold whitespace-nowrap text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
            >
              <ReceiptText className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>{t.store.myPurchasesLink}</span>
            </Link>
          }
        />

        {/* How-to-Buy Strip directly under Store page header */}
        <HowToBuyStrip
          hasPricedProducts={products.some((p) => p.price > 0)}
          className="mb-8"
        />

        {/* Real Payment Proof Strip (automatically hidden when 0 paid orders or disabled) */}
        <PaymentProofWall variant="store" />

        {/* Sticky Glass Filter Toolbar */}
        <div className="glass-instrument sticky top-[64px] z-30 -mx-4 border-y border-white/[0.1] bg-[#0B0F14]/96 px-4 py-3.5 shadow-[0_16px_42px_rgba(0,0,0,0.42)] sm:mx-0 sm:rounded-[22px] sm:border sm:px-4 min-[900px]:top-[78px]">
          <div className="flex flex-col gap-3">
            {/* Top row: Search + Sort */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.store.searchPlaceholder}
                  aria-label={t.store.searchPlaceholder}
                  className="min-h-[44px] w-full rounded-[12px] border border-white/[0.08] bg-[#12181F] py-2.5 pr-10 pl-10 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/70 transition-colors duration-200 focus:border-[#2DD4BF] focus:outline-none sm:text-[14.5px]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#9AA7B0] hover:bg-white/[0.06] hover:text-[#F4F1EA]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 sm:shrink-0">
                <div className="relative flex-1 sm:flex-initial">
                  <ArrowUpDown
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
                    aria-hidden="true"
                  />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    onFocus={() => setSortFocused(true)}
                    onBlur={() => setSortFocused(false)}
                    aria-label={t.store.sortLabel}
                    className="min-h-[44px] w-full cursor-pointer appearance-none rounded-[12px] border border-white/[0.08] bg-[#12181F] py-2.5 pr-9 pl-9 text-[14px] font-medium text-[#F4F1EA] transition-[border-color,box-shadow] duration-200 focus:border-[#2DD4BF] focus:shadow-[0_0_0_3px_rgba(45,212,191,0.16)] focus:outline-none sm:w-auto sm:min-w-[192px]"
                  >
                    <option value="popular" className="bg-[#12181F]">
                      {t.store.sortPopular}
                    </option>
                    <option value="price-asc" className="bg-[#12181F]">
                      {t.store.sortPriceAsc}
                    </option>
                    <option value="price-desc" className="bg-[#12181F]">
                      {t.store.sortPriceDesc}
                    </option>
                    <option value="newest" className="bg-[#12181F]">
                      {t.store.sortNewest}
                    </option>
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#9AA7B0] transition-transform duration-200 ${
                      sortFocused ? 'rotate-180 text-[#2DD4BF]' : ''
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Bottom row: Segmented Category Controls (horizontal scroll + fade hint on mobile) + Result count */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div
                className="no-scrollbar scroll-fade-right-mask flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-[12px] border border-white/[0.07] bg-[#0B0F14]/75 p-1 pr-6 sm:flex-wrap sm:overflow-visible sm:pr-1"
                role="tablist"
                aria-label="Categories"
              >
                {categoryChips.map((chip) => {
                  const active = category === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategory(chip.id)}
                      className={`relative min-h-[42px] shrink-0 cursor-pointer whitespace-nowrap rounded-[9px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:min-h-[40px] ${
                        active
                          ? 'text-[#2DD4BF]'
                          : 'text-[#9AA7B0] hover:bg-white/[0.04] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="store-filter-pill"
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 420, damping: 34 }
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-[9px] bg-[#2DD4BF]/18 shadow-[inset_0_0_0_1px_rgba(45,212,191,0.35)]"
                        />
                      )}
                      <span className="relative z-10">{chip.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center text-[13px] text-[#9AA7B0]">
                <span className="font-mono text-[12px] tabular-nums">
                  {t.store.resultsCountTemplate.replace('{count}', String(filteredProducts.length))}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Active Bundle Offers (strictly hidden when none active) */}
        {activeBundles.length > 0 && (
          <section className="mt-8" aria-label={lang === 'bn' ? 'বান্ডেল অফার' : 'Bundle Offers'}>
            <div className="mb-3.5 flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#E9A426]" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-extrabold text-[#F4F1EA] sm:text-[20px]">
                {lang === 'bn' ? 'বান্ডেল অফার' : 'Bundle Offers'}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {activeBundles.map((bundle) => {
                const title =
                  lang === 'bn'
                    ? bundle.campaign.titleBn || bundle.campaign.titleEn
                    : bundle.campaign.titleEn || bundle.campaign.titleBn;
                return (
                  <article
                    key={bundle.campaign.id}
                    className="glass-instrument flex flex-col justify-between rounded-[22px] border border-[#E9A426]/25 p-5 sm:p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-[17px] font-bold text-[#F4F1EA]">
                          {title || bundle.products.map((p) => p.name).join(' + ')}
                        </h3>
                        {bundle.savingsPercent > 0 && (
                          <span className="rounded-[10px] bg-[#E9A426] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B0F14] tabular-nums">
                            -{bundle.savingsPercent}% {lang === 'bn' ? 'সাশ্রয়' : 'OFF'}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-[13px] text-[#9AA7B0]">
                        {bundle.products.map((p) => p.name).join(' · ')}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="font-display text-[22px] font-extrabold text-[#E9A426]">
                          {formatTaka(bundle.bundlePrice)}
                        </span>
                        {bundle.originalTotal > bundle.bundlePrice && (
                          <span className="text-[13.5px] text-[#9AA7B0] line-through">
                            {formatTaka(bundle.originalTotal)}
                          </span>
                        )}
                        {bundle.savings > 0 && (
                          <span className="text-[12px] font-semibold text-[#2DD4BF]">
                            ({lang === 'bn' ? `সাশ্রয় ${formatTaka(bundle.savings)}` : `Save ${formatTaka(bundle.savings)}`})
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/checkout/${bundle.products[0].slug}?bundle=${encodeURIComponent(bundle.campaign.id)}`}
                        className="bg-gradient-accent inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] px-5 py-2 text-[13.5px] font-bold text-[#0B0F14]"
                      >
                        <span>{lang === 'bn' ? 'বান্ডেল নিন' : 'Get Bundle'}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Product Grid / Skeleton / Empty State */}
        <section className="mt-8 sm:mt-9" aria-live="polite">
          {loading && products.length === 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <motion.div
              initial={staticMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: staticMotion ? 0 : 0.35, ease: MOTION_EASE }}
              className="glass-instrument mx-auto flex max-w-[460px] flex-col items-center rounded-[22px] border border-white/[0.08] px-6 py-12 text-center"
            >
              <div className="notfound-float-glow flex h-14 w-14 items-center justify-center rounded-2xl border border-[#2DD4BF]/25 bg-[#0B0F14] text-[#2DD4BF]">
                <PackageSearch className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-display mt-4 text-[19px] font-bold text-[#F4F1EA]">
                {t.store.emptyTitle}
              </h2>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#9AA7B0]">
                {t.store.emptySubtitle}
              </p>
              {hasActiveFilters && (
                <motion.button
                  type="button"
                  onClick={resetFilters}
                  whileTap={staticMotion ? undefined : { scale: 0.96 }}
                  initial={staticMotion ? false : { scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: staticMotion ? 0 : 0.28, ease: MOTION_EASE }}
                  className="mt-5 inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-5 py-2 text-[14px] font-semibold text-[#2DD4BF] transition-colors duration-200 hover:bg-[#2DD4BF]/20"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{t.store.resetFilters}</span>
                </motion.button>
              )}
            </motion.div>
          ) : (
            <motion.div
              layout={!staticMotion}
              className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6"
            >
              <AnimatePresence mode="popLayout">
                {filteredProducts.map((product, idx) => (
                  <motion.div
                    key={product.id}
                    layout={!staticMotion}
                    initial={staticMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      transition: {
                        duration: staticMotion ? 0 : 0.42,
                        delay: staticMotion ? 0 : Math.min(idx, 6) * 0.045,
                        ease: MOTION_EASE,
                      },
                    }}
                    exit={
                      staticMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            scale: 0.96,
                            transition: { duration: 0.22, ease: MOTION_EASE },
                          }
                    }
                    transition={{
                      layout: { duration: staticMotion ? 0 : 0.38, ease: MOTION_EASE },
                    }}
                    className="h-full"
                  >
                    <ProductCard product={product} showcase />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>

        <RecentlyViewedStrip />
      </div>
    </div>
  );
}
