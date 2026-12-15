import Lenis from 'lenis';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface SmoothScrollContextValue {
  scrollTo: (target: string | number) => void;
  activeTargetSection: string | null;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
  activeTargetSection: null,
});

const USER_SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

function getStickyHeaderOffset(): number {
  if (typeof document === 'undefined') return 72;
  const header = document.querySelector('header');
  if (!header) return 72;
  const height = Math.round(header.getBoundingClientRect().height);
  return height > 0 ? height : 72;
}

function computeTargetScrollY(sectionId: string): number | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (sectionId === 'home') return 0;

  const el = document.getElementById(sectionId);
  if (!el) return null;

  const headerOffset = getStickyHeaderOffset();
  const rect = el.getBoundingClientRect();
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const rawTop = Math.max(0, rect.top + window.scrollY - headerOffset);
  return Math.round(Math.min(rawTop, maxScroll));
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const pendingTargetRef = useRef<string | number | null>(null);
  const cleanupSessionRef = useRef<(() => void) | null>(null);
  const [activeTargetSection, setActiveTargetSection] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const cancelActiveSession = useCallback(() => {
    if (cleanupSessionRef.current) {
      cleanupSessionRef.current();
      cleanupSessionRef.current = null;
    }
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToNumericY = useCallback((topY: number, options?: { duration?: number; immediate?: boolean }) => {
    const lenis = lenisRef.current;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (lenis) {
      // CRITICAL: synchronously refresh Lenis dimensions/limit before scrolling so cross-route
      // transitions from shorter pages never clamp the target to the previous page's scrollHeight.
      lenis.resize();
      const clampedY = Math.max(0, Math.min(topY, lenis.limit));
      lenis.scrollTo(clampedY, {
        force: true,
        immediate: Boolean(options?.immediate) || prefersReducedMotion,
        duration: options?.duration ?? 0.9,
      });
    } else {
      window.scrollTo({
        top: Math.max(0, topY),
        behavior: options?.immediate || prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  }, []);

  /**
   * Scrolls to a Home section by ID, waiting for DOM mount and settling layout shifts
   * (images, fonts, async sections) without fighting user scroll input.
   */
  const startSectionScrollSession = useCallback(
    (sectionId: string, isCrossRoute: boolean) => {
      cancelActiveSession();

      let cancelled = false;
      let rafId = 0;
      const timers: number[] = [];
      let resizeObserver: ResizeObserver | null = null;
      let lastIssuedY: number | null = null;
      let hasStartedScroll = false;

      setActiveTargetSection(sectionId);

      const teardownListenersOnly = () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        while (timers.length > 0) {
          const timerId = timers.pop();
          if (timerId !== undefined) window.clearTimeout(timerId);
        }
        if (resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        }
        window.removeEventListener('wheel', onUserInteract);
        window.removeEventListener('touchstart', onUserInteract);
        window.removeEventListener('keydown', onKeyInteract);
      };

      const finishSession = (stripHash: boolean) => {
        if (cancelled) return;
        cancelled = true;
        teardownListenersOnly();
        if (cleanupSessionRef.current === abort) {
          cleanupSessionRef.current = null;
        }
        if (stripHash && window.location.hash) {
          window.history.replaceState(
            null,
            '',
            `${window.location.pathname}${window.location.search}`
          );
        }
        // Release activeTargetSection on the next frame so Navbar scroll-spy reads the settled position
        window.requestAnimationFrame(() => {
          setActiveTargetSection((current) => (current === sectionId ? null : current));
        });
      };

      const abort = () => {
        if (cancelled) return;
        cancelled = true;
        teardownListenersOnly();
        setActiveTargetSection((current) => (current === sectionId ? null : current));
      };

      const onUserInteract = () => {
        abort();
      };

      const onKeyInteract = (event: KeyboardEvent) => {
        if (USER_SCROLL_KEYS.has(event.key)) {
          abort();
        }
      };

      cleanupSessionRef.current = abort;

      window.addEventListener('wheel', onUserInteract, { passive: true });
      window.addEventListener('touchstart', onUserInteract, { passive: true });
      window.addEventListener('keydown', onKeyInteract);

      const alignToTarget = (mode: 'initial' | 'drift' | 'verify'): 'initial' | 'adjusted' | 'settled' => {
        if (cancelled) return 'settled';
        const targetY = computeTargetScrollY(sectionId);
        if (targetY === null) return 'settled';

        if (mode === 'initial') {
          hasStartedScroll = true;
          lastIssuedY = targetY;
          scrollToNumericY(targetY, { duration: isCrossRoute ? 0.85 : 0.9 });
          return 'initial';
        }

        const currentY = Math.round(window.scrollY);
        const targetDrifted = lastIssuedY === null || Math.abs(targetY - lastIssuedY) > 12;

        if (mode === 'drift') {
          if (targetDrifted) {
            lastIssuedY = targetY;
            scrollToNumericY(targetY, { duration: 0.45 });
            return 'adjusted';
          }
          return 'settled';
        }

        // 'verify': run after smooth scroll should have landed to catch any remaining offset
        const positionOff = Math.abs(currentY - targetY) > 16;
        if (targetDrifted || positionOff) {
          lastIssuedY = targetY;
          scrollToNumericY(targetY, { duration: 0.35 });
          return 'adjusted';
        }
        return 'settled';
      };

      let attempts = 0;
      const maxAttempts = 90;

      const waitForElementAndScroll = () => {
        if (cancelled) return;
        attempts += 1;

        const bodyLocked = document.body.style.overflow === 'hidden';
        const targetExists = sectionId === 'home' || Boolean(document.getElementById(sectionId));

        if (!targetExists || bodyLocked) {
          if (attempts < maxAttempts) {
            rafId = window.requestAnimationFrame(waitForElementAndScroll);
          } else {
            finishSession(false);
          }
          return;
        }

        // Wait 2 layout frames after mount/unlock so React + Tailwind + Framer layout measurements settle
        rafId = window.requestAnimationFrame(() => {
          if (cancelled) return;
          rafId = window.requestAnimationFrame(() => {
            if (cancelled) return;

            if (isCrossRoute && lenisRef.current) {
              // Sync Lenis internal scroll coordinates with live browser scroll before animating
              lenisRef.current.resize();
              lenisRef.current.scrollTo(window.scrollY, { immediate: true, force: true });
            }

            alignToTarget('initial');

            // Observe height changes while images, fonts, or async Firestore sections finish rendering
            if (typeof ResizeObserver !== 'undefined') {
              resizeObserver = new ResizeObserver(() => {
                if (cancelled || !hasStartedScroll) return;
                lenisRef.current?.resize();
                alignToTarget('drift');
              });
              resizeObserver.observe(document.documentElement);
              if (document.body) {
                resizeObserver.observe(document.body);
              }
            }

            if (document.fonts && typeof document.fonts.ready?.then === 'function') {
              void document.fonts.ready.then(() => {
                if (!cancelled && hasStartedScroll) {
                  alignToTarget('drift');
                }
              });
            }

            // Drift checks during animation + post-animation arrival verification
            const driftCheckpoints = isCrossRoute ? [200, 450, 750] : [250, 550];
            for (const ms of driftCheckpoints) {
              timers.push(
                window.setTimeout(() => {
                  alignToTarget('drift');
                }, ms)
              );
            }

            const verifyAtMs = isCrossRoute ? 1050 : 950;
            timers.push(
              window.setTimeout(() => {
                alignToTarget('verify');
              }, verifyAtMs)
            );

            // Release session once scrolling and layout have settled (strip hash only AFTER arrival)
            const settleDurationMs = isCrossRoute ? 1450 : 1200;
            timers.push(
              window.setTimeout(() => {
                const status = alignToTarget('verify');
                if (status === 'adjusted') {
                  timers.push(window.setTimeout(() => finishSession(true), 400));
                } else {
                  finishSession(true);
                }
              }, settleDurationMs)
            );
          });
        });
      };

      rafId = window.requestAnimationFrame(waitForElementAndScroll);
    },
    [cancelActiveSession, scrollToNumericY]
  );

  // Handle route changes: cross-route Home section landings, direct /#section URLs, and non-home top resets
  useEffect(() => {
    if (location.pathname === '/') {
      const pending = pendingTargetRef.current;
      const targetToScroll = pending !== null ? pending : location.hash || null;
      if (pending !== null) {
        pendingTargetRef.current = null;
      }

      if (typeof targetToScroll === 'string' && targetToScroll.startsWith('#')) {
        const id = targetToScroll.slice(1).trim();
        if (id) {
          startSectionScrollSession(id, true);
          return () => {
            cancelActiveSession();
          };
        }
      } else if (typeof targetToScroll === 'number') {
        scrollToNumericY(targetToScroll);
      } else {
        // Plain navigation to Home without target: refresh Lenis dimensions cleanly
        lenisRef.current?.resize();
      }
      return;
    }

    // Navigating to any non-home route: cancel any active Home scroll session and start at top
    cancelActiveSession();
    setActiveTargetSection(null);
    if (lenisRef.current) {
      lenisRef.current.resize();
      lenisRef.current.scrollTo(0, { immediate: true, force: true });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [
    location.pathname,
    location.hash,
    startSectionScrollSession,
    cancelActiveSession,
    scrollToNumericY,
  ]);

  const scrollTo = useCallback(
    (target: string | number) => {
      if (typeof target === 'string' && target.startsWith('#')) {
        const id = target.slice(1).trim();
        if (!id) return;

        if (location.pathname !== '/') {
          pendingTargetRef.current = `#${id}`;
          setActiveTargetSection(id);
          navigate('/');
          return;
        }

        startSectionScrollSession(id, false);
        return;
      }

      if (typeof target === 'number') {
        cancelActiveSession();
        scrollToNumericY(target);
      }
    },
    [location.pathname, navigate, startSectionScrollSession, cancelActiveSession, scrollToNumericY]
  );

  return (
    <SmoothScrollContext.Provider value={{ scrollTo, activeTargetSection }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll(): SmoothScrollContextValue {
  return useContext(SmoothScrollContext);
}
