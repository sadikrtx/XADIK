import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Bell,
  CalendarCheck,
  Check,
  ExternalLink,
  Home,
  LayoutGrid,
  Maximize2,
  Play,
  RotateCcw,
  UserRound,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { getProjectMonogram } from '../types/project';
import { MOTION_EASE, useIsStaticMotion } from './MotionPrimitives';
import {
  ProjectMedia,
  resolveProductVisualPalette,
  sanitizeProjectImageUrl,
} from './ProjectVisual';
import { sanitizeExternalUrl } from './SocialIcons';

const EMBED_TIMEOUT_MS = 8500;
const MAX_TILT_DEG = 8;
const BAR_HEIGHTS = [38, 62, 46, 80, 56, 72, 96, 78];

export interface LiveDemoPhoneFrameProps {
  productName: string;
  productSlug?: string;
  tagline?: string;
  demoUrl?: string;
  posterUrl?: string;
  fallbackImageUrl?: string;
  features?: string[];
  badgeText?: string;
  compact?: boolean;
  showPosterTagline?: boolean;
}

type FramePhase = 'poster' | 'loading' | 'loaded' | 'blocked';

function toBengaliDigits(num: number): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

/** Deterministic illustrative mock counters per product key (clearly labelled as UI Preview / নমুনা) */
function getMockPreviewSeed(key: string): { amount: number; orders: number } {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 10000;
  }
  const amount = 4200 + (hash % 8) * 1150;
  const orders = 12 + (hash % 17);
  return { amount, orders };
}

export function LiveDemoPhoneFrame({
  productName,
  productSlug,
  tagline,
  demoUrl,
  posterUrl,
  fallbackImageUrl,
  features = [],
  badgeText,
  compact = false,
  showPosterTagline = true,
}: LiveDemoPhoneFrameProps) {
  const { lang } = useLanguage();
  const { openDemoModal } = useDemoBooking();
  const prefersReducedMotion = useReducedMotion();
  const staticMotion = useIsStaticMotion();

  const safeDemoUrl = sanitizeExternalUrl(demoUrl);
  const safePosterUrl =
    sanitizeProjectImageUrl(posterUrl) || sanitizeProjectImageUrl(fallbackImageUrl) || '';
  const palette = resolveProductVisualPalette(productSlug, productName, 'cyan');
  const monogram = getProjectMonogram(productName);
  const cleanFeatures = features
    .map((f) => f.trim())
    .filter((f) => f.length > 0)
    .slice(0, 3);

  const mockSeed = useMemo(
    () => getMockPreviewSeed(productSlug || productName),
    [productSlug, productName]
  );

  const [phase, setPhase] = useState<FramePhase>('poster');
  const [reloadKey, setReloadKey] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [inView, setInView] = useState(true);
  const [isGlaring, setIsGlaring] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [activeNavIdx, setActiveNavIdx] = useState(0);
  const [mockAmount, setMockAmount] = useState(() => (staticMotion ? mockSeed.amount : 0));
  const [mockOrders, setMockOrders] = useState(() => (staticMotion ? mockSeed.orders : 0));

  const rootRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const clearLoadTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Pause all screen preview loops when phone scrolls off-screen
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Reset cleanly whenever product or demo URL changes — never pre-loads iframe
  useEffect(() => {
    clearLoadTimer();
    setPhase('poster');
    setReloadKey(0);
    setFullscreenOpen(false);
    setActiveNavIdx(0);
    setToastVisible(false);
  }, [safeDemoUrl, productName, clearLoadTimer]);

  useEffect(() => {
    return () => clearLoadTimer();
  }, [clearLoadTimer]);

  // One-shot mock preview counter count-up on mount / product switch
  useEffect(() => {
    if (safePosterUrl) return;
    if (staticMotion || !inView) {
      setMockAmount(mockSeed.amount);
      setMockOrders(mockSeed.orders);
      return;
    }

    const duration = 680;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setMockAmount(Math.round(mockSeed.amount * (0.25 + 0.75 * eased)));
      setMockOrders(Math.round(mockSeed.orders * (0.25 + 0.75 * eased)));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mockSeed, safePosterUrl, staticMotion, inView]);

  // Gentle notification toast loop: slide down -> hold 2.5s -> slide out
  useEffect(() => {
    if (safePosterUrl || phase === 'loading' || phase === 'loaded' || staticMotion || !inView) {
      setToastVisible(false);
      return;
    }

    let showTimer: number | null = null;
    let hideTimer: number | null = null;
    let cycleTimer: number | null = null;

    const triggerToast = () => {
      setToastVisible(true);
      hideTimer = window.setTimeout(() => {
        setToastVisible(false);
      }, 2500);
    };

    showTimer = window.setTimeout(() => {
      triggerToast();
      cycleTimer = window.setInterval(triggerToast, 7600);
    }, 1300);

    return () => {
      if (showTimer !== null) window.clearTimeout(showTimer);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      if (cycleTimer !== null) window.clearInterval(cycleTimer);
    };
  }, [safePosterUrl, phase, staticMotion, inView, productName]);

  // Bottom nav active indicator moves across 4 tabs every 3s
  useEffect(() => {
    if (safePosterUrl || phase === 'loading' || phase === 'loaded' || staticMotion || !inView) {
      return;
    }
    const interval = window.setInterval(() => {
      setActiveNavIdx((prev) => (prev + 1) % 4);
    }, 3000);
    return () => window.clearInterval(interval);
  }, [safePosterUrl, phase, staticMotion, inView]);

  // ESC key + body scroll lock for fullscreen lightbox
  useEffect(() => {
    if (!fullscreenOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [fullscreenOpen]);

  // Smooth 3D tilt (max 8deg) + glare sweep + opposite-side shadow shift (pure transform)
  const applyTilt = useCallback(
    (clientX: number, clientY: number) => {
      if (staticMotion || !tiltRef.current) return;
      const rect = tiltRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const rx = (0.5 - py) * (MAX_TILT_DEG * 2);
      const ry = (px - 0.5) * (MAX_TILT_DEG * 2);

      tiltRef.current.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;

      // Shadow shifts opposite to the tilt for grounded 3D depth (zero box-shadow animation!)
      if (shadowRef.current) {
        const sx = (0.5 - px) * 26;
        const sy = (0.5 - py) * 18 + 20;
        shadowRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(0.94)`;
      }

      if (glareRef.current) {
        glareRef.current.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
        glareRef.current.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
      }
      if (!isGlaring) setIsGlaring(true);
    },
    [staticMotion, isGlaring]
  );

  const resetTilt = useCallback(() => {
    setIsGlaring(false);
    if (tiltRef.current) {
      tiltRef.current.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
    }
    if (shadowRef.current) {
      shadowRef.current.style.transform = 'translate3d(0px, 20px, 0) scale(0.94)';
    }
  }, []);

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }
    applyTilt(e.clientX, e.clientY);
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    applyTilt(touch.clientX, touch.clientY);
  };

  const startDemoLoad = useCallback(() => {
    if (!safeDemoUrl) return;
    clearLoadTimer();
    setPhase('loading');
    setReloadKey((k) => k + 1);
    timeoutRef.current = window.setTimeout(() => {
      setPhase((current) => (current === 'loading' ? 'blocked' : current));
    }, EMBED_TIMEOUT_MS);
  }, [safeDemoUrl, clearLoadTimer]);

  const handleIframeLoad = useCallback(() => {
    clearLoadTimer();
    try {
      const iframe = iframeRef.current;
      if (iframe?.contentWindow) {
        const href = iframe.contentWindow.location?.href;
        if (href === 'about:blank' || href?.startsWith('chrome-error://')) {
          setPhase('blocked');
          return;
        }
      }
    } catch {
      // Cross-origin frame loaded successfully — expected for external demos
    }
    setPhase('loaded');
  }, [clearLoadTimer]);

  const handleIframeError = useCallback(() => {
    clearLoadTimer();
    setPhase('blocked');
  }, [clearLoadTimer]);

  const handleOpenFullscreen = () => {
    if (!safeDemoUrl) {
      openDemoModal(productName);
      return;
    }
    if (phase === 'poster') {
      startDemoLoad();
    }
    setFullscreenOpen(true);
  };

  const shouldMountIframe = Boolean(safeDemoUrl) && (phase === 'loading' || phase === 'loaded');
  const formattedMockAmount =
    lang === 'bn'
      ? `৳${toBengaliDigits(mockAmount)}`
      : `৳${mockAmount.toLocaleString('en-US')}`;
  const formattedMockOrders = lang === 'bn' ? toBengaliDigits(mockOrders) : String(mockOrders);

  const navIcons = [Home, LayoutGrid, Activity, UserRound];

  return (
    <div ref={rootRef} className="flex flex-col items-center">
      {/* Realistic Phone Hardware Bezel + 3D Tilt + Opposite Shadow + Slow 6s Float */}
      <div
        className={`relative mx-auto w-full max-w-[292px] sm:max-w-[314px] ${
          inView ? 'phone-float-6s' : 'phone-float-6s is-offscreen'
        }`}
      >
        {/* Grounded Shadow Layer that shifts opposite to 3D tilt (zero box-shadow animation!) */}
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 bottom-0 top-6 rounded-[48px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transform: 'translate3d(0px, 20px, 0) scale(0.94)',
            background:
              'radial-gradient(ellipse 80% 72% at 50% 60%, rgba(0,0,0,0.76) 0%, rgba(0,0,0,0.32) 55%, transparent 80%)',
          }}
        />

        {/* Ambient radial hue-matched glow behind phone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-[58px] opacity-85 transition-opacity duration-500"
          style={{ background: palette.aura }}
        />

        {/* Interactive 3D Tilt Plane */}
        <div
          ref={tiltRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
          onTouchMove={handleTouchMove}
          onTouchEnd={resetTilt}
          onTouchCancel={resetTilt}
          style={{
            transform: 'perspective(1100px) rotateX(0deg) rotateY(0deg)',
            transformStyle: 'preserve-3d',
          }}
          className="relative transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          {/* Side Hardware Buttons (Left: Mute + Volume, Right: Power) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[92px] -left-[3px] h-7 w-[3px] rounded-l-sm bg-white/[0.18]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[132px] -left-[3px] h-11 w-[3px] rounded-l-sm bg-white/[0.16]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[186px] -left-[3px] h-11 w-[3px] rounded-l-sm bg-white/[0.16]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[148px] -right-[3px] h-14 w-[3px] rounded-r-sm bg-white/[0.18]"
          />

          {/* Outer Dark Metallic Bezel */}
          <div className="relative rounded-[44px] border border-white/[0.16] bg-gradient-to-b from-[#1E2733] via-[#10161D] to-[#0B0F14] p-[10px] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_-1px_0_rgba(255,255,255,0.06)]">
            {/* Inner Screen Frame */}
            <div
              className={`relative w-full overflow-hidden rounded-[34px] border border-white/[0.06] bg-[#0B0F14] ${
                inView ? '' : 'demo-loop-paused'
              } ${compact ? 'h-[476px] sm:h-[504px]' : 'h-[508px] sm:h-[548px]'}`}
            >
              {/* Top Status Bar + Dynamic Island Notch */}
              <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-[#0B0F14]/92 to-transparent px-5 pt-2.5 pb-3">
                <span className="font-mono text-[10px] font-semibold text-[#F4F1EA]/85 tabular-nums">
                  9:41
                </span>
                <div
                  aria-hidden="true"
                  className="flex h-[20px] w-[86px] items-center justify-between rounded-full border border-white/[0.08] bg-[#05070A] px-2.5 shadow-inner"
                >
                  <span className="h-[3px] w-7 rounded-full bg-white/[0.16]" />
                  <span className="h-[8px] w-[8px] rounded-full border border-[#2DD4BF]/35 bg-[#0E1822]" />
                </div>
                <div className="flex items-center gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F4F1EA]/75" />
                  <span className="h-2 w-3.5 rounded-[2px] border border-[#F4F1EA]/75 p-[1px]">
                    <span className="block h-full w-3/4 rounded-[1px] bg-[#2DD4BF]" />
                  </span>
                </div>
              </div>

              {/* Active Live Iframe (mounted ONLY after explicit tap — zero preload requests) */}
              {shouldMountIframe && safeDemoUrl && (
                <iframe
                  key={`${safeDemoUrl}-${reloadKey}`}
                  ref={iframeRef}
                  src={safeDemoUrl}
                  title={`${productName} Live Demo`}
                  loading="lazy"
                  onLoad={handleIframeLoad}
                  onError={handleIframeError}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                  referrerPolicy="no-referrer"
                  className={`h-full w-full border-0 bg-[#0B0F14] pt-[34px] pb-[14px] transition-opacity duration-300 ${
                    phase === 'loaded' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}

              {/* Loading Shimmer Overlay */}
              {phase === 'loading' && (
                <div
                  role="status"
                  aria-live="polite"
                  className="absolute inset-0 z-20 flex flex-col justify-between bg-[#0B0F14] px-5 pt-14 pb-8"
                >
                  <div className="space-y-3">
                    <div className="skeleton-shimmer h-5 w-2/3 rounded-lg bg-[#12181F]" />
                    <div className="skeleton-shimmer h-28 w-full rounded-[16px] bg-[#12181F]" />
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="skeleton-shimmer h-16 rounded-[12px] bg-[#12181F]" />
                      <div className="skeleton-shimmer h-16 rounded-[12px] bg-[#12181F]" />
                    </div>
                    <div className="skeleton-shimmer h-12 w-full rounded-[12px] bg-[#12181F]" />
                  </div>

                  <div className="rounded-[14px] border border-[#2DD4BF]/25 bg-[#12181F]/95 px-4 py-3 text-center">
                    <p className="text-[13px] font-semibold text-[#2DD4BF]">
                      {lang === 'bn' ? 'ডেমো লোড হচ্ছে…' : 'Loading live demo…'}
                    </p>
                    {safeDemoUrl && (
                      <a
                        href={safeDemoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] font-medium text-[#9AA7B0] underline decoration-white/20 underline-offset-4 hover:text-[#F4F1EA]"
                      >
                        <span>{lang === 'bn' ? 'নতুন ট্যাবে খুলুন' : 'Open in new tab'}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Alive Mock Poster State (Default before tap, when demoUrl empty, or when embed blocked) */}
              {(phase === 'poster' || phase === 'blocked') && (
                <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#070B0F]">
                  {/* Product Accent Color Wash + Grid OR Admin Screenshot Override */}
                  {safePosterUrl ? (
                    <div className="absolute inset-0">
                      <ProjectMedia
                        name={productName}
                        slug={productSlug}
                        imageUrl={safePosterUrl}
                        accentTone="cyan"
                        showLabel={false}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F14] via-[#0B0F14]/56 to-[#0B0F14]/28"
                      />
                    </div>
                  ) : (
                    <>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{ background: palette.bg }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{ background: palette.aura }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{ background: palette.auraSecondary }}
                      />
                      <div
                        aria-hidden="true"
                        className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_90%_85%_at_50%_40%,#000_34%,transparent_100%)]"
                      />
                    </>
                  )}

                  {/* Notification Toast Card ("নতুন অর্ডার ✓") slides down, holds 2.5s, slides out */}
                  {!safePosterUrl && (
                    <AnimatePresence>
                      {toastVisible && (
                        <motion.div
                          aria-hidden="true"
                          initial={{ opacity: 0, y: -26, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -18, scale: 0.96 }}
                          transition={{ duration: 0.36, ease: MOTION_EASE }}
                          className="pointer-events-none absolute inset-x-3 top-9 z-20 flex items-center justify-between gap-2 rounded-[13px] border border-[#2DD4BF]/38 bg-[#0B1118]/96 px-3 py-2 shadow-[0_12px_28px_rgba(0,0,0,0.52)]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                              style={{ backgroundColor: `${palette.primary}26`, color: palette.primary }}
                            >
                              <Bell className="h-3 w-3" />
                            </span>
                            <div className="min-w-0">
                              <p className="flex items-center gap-1 truncate text-[11px] font-bold text-[#F4F1EA]">
                                <span>{lang === 'bn' ? 'নতুন অর্ডার' : 'New order'}</span>
                                <Check className="h-3 w-3 text-[#2DD4BF]" strokeWidth={3} />
                              </p>
                              <p className="truncate text-[9.5px] text-[#9AA7B0]">
                                {lang === 'bn' ? 'অ্যাপ প্রিভিউ · নমুনা অ্যালার্ট' : 'App preview · mock alert'}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-[9.5px] font-semibold text-[#2DD4BF]">
                            {lang === 'bn' ? 'এখন' : 'now'}
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  )}

                  {/* App Home Header Bar (below notch) */}
                  <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-11 pb-1.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        style={{
                          borderColor: palette.tileBorder,
                          boxShadow: palette.tileGlow,
                        }}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border bg-[#0B1017]/92"
                      >
                        <span
                          aria-hidden="true"
                          className="font-display text-[13px] font-extrabold leading-none"
                          style={{
                            backgroundImage: palette.barGrad,
                            WebkitBackgroundClip: 'text',
                            backgroundClip: 'text',
                            color: 'transparent',
                          }}
                        >
                          {monogram}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-display truncate text-[13px] font-extrabold leading-tight text-[#F4F1EA]">
                          {productName}
                        </p>
                        <p className="text-[10px] font-medium text-[#9AA7B0]">
                          {safeDemoUrl
                            ? phase === 'blocked'
                              ? lang === 'bn'
                                ? 'এক্সটার্নাল ডেমো'
                                : 'External Demo'
                              : lang === 'bn'
                                ? 'ইন্টারেক্টিভ ডেমো'
                                : 'Interactive Demo'
                            : lang === 'bn'
                              ? 'অ্যাপ প্রিভিউ'
                              : 'App Preview'}
                        </p>
                      </div>
                    </div>
                    {badgeText && (
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${palette.badgeClass}`}
                      >
                        {badgeText}
                      </span>
                    )}
                  </div>

                  {/* Alive Mock App Home Middle (fills phone frame — clearly labelled অ্যাপ প্রিভিউ / Mock) */}
                  {!safePosterUrl && (
                    <div className="relative z-10 flex flex-1 flex-col justify-center gap-2.5 px-4 py-1">
                      {/* Mock Balance / Order Preview Card with Counting Numbers + Animated Chart */}
                      <div
                        aria-hidden="true"
                        className="rounded-[16px] border border-white/[0.12] bg-[#0B1017]/90 p-3 shadow-[0_12px_28px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.1)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[#9AA7B0]">
                            {lang === 'bn' ? 'অ্যাপ প্রিভিউ' : 'App Preview'}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[9px] font-semibold text-[#9AA7B0]">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: palette.dotColor }}
                            />
                            {lang === 'bn' ? 'নমুনা' : 'Mock'}
                          </span>
                        </div>

                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <div className="rounded-[10px] border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5">
                            <p className="text-[9px] text-[#9AA7B0]">
                              {lang === 'bn' ? 'প্রিভিউ ব্যালেন্স' : 'Preview Balance'}
                            </p>
                            <p
                              className="font-display mt-0.5 text-[14px] font-extrabold leading-tight tabular-nums"
                              style={{ color: palette.primary }}
                            >
                              {formattedMockAmount}
                            </p>
                          </div>
                          <div className="rounded-[10px] border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5">
                            <p className="text-[9px] text-[#9AA7B0]">
                              {lang === 'bn' ? 'নমুনা অর্ডার' : 'Mock Orders'}
                            </p>
                            <p className="font-display mt-0.5 text-[14px] font-extrabold leading-tight text-[#F4F1EA] tabular-nums">
                              {formattedMockOrders}
                            </p>
                          </div>
                        </div>

                        {/* Staggered Chart Bars (scaleY entrance + gentle loop) */}
                        <div className="mt-2.5 flex h-12 items-end gap-1.5">
                          {BAR_HEIGHTS.map((pct, i) => (
                            <motion.div
                              key={`${productSlug || productName}-b-${i}`}
                              initial={staticMotion ? false : { scaleY: 0.12, opacity: 0.35 }}
                              animate={{ scaleY: 1, opacity: 1 }}
                              transition={{
                                duration: staticMotion ? 0 : 0.45,
                                delay: staticMotion ? 0 : 0.08 + i * 0.05,
                                ease: MOTION_EASE,
                              }}
                              className="flex h-full flex-1 origin-bottom items-end"
                            >
                              <span
                                className="demo-bar-loop block w-full rounded-t-[4px]"
                                style={{
                                  height: `${pct}%`,
                                  background: i >= 4 ? palette.barGrad : 'rgba(255,255,255,0.16)',
                                  animationDelay: `${(i * 0.22).toFixed(2)}s`,
                                }}
                              />
                            </motion.div>
                          ))}
                        </div>
                      </div>

                      {/* Staggered Wrapped FULL-text feature chips inside phone (never truncated!) */}
                      {cleanFeatures.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {cleanFeatures.map((feat, idx) => (
                            <motion.span
                              key={`${productSlug || productName}-chip-${idx}`}
                              initial={staticMotion ? false : { opacity: 0, y: 8, scale: 0.94 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{
                                duration: staticMotion ? 0 : 0.36,
                                delay: staticMotion ? 0 : 0.18 + idx * 0.08,
                                ease: MOTION_EASE,
                              }}
                              className={`rounded-[10px] border px-2.5 py-1 text-[10.5px] font-medium leading-[1.3] break-words whitespace-normal ${palette.chipClass}`}
                            >
                              {feat}
                            </motion.span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Bottom Action Panel + Animated App Bottom Nav Bar Mock */}
                  <div className="relative z-10 px-4 pb-4">
                    {safePosterUrl && (
                      <div className="mb-3">
                        <h3 className="font-display text-[19px] font-extrabold leading-tight text-[#F4F1EA]">
                          {productName}
                        </h3>
                        {showPosterTagline && tagline && (
                          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-[#9AA7B0]">
                            {tagline}
                          </p>
                        )}
                      </div>
                    )}

                    {phase === 'blocked' && safeDemoUrl ? (
                      <div className="space-y-2 rounded-[16px] border border-[#E9A426]/30 bg-[#12181F]/96 p-3">
                        <div className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#E9A426]">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {lang === 'bn'
                              ? 'ফ্রেমের ভেতরে লোড ব্লক বা দেরি হচ্ছে — নতুন ট্যাবে সরাসরি ডেমো দেখুন।'
                              : 'This site blocks embedded preview or timed out — open in a new tab.'}
                          </span>
                        </div>
                        <a
                          href={safeDemoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-gradient-accent inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold text-[#0B0F14]"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'নতুন ট্যাবে খুলুন' : 'Open in New Tab'}</span>
                        </a>
                        <button
                          type="button"
                          onClick={startDemoLoad}
                          className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/[0.10] bg-[#0B0F14]/80 px-4 py-1.5 text-[12px] font-semibold text-[#9AA7B0] hover:text-[#F4F1EA]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{lang === 'bn' ? 'আবার চেষ্টা করুন' : 'Try Again'}</span>
                        </button>
                      </div>
                    ) : safeDemoUrl ? (
                      <button
                        type="button"
                        onClick={startDemoLoad}
                        data-testid="launch-live-demo-btn"
                        className="bg-gradient-accent demo-cta-pulse btn-shine relative inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] shadow-[0_10px_28px_rgba(45,212,191,0.34)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                      >
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'ডেমো চালু করুন' : 'Launch Live Demo'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openDemoModal(productName)}
                        data-testid="empty-demo-book-btn"
                        className="bg-gradient-accent demo-cta-pulse btn-shine relative inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13.5px] font-bold text-[#0B0F14] shadow-[0_8px_26px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                      >
                        <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'ডেমো বুক করুন' : 'Book a Live Demo'}</span>
                      </button>
                    )}

                    {/* App Bottom Nav Bar Mock with Moving Active Dot (every 3s) */}
                    {!safePosterUrl && (
                      <div
                        aria-hidden="true"
                        className="relative mt-3 grid grid-cols-4 rounded-[14px] border border-white/[0.1] bg-[#0B1017]/92 px-2 py-2"
                      >
                        {navIcons.map((Icon, idx) => {
                          const active = activeNavIdx === idx;
                          return (
                            <div
                              key={idx}
                              className="relative flex flex-col items-center justify-center gap-1 py-0.5"
                            >
                              <Icon
                                className="h-4 w-4 transition-colors duration-300"
                                style={{
                                  color: active ? palette.primary : 'rgba(255,255,255,0.36)',
                                }}
                              />
                              <span
                                className="h-1 w-1 rounded-full transition-all duration-300"
                                style={{
                                  backgroundColor: palette.primary,
                                  opacity: active ? 1 : 0,
                                  transform: active ? 'scale(1)' : 'scale(0.3)',
                                }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Bottom Home Indicator Pill */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-1.5 z-30 flex justify-center"
              >
                <span className="h-[3.5px] w-[100px] rounded-full bg-white/[0.22]" />
              </div>

              {/* Specular Glass Glare Sweep following tilt */}
              <div
                ref={glareRef}
                aria-hidden="true"
                className={`glass-specular-glare pointer-events-none absolute inset-0 z-30 rounded-[34px] ${
                  isGlaring ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Controls Under Phone Frame (only rendered when a live interactive demo URL exists) */}
      {safeDemoUrl && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleOpenFullscreen}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[14px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2 text-[12.5px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'পূর্ণ স্ক্রিনে দেখুন' : 'Fullscreen'}</span>
          </button>

          <a
            href={safeDemoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-[14px] border border-white/[0.08] bg-[#12181F] px-3.5 py-2 text-[12.5px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'নতুন ট্যাবে খুলুন' : 'New Tab'}</span>
          </a>

          <button
            type="button"
            onClick={startDemoLoad}
            aria-label={lang === 'bn' ? 'ডেমো রিলোড করুন' : 'Reload demo'}
            title={lang === 'bn' ? 'ডেমো রিলোড করুন' : 'Reload demo'}
            className="inline-flex h-[40px] w-[40px] cursor-pointer items-center justify-center rounded-[14px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Fullscreen Demo Lightbox Modal */}
      <AnimatePresence>
        {fullscreenOpen && safeDemoUrl && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            role="dialog"
            aria-modal="true"
            aria-label={`${productName} Fullscreen Demo`}
            data-lenis-prevent
            className="fixed inset-0 z-[80] flex flex-col bg-[#0B0F14]/98 p-3 sm:p-5"
          >
            <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3 pb-3">
              <div className="min-w-0">
                <p className="font-display truncate text-[16px] font-bold text-[#F4F1EA]">
                  {productName}
                </p>
                <p className="truncate text-[12px] text-[#9AA7B0]">{safeDemoUrl}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={startDemoLoad}
                  aria-label={lang === 'bn' ? 'রিলোড' : 'Reload'}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.1] bg-[#12181F] text-[#9AA7B0] hover:text-[#2DD4BF]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href={safeDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#12181F] px-3.5 py-2 text-[12.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {lang === 'bn' ? 'নতুন ট্যাব' : 'New Tab'}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(false)}
                  aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.12] bg-[#12181F] text-[#F4F1EA] hover:border-[#2DD4BF]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mx-auto min-h-0 w-full max-w-[1200px] flex-1 overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#12181F]">
              <iframe
                key={`fs-${safeDemoUrl}-${reloadKey}`}
                src={safeDemoUrl}
                title={`${productName} Fullscreen Live Demo`}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                referrerPolicy="no-referrer"
                className="h-full w-full border-0 bg-[#0B0F14]"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
