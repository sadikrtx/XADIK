import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CalendarCheck, Check, ChevronRight, Smartphone } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { SEED_PRODUCTS, type Product } from '../types/product';
import { formatTaka } from '../utils/format';
import { subscribeScroll } from '../utils/scrollHub';
import { LiveDemoPhoneFrame } from './LiveDemoPhoneFrame';
import {
  MOTION_EASE,
  MagneticCta,
  WordMaskTitle,
  useIsStaticMotion,
  usePriceCountUp,
} from './MotionPrimitives';
import { resolveProductVisualPalette } from './ProjectVisual';

const OWN_PRODUCT_SLUGS = ['payverify-bd', 'xadik-ai', 'kenax-bd', 'shromik-sathi', 'garmex-bd'];

const FLOAT_CHIPS = [
  { label: 'bKash', pos: 'top-[18%] left-[4%]', color: 'border-[#E2136E]/35 text-[#FF85B8]', factor: -0.055, delay: '0s' },
  { label: 'Nagad', pos: 'bottom-[20%] left-[6%]', color: 'border-[#F7941D]/35 text-[#FCD34D]', factor: 0.045, delay: '1.4s' },
  { label: 'Rocket', pos: 'top-[22%] right-[4%]', color: 'border-[#8B5CF6]/35 text-[#C4B5FD]', factor: -0.07, delay: '0.8s' },
  { label: 'WhatsApp', pos: 'bottom-[18%] right-[5%]', color: 'border-[#25D366]/35 text-[#86EFAC]', factor: 0.06, delay: '2.1s' },
] as const;

function AnimatedDemoPrice({ price, oldPrice }: { price: number; oldPrice: number }) {
  const staticMotion = useIsStaticMotion();
  const displayPrice = usePriceCountUp(price, 520);
  const hasOld = Number.isFinite(oldPrice) && oldPrice > price;

  return (
    <div className="flex flex-wrap items-baseline gap-2.5">
      <span className="font-display text-[26px] font-extrabold leading-none text-[#E9A426] tabular-nums sm:text-[30px]">
        {formatTaka(displayPrice)}
      </span>
      {hasOld && (
        <span className="relative inline-block text-[14px] text-[#9AA7B0]/72 tabular-nums">
          <span>{formatTaka(oldPrice)}</span>
          <motion.span
            aria-hidden="true"
            initial={staticMotion ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: staticMotion ? 0 : 0.46, delay: staticMotion ? 0 : 0.2, ease: MOTION_EASE }}
            className="absolute inset-x-0 top-1/2 h-[1.5px] origin-left bg-[#F87171]/85"
          />
        </span>
      )}
    </div>
  );
}

export function HomeLiveDemoSection() {
  const { lang } = useLanguage();
  const { products } = useProducts();
  const { openDemoModal } = useDemoBooking();
  const prefersReducedMotion = useReducedMotion();
  const staticMotion = useIsStaticMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const ghostRef = useRef<HTMLSpanElement | null>(null);
  const chipRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const mobileTabListRef = useRef<HTMLDivElement | null>(null);
  const mobileTabBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [canScrollTabsRight, setCanScrollTabsRight] = useState(false);

  const demoProducts = useMemo<Product[]>(() => {
    const ownLive = products.filter(
      (p) => p.active && (p.category === 'own' || OWN_PRODUCT_SLUGS.includes(p.slug))
    );
    if (ownLive.length > 0) return ownLive;
    return SEED_PRODUCTS.filter((p) => p.category === 'own');
  }, [products]);

  const [selectedSlug, setSelectedSlug] = useState<string>(
    () => demoProducts[0]?.slug ?? 'payverify-bd'
  );

  const activeProduct = useMemo(() => {
    return demoProducts.find((p) => p.slug === selectedSlug) ?? demoProducts[0] ?? null;
  }, [demoProducts, selectedSlug]);

  // Passive scrollHub parallax for ghost word "ডেমো" + floating payment chips (zero React re-renders)
  useEffect(() => {
    if (staticMotion) {
      if (ghostRef.current) ghostRef.current.style.transform = 'translate3d(-50%, -50%, 0)';
      chipRefs.current.forEach((el) => {
        if (el) el.style.transform = 'translate3d(0, 0, 0)';
      });
      return;
    }

    return subscribeScroll(() => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

      const offset = rect.top - window.innerHeight * 0.4;
      if (ghostRef.current) {
        const gy = Math.max(-52, Math.min(52, offset * 0.08));
        ghostRef.current.style.transform = `translate3d(-50%, calc(-50% + ${gy.toFixed(1)}px), 0)`;
      }
      chipRefs.current.forEach((el, idx) => {
        if (!el) return;
        const factor = FLOAT_CHIPS[idx]?.factor ?? 0.05;
        const cy = Math.max(-34, Math.min(34, offset * factor));
        el.style.transform = `translate3d(0, ${cy.toFixed(1)}px, 0)`;
      });
    });
  }, [staticMotion]);

  const updateTabsScrollHint = useCallback(() => {
    const el = mobileTabListRef.current;
    if (!el) {
      setCanScrollTabsRight(false);
      return;
    }
    setCanScrollTabsRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateTabsScrollHint();
    window.addEventListener('resize', updateTabsScrollHint, { passive: true });
    return () => window.removeEventListener('resize', updateTabsScrollHint);
  }, [updateTabsScrollHint, demoProducts.length]);

  // Smoothly auto-scroll active tab horizontally inside mobile tab strip (never scrolls page vertically)
  useEffect(() => {
    const list = mobileTabListRef.current;
    const btn = mobileTabBtnRefs.current[selectedSlug];
    if (!list || !btn) return;
    if (list.scrollWidth <= list.clientWidth + 4) return;
    const targetLeft = Math.max(
      0,
      Math.min(
        list.scrollWidth - list.clientWidth,
        btn.offsetLeft - list.clientWidth / 2 + btn.offsetWidth / 2
      )
    );
    list.scrollTo({
      left: targetLeft,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [selectedSlug, prefersReducedMotion]);

  if (!activeProduct) return null;

  const palette = resolveProductVisualPalette(activeProduct.slug, activeProduct.name, 'cyan');

  const tagline =
    lang === 'bn'
      ? activeProduct.taglineBn || activeProduct.taglineEn
      : activeProduct.taglineEn || activeProduct.taglineBn;

  const features =
    lang === 'bn'
      ? (activeProduct.featuresBn.length > 0 ? activeProduct.featuresBn : activeProduct.featuresEn).slice(
          0,
          3
        )
      : (activeProduct.featuresEn.length > 0 ? activeProduct.featuresEn : activeProduct.featuresBn).slice(
          0,
          3
        );

  const hasPrice = Number.isFinite(activeProduct.price) && activeProduct.price > 0;
  const hasAnyDemoUrl = demoProducts.some((p) => Boolean(p.demoUrl && p.demoUrl.trim()));
  const activeHasDemoUrl = Boolean(activeProduct.demoUrl && activeProduct.demoUrl.trim());

  return (
    <section
      ref={sectionRef}
      id="live-demo"
      aria-labelledby="live-demo-heading"
      className="scene-mesh-cyan relative overflow-x-clip border-t border-white/[0.06] bg-[#0B0F14] py-16 md:py-24"
    >
      {/* Dynamic subtle product accent colour wash behind entire demo stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45 transition-opacity duration-500"
        style={{ background: palette.aura }}
      />

      {/* Orbiting glow rings behind centre phone (paused off-screen automatically) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <div
          className="demo-orbit-ring-a h-[360px] w-[360px] rounded-full border border-dashed border-[#2DD4BF]/18 sm:h-[520px] sm:w-[520px]"
          style={{ borderColor: `${palette.primary}30` }}
        />
        <div
          className="demo-orbit-ring-b absolute inset-6 rounded-full border border-white/[0.06] sm:inset-10"
        >
          <span
            className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full"
            style={{
              backgroundColor: palette.primary,
              boxShadow: `0 0 14px ${palette.primary}`,
            }}
          />
          <span
            className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#22D3EE]"
          />
        </div>
      </div>

      {/* Giant outlined ghost word "ডেমো" drifting behind centre stage */}
      <span
        ref={ghostRef}
        aria-hidden="true"
        style={{ transform: 'translate3d(-50%, -50%, 0)' }}
        className="ghost-word-bg font-display pointer-events-none absolute left-1/2 top-[54%] z-0 select-none whitespace-nowrap text-[clamp(5rem,18vw,14rem)] font-extrabold opacity-80"
      >
        {lang === 'bn' ? 'ডেমো' : 'DEMO'}
      </span>

      {/* Floating mini payment/channel chips at parallax depths (xl+ so zero overlap on mobile/tablet) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 hidden xl:block">
        {FLOAT_CHIPS.map((chip, idx) => (
          <span
            key={chip.label}
            ref={(el) => {
              chipRefs.current[idx] = el;
            }}
            className={`absolute ${chip.pos}`}
          >
            <span
              className={`demo-chip-float inline-flex items-center rounded-full border bg-[#0E151D]/88 px-3.5 py-1.5 text-[11.5px] font-bold tracking-[0.02em] shadow-[0_12px_28px_rgba(0,0,0,0.42)] ${chip.color}`}
              style={{ animationDelay: chip.delay }}
            >
              {chip.label}
            </span>
          </span>
        ))}
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1240px] px-5">
        {/* Centered Header: eyebrow chip pop-in + word-mask rise H2 + subtitle fade/rise */}
        <div className="mx-auto max-w-[660px] text-center">
          <motion.p
            initial={staticMotion ? false : { opacity: 0, scale: 0.92, y: 8 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: staticMotion ? 0 : 0.4, ease: MOTION_EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-[#2DD4BF]/28 bg-[#2DD4BF]/[0.08] px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.06em] text-[#2DD4BF]"
          >
            <span className="font-mono tabular-nums">05</span>
            <span aria-hidden="true" className="text-white/[0.25]">—</span>
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {hasAnyDemoUrl
                ? lang === 'bn'
                  ? 'লাইভ ডেমো'
                  : 'Live Demo'
                : lang === 'bn'
                  ? 'প্রোডাক্ট প্রিভিউ ও ডেমো'
                  : 'Product Preview & Demo'}
            </span>
          </motion.p>

          <WordMaskTitle
            id="live-demo-heading"
            as="h2"
            immediate={false}
            delay={0.05}
            text={lang === 'bn' ? 'লাইভ ডেমো দেখুন' : 'Try Live Product Demos'}
            className="font-display mt-4 justify-center text-[clamp(1.95rem,4.4vw,3rem)] font-extrabold leading-[1.12] text-[#F4F1EA]"
          />

          <motion.p
            initial={staticMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: staticMotion ? 0 : 0.46, delay: staticMotion ? 0 : 0.14, ease: MOTION_EASE }}
            className="mt-3 text-[15.5px] leading-[1.68] text-[#9AA7B0]"
          >
            {hasAnyDemoUrl
              ? lang === 'bn'
                ? 'কথা নয় — XADIK ছেড়ে না গিয়েই ফোনের ভেতরে প্রোডাক্টগুলো ট্যাপ করে ব্যবহার করুন।'
                : 'Experience the real interfaces inside the phone frame before making a decision.'
              : lang === 'bn'
                ? 'প্রতিটি প্রোডাক্টের প্রিভিউ দেখুন — সরাসরি স্ক্রিন-শেয়ার করে পুরো সিস্টেম দেখতে ফ্রি ডেমো বুক করুন।'
                : 'Preview each product here — book a free live walkthrough to see the full system in action.'}
          </motion.p>
        </div>

        {/* Mobile Horizontal Scroll Pill Tabs (stacked above phone on < lg, snap + right fade + chevron hint + auto-scroll active) */}
        <div className="relative -mx-5 mt-8 sm:mx-0 lg:hidden">
          <div
            ref={mobileTabListRef}
            onScroll={updateTabsScrollHint}
            role="tablist"
            aria-label={lang === 'bn' ? 'প্রোডাক্ট নির্বাচন করুন' : 'Select product demo'}
            className="no-scrollbar flex snap-x snap-mandatory scroll-px-5 items-center gap-2 overflow-x-auto px-5 pr-14 pb-1 sm:justify-center sm:px-0 sm:pr-0"
          >
            {demoProducts.map((item) => {
              const selected = item.slug === activeProduct.slug;
              const shortLabel = item.name.replace(' Customized E-commerce Website', '');
              return (
                <button
                  key={`mob-${item.slug}`}
                  ref={(el) => {
                    mobileTabBtnRefs.current[item.slug] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedSlug(item.slug)}
                  className={`relative inline-flex min-h-[44px] shrink-0 cursor-pointer snap-start items-center whitespace-nowrap rounded-full px-4 py-2 text-[13.5px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                    selected
                      ? 'text-[#0B0F14]'
                      : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:border-[#2DD4BF]/40 hover:text-[#F4F1EA]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="live-demo-tab-pill-mobile"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      aria-hidden="true"
                      className="bg-gradient-accent absolute inset-0 rounded-full shadow-[0_6px_22px_rgba(45,212,191,0.3)]"
                    />
                  )}
                  <span className="relative z-10">{shortLabel}</span>
                </button>
              );
            })}
            {/* Explicit spacer so last tab scrolls cleanly past right fade gradient */}
            <span aria-hidden="true" className="w-6 shrink-0 sm:hidden" />
          </div>

          {canScrollTabsRight && (
            <button
              type="button"
              aria-label={lang === 'bn' ? 'আরও ট্যাব দেখুন' : 'Scroll tabs right'}
              onClick={() => {
                mobileTabListRef.current?.scrollBy({
                  left: 160,
                  behavior: prefersReducedMotion ? 'auto' : 'smooth',
                });
              }}
              className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-end bg-gradient-to-l from-[#0B0F14] via-[#0B0F14]/88 to-transparent pr-2 pb-1 text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:hidden"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#2DD4BF]/35 bg-[#12181F]/95 shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          )}
        </div>

        {/* 3-Column Award Stage (Desktop lg: Left vertical tabs | Centre phone | Right feature/price card) */}
        <div className="mt-8 grid grid-cols-1 items-center gap-9 lg:mt-12 lg:grid-cols-[240px_minmax(0,350px)_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[260px_360px_minmax(0,1fr)] xl:gap-12">
          {/* LEFT: Desktop Vertical Product Tabs */}
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label={lang === 'bn' ? 'প্রোডাক্ট নির্বাচন করুন' : 'Select product demo'}
            className="hidden flex-col gap-2.5 lg:flex"
          >
            {demoProducts.map((item, idx) => {
              const selected = item.slug === activeProduct.slug;
              const shortLabel = item.name.replace(' Customized E-commerce Website', '');
              const itemPalette = resolveProductVisualPalette(item.slug, item.name, 'cyan');
              const itemPriceOk = Number.isFinite(item.price) && item.price > 0;
              return (
                <button
                  key={`desk-${item.slug}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedSlug(item.slug)}
                  className={`group relative flex min-h-[58px] w-full cursor-pointer items-center justify-between gap-2 rounded-[16px] px-4 py-3 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                    selected
                      ? 'text-[#F4F1EA]'
                      : 'border border-white/[0.06] bg-[#10161E]/85 text-[#9AA7B0] hover:border-white/[0.16] hover:text-[#F4F1EA]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="live-demo-tab-pill-desktop"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 380, damping: 32 }
                      }
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[16px] border bg-[#131C26]/95 shadow-[0_10px_28px_rgba(0,0,0,0.42)]"
                      style={{ borderColor: itemPalette.tileBorder }}
                    />
                  )}
                  <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full transition-transform duration-200 group-hover:scale-125"
                      style={{
                        backgroundColor: itemPalette.primary,
                        opacity: selected ? 1 : 0.45,
                      }}
                    />
                    <span className="min-w-0">
                      <span className="font-display block truncate text-[14.5px] font-bold">
                        {shortLabel}
                      </span>
                      <span className="block text-[11px] font-medium text-[#9AA7B0]">
                        {itemPriceOk
                          ? formatTaka(item.price)
                          : lang === 'bn'
                            ? `প্রোডাক্ট 0${idx + 1}`
                            : `Product 0${idx + 1}`}
                      </span>
                    </span>
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className={`relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 ${
                      selected
                        ? 'translate-x-0 text-[#2DD4BF] opacity-100'
                        : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* CENTRE: Live Demo Phone Frame (crossfade + scale .98 -> 1 + product accent colour wash) */}
          <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[360px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeProduct.slug}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.28, ease: MOTION_EASE }}
              >
                <LiveDemoPhoneFrame
                  productName={activeProduct.name}
                  productSlug={activeProduct.slug}
                  tagline={tagline}
                  demoUrl={activeProduct.demoUrl}
                  posterUrl={activeProduct.demoPosterUrl}
                  fallbackImageUrl={activeProduct.imageUrl}
                  features={features}
                  badgeText={
                    hasPrice
                      ? formatTaka(activeProduct.price)
                      : activeHasDemoUrl
                        ? lang === 'bn'
                          ? 'লাইভ ডেমো'
                          : 'Live Demo'
                        : lang === 'bn'
                          ? 'ফ্রি ডেমো'
                          : 'Demo Ready'
                  }
                  showPosterTagline={false}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* RIGHT: Product Feature / Price Card */}
          <div className="min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={`info-${activeProduct.slug}`}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: MOTION_EASE }}
                className="glass-panel glass-panel-hover glass-panel-teal rounded-[24px] border border-white/[0.08] p-6 sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p
                      className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
                      style={{ color: palette.primary }}
                    >
                      {activeHasDemoUrl
                        ? lang === 'bn'
                          ? 'ইন্টারেক্টিভ ডেমো'
                          : 'Interactive Demo'
                        : lang === 'bn'
                          ? 'অ্যাপ প্রিভিউ'
                          : 'App Preview'}
                    </p>
                    <h3 className="font-display mt-1.5 text-[22px] font-extrabold leading-tight text-[#F4F1EA] sm:text-[26px]">
                      {activeProduct.name}
                    </h3>
                  </div>

                  {hasPrice ? (
                    <AnimatedDemoPrice
                      price={activeProduct.price}
                      oldPrice={activeProduct.oldPrice}
                    />
                  ) : (
                    <span className="text-[13px] font-semibold text-[#E9A426]">
                      {lang === 'bn' ? 'দাম আসছে শীঘ্রই' : 'Price coming soon'}
                    </span>
                  )}
                </div>

                {tagline && (
                  <p className="mt-3 text-[15px] leading-[1.68] text-[#9AA7B0]">{tagline}</p>
                )}

                {/* 3 Staggered Feature Bullets */}
                {features.length > 0 && (
                  <ul className="mt-6 space-y-3 border-t border-white/[0.07] pt-5">
                    {features.map((feat, idx) => (
                      <motion.li
                        key={`${activeProduct.slug}-f-${idx}`}
                        initial={staticMotion ? false : { opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: staticMotion ? 0 : 0.34,
                          delay: staticMotion ? 0 : 0.08 + idx * 0.07,
                          ease: MOTION_EASE,
                        }}
                        className="flex items-start gap-3 text-[14.5px] leading-snug text-[#F4F1EA]/92"
                      >
                        <motion.span
                          initial={staticMotion ? false : { scale: 0.7 }}
                          animate={{ scale: 1 }}
                          transition={{
                            duration: staticMotion ? 0 : 0.3,
                            delay: staticMotion ? 0 : 0.1 + idx * 0.07,
                            ease: MOTION_EASE,
                          }}
                          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
                        </motion.span>
                        <span>{feat}</span>
                      </motion.li>
                    ))}
                  </ul>
                )}

                {/* Magnetic + Shine Primary & Secondary CTAs */}
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <MagneticCta className="inline-flex">
                    <Link
                      to={`/product/${activeProduct.slug}`}
                      className="bg-gradient-accent btn-shine demo-cta-pulse relative inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
                    >
                      <span>{lang === 'bn' ? 'বিস্তারিত দেখুন' : 'View Product'}</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </MagneticCta>

                  {activeHasDemoUrl && (
                    <button
                      type="button"
                      onClick={() => openDemoModal(activeProduct.name)}
                      className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-[#0B0F14] px-5 py-3 text-[14.5px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                    >
                      <CalendarCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                      <span>{lang === 'bn' ? 'ডেমো বুক করুন' : 'Book Free Demo'}</span>
                    </button>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
