import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, Layers, MessageCircle, Zap } from 'lucide-react';
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { useProducts } from '../context/ProductsContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { getOrAssignHeroVariant, trackPublicEvent } from '../services/brandSeoService';
import { isAbVariantBReady } from '../types/brandSeoAnalytics';
import { toBengaliDigits } from '../utils/format';
import { isLiteModeActive, subscribeLiteMode } from '../utils/performanceMode';

function HeroScene3DFallback({ onError }: { onError?: () => void }) {
  useEffect(() => {
    onError?.();
  }, [onError]);
  return <></>;
}

const LazyHeroScene3D = lazy(async () => {
  try {
    const mod = await import('./HeroScene3D');
    return { default: mod.HeroScene3D };
  } catch {
    // Retry once in case the dev server or network had a brief hiccup during HMR/restart
    await new Promise((resolve) => window.setTimeout(resolve, 250));
    try {
      const mod = await import('./HeroScene3D');
      return { default: mod.HeroScene3D };
    } catch {
      return { default: HeroScene3DFallback };
    }
  }
});

class Hero3DErrorBoundary extends Component<
  { onError?: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const HERO_DEFAULT_WEBP = '/images/sadik-hero.webp';
const HERO_DEFAULT_SRCSET = '/images/sadik-hero-560.webp 560w, /images/sadik-hero.webp 800w';
const HERO_IMAGE_SIZES = '(max-width: 480px) 92vw, 430px';
const HERO_BLUR_PLACEHOLDER =
  'data:image/webp;base64,UklGRhwCAABXRUJQVlA4WAoAAAAQAAAAFwAAHwAAQUxQSH8BAAANmS5E9D9AsY0kSZJk7ln36C/t4brS7Z6elSFiAiaAQCAex3Ho9fGXv32ojsdRCACKmnlh9Krf/GkQARWAUOiIunQhrorRCBCgAAKXNFBM1QQwAQCKCVwXVBFVDwEBAKpBSRAUgReOiBIADOoCEMDEBAJA/E9QlAojXBFRiut/gqTrARQGikJNAUCMcD3mIeH/AeGrEFdNKBRXVE0A+l9gSiVNXYdCpYECodAxgiKmcETMCJpAFHTMpatwVEDSABEoBCbihSrEoSngCkRUxBVzTbx+J6Cqjo+YOFQxuHRhDkkCKh6vUAnSzEegAtBVgarjmLqE63WFKqowdRUCNQPF6yVFVERAwqsiIhR6XZiIIxBADGpQEyFJFwoRACDEhC5oYi6VVIHvwtRVExAEHMIvxsQFxQA6pn5BwEDHFROlws8KDVS6BEUofgpJqqiPUEGFnwUhhPp4VOiY0jfFQHjE8QHEMaXQl5CEmiMGAAIhfFUMSo8CVAFAoS8xUVOAAABWUDggdgAAAFAFAJ0BKhgAIAA/AWyvT6smJCIoDVFgIAlAF2ZrIC4EoaNwtmHhsrb/oQdKnTZIRaI8AAD+2SpCLKKS9QPQtwJbRatOQniX+t1XJAc+jR97q4dq8+NDCMNn2XNx2g4eJctSpmzw3NPjoT5ZwNTGKZ356wAAAAA=';

const KINETIC_EASE = [0.22, 1, 0.36, 1] as const;

interface MagneticButtonProps {
  href: string;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  className: string;
  disabled: boolean;
  children: ReactNode;
}

function MagneticAnchor({ href, onClick, className, disabled, children }: MagneticButtonProps) {
  const ref = useRef<HTMLAnchorElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (event: MouseEvent<HTMLAnchorElement>) => {
    if (disabled || !ref.current) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return;
    }
    const rect = ref.current.getBoundingClientRect();
    const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setOffset({
      x: Math.max(-6, Math.min(6, relX * 5.5)),
      y: Math.max(-5, Math.min(5, relY * 4.5)),
    });
  };

  const handleLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  return (
    <motion.a
      ref={ref}
      href={href}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      animate={disabled ? undefined : { x: offset.x, y: offset.y }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24, mass: 0.5 }}
      className={className}
    >
      {children}
    </motion.a>
  );
}

interface KineticHeadlineWordsProps {
  text: string;
  startIndex: number;
  className?: string;
  reducedMotion: boolean;
}

function KineticHeadlineWords({
  text,
  startIndex,
  className = '',
  reducedMotion,
}: KineticHeadlineWordsProps) {
  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean), [text]);
  if (words.length === 0) return null;

  return (
    <>
      {words.map((word, idx) => {
        const delay = (startIndex + idx) * 0.085;
        if (reducedMotion) {
          return (
            <span key={`${word}-${idx}`} className={`inline-block ${className}`}>
              {word}
              {idx < words.length - 1 ? '\u00A0' : ''}
            </span>
          );
        }
        return (
          <span
            key={`${word}-${idx}`}
            className="inline-block overflow-hidden align-bottom pb-[0.16em] -mb-[0.16em]"
          >
            <motion.span
              initial={{ y: '112%', opacity: 0, scale: 0.985 }}
              animate={{ y: '0%', opacity: 1, scale: 1 }}
              transition={{ duration: 0.68, delay, ease: KINETIC_EASE }}
              className={`inline-block origin-bottom will-change-transform ${className}`}
            >
              {word}
              {idx < words.length - 1 ? '\u00A0' : ''}
            </motion.span>
          </span>
        );
      })}
    </>
  );
}

interface HeroStatCountProps {
  target: number;
  lang: 'bn' | 'en';
  instant: boolean;
}

/**
 * Always renders the exact live single-source number in DOM and aria-label so
 * there is never a mid-count-up mismatch (e.g. 5/3 instead of 10/6). Uses a
 * subtle kinetic vertical settle on mount (static under reduced motion).
 */
function HeroStatCount({ target, lang, instant }: HeroStatCountProps) {
  const display = lang === 'bn' ? toBengaliDigits(target) : String(target);

  if (instant) {
    return (
      <span data-stat-value={target} aria-label={display}>
        {display}
      </span>
    );
  }

  return (
    <span className="inline-block overflow-hidden align-bottom">
      <motion.span
        data-stat-value={target}
        aria-label={display}
        initial={{ y: '75%', opacity: 0.25 }}
        animate={{ y: '0%', opacity: 1 }}
        transition={{ duration: 0.56, ease: KINETIC_EASE }}
        className="inline-block will-change-transform"
      >
        {display}
      </motion.span>
    </span>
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

  const sectionRef = useRef<HTMLElement | null>(null);
  const portraitFrameRef = useRef<HTMLDivElement | null>(null);
  const portraitGlareRef = useRef<HTMLDivElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const tiltRafRef = useRef<number>(0);
  const currentTiltRef = useRef<{ rx: number; ry: number }>({ rx: 1.2, ry: -2.4 });

  const customPhoto = settings.heroPhotoUrl?.trim() || '';
  const [imgSrc, setImgSrc] = useState<string>(customPhoto || HERO_DEFAULT_WEBP);
  const [heroLoaded, setHeroLoaded] = useState(false);
  const [heroVariant] = useState(() => getOrAssignHeroVariant());

  // Lazy-mount WebGL strictly AFTER first paint so text + photo appear instantaneously
  const [shouldMount3D, setShouldMount3D] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(() => isLiteModeActive());

  useEffect(() => {
    return subscribeLiteMode((isLite) => {
      if (isLite) setWebglFailed(true);
    });
  }, []);

  useEffect(() => {
    setImgSrc(customPhoto || HERO_DEFAULT_WEBP);
    if (heroImgRef.current?.complete && heroImgRef.current.naturalWidth > 0) {
      setHeroLoaded(true);
    }
  }, [customPhoto]);

  useEffect(() => {
    if (prefersReducedMotion || isLiteModeActive()) return;
    let cancelled = false;
    let idleId = 0;
    let timerId = 0;

    const triggerMount = () => {
      if (!cancelled) {
        setShouldMount3D(true);
      }
    };

    const rafId = requestAnimationFrame(() => {
      const w = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof w.requestIdleCallback === 'function') {
        idleId = w.requestIdleCallback(triggerMount, { timeout: 220 });
      } else {
        timerId = window.setTimeout(triggerMount, 80);
      }
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      const w = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleId && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId);
      }
      window.clearTimeout(timerId);
    };
  }, [prefersReducedMotion]);

  // Smooth spring-like 3D tilt driver for portrait frame + diagonal specular glare tracking
  const applyPortraitTilt = useCallback(() => {
    const el = portraitFrameRef.current;
    if (!el) return;

    const hasInput = Math.abs(pointerRef.current.x) > 0.005 || Math.abs(pointerRef.current.y) > 0.005;
    // Gentle resting 3D angle on desktop so depth is unmistakably readable even before pointer move
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
    const restRx = isDesktop ? 1.4 : 0;
    const restRy = isDesktop ? -2.8 : 0;

    const targetRx = hasInput ? -pointerRef.current.y * 8 : restRx;
    const targetRy = hasInput ? pointerRef.current.x * 8.5 : restRy;

    const cur = currentTiltRef.current;
    cur.rx += (targetRx - cur.rx) * 0.16;
    cur.ry += (targetRy - cur.ry) * 0.16;

    el.style.transform = `perspective(960px) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg)`;
    if (portraitGlareRef.current) {
      const gx = hasInput ? 50 + pointerRef.current.x * 42 : 34;
      const gy = hasInput ? 38 + pointerRef.current.y * 38 : 26;
      portraitGlareRef.current.style.setProperty('--glare-x', `${gx.toFixed(1)}%`);
      portraitGlareRef.current.style.setProperty('--glare-y', `${gy.toFixed(1)}%`);
      const intensity = hasInput
        ? Math.min(1, 0.24 + Math.hypot(pointerRef.current.x, pointerRef.current.y) * 0.92)
        : isDesktop
          ? 0.26
          : 0.14;
      portraitGlareRef.current.style.opacity = intensity.toFixed(2);
    }

    if (Math.abs(targetRx - cur.rx) > 0.03 || Math.abs(targetRy - cur.ry) > 0.03) {
      tiltRafRef.current = requestAnimationFrame(applyPortraitTilt);
    } else {
      tiltRafRef.current = 0;
    }
  }, []);

  const kickTiltLoop = useCallback(() => {
    if (prefersReducedMotion) return;
    if (!tiltRafRef.current) {
      tiltRafRef.current = requestAnimationFrame(applyPortraitTilt);
    }
  }, [applyPortraitTilt, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion) {
      if (portraitFrameRef.current) {
        portraitFrameRef.current.style.transform = 'none';
      }
      if (portraitGlareRef.current) {
        portraitGlareRef.current.style.opacity = '0';
      }
      return;
    }
    const section = sectionRef.current;
    if (!section) return;

    // Seed initial subtle depth angle immediately on mount
    kickTiltLoop();

    const onPointerMove = (event: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || rect.bottom < 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
      kickTiltLoop();
    };

    const onPointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
      kickTiltLoop();
    };

    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      const rect = section.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((touch.clientY - rect.top) / rect.height) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx * 0.85));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny * 0.5));
      kickTiltLoop();
    };

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma === null || event.beta === null) return;
      const nx = Math.max(-1, Math.min(1, event.gamma / 28));
      const ny = Math.max(-1, Math.min(1, (event.beta - 45) / 32));
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
      kickTiltLoop();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });
    section.addEventListener('touchmove', onTouchMove, { passive: true });

    // Only attach passive deviceorientation when it doesn't require an iOS permission dialog
    const canListenOrientation =
      typeof window !== 'undefined' &&
      'DeviceOrientationEvent' in window &&
      typeof (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> })
        .requestPermission !== 'function';
    if (canListenOrientation) {
      window.addEventListener('deviceorientation', onOrientation, { passive: true });
    }

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      section.removeEventListener('touchmove', onTouchMove);
      if (canListenOrientation) {
        window.removeEventListener('deviceorientation', onOrientation);
      }
      if (tiltRafRef.current) {
        cancelAnimationFrame(tiltRafRef.current);
        tiltRafRef.current = 0;
      }
    };
  }, [kickTiltLoop, prefersReducedMotion]);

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

  const titleAWordCount = useMemo(
    () => heroTitleA.trim().split(/\s+/).filter(Boolean).length,
    [heroTitleA]
  );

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

  const digitalProductsBadgeLabel =
    lang === 'bn'
      ? `${toBengaliDigits(activeProductsCount)} ডিজিটাল প্রোডাক্ট`
      : `${activeProductsCount} Digital Products`;

  const supportBadgeLabel = hasAutoDeliveredPaidProduct
    ? t.hero.chipAutoDelivery
    : t.hero.chipDirectSupport;

  const statsLabels =
    lang === 'bn'
      ? {
          products: 'ডিজিটাল প্রোডাক্ট',
          projects: 'প্রজেক্ট সম্পন্ন',
          support: 'সরাসরি সাপোর্ট',
          supportVal: '২৪/৭',
        }
      : {
          products: 'Digital Products',
          projects: 'Projects Built',
          support: 'Direct Support',
          supportVal: '24/7',
        };

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative flex flex-col justify-center overflow-x-clip bg-[#0B0F14] pt-[84px] pb-8 sm:pt-[96px] sm:pb-10 lg:min-h-[calc(100svh-126px)] lg:pt-[88px] lg:pb-8"
    >
      {/* Static atmospheric gradient + architectural grid fallback poster (instant first paint, reduced-motion & no-WebGL) */}
      <div aria-hidden="true" className="hero-static-mesh pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="hero-grid-pattern pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_82%_78%_at_52%_42%,#000_48%,transparent_100%)]"
      />

      {/* Lazy-loaded Three.js WebGL 3D background (fades in smoothly after first paint) */}
      {shouldMount3D && !prefersReducedMotion && !webglFailed && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700 ease-out ${
            sceneReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Hero3DErrorBoundary onError={() => setWebglFailed(true)}>
            <Suspense fallback={null}>
              <LazyHeroScene3D
                pointerRef={pointerRef}
                containerRef={sectionRef}
                onReady={() => setSceneReady(true)}
                onError={() => setWebglFailed(true)}
              />
            </Suspense>
          </Hero3DErrorBoundary>
        </div>
      )}

      {/* Subtle calibrated readability scrims on left (copy) and bottom (ticker seam) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-r from-[#0B0F14]/82 via-[#0B0F14]/42 to-transparent lg:from-[#0B0F14]/78 lg:via-[#0B0F14]/28 lg:to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-32 bg-gradient-to-t from-[#0B0F14] via-[#0B0F14]/70 to-transparent"
      />

      {/* Main Content Container */}
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5 lg:py-4">
        <div className="grid grid-cols-1 items-center gap-y-8 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:gap-x-12 lg:gap-y-0">
          {/* LEFT COLUMN (55% on desktop): Eyebrow Pill, Kinetic Headline, Subcopy, Magnetic CTAs, Divided 3-Stat Row */}
          <div className="min-w-0">
            {/* Eyebrow pill (availability / support — admin editable) */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: KINETIC_EASE }}
              className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/[0.11] bg-[#12181F]/90 px-3.5 py-1.5 text-[12.5px] font-medium text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:px-4 sm:py-2 sm:text-[13px]"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2DD4BF] shadow-[0_0_8px_rgba(45,212,191,0.85)]"
              />
              <span className="truncate">{settings.heroBadge[lang]}</span>
            </motion.div>

            {/* Giant Kinetic Word-by-Word Masked Headline */}
            <h1 className="font-display mt-5 text-[clamp(2.2rem,6.4vw,4.35rem)] font-extrabold leading-[1.09] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance] sm:mt-6 sm:leading-[1.06]">
              <KineticHeadlineWords
                text={heroTitleA}
                startIndex={0}
                reducedMotion={prefersReducedMotion}
              />
              {heroTitleA.trim() && heroTitleAccent.trim() ? ' ' : ''}
              <KineticHeadlineWords
                text={heroTitleAccent}
                startIndex={titleAWordCount}
                className="text-gradient-shift"
                reducedMotion={prefersReducedMotion}
              />
            </h1>

            {/* Concise Subcopy (admin editable, clean 2-line desktop measure) */}
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.24, ease: KINETIC_EASE }}
              className="mt-4 max-w-[46ch] text-[15px] leading-[1.6] text-[#9AA7B0] [text-wrap:balance] sm:mt-5 sm:max-w-[520px] sm:text-[16.5px]"
            >
              {heroSubtitle}
            </motion.p>

            {/* Magnetic CTA Row */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.34, ease: KINETIC_EASE }}
              className="mt-6 grid grid-cols-1 gap-3 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5"
            >
              <MagneticAnchor
                href="#store"
                onClick={(e) => handleAnchorClick(e, '#store')}
                disabled={prefersReducedMotion}
                className="bg-gradient-accent btn-shine inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-7 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_10px_30px_rgba(45,212,191,0.3)] transition-shadow duration-200 hover:shadow-[0_14px_36px_rgba(34,211,238,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:text-[15.5px]"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </MagneticAnchor>

              <MagneticAnchor
                href="#portfolio"
                onClick={(e) => handleAnchorClick(e, '#portfolio')}
                disabled={prefersReducedMotion}
                className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full border border-white/[0.15] bg-[#12181F]/85 px-7 py-3 text-[15px] font-semibold text-[#F4F1EA] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 hover:border-[#2DD4BF]/70 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:text-[15.5px]"
              >
                {t.hero.secondaryCta}
              </MagneticAnchor>
            </motion.div>

            {/* Redesigned Stats Row — NO Total Orders, reserved height, crisp dividers, tight 2-line mobile labels */}
            <div className="mt-7 grid min-h-[72px] grid-cols-3 divide-x divide-white/[0.08] border-t border-white/[0.08] pt-6 sm:mt-9 sm:min-h-[68px] lg:mt-10">
              <div className="min-w-0 pr-2.5 sm:pr-5" data-metric-id="products">
                <div className="font-display text-[23px] font-extrabold leading-none text-[#F4F1EA] tabular-nums sm:text-[30px]">
                  <HeroStatCount
                    target={activeProductsCount}
                    lang={lang}
                    instant={prefersReducedMotion}
                  />
                </div>
                <p className="mt-2 line-clamp-2 text-[11px] leading-[1.3] text-[#9AA7B0] [text-wrap:balance] sm:line-clamp-none sm:truncate sm:text-[13px] sm:leading-snug">
                  {statsLabels.products}
                </p>
              </div>

              <div className="min-w-0 px-2.5 sm:px-5" data-metric-id="projects">
                <div className="font-display text-[23px] font-extrabold leading-none text-[#F4F1EA] tabular-nums sm:text-[30px]">
                  <HeroStatCount
                    target={activeProjectsCount}
                    lang={lang}
                    instant={prefersReducedMotion}
                  />
                </div>
                <p className="mt-2 line-clamp-2 text-[11px] leading-[1.3] text-[#9AA7B0] [text-wrap:balance] sm:line-clamp-none sm:truncate sm:text-[13px] sm:leading-snug">
                  {statsLabels.projects}
                </p>
              </div>

              <div className="min-w-0 pl-2.5 sm:pl-5" data-metric-id="support">
                <div className="font-display text-[23px] font-extrabold leading-none text-[#F4F1EA] tabular-nums sm:text-[30px]">
                  {statsLabels.supportVal}
                </div>
                <p className="mt-2 line-clamp-2 text-[11px] leading-[1.3] text-[#9AA7B0] [text-wrap:balance] sm:line-clamp-none sm:truncate sm:text-[13px] sm:leading-snug">
                  {statsLabels.support}
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (45% on desktop): Portrait inside 3D Tilt Glass Depth Frame */}
          <div className="flex justify-center lg:justify-end">
            <div className="portrait-float relative w-full max-w-[min(410px,calc(100vw-32px))] lg:max-w-[420px]">
              {/* Soft teal-cyan ambient glow behind glass frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-[36px] bg-[radial-gradient(circle_at_55%_42%,rgba(45,212,191,0.20)_0%,rgba(34,211,238,0.07)_46%,transparent_76%)]"
              />

              {/* Interactive 3D Tilt Depth Frame Wrapper */}
              <div
                ref={portraitFrameRef}
                className="relative will-change-transform"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {/* Offset depth backplate for subtle layered dimensionality */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-2.5 -bottom-2.5 inset-x-3 top-3 hidden rounded-[28px] border border-[#2DD4BF]/18 bg-[#0E141B]/60 sm:block"
                />

                {/* Layered Gradient Border Glass Frame (unclipped parent so floating badges separate in 3D Z-space) */}
                <div
                  className="relative rounded-[28px] bg-gradient-to-br from-[#2DD4BF]/55 via-white/[0.1] to-[#22D3EE]/38 p-[1px] shadow-[0_28px_78px_rgba(0,0,0,0.66)]"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[27px] bg-gradient-to-b from-[#131A22]/90 via-[#0E141B]/88 to-[#0B0F14]/96 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                    {/* Subtle internal radial spotlight illuminating silhouette behind subject */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_72%_60%_at_52%_36%,rgba(45,212,191,0.19)_0%,rgba(34,211,238,0.06)_48%,transparent_78%)]"
                    />

                    {/* Subtle architectural corner registration hairlines */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3.5 left-3.5 h-3.5 w-3.5 rounded-tl-[6px] border-t border-l border-[#2DD4BF]/55"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3.5 right-3.5 h-3.5 w-3.5 rounded-tr-[6px] border-t border-r border-[#22D3EE]/45"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3.5 left-3.5 h-3.5 w-3.5 rounded-bl-[6px] border-b border-l border-[#E9A426]/45"
                    />

                    {/* Portrait Media (exact Prompt 25 WebP optimization preserved) */}
                    <div
                      className="relative h-full w-full pt-3"
                      style={{
                        WebkitMaskImage:
                          'linear-gradient(180deg, #000 0%, #000 84%, rgba(0, 0, 0, 0.72) 94%, transparent 100%)',
                        maskImage:
                          'linear-gradient(180deg, #000 0%, #000 84%, rgba(0, 0, 0, 0.72) 94%, transparent 100%)',
                      }}
                    >
                      {!heroLoaded && imgSrc === HERO_DEFAULT_WEBP && (
                        <img
                          src={HERO_BLUR_PLACEHOLDER}
                          alt=""
                          aria-hidden="true"
                          width={800}
                          height={1071}
                          className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-contain object-bottom opacity-70 blur-xl"
                        />
                      )}
                      <img
                        ref={heroImgRef}
                        src={imgSrc}
                        srcSet={imgSrc === HERO_DEFAULT_WEBP ? HERO_DEFAULT_SRCSET : undefined}
                        sizes={imgSrc === HERO_DEFAULT_WEBP ? HERO_IMAGE_SIZES : undefined}
                        alt={t.hero.photoAlt}
                        width={800}
                        height={1071}
                        loading="eager"
                        fetchPriority="high"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onLoad={() => setHeroLoaded(true)}
                        onError={() => {
                          if (imgSrc !== HERO_DEFAULT_WEBP) {
                            setImgSrc(HERO_DEFAULT_WEBP);
                          } else {
                            setHeroLoaded(true);
                          }
                        }}
                        className={`relative h-full w-full object-contain object-bottom transition-opacity duration-300 ${
                          heroLoaded ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    </div>

                    {/* Soft lower glass vignette anchoring badges & portrait seamlessly */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B0F14]/92 via-[#0B0F14]/40 to-transparent"
                    />
                    {/* Dynamic specular diagonal glare sheen synced to pointer tilt */}
                    <div
                      ref={portraitGlareRef}
                      aria-hidden="true"
                      className="glass-specular-glare pointer-events-none absolute inset-0 z-10 opacity-0"
                    />
                  </div>

                  {/* Floating Glass Badge 1 — placed lower-left in true 3D Z-space, NEVER covering face */}
                  <motion.div
                    animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : { duration: 5.2, repeat: Infinity, ease: 'easeInOut' }
                    }
                    style={{ transform: 'translateZ(36px)' }}
                    className="absolute bottom-[56px] left-3 z-20 flex items-center gap-2 rounded-[14px] border border-white/[0.16] bg-[#0E141B]/95 px-3 py-2 shadow-[0_18px_36px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.16)] sm:bottom-[64px] sm:-left-3 sm:px-3.5 sm:py-2"
                  >
                    <Layers
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF] sm:h-4 sm:w-4"
                    />
                    <span className="font-display whitespace-nowrap text-[11.5px] font-semibold text-[#F4F1EA] tabular-nums sm:text-[12.5px]">
                      {digitalProductsBadgeLabel}
                    </span>
                  </motion.div>

                  {/* Floating Glass Badge 2 — placed bottom-right in true 3D Z-space, NEVER covering face */}
                  <motion.div
                    animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : { duration: 6.1, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }
                    }
                    style={{ transform: 'translateZ(46px)' }}
                    className="absolute right-3 bottom-3 z-20 flex items-center gap-2 rounded-[14px] border border-white/[0.16] bg-[#0E141B]/95 px-3 py-2 shadow-[0_18px_36px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.16)] sm:-right-3 sm:bottom-4 sm:px-3.5 sm:py-2"
                  >
                    {hasAutoDeliveredPaidProduct ? (
                      <Zap
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[#E9A426] sm:h-4 sm:w-4"
                      />
                    ) : (
                      <MessageCircle
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[#22D3EE] sm:h-4 sm:w-4"
                      />
                    )}
                    <span className="font-display whitespace-nowrap text-[11.5px] font-semibold text-[#F4F1EA] sm:text-[12.5px]">
                      {supportBadgeLabel}
                    </span>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Centered Animated Scroll Cue (desktop tall viewports only so it never overlaps ticker) */}
      <div className="relative z-10 mt-5 hidden justify-center lg:[@media(min-height:740px)]:flex">
        <a
          href="#services"
          onClick={(e) => handleAnchorClick(e, '#services')}
          aria-label={t.hero.scrollDown}
          className="inline-flex flex-col items-center gap-1 text-[#9AA7B0]/80 transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-[16px] items-start justify-center rounded-full border border-current/60 pt-1"
          >
            <span className="h-1.5 w-0.5 rounded-full bg-current" />
          </span>
          <motion.span
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { y: [0, 4, 0] }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
            }
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </motion.span>
        </a>
      </div>
    </section>
  );
}
