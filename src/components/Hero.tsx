import { motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import sadikHeroPhoto from '../assets/sadik-hero-final.png';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { useProducts } from '../context/ProductsContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { getOrAssignHeroVariant, trackPublicEvent } from '../services/brandSeoService';
import { subscribeToPublicMetrics } from '../services/proofMetricsService';
import { isAbVariantBReady } from '../types/brandSeoAnalytics';
import {
  normalizeMetricsVisibilityConfig,
  type PublicMetrics,
} from '../types/proofAndUpdates';
import { toBengaliDigits } from '../utils/format';

interface LiveCounterItem {
  id: string;
  value: number;
  labelBn: string;
  labelEn: string;
}

interface LiveMetricCounterProps {
  item: LiveCounterItem;
  lang: 'bn' | 'en';
  reducedMotion: boolean;
}

function LiveMetricCounter({ item, lang, reducedMotion }: LiveMetricCounterProps) {
  const [displayValue, setDisplayValue] = useState<number>(reducedMotion ? item.value : 0);

  useEffect(() => {
    if (reducedMotion || item.value <= 0) {
      setDisplayValue(item.value);
      return;
    }

    let frameId = 0;
    const durationMs = 700;
    const startTime = performance.now();
    const target = item.value;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [item.value, reducedMotion]);

  const label = lang === 'bn' ? item.labelBn : item.labelEn;
  const formatted = lang === 'bn' ? toBengaliDigits(displayValue) : String(displayValue);

  return (
    <div className="min-w-0" data-metric-id={item.id}>
      <div className="font-display text-[30px] font-extrabold leading-tight text-[#F4F1EA] tabular-nums">
        <span>{formatted}</span>
      </div>
      <p className="mt-1 text-[13px] leading-snug text-[#9AA7B0]">{label}</p>
    </div>
  );
}

export function Hero() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { projects } = useProjects();
  const { products } = useProducts();
  const { payverify } = usePayVerifySettings();
  const { scrollTo } = useSmoothScroll();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const customPhoto = settings.heroPhotoUrl?.trim() || '';
  const [imgSrc, setImgSrc] = useState<string>(customPhoto || sadikHeroPhoto);
  const [heroVariant] = useState(() => getOrAssignHeroVariant());
  const [publicMetrics, setPublicMetrics] = useState<PublicMetrics>({
    totalOrders: 0,
    deliveredOrders: 0,
    updatedAt: null,
  });

  useEffect(() => {
    setImgSrc(customPhoto || sadikHeroPhoto);
  }, [customPhoto]);

  useEffect(() => {
    const unsub = subscribeToPublicMetrics(setPublicMetrics);
    return () => unsub();
  }, []);

  useEffect(() => {
    void trackPublicEvent({
      eventType: 'view',
      pagePath: '/',
      targetId: 'hero',
      targetLabel: `Hero ${heroVariant}`,
      dedupeSessionKey: 'hero-home',
    });
  }, [heroVariant]);

  const abConfig = settings.abHeroConfig;
  const useVariantB = heroVariant === 'B' && isAbVariantBReady(abConfig);

  const heroTitleA =
    useVariantB && (lang === 'bn' ? abConfig?.headlineABn : abConfig?.headlineAEn)
      ? lang === 'bn'
        ? abConfig!.headlineABn
        : abConfig!.headlineAEn
      : settings.heroTitleA[lang];

  const heroTitleAccent =
    useVariantB && (lang === 'bn' ? abConfig?.headlineAccentBn : abConfig?.headlineAccentEn)
      ? lang === 'bn'
        ? abConfig!.headlineAccentBn
        : abConfig!.headlineAccentEn
      : settings.heroTitleAccent[lang];

  const heroSubtitle =
    useVariantB && (lang === 'bn' ? abConfig?.subtitleBn : abConfig?.subtitleEn)
      ? lang === 'bn'
        ? abConfig!.subtitleBn
        : abConfig!.subtitleEn
      : settings.heroSubtitle[lang];

  const primaryCtaLabel =
    useVariantB && (lang === 'bn' ? abConfig?.primaryCtaBn : abConfig?.primaryCtaEn)
      ? lang === 'bn'
        ? abConfig!.primaryCtaBn
        : abConfig!.primaryCtaEn
      : t.hero.primaryCta;

  const handleAnchorClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault();
    if (href === '#store') {
      void trackPublicEvent({
        eventType: 'cta_click',
        pagePath: '/',
        targetId: 'hero-primary-cta',
        targetLabel: primaryCtaLabel,
      });
    }
    scrollTo(href);
  };

  const activeProjectsCount = useMemo(
    () => projects.filter((p) => p.active).length,
    [projects]
  );
  const activeProductsCount = useMemo(
    () => products.filter((p) => p.active).length,
    [products]
  );

  const hasAutoDeliveredPaidProduct =
    payverify.enabled &&
    products.some(
      (p) => p.active && Number.isFinite(p.price) && p.price > 0 && p.deliveryType !== 'manual'
    );

  const metricsConfig = useMemo(
    () => normalizeMetricsVisibilityConfig(settings.metricsConfig),
    [settings.metricsConfig]
  );

  const visibleCounters = useMemo<LiveCounterItem[]>(() => {
    const items: LiveCounterItem[] = [];

    if (
      metricsConfig.showTotalOrders &&
      (!metricsConfig.hideZeroSales || publicMetrics.totalOrders > 0)
    ) {
      items.push({
        id: 'total-orders',
        value: publicMetrics.totalOrders,
        labelBn: 'মোট অর্ডার',
        labelEn: 'Total Orders',
      });
    }

    if (
      metricsConfig.showDeliveredOrders &&
      (!metricsConfig.hideZeroSales || publicMetrics.deliveredOrders > 0)
    ) {
      items.push({
        id: 'delivered-orders',
        value: publicMetrics.deliveredOrders,
        labelBn: 'ডেলিভারি সম্পন্ন',
        labelEn: 'Delivered',
      });
    }

    if (metricsConfig.showProducts) {
      items.push({
        id: 'products',
        value: activeProductsCount,
        labelBn: 'প্রোডাক্ট',
        labelEn: 'Products',
      });
    }

    if (metricsConfig.showProjects) {
      items.push({
        id: 'projects',
        value: activeProjectsCount,
        labelBn: 'প্রজেক্ট',
        labelEn: 'Projects',
      });
    }

    return items;
  }, [metricsConfig, publicMetrics, activeProductsCount, activeProjectsCount]);

  const digitalProductsChipLabel =
    lang === 'bn'
      ? `${toBengaliDigits(activeProductsCount)} ডিজিটাল প্রোডাক্ট`
      : `${activeProductsCount} Digital Products`;

  const statsGridColsClass =
    visibleCounters.length <= 2
      ? 'grid-cols-2'
      : visibleCounters.length === 3
        ? 'grid-cols-2 min-[480px]:grid-cols-3'
        : 'grid-cols-2 min-[480px]:grid-cols-4';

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
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/[0.06] bg-[#12181F] px-4 py-2 text-[13px] font-medium text-[#F4F1EA]">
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
            </div>

            {/* 2. Headline */}
            <h1 className="font-display mt-5 text-[clamp(2.05rem,6.5vw,4.3rem)] font-extrabold leading-[1.1] tracking-[-0.02em] text-[#F4F1EA] [text-wrap:balance] sm:mt-6 sm:leading-[1.08]">
              <span className="inline-block">{heroTitleA}</span>{' '}
              <span className="text-gradient-accent inline-block">{heroTitleAccent}</span>
            </h1>

            {/* 3. Subtitle */}
            <p className="mt-5 max-w-[540px] text-[15.5px] leading-[1.65] text-[#9AA7B0] sm:mt-6 sm:text-[17px]">
              {heroSubtitle}
            </p>

            {/* 4. CTA Buttons */}
            <div className="mt-7 grid grid-cols-1 gap-3 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-4">
              <a
                href="#store"
                onClick={(e) => handleAnchorClick(e, '#store')}
                className="bg-gradient-accent inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full px-7 py-[14px] text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_8px_32px_rgba(45,212,191,0.35)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:text-[16px]"
              >
                {primaryCtaLabel}
              </a>
              <a
                href="#portfolio"
                onClick={(e) => handleAnchorClick(e, '#portfolio')}
                className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-[14px] border border-white/[0.16] bg-transparent px-7 py-[14px] text-[15.5px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:text-[16px]"
              >
                {t.hero.secondaryCta}
              </a>
            </div>
          </div>

          {/* Block 2: Arch Photo Frame & Floating Chips */}
          <div className="flex justify-center min-[900px]:col-start-2 min-[900px]:row-span-2 min-[900px]:row-start-1 min-[900px]:justify-end">
            <div className="relative w-[min(420px,88vw)]">
              <div className="relative mx-auto aspect-[3/4] w-full max-w-[430px]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[10%] top-[8%] bottom-[24%] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.16)_0%,rgba(34,211,238,0.06)_48%,transparent_74%)] blur-2xl"
                />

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
                    fetchPriority="high"
                    decoding="async"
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

              {/* Floating Chip 1: Top-Left (strictly synced to live active products count) */}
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
                  {hasAutoDeliveredPaidProduct ? '⚡' : '💬'}
                </span>
                <span className="font-display whitespace-nowrap text-[12px] font-semibold text-[#F4F1EA] sm:text-[14px]">
                  {hasAutoDeliveredPaidProduct ? t.hero.chipAutoDelivery : t.hero.chipDirectSupport}
                </span>
              </motion.div>
            </div>
          </div>

          {/* Block 3: Live Real-Data Metrics Counters (zero sales hidden by default, owner-toggleable) */}
          {visibleCounters.length > 0 && (
            <div
              className={`grid gap-x-6 gap-y-6 border-t border-white/[0.06] pt-8 min-[900px]:col-start-1 min-[900px]:row-start-2 ${statsGridColsClass}`}
            >
              {visibleCounters.map((item) => (
                <LiveMetricCounter
                  key={item.id}
                  item={item}
                  lang={lang}
                  reducedMotion={prefersReducedMotion}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Centered Scroll Indicator */}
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
