import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CalendarCheck, Check, Smartphone } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { SEED_PRODUCTS, type Product } from '../types/product';
import { formatTaka } from '../utils/format';
import { LiveDemoPhoneFrame } from './LiveDemoPhoneFrame';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const OWN_PRODUCT_SLUGS = ['payverify-bd', 'xadik-ai', 'kenax-bd', 'shromik-sathi', 'garmex-bd'];

export function HomeLiveDemoSection() {
  const { lang } = useLanguage();
  const { products } = useProducts();
  const { openDemoModal } = useDemoBooking();
  const prefersReducedMotion = useReducedMotion();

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

  if (!activeProduct) return null;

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
  const hasOldPrice =
    hasPrice &&
    Number.isFinite(activeProduct.oldPrice) &&
    activeProduct.oldPrice > activeProduct.price;

  const hasAnyDemoUrl = demoProducts.some((p) => Boolean(p.demoUrl && p.demoUrl.trim()));
  const activeHasDemoUrl = Boolean(activeProduct.demoUrl && activeProduct.demoUrl.trim());

  return (
    <section
      id="live-demo"
      aria-labelledby="live-demo-heading"
      className="relative border-t border-white/[0.06] bg-[#0B0F14] py-12 md:py-16"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        {/* Section Intro + Horizontal Product Selector Chips */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[580px]">
            <p className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.12em] uppercase text-[#2DD4BF]">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {hasAnyDemoUrl
                  ? lang === 'bn'
                    ? 'নিজে চালিয়ে দেখুন'
                    : 'Interactive Product Proof'
                  : lang === 'bn'
                    ? 'প্রোডাক্ট প্রিভিউ ও ডেমো'
                    : 'Product Preview & Demo'}
              </span>
            </p>
            <h2
              id="live-demo-heading"
              className="font-display mt-3 text-[clamp(1.85rem,4vw,2.75rem)] font-extrabold leading-[1.15] text-[#F4F1EA] [text-wrap:balance]"
            >
              {lang === 'bn' ? 'লাইভ ডেমো দেখুন' : 'Try Live Product Demos'}
            </h2>
            <p className="mt-2.5 text-[15.5px] leading-[1.65] text-[#9AA7B0]">
              {hasAnyDemoUrl
                ? lang === 'bn'
                  ? 'কথা নয় — XADIK ছেড়ে না গিয়েই ফোনের ভেতরে প্রোডাক্টগুলো ট্যাপ করে ব্যবহার করুন।'
                  : 'Experience the real interfaces inside the phone frame before making a decision.'
                : lang === 'bn'
                  ? 'প্রতিটি প্রোডাক্টের প্রিভিউ দেখুন — সরাসরি স্ক্রিন-শেয়ার করে পুরো সিস্টেম দেখতে ফ্রি ডেমো বুক করুন।'
                  : 'Preview each product here — book a free live walkthrough to see the full system in action.'}
            </p>
          </div>

          {/* Horizontal Scrollable Product Selector Chips */}
          <div
            role="tablist"
            aria-label={lang === 'bn' ? 'প্রোডাক্ট নির্বাচন করুন' : 'Select product demo'}
            className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:max-w-[580px] lg:justify-end"
          >
            {demoProducts.map((item) => {
              const selected = item.slug === activeProduct.slug;
              const shortLabel = item.name.replace(' Customized E-commerce Website', '');
              return (
                <button
                  key={item.slug}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedSlug(item.slug)}
                  className={`inline-flex min-h-[42px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-4 py-2 text-[13.5px] font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                    selected
                      ? 'bg-gradient-accent text-[#0B0F14] shadow-[0_6px_22px_rgba(45,212,191,0.3)]'
                      : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:border-[#2DD4BF]/40 hover:text-[#F4F1EA]'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Split: Mobile phone centered on top, Desktop text left + phone right */}
        <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
          {/* Phone Frame (First on mobile, Right on desktop) */}
          <div className="order-1 lg:order-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeProduct.slug}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: EASE_CURVE }}
              >
                <LiveDemoPhoneFrame
                  productName={activeProduct.name}
                  tagline={tagline}
                  demoUrl={activeProduct.demoUrl}
                  posterUrl={activeProduct.demoPosterUrl}
                  fallbackImageUrl={activeProduct.imageUrl}
                  showPosterTagline={false}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Product Details + 3 Feature Bullets + Real Price & CTAs */}
          <div className="order-2 lg:order-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={`info-${activeProduct.slug}`}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                transition={{ duration: 0.28, ease: EASE_CURVE }}
                className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-[22px] font-extrabold text-[#F4F1EA] sm:text-[26px]">
                    {activeProduct.name}
                  </h3>
                  {hasPrice ? (
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-[22px] font-extrabold text-[#E9A426] tabular-nums sm:text-[26px]">
                        {formatTaka(activeProduct.price)}
                      </span>
                      {hasOldPrice && (
                        <span className="text-[14px] text-[#9AA7B0]/70 line-through tabular-nums">
                          {formatTaka(activeProduct.oldPrice)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-[13px] font-semibold text-[#E9A426]">
                      {lang === 'bn' ? 'দাম আসছে শীঘ্রই' : 'Price coming soon'}
                    </span>
                  )}
                </div>

                {tagline && (
                  <p className="mt-3 text-[15px] leading-[1.7] text-[#9AA7B0]">{tagline}</p>
                )}

                {/* 3 Feature Bullets */}
                {features.length > 0 && (
                  <ul className="mt-6 space-y-3 border-t border-white/[0.06] pt-6">
                    {features.map((feat, idx) => (
                      <li
                        key={`${activeProduct.slug}-f-${idx}`}
                        className="flex items-start gap-3 text-[14.5px] leading-snug text-[#F4F1EA]/92"
                      >
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/15 text-[#2DD4BF]">
                          <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Primary & Secondary CTAs */}
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    to={`/product/${activeProduct.slug}`}
                    className="bg-gradient-accent inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <span>{lang === 'bn' ? 'বিস্তারিত দেখুন' : 'View Product'}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>

                  {activeHasDemoUrl && (
                    <button
                      type="button"
                      onClick={() => openDemoModal(activeProduct.name)}
                      className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.10] bg-[#0B0F14] px-5 py-3 text-[14.5px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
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
