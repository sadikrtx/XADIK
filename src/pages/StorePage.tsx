import { ArrowRight, ArrowUpDown, Layers, PackageSearch, ReceiptText, RotateCcw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HowToBuyStrip } from '../components/HowToBuyStrip';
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
      className="flex flex-col overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F]"
    >
      <div className="aspect-[4/3] w-full animate-pulse bg-white/[0.04]" />
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="h-3 w-20 animate-pulse rounded bg-white/[0.06]" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-white/[0.08]" />
        <div className="h-3.5 w-full animate-pulse rounded bg-white/[0.05]" />
        <div className="mt-auto pt-3">
          <div className="mb-3 h-6 w-28 animate-pulse rounded-full bg-white/[0.06]" />
          <div className="h-10 w-full animate-pulse rounded-[14px] bg-white/[0.07]" />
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

  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('popular');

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
    <div className="min-h-screen bg-[#0B0F14] pt-[84px] pb-20 sm:pt-[96px] md:pb-28">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        {/* Page Header */}
        <header className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between sm:pb-8">
          <div className="max-w-[660px]">
            <span className="inline-flex items-center rounded-full border border-white/[0.06] bg-[#12181F] px-[14px] py-[6px] text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
              {t.store.eyebrow}
            </span>
            <h1 className="font-display mt-3.5 text-[clamp(1.95rem,4.6vw,3rem)] font-extrabold leading-[1.12] text-[#F4F1EA] [text-wrap:balance]">
              {t.store.pageTitle}
            </h1>
            <p className="mt-2.5 text-[15px] leading-[1.65] text-[#9AA7B0] sm:text-[16.5px]">
              {t.store.pageSubtitle}
            </p>
          </div>

          <Link
            to="/my-purchases"
            className="inline-flex min-h-[44px] w-fit shrink-0 items-center gap-2 rounded-[14px] border border-white/[0.12] bg-[#12181F] px-4 py-2.5 text-[14px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <ReceiptText className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <span>{t.store.myPurchasesLink}</span>
          </Link>
        </header>

        {/* How-to-Buy Strip directly under Store page header */}
        <HowToBuyStrip
          hasPricedProducts={products.some((p) => p.price > 0)}
          className="mb-7"
        />

        {/* Real Payment Proof Strip (automatically hidden when 0 paid orders or disabled) */}
        <PaymentProofWall variant="store" />

        {/* Sticky Toolbar */}
        <div className="sticky top-[64px] z-30 -mx-4 border-y border-white/[0.06] bg-[#0B0F14]/92 px-4 py-3.5 backdrop-blur-md sm:-mx-5 sm:px-5 min-[900px]:top-[72px]">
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
                    aria-label={t.store.sortLabel}
                    className="min-h-[44px] w-full cursor-pointer appearance-none rounded-[12px] border border-white/[0.08] bg-[#12181F] py-2.5 pr-8 pl-9 text-[14px] font-medium text-[#F4F1EA] transition-colors duration-200 focus:border-[#2DD4BF] focus:outline-none sm:w-auto sm:min-w-[185px]"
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
                </div>
              </div>
            </div>

            {/* Bottom row: Category chips + Result count */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Categories">
                {categoryChips.map((chip) => {
                  const active = category === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategory(chip.id)}
                      className={`min-h-[36px] cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                        active
                          ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]'
                          : 'border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:border-white/[0.18] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center text-[13px] text-[#9AA7B0]">
                <span className="tabular-nums">
                  {t.store.resultsCountTemplate.replace('{count}', String(filteredProducts.length))}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Active Bundle Offers (strictly hidden when none active) */}
        {activeBundles.length > 0 && (
          <section className="mt-7" aria-label={lang === 'bn' ? 'বান্ডেল অফার' : 'Bundle Offers'}>
            <div className="mb-3 flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <h2 className="font-display text-[17px] font-extrabold text-[#F4F1EA] sm:text-[19px]">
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
                    className="flex flex-col justify-between rounded-[20px] border border-[#2DD4BF]/25 bg-[#12181F] p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-[16.5px] font-bold text-[#F4F1EA]">
                          {title || bundle.products.map((p) => p.name).join(' + ')}
                        </h3>
                        {bundle.savingsPercent > 0 && (
                          <span className="rounded-[10px] bg-[#E9A426] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B0F14] tabular-nums">
                            -{bundle.savingsPercent}% {lang === 'bn' ? 'সাশ্রয়' : 'OFF'}
                          </span>
                        )}
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {bundle.products.map((p) => (
                          <span
                            key={p.slug}
                            className="rounded-lg border border-white/[0.08] bg-[#0B0F14] px-2.5 py-1 text-[12px] font-medium text-[#F4F1EA]/90"
                          >
                            {p.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="font-display text-[20px] font-extrabold text-[#E9A426]">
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
                        className="bg-gradient-accent inline-flex min-h-[40px] items-center gap-1.5 rounded-[14px] px-4 py-2 text-[13px] font-bold text-[#0B0F14]"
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
        <section className="mt-7 sm:mt-8" aria-live="polite">
          {loading && products.length === 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="mx-auto flex max-w-[460px] flex-col items-center rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0B0F14] text-[#2DD4BF]">
                <PackageSearch className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-display mt-4 text-[19px] font-bold text-[#F4F1EA]">
                {t.store.emptyTitle}
              </h2>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#9AA7B0]">
                {t.store.emptySubtitle}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[14px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-5 py-2 text-[14px] font-semibold text-[#2DD4BF] transition-colors duration-200 hover:bg-[#2DD4BF]/20"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{t.store.resetFilters}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        <RecentlyViewedStrip />
      </div>
    </div>
  );
}
