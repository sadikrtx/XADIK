import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import sadikHeroPhoto from '../assets/sadik-hero-final.png';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import type { StatItem } from '../types/settings';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface StatCounterProps {
  stat: StatItem;
  lang: 'bn' | 'en';
}

function StatCounter({ stat, lang }: StatCounterProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(prefersReducedMotion ? stat.value : 0);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(stat.value);
      return;
    }
    if (!isInView) return;

    let frameId = 0;
    const duration = 1400;
    const startTime = performance.now();
    const target = stat.value;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        setDisplayValue(target);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [isInView, stat.value, prefersReducedMotion]);

  const label = lang === 'bn' ? stat.labelBn : stat.labelEn;

  return (
    <div ref={ref} className="min-w-0">
      <div className="font-display text-[30px] font-extrabold leading-tight text-[#F4F1EA] tabular-nums">
        <span>{displayValue}</span>
        <span className="text-[#2DD4BF]">{stat.suffix}</span>
      </div>
      <p className="mt-1 text-[13px] leading-snug text-[#9AA7B0]">{label}</p>
    </div>
  );
}

export function Hero() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { scrollTo } = useSmoothScroll();
  const prefersReducedMotion = useReducedMotion();

  const customPhoto = settings.heroPhotoUrl?.trim() || '';
  const [imgSrc, setImgSrc] = useState<string>(customPhoto || sadikHeroPhoto);

  useEffect(() => {
    setImgSrc(customPhoto || sadikHeroPhoto);
  }, [customPhoto]);

  const handleAnchorClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault();
    scrollTo(href);
  };

  const digitalProductsStat =
    settings.stats.find(
      (s) => /digital/i.test(s.labelEn) || s.labelBn.includes('ডিজিটাল')
    ) ??
    settings.stats[2] ??
    settings.stats[0];

  const digitalProductsChipLabel = digitalProductsStat
    ? `${digitalProductsStat.value}${digitalProductsStat.suffix} ${
        lang === 'bn' ? digitalProductsStat.labelBn : digitalProductsStat.labelEn
      }`
    : t.hero.chipAiProducts;

  return (
    <section
      id="home"
      className="relative flex flex-col justify-center overflow-x-clip bg-[#0B0F14] pt-[88px] pb-10 sm:pt-[104px] min-[900px]:pt-[120px] min-[900px]:pb-12"
    >
      {/* Subtle 44px grid background */}
      <div
        aria-hidden="true"
        className="hero-grid-pattern pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_85%_80%_at_50%_40%,#000_55%,transparent_100%)]"
      />

      {/* Single soft radial teal glow behind the photo side */}
      <div
        aria-hidden="true"
        className="hero-glow-drift pointer-events-none absolute top-[18%] right-[-8%] h-[420px] w-[420px] rounded-full bg-[rgba(45,212,191,0.14)] blur-[120px] min-[900px]:right-[6%] min-[900px]:h-[520px] min-[900px]:w-[520px]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-5">
        <div className="grid grid-cols-1 items-center gap-y-10 min-[900px]:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] min-[900px]:gap-x-12 min-[900px]:gap-y-12">
          {/* Block 1: Badge, Headline, Subtitle, CTAs */}
          <div className="min-[900px]:col-start-1 min-[900px]:row-start-1">
            {/* 1. Badge Pill */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: EASE_CURVE }}
              className="inline-flex items-center gap-2.5 rounded-full border border-white/[0.06] bg-[#12181F] px-4 py-2 text-[13px] font-medium text-[#F4F1EA]"
            >
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                {!prefersReducedMotion && (
                  <motion.span
                    animate={{ scale: [1, 1.9, 1], opacity: [0.75, 0, 0.75] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full bg-[#2DD4BF]"
                  />
                )}
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2DD4BF]" />
              </span>
              <span>{settings.heroBadge[lang]}</span>
            </motion.div>

            {/* 2. Headline */}
            <h1 className="font-display mt-5 text-[clamp(2.05rem,6.5vw,4.3rem)] font-extrabold leading-[1.1] tracking-[-0.02em] text-[#F4F1EA] [text-wrap:balance] sm:mt-6 sm:leading-[1.08]">
              <motion.span
                initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.14, ease: EASE_CURVE }}
                className="inline-block"
              >
                {settings.heroTitleA[lang]}
              </motion.span>{' '}
              <motion.span
                initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.23, ease: EASE_CURVE }}
                className="text-gradient-accent inline-block"
              >
                {settings.heroTitleAccent[lang]}
              </motion.span>
            </h1>

            {/* 3. Subtitle */}
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.34, ease: EASE_CURVE }}
              className="mt-5 max-w-[540px] text-[15.5px] leading-[1.65] text-[#9AA7B0] sm:mt-6 sm:text-[17px]"
            >
              {settings.heroSubtitle[lang]}
            </motion.p>

            {/* 4. CTA Buttons */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.44, ease: EASE_CURVE }}
              className="mt-7 grid grid-cols-1 gap-3 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-4"
            >
              <a
                href="#store"
                onClick={(e) => handleAnchorClick(e, '#store')}
                className="bg-gradient-accent inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full px-7 py-[14px] text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_8px_32px_rgba(45,212,191,0.35)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:text-[16px]"
              >
                {t.hero.primaryCta}
              </a>
              <a
                href="#portfolio"
                onClick={(e) => handleAnchorClick(e, '#portfolio')}
                className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-[14px] border border-white/[0.16] bg-transparent px-7 py-[14px] text-[15.5px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:text-[16px]"
              >
                {t.hero.secondaryCta}
              </a>
            </motion.div>
          </div>

          {/* Block 2: Arch Photo Frame & Floating Chips (Desktop right column spanning both rows, Mobile directly after CTAs) */}
          <div className="flex justify-center min-[900px]:col-start-2 min-[900px]:row-span-2 min-[900px]:row-start-1 min-[900px]:justify-end">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, delay: 0.25, ease: EASE_CURVE }}
              className="relative w-[min(420px,88vw)]"
            >
              {/* True-transparent portrait directly over the live Hero grid & teal glow (zero border, zero dark shadow) */}
              <div className="relative mx-auto aspect-[3/4] w-full max-w-[430px]">
                {/* Soft luminous teal rim-aura directly behind shoulders so dark hair/shirt separates cleanly from #0B0F14 */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[10%] top-[8%] bottom-[24%] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.16)_0%,rgba(34,211,238,0.06)_48%,transparent_74%)] blur-2xl"
                />

                {/* Bottom-only soft dissolve so crossed arms/torso melt naturally into #0B0F14 */}
                <div
                  className="relative h-full w-full"
                  style={{
                    WebkitMaskImage:
                      'linear-gradient(180deg, #000 0%, #000 84%, rgba(0, 0, 0, 0.55) 94%, transparent 100%)',
                    maskImage:
                      'linear-gradient(180deg, #000 0%, #000 84%, rgba(0, 0, 0, 0.55) 94%, transparent 100%)',
                  }}
                >
                  <img
                    src={imgSrc}
                    alt={t.hero.photoAlt}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (imgSrc !== sadikHeroPhoto) {
                        setImgSrc(sadikHeroPhoto);
                      }
                    }}
                    className="h-full w-full object-contain object-bottom"
                  />
                </div>
              </div>

              {/* Floating Chip 1: Top-Left (strictly synced to Site Settings Digital Products stat) */}
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
                transition={
                  prefersReducedMotion
                    ? undefined
                    : { duration: 5, repeat: Infinity, ease: 'easeInOut' }
                }
                className="hidden min-[380px]:flex items-center gap-2 rounded-[14px] border border-white/[0.08] bg-[#12181F]/95 px-3 py-2 shadow-[0_14px_34px_rgba(0,0,0,0.45)] backdrop-blur-md absolute top-[18%] left-1 sm:-left-5 sm:px-[14px] sm:py-[10px]"
              >
                <span aria-hidden="true" className="text-[14px] leading-none sm:text-[16px]">
                  🤖
                </span>
                <span className="font-display whitespace-nowrap text-[12px] font-semibold text-[#F4F1EA] tabular-nums sm:text-[14px]">
                  {digitalProductsChipLabel}
                </span>
              </motion.div>

              {/* Floating Chip 2: Bottom-Right */}
              <motion.div
                animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
                transition={
                  prefersReducedMotion
                    ? undefined
                    : { duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }
                }
                className="hidden min-[380px]:flex items-center gap-2 rounded-[14px] border border-white/[0.08] bg-[#12181F]/95 px-3 py-2 shadow-[0_14px_34px_rgba(0,0,0,0.45)] backdrop-blur-md absolute right-1 bottom-[10%] sm:-right-4 sm:px-[14px] sm:py-[10px]"
              >
                <span aria-hidden="true" className="text-[14px] leading-none sm:text-[16px]">
                  ⚡
                </span>
                <span className="font-display whitespace-nowrap text-[12px] font-semibold text-[#F4F1EA] sm:text-[14px]">
                  {t.hero.chipAutoDelivery}
                </span>
              </motion.div>
            </motion.div>
          </div>

          {/* Block 3: Stats Row (Desktop below CTAs in left col, Mobile after Photo) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.58, ease: EASE_CURVE }}
            className="grid grid-cols-2 gap-x-6 gap-y-6 border-t border-white/[0.06] pt-8 min-[480px]:grid-cols-4 min-[900px]:col-start-1 min-[900px]:row-start-2"
          >
            {settings.stats.map((stat, index) => (
              <StatCounter key={`${stat.labelEn}-${index}`} stat={stat} lang={lang} />
            ))}
          </motion.div>
        </div>
      </div>

      {/* Centered Scroll Indicator (Desktop only, in-flow below grid with zero overlap) */}
      <div className="relative z-10 mt-8 hidden justify-center min-[900px]:flex">
        <a
          href="#services"
          onClick={(e) => handleAnchorClick(e, '#services')}
          aria-label={t.hero.scrollDown}
          className="inline-flex flex-col items-center gap-1.5 text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-[18px] items-start justify-center rounded-full border border-current/70 pt-1.5"
          >
            <span className="h-1.5 w-0.5 rounded-full bg-current" />
          </span>
          <motion.span
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { y: [0, 6, 0] }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
            }
          >
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </a>
      </div>
    </section>
  );
}
