import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { HowToBuyStrip } from './HowToBuyStrip';
import { ProductCard } from './ProductCard';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function StorePreview() {
  const { t } = useLanguage();
  const { products } = useProducts();
  const prefersReducedMotion = useReducedMotion();

  const featured = products.filter((p) => p.featured);
  const displayProducts = (featured.length > 0 ? featured : products).slice(0, 6);
  const hasPricedProducts = products.some((p) => p.price > 0);

  return (
    <section
      id="store"
      className="relative scroll-mt-20 overflow-x-clip border-t border-white/[0.04] bg-[#0B0F14] py-12 md:py-16"
    >
      {/* Soft top ambient teal glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-[320px] w-[min(780px,95vw)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.08)_0%,transparent_70%)] blur-2xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        {/* Section Header */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: EASE_CURVE }}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-[620px]">
            <span className="inline-flex items-center rounded-full border border-white/[0.06] bg-[#12181F] px-[14px] py-[6px] text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
              {t.store.eyebrow}
            </span>
            <h2 className="font-display mt-4 text-[clamp(1.85rem,4vw,2.65rem)] font-extrabold leading-[1.15] text-[#F4F1EA] [text-wrap:balance]">
              {t.store.title}
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.65] text-[#9AA7B0] sm:text-[16.5px]">
              {t.store.subtitle}
            </p>
          </div>

          <Link
            to="/store"
            className="hidden shrink-0 items-center gap-2 rounded-full border border-white/[0.14] bg-[#12181F] px-5 py-2.5 text-[14px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:inline-flex"
          >
            <span>{t.store.viewAllButton}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </motion.div>

        {/* Featured Products Grid: Desktop 3, Tablet 2, Mobile 2 compact */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {displayProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* How-to-Buy 3-Step Strip */}
        <HowToBuyStrip
          hasPricedProducts={hasPricedProducts}
          className="mt-8 sm:mt-10"
        />

        {/* Bottom CTA Button → /store */}
        <div className="mt-9 flex justify-center sm:mt-12">
          <Link
            to="/store"
            className="bg-gradient-accent inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full px-8 py-3.5 text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
          >
            <span>{t.store.viewAllButton}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
