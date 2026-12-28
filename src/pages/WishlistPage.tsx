import { ArrowRight, Heart, PackageX, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SceneBackdrop } from '../components/PageSceneShell';
import { ProductCard } from '../components/ProductCard';
import { RecentlyViewedStrip } from '../components/RecentlyViewedStrip';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { useSettings } from '../context/SettingsContext';
import { useWishlist } from '../context/WishlistContext';
import { useSeo } from '../hooks/useSeo';
import type { Product } from '../types/product';

export function WishlistPage() {
  const { t } = useLanguage();
  const { products, loading } = useProducts();
  const { settings } = useSettings();
  const { wishlistSlugs, removeFromWishlist } = useWishlist();

  const siteName = settings.siteName?.trim() || 'XADIK';

  useSeo({
    title: `${t.wishlist.title} — ${siteName}`,
    description: t.wishlist.subtitle,
  });

  const resolvedItems = useMemo(() => {
    const activeBySlug = new Map<string, Product>();
    for (const p of products) {
      if (p.active) {
        activeBySlug.set(p.slug.toLowerCase(), p);
      }
    }
    return wishlistSlugs.map((slug) => ({
      slug,
      product: activeBySlug.get(slug) ?? null,
    }));
  }, [products, wishlistSlugs]);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[84px] pb-20 sm:pt-[96px] md:pb-28">
      <SceneBackdrop tone="marigold" grid />
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        <header className="max-w-[680px] pb-7 sm:pb-9">
          <p className="inline-flex items-center gap-2.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#E9A426]">
            <span aria-hidden="true" className="h-px w-5 bg-[#E9A426]/60" />
            <span>{t.wishlist.eyebrow}</span>
          </p>
          <h1 className="font-display mt-3.5 text-[clamp(1.95rem,4.4vw,3rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[#F4F1EA]">
            {t.wishlist.title}
          </h1>
          <p className="mt-2.5 text-[15px] leading-[1.65] text-[#9AA7B0] sm:text-[16.5px]">
            {t.wishlist.subtitle}
          </p>
        </header>

        {resolvedItems.length === 0 ? (
          <div className="mx-auto max-w-[480px] rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E9A426]/25 bg-[#E9A426]/10 text-[#E9A426]">
              <Heart className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="font-display mt-4 text-[20px] font-bold text-[#F4F1EA]">
              {t.wishlist.emptyTitle}
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#9AA7B0]">
              {t.wishlist.emptySubtitle}
            </p>
            <Link
              to="/store"
              className="bg-gradient-accent mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_26px_rgba(45,212,191,0.28)]"
            >
              <span>{t.wishlist.browseStore}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : loading && products.length === 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6" aria-hidden="true">
            {resolvedItems.map(({ slug }) => (
              <div
                key={slug}
                className="aspect-[3/4] animate-pulse rounded-[20px] border border-white/[0.06] bg-[#12181F]"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {resolvedItems.map(({ slug, product }) =>
              product ? (
                <div key={slug} className="flex flex-col gap-2">
                  <div className="flex-1">
                    <ProductCard product={product} />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(slug)}
                    className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3 py-1.5 text-[12.5px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:border-[#F87171]/40 hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.wishlist.removeButton}</span>
                  </button>
                </div>
              ) : (
                <article
                  key={slug}
                  className="flex h-full flex-col justify-between rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4 sm:p-5"
                >
                  <div>
                    <div className="flex aspect-[4/3] w-full items-center justify-center rounded-[14px] border border-white/[0.05] bg-[#0B0F14] text-[#9AA7B0]/60">
                      <PackageX className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <p className="mt-3 truncate font-mono text-[12px] text-[#9AA7B0]">{slug}</p>
                    <span className="mt-2 inline-flex items-center rounded-full border border-[#F87171]/30 bg-[#F87171]/10 px-3 py-1 text-[12px] font-semibold text-[#F87171]">
                      {t.wishlist.unavailableLabel}
                    </span>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#9AA7B0]">
                      {t.wishlist.unavailableNote}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromWishlist(slug)}
                    className="mt-4 inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-white/[0.1] bg-[#0B0F14] px-3 py-2 text-[13px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#F87171]/45 hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.wishlist.removeButton}</span>
                  </button>
                </article>
              )
            )}
          </div>
        )}

        <RecentlyViewedStrip />
      </div>
    </div>
  );
}
