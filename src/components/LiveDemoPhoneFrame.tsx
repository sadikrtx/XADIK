import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarCheck,
  ExternalLink,
  Maximize2,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { ProjectMedia, sanitizeProjectImageUrl } from './ProjectVisual';
import { sanitizeExternalUrl } from './SocialIcons';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EMBED_TIMEOUT_MS = 8500;

export interface LiveDemoPhoneFrameProps {
  productName: string;
  tagline?: string;
  demoUrl?: string;
  posterUrl?: string;
  fallbackImageUrl?: string;
  compact?: boolean;
}

type FramePhase = 'poster' | 'loading' | 'loaded' | 'blocked';

export function LiveDemoPhoneFrame({
  productName,
  tagline,
  demoUrl,
  posterUrl,
  fallbackImageUrl,
  compact = false,
}: LiveDemoPhoneFrameProps) {
  const { lang } = useLanguage();
  const { openDemoModal } = useDemoBooking();
  const prefersReducedMotion = useReducedMotion();

  const safeDemoUrl = sanitizeExternalUrl(demoUrl);
  const safePosterUrl =
    sanitizeProjectImageUrl(posterUrl) || sanitizeProjectImageUrl(fallbackImageUrl) || '';

  const [phase, setPhase] = useState<FramePhase>('poster');
  const [reloadKey, setReloadKey] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const timeoutRef = useRef<number | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const clearLoadTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Reset cleanly whenever product or demo URL changes — never pre-loads iframe
  useEffect(() => {
    clearLoadTimer();
    setPhase('poster');
    setReloadKey(0);
    setFullscreenOpen(false);
  }, [safeDemoUrl, productName, clearLoadTimer]);

  useEffect(() => {
    return () => clearLoadTimer();
  }, [clearLoadTimer]);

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
    // Best-effort detection for same-origin or empty error frames without throwing on cross-origin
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

  return (
    <div className="flex flex-col items-center">
      {/* Realistic Phone Hardware Bezel + Soft Teal Ambient Glow */}
      <div className="relative mx-auto w-full max-w-[296px] sm:max-w-[314px]">
        {/* Ambient radial teal glow behind phone */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-[52px] opacity-65 blur-2xl"
          style={{
            background:
              'radial-gradient(circle at 50% 38%, rgba(45, 212, 191, 0.22) 0%, rgba(34, 211, 238, 0.08) 45%, transparent 74%)',
          }}
        />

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
        <div className="relative rounded-[44px] border border-white/[0.14] bg-gradient-to-b from-[#1B232E] via-[#10161D] to-[#0B0F14] p-[10px] shadow-[0_24px_70px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.12)]">
          {/* Inner Screen Frame */}
          <div
            className={`relative w-full overflow-hidden rounded-[34px] border border-white/[0.06] bg-[#0B0F14] ${
              compact ? 'h-[470px] sm:h-[500px]' : 'h-[500px] sm:h-[545px]'
            }`}
          >
            {/* Top Status Bar + Dynamic Island Notch */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-[#0B0F14]/90 to-transparent px-5 pt-2.5 pb-3">
              <span className="font-mono text-[10px] font-semibold text-[#F4F1EA]/80 tabular-nums">
                9:41
              </span>
              <div
                aria-hidden="true"
                className="flex h-[20px] w-[86px] items-center justify-between rounded-full border border-white/[0.08] bg-[#05070A] px-2.5 shadow-inner"
              >
                <span className="h-[3px] w-7 rounded-full bg-white/[0.16]" />
                <span className="h-[8px] w-[8px] rounded-full border border-[#2DD4BF]/30 bg-[#0E1822]" />
              </div>
              <div className="flex items-center gap-1" aria-hidden="true">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F4F1EA]/70" />
                <span className="h-2 w-3.5 rounded-[2px] border border-[#F4F1EA]/70 p-[1px]">
                  <span className="block h-full w-2/3 rounded-[1px] bg-[#2DD4BF]" />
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
                className="absolute inset-0 z-10 flex flex-col justify-between bg-[#0B0F14] px-5 pt-14 pb-8"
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

            {/* Poster State (Default before tap, when demoUrl is empty, or when embed is blocked) */}
            {(phase === 'poster' || phase === 'blocked') && (
              <div className="relative flex h-full w-full flex-col justify-between bg-[#0B0F14]">
                {/* Background Poster Visual */}
                <div className="absolute inset-0">
                  <ProjectMedia name={productName} imageUrl={safePosterUrl} />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0B0F14] via-[#0B0F14]/70 to-[#0B0F14]/35"
                  />
                </div>

                {/* Top Spacer for Notch */}
                <div className="relative z-10 px-5 pt-12">
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-[#2DD4BF]">
                    {safeDemoUrl
                      ? phase === 'blocked'
                        ? lang === 'bn'
                          ? 'এক্সটার্নাল ডেমো'
                          : 'External Demo'
                        : lang === 'bn'
                          ? 'ইন্টারেক্টিভ লাইভ ডেমো'
                          : 'Interactive Live Demo'
                      : lang === 'bn'
                        ? 'প্রিভিউ পোস্টার'
                        : 'Product Preview'}
                  </p>
                </div>

                {/* Center/Bottom Action Panel */}
                <div className="relative z-10 px-5 pb-8">
                  <h3 className="font-display text-[20px] font-extrabold leading-tight text-[#F4F1EA] [text-wrap:balance]">
                    {productName}
                  </h3>
                  {tagline && (
                    <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-[#9AA7B0]">
                      {tagline}
                    </p>
                  )}

                  {phase === 'blocked' && safeDemoUrl ? (
                    <div className="mt-4 space-y-2.5 rounded-[16px] border border-[#E9A426]/30 bg-[#12181F]/92 p-3.5 backdrop-blur-md">
                      <div className="flex items-start gap-2 text-[12px] leading-relaxed text-[#E9A426]">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {lang === 'bn'
                            ? 'ফ্রেমের ভেতরে লোড ব্লক বা দেরি হচ্ছে — নতুন ট্যাবে সরাসরি ডেমো দেখুন।'
                            : 'This site blocks embedded preview or timed out — open the live demo in a new tab.'}
                        </span>
                      </div>
                      <a
                        href={safeDemoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-gradient-accent inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] font-bold text-[#0B0F14] transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'নতুন ট্যাবে ডেমো খুলুন' : 'Open Demo in New Tab'}</span>
                      </a>
                      <button
                        type="button"
                        onClick={startDemoLoad}
                        className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/[0.10] bg-[#0B0F14]/80 px-4 py-2 text-[12.5px] font-semibold text-[#9AA7B0] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#F4F1EA]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'আবার চেষ্টা করুন' : 'Try Again'}</span>
                      </button>
                    </div>
                  ) : safeDemoUrl ? (
                    <div className="mt-5 space-y-2.5">
                      <button
                        type="button"
                        onClick={startDemoLoad}
                        data-testid="launch-live-demo-btn"
                        className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-[14.5px] font-bold text-[#0B0F14] shadow-[0_10px_30px_rgba(45,212,191,0.34)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                      >
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'ডেমো চালু করুন' : 'Launch Live Demo'}</span>
                      </button>
                      <p className="text-center text-[11.5px] text-[#9AA7B0]">
                        {lang === 'bn'
                          ? 'ট্যাপ করলে ফোনের ভেতরেই লাইভ ডেমো লোড হবে'
                          : 'Tap to load the interactive demo inside this frame'}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => openDemoModal(productName)}
                        data-testid="empty-demo-book-btn"
                        className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-[14px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                      >
                        <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{lang === 'bn' ? 'ডেমো বুক করুন' : 'Book a Live Demo'}</span>
                      </button>
                      <p className="text-center text-[11.5px] text-[#9AA7B0]">
                        {lang === 'bn'
                          ? 'সরাসরি স্ক্রিন-শেয়ার করে পুরো সিস্টেম দেখানো হবে'
                          : 'See the full product in a personal live walkthrough'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Home Indicator Pill */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex justify-center"
            >
              <span className="h-[4px] w-[108px] rounded-full bg-white/[0.24]" />
            </div>
          </div>
        </div>
      </div>

      {/* Controls Under Phone Frame */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {safeDemoUrl ? (
          <>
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
          </>
        ) : (
          <button
            type="button"
            onClick={() => openDemoModal(productName)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[14px] border border-white/[0.08] bg-[#12181F] px-4 py-2 text-[12.5px] font-semibold text-[#9AA7B0] transition-colors hover:border-[#2DD4BF]/45 hover:text-[#F4F1EA]"
          >
            <CalendarCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ফ্রি লাইভ ডেমো বুক করুন' : 'Book Free Live Demo'}</span>
          </button>
        )}
      </div>

      {/* Fullscreen Demo Lightbox Modal */}
      <AnimatePresence>
        {fullscreenOpen && safeDemoUrl && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_CURVE }}
            role="dialog"
            aria-modal="true"
            aria-label={`${productName} Fullscreen Demo`}
            data-lenis-prevent
            className="fixed inset-0 z-[80] flex flex-col bg-[#0B0F14]/96 p-3 backdrop-blur-md sm:p-5"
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
