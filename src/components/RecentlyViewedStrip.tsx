import { Clock } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { useWishlist } from '../context/WishlistContext';
import { formatTaka } from '../utils/format';
import { ProjectMedia } from './ProjectVisual';

interface RecentlyViewedStripProps {
  excludeSlug?: string;
}

/**
 * Horizontal scroll strip showing recently viewed active products from localStorage.
 * Renders ONLY when there are at least 2 active items (after excluding `excludeSlug`).
 */
export function RecentlyViewedStrip({ excludeSlug }: RecentlyViewedStripProps) {
  const { t } = useLanguage();
  const { products } = useProducts();
  const { recentlyViewedSlugs } = useWishlist();

  const items = useMemo(() => {
    const exclude = (excludeSlug ?? '').trim().toLowerCase();
    const activeBySlug = new Map(
      products.filter((p) => p.active).map((p) => [p.slug.toLowerCase(), p])
    );

    const list = [];
    for (const slug of recentlyViewedSlugs) {
      if (exclude && slug === exclude) continue;
      const found = activeBySlug.get(slug);
      if (found) list.push(found);
    }
    return list;
  }, [products, recentlyViewedSlugs, excludeSlug]);

  if (items.length < 2) {
    return null;
  }

  return (
    <section
      className="mt-14 border-t border-white/[0.06] pt-10"
      aria-label={t.wishlist.recentlyViewedTitle}
    >
      <div className="mb-5 flex items-center gap-2.5">
        <Clock className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
        <h2 className="font-display text-[20px] font-bold text-[#F4F1EA] sm:text-[22px]">
          {t.wishlist.recentlyViewedTitle}
        </h2>
      </div>

      <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:-mx-5 sm:gap-4 sm:px-5">
        {items.map((product) => {
          const hasPrice = Number.isFinite(product.price) && product.price > 0;
          return (
            <Link
              key={product.slug}
              to={`/product/${product.slug}`}
              className="group flex w-[210px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] transition-colors duration-200 hover:border-[#2DD4BF]/45 sm:w-[236px]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#0D1218]">
                <ProjectMedia name={product.name} imageUrl={product.imageUrl} zoomOnHover />
              </div>
              <div className="flex flex-1 flex-col p-3.5">
                <h3 className="font-display line-clamp-2 text-[14.5px] font-bold leading-snug text-[#F4F1EA] transition-colors duration-200 group-hover:text-[#2DD4BF]">
                  {product.name}
                </h3>
                <div className="mt-auto pt-2.5">
                  {hasPrice ? (
                    <span className="font-display text-[16px] font-extrabold text-[#E9A426] tabular-nums">
                      {formatTaka(product.price)}
                    </span>
                  ) : (
                    <span className="text-[11.5px] font-semibold text-[#E9A426]">
                      {t.store.priceComingSoon}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
