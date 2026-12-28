import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { subscribeScroll } from '../utils/scrollHub';
import { HowToBuyStrip } from './HowToBuyStrip';
import {
  MOTION_EASE,
  MagneticCta,
  WordMaskTitle,
  useIsStaticMotion,
} from './MotionPrimitives';
import { ProductCard } from './ProductCard';

export function StorePreview() {
  const { lang, t } = useLanguage();
  const { products } = useProducts();
  const staticMotion = useIsStaticMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const ghostRef = useRef<HTMLSpanElement | null>(null);

  const featured = products.filter((p) => p.featured);
  const displayProducts = (featured.length > 0 ? featured : products).slice(0, 5);
  const hasPricedProducts = products.some((p) => p.price > 0);

  // Passive scrollHub parallax for ghost word "স্টোর" (.08 factor)
  useEffect(() => {
    if (staticMotion) return;
    return subscribeScroll(() => {
      const el = sectionRef.current;
      const ghost = ghostRef.current;
      if (!el || !ghost) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;
      const yShift = Math.max(-56, Math.min(56, (rect.top - window.innerHeight * 0.4) * 0.08));
      ghost.style.transform = `translate3d(-50%, ${yShift.toFixed(1)}px, 0)`;
    });
  }, [staticMotion]);

  return (
    <section
      ref={sectionRef}
      id="store"
      className="scene-mesh-marigold relative scroll-mt-20 overflow-x-clip border-t border-white/[0.06] bg-[#0B0F14] py-16 md:py-24"
    >
      {/* Drifting subtle marigold/teal ambient orbs */}
      <div
        aria-hidden="true"
        className="ambient-orb-drift-a pointer-events-none absolute -top-12 right-[-60px] h-[300px] w-[300px] rounded-full opacity-[0.12]"
        style={{
          background:
            'radial-gradient(circle, rgba(233,164,38,0.8) 0%, rgba(45,212,191,0.18) 55%, transparent 78%)',
        }}
      />

      {/* Giant outlined ghost word "স্টোর" with scroll parallax */}
      <span
        ref={ghostRef}
        aria-hidden="true"
        style={{ transform: 'translate3d(-50%, 0, 0)' }}
        className="ghost-word-bg font-display pointer-events-none absolute left-1/2 top-[8%] z-0 select-none whitespace-nowrap text-[clamp(4.5rem,17vw,13rem)] font-extrabold opacity-80"
      >
        {lang === 'bn' ? 'স্টোর' : 'STORE'}
      </span>

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        {/* Chapter Header */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[680px]">
            <motion.p
              initial={staticMotion ? false : { opacity: 0, scale: 0.92, y: 8 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: staticMotion ? 0 : 0.38, ease: MOTION_EASE }}
              className="inline-flex items-center gap-2.5 rounded-full border border-[#E9A426]/28 bg-[#E9A426]/[0.08] px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.06em] text-[#E9A426]"
            >
              <span className="font-mono text-[#E9A426]/90 tabular-nums">06</span>
              <span aria-hidden="true" className="h-px w-4 bg-[#E9A426]/55" />
              <span>{t.store.eyebrow}</span>
            </motion.p>

            <WordMaskTitle
              as="h2"
              immediate={false}
              delay={0.04}
              text={t.store.title}
              className="font-display mt-3.5 text-[clamp(2rem,4.8vw,3.35rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA]"
            />

            <motion.p
              initial={staticMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: staticMotion ? 0 : 0.44, delay: staticMotion ? 0 : 0.12, ease: MOTION_EASE }}
              className="mt-3.5 max-w-[58ch] text-[15.5px] leading-[1.68] text-[#9AA7B0] sm:text-[16.5px]"
            >
              {t.store.subtitle}
            </motion.p>
          </div>

          <Link
            to="/store"
            className="group hidden min-h-[48px] shrink-0 items-center gap-2 rounded-full border border-white/[0.14] bg-[#12181F]/92 px-5 py-2.5 text-[14px] font-semibold whitespace-nowrap text-[#F4F1EA] transition-colors duration-200 hover:border-[#E9A426]/65 hover:text-[#E9A426] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:inline-flex"
          >
            <span>{t.store.viewAllButton}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Asymmetric Editorial Grid for 5 showcase tiles with razor-aligned baselines:
            Desktop lg+: Row 1 = 7 cols + 5 cols (shared height); Row 2 = 4 + 4 + 4 */}
        <div className="mt-10 grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 sm:gap-6 lg:mt-12 lg:grid-cols-12">
          {displayProducts.map((product, index) => {
            const spanClass =
              index === 0
                ? 'h-full sm:col-span-2 lg:col-span-7'
                : index === 1
                  ? 'h-full sm:col-span-1 lg:col-span-5'
                  : 'h-full sm:col-span-1 lg:col-span-4';

            return (
              <motion.div
                key={product.id}
                initial={staticMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{
                  duration: staticMotion ? 0 : 0.45,
                  delay: staticMotion ? 0 : index * 0.05,
                  ease: MOTION_EASE,
                }}
                className={spanClass}
              >
                <ProductCard
                  product={product}
                  showcase
                  row1={index <= 1}
                  featuredHero={index === 0}
                />
              </motion.div>
            );
          })}
        </div>

        {/* How-to-Buy Elegant Numbered Line (01 Order -> 02 Pay -> 03 Delivery) */}
        <HowToBuyStrip hasPricedProducts={hasPricedProducts} className="mt-10 sm:mt-12" />

        {/* Bottom Magnetic + Shine CTA Button -> /store */}
        <div className="mt-10 flex justify-center sm:mt-12">
          <MagneticCta className="inline-flex w-full justify-center sm:w-auto">
            <Link
              to="/store"
              className="group bg-gradient-accent btn-shine demo-cta-pulse relative inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full px-8 py-3.5 text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_10px_32px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
            >
              <span>{t.store.viewAllButton}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </MagneticCta>
        </div>
      </div>
    </section>
  );
}
