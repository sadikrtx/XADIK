import { motion, useReducedMotion, useSpring } from 'framer-motion';
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { isLiteModeActive, subscribeLiteMode } from '../utils/performanceMode';
import { subscribeScroll } from '../utils/scrollHub';

export const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function useIsStaticMotion(): boolean {
  const prefersReduced = useReducedMotion();
  const [lite, setLite] = useState(() => isLiteModeActive());
  useEffect(() => subscribeLiteMode(setLite), []);
  return Boolean(prefersReduced || lite);
}

/** 3px top scroll progress bar driven by shared passive scrollHub (zero React re-renders) */
export function InnerScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeScroll((snap) => {
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${snap.progress.toFixed(4)})`;
      }
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-[#2DD4BF] via-[#22D3EE] to-[#E9A426]"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}

/** Subtle 250ms top gradient wipe indicator on route change */
export function RouteTransitionBar({ routeKey }: { routeKey: string }) {
  const staticMotion = useIsStaticMotion();
  if (staticMotion) return null;
  return (
    <motion.div
      key={routeKey}
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0.95 }}
      animate={{ scaleX: 1, opacity: [0.95, 0.9, 0] }}
      transition={{ duration: 0.42, ease: MOTION_EASE }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2.5px] origin-left bg-gradient-to-r from-[#2DD4BF] via-[#22D3EE] to-transparent"
    />
  );
}

export const SAFE_VIEWPORT = { once: true, amount: 'some' as const };

/**
 * Systemic one-way reveal hook designed so headings and sections NEVER get stuck invisible:
 * - Observes the outer, unclipped, untransformed container element (never a masked/translated child).
 * - Immediately reveals when in viewport OR already scrolled past (fast scroll / anchor jump).
 * - Re-checks on mount, rAF, scrollHub ticks, hashchange, resize, fonts.ready, and <=950ms fallback timers.
 * - One-way latch: once revealed, never re-hides.
 * - Immediately revealed when immediate=true, disabled (reduced-motion / lite mode), or IO is unavailable.
 */
export function useSafeReveal<T extends HTMLElement>(
  ref: { current: T | null },
  options?: { immediate?: boolean; disabled?: boolean; rootMarginPx?: number }
): boolean {
  const immediate = Boolean(options?.immediate);
  const disabled = Boolean(options?.disabled);
  const rootMarginPx = options?.rootMarginPx ?? 100;

  const [revealed, setRevealed] = useState<boolean>(() => immediate || disabled);
  const revealedRef = useRef<boolean>(immediate || disabled);

  useEffect(() => {
    if (immediate || disabled) {
      revealedRef.current = true;
      setRevealed(true);
      return;
    }

    if (revealedRef.current) return;

    const latch = () => {
      if (revealedRef.current) return;
      revealedRef.current = true;
      setRevealed(true);
    };

    const el = ref.current;
    if (!el || typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      latch();
      return;
    }

    const checkRect = () => {
      if (revealedRef.current) return true;
      const node = ref.current;
      if (!node || !node.isConnected) return false;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      // Trigger for elements inside the viewport OR already above it (fast scroll / anchor jump)
      if (rect.top <= vh + rootMarginPx) {
        latch();
        return true;
      }
      return false;
    };

    if (checkRect()) return;

    let io: IntersectionObserver | null = null;
    try {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting || entry.boundingClientRect.top <= (window.innerHeight || 800) + rootMarginPx) {
              latch();
              io?.disconnect();
              return;
            }
          }
        },
        { threshold: 0, rootMargin: `${rootMarginPx}px 0px ${Math.min(40, rootMarginPx)}px 0px` }
      );
      io.observe(el);
    } catch {
      latch();
      return;
    }

    const unsubScroll = subscribeScroll(() => {
      if (checkRect()) {
        io?.disconnect();
      }
    });

    const onEvent = () => {
      if (checkRect()) {
        io?.disconnect();
      }
    };

    window.addEventListener('hashchange', onEvent);
    window.addEventListener('resize', onEvent, { passive: true });
    window.addEventListener('load', onEvent, { once: true });

    const rafId = requestAnimationFrame(onEvent);
    const tEarly = window.setTimeout(onEvent, 320);
    const tFallback = window.setTimeout(() => {
      if (!revealedRef.current) {
        // Re-check viewport; if still near/above or observer was blocked, reveal safely within 1s
        if (checkRect()) {
          io?.disconnect();
          return;
        }
        const node = ref.current;
        if (node) {
          const rect = node.getBoundingClientRect();
          const vh = window.innerHeight || document.documentElement.clientHeight || 800;
          if (rect.height === 0 || rect.top <= vh + 240) {
            latch();
            io?.disconnect();
          }
        }
      }
    }, 920);

    let fontsActive = true;
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(() => {
        if (fontsActive) onEvent();
      });
    }

    return () => {
      fontsActive = false;
      io?.disconnect();
      unsubScroll();
      window.removeEventListener('hashchange', onEvent);
      window.removeEventListener('resize', onEvent);
      window.removeEventListener('load', onEvent);
      cancelAnimationFrame(rafId);
      window.clearTimeout(tEarly);
      window.clearTimeout(tFallback);
    };
  }, [ref, immediate, disabled, rootMarginPx]);

  return revealed || immediate || disabled;
}

/** Word-by-word masked rise headline (600ms, stagger 55ms, observes outer heading so never stuck hidden) */
export function WordMaskTitle({
  text,
  className = '',
  as = 'h1',
  id,
  delay = 0,
  immediate = true,
  stagger = 0.055,
}: {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
  id?: string;
  delay?: number;
  immediate?: boolean;
  stagger?: number;
}) {
  const staticMotion = useIsStaticMotion();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const revealed = useSafeReveal(headingRef, { immediate, disabled: staticMotion });
  const words = text.trim().split(/\s+/).filter(Boolean);
  const Tag = as;

  return (
    <Tag
      ref={headingRef}
      id={id}
      data-reveal={revealed ? 'shown' : 'pending'}
      className={`flex flex-wrap gap-x-[0.26em] gap-y-[0.04em] ${className}`}
    >
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden pb-[0.08em]">
          <motion.span
            className="inline-block"
            initial={staticMotion || revealed ? false : { y: '105%', opacity: 0 }}
            animate={revealed ? { y: '0%', opacity: 1 } : { y: '105%', opacity: 0 }}
            transition={{
              duration: staticMotion ? 0 : 0.54,
              delay: staticMotion || !revealed ? 0 : delay + idx * stagger,
              ease: MOTION_EASE,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** One-shot smooth count-up for numeric marigold prices (never jumps or invents values) */
export function usePriceCountUp(target: number, duration = 560): number {
  const staticMotion = useIsStaticMotion();
  const [value, setValue] = useState(() => (staticMotion ? target : 0));
  const animatedOnceRef = useRef<number | null>(null);

  useEffect(() => {
    const safeTarget = Number.isFinite(target) ? Math.round(target) : 0;
    if (staticMotion || safeTarget <= 0 || animatedOnceRef.current === safeTarget) {
      animatedOnceRef.current = safeTarget;
      setValue(safeTarget);
      return;
    }

    animatedOnceRef.current = safeTarget;
    const from = Math.round(safeTarget * 0.35);
    const diff = safeTarget - from;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(from + diff * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setValue(safeTarget);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration, staticMotion]);

  return value;
}

/** Section / card scroll reveal wrapper (compositor transform + opacity only, never stuck hidden) */
export function RevealBlock({
  children,
  className = '',
  delay = 0,
  y = 18,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const staticMotion = useIsStaticMotion();
  const blockRef = useRef<HTMLDivElement | null>(null);
  const revealed = useSafeReveal(blockRef, { disabled: staticMotion });

  return (
    <motion.div
      ref={blockRef}
      data-reveal={revealed ? 'shown' : 'pending'}
      initial={staticMotion || revealed ? false : { opacity: 0, y }}
      animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{
        duration: staticMotion ? 0 : 0.48,
        delay: staticMotion || !revealed ? 0 : delay,
        ease: MOTION_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Desktop-only subtle magnetic pull wrapper (<= 6px, zero touch/Lite/reduced overhead) */
export function MagneticCta({
  children,
  className = '',
  strength = 6,
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
  disabled?: boolean;
}) {
  const staticMotion = useIsStaticMotion();
  const x = useSpring(0, { stiffness: 320, damping: 24, mass: 0.4 });
  const y = useSpring(0, { stiffness: 320, damping: 24, mass: 0.4 });

  const active = !disabled && !staticMotion;

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!active) return;
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * strength;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * strength;
    x.set(Math.max(-strength, Math.min(strength, dx)));
    y.set(Math.max(-strength, Math.min(strength, dy)));
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      style={active ? { x, y } : undefined}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Subtle parallax ghost background word behind inner pages (factor 0.08 via shared scrollHub) */
export function GhostParallaxWord({
  word,
  className = '',
}: {
  word: string;
  className?: string;
}) {
  const staticMotion = useIsStaticMotion();
  const wordRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (staticMotion) {
      if (wordRef.current) wordRef.current.style.transform = 'translate3d(-50%, 0, 0)';
      return;
    }
    return subscribeScroll((snap) => {
      if (!wordRef.current) return;
      const yShift = Math.max(-72, Math.min(72, snap.y * 0.08));
      wordRef.current.style.transform = `translate3d(-50%, ${yShift.toFixed(1)}px, 0)`;
    });
  }, [staticMotion]);

  return (
    <span
      ref={wordRef}
      aria-hidden="true"
      className={`ghost-word-bg font-display pointer-events-none absolute top-[120px] left-1/2 z-0 -translate-x-1/2 select-none whitespace-nowrap text-[clamp(4rem,16vw,12rem)] font-extrabold opacity-75 ${className}`}
    >
      {word}
    </span>
  );
}
