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

function getDocumentMaxScroll(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const docHeight = Math.max(
    document.documentElement.scrollHeight,
    document.body ? document.body.scrollHeight : 0
  );
  return Math.max(0, docHeight - window.innerHeight);
}

function resolveSectionElement(sectionId: string): HTMLElement | null {
  const direct = document.getElementById(sectionId);
  if (direct) return direct;
  if (sectionId === 'roi') return document.getElementById('roi-calculator');
  return null;
}

function computeTargetScrollY(sectionId: string): number | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (sectionId === 'home') return 0;

  const el = resolveSectionElement(sectionId);
  if (!el) return null;

  const headerOffset = getStickyHeaderOffset();
  const rect = el.getBoundingClientRect();
  const maxScroll = getDocumentMaxScroll();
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
    if (typeof window === 'undefined') return;
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const isLowPower =
      Boolean(nav.connection?.saveData) ||
      (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) ||
      (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2);

    // Native touch & low-power devices scroll smoother without JS smooth-scroll interception
    if (isReduced || !isFinePointer || isLowPower) {
      return;
    }

    const lenis = new Lenis({
      duration: 0.9,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenisRef.current = lenis;

    let rafId = 0;
    let idleTimer = 0;

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const raf = (time: number) => {
      lenis.raf(time);
      if (lenis.isScrolling || Math.abs(lenis.velocity) > 0.02) {
        rafId = window.requestAnimationFrame(raf);
      } else {
        rafId = 0;
      }
    };

    const wakeLoop = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(raf);
      }
      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        if (!lenis.isScrolling && Math.abs(lenis.velocity) <= 0.02) {
          stopLoop();
        }
      }, 450);
    };

    const onScrollStart = () => wakeLoop();
    lenis.on('scroll', onScrollStart);
    window.addEventListener('wheel', wakeLoop, { passive: true });
    window.addEventListener('keydown', wakeLoop, { passive: true });

    return () => {
      stopLoop();
      if (idleTimer) window.clearTimeout(idleTimer);
      window.removeEventListener('wheel', wakeLoop);
      window.removeEventListener('keydown', wakeLoop);
      lenis.off('scroll', onScrollStart);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  /**
   * Scrolls cleanly to a numeric Y coordinate, refreshing Lenis dimensions first
   * and guarding against Lenis's targetScroll early-return trap.
   * Returns the actual clamped target Y that was issued.
   */
  const scrollToNumericY = useCallback(
    (topY: number, options?: { duration?: number; immediate?: boolean }): number => {
      const lenis = lenisRef.current;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const immediate = Boolean(options?.immediate) || prefersReducedMotion;
      const docMax = getDocumentMaxScroll();

      if (lenis) {
        lenis.resize();
        const effectiveLimit = Math.max(lenis.limit, docMax);
        const clampedY = Math.round(Math.max(0, Math.min(topY, effectiveLimit)));

        // If Lenis's internal limit still lags behind real document height, fall back to native scroll
        if (clampedY > lenis.limit + 4) {
          window.scrollTo({
            top: clampedY,
            behavior: immediate ? 'auto' : 'smooth',
          });
          lenis.resize();
          if (immediate) {
            lenis.scrollTo(window.scrollY, { immediate: true, force: true });
          }
          return clampedY;
        }

        // Prevent Lenis early-return when targetScroll equals clampedY while live scrollY hasn't arrived
        if (
          !immediate &&
          Math.abs(lenis.targetScroll - clampedY) < 2 &&
          Math.abs(window.scrollY - clampedY) > 6
        ) {
          lenis.scrollTo(window.scrollY, { immediate: true, force: true });
        }

        lenis.scrollTo(clampedY, {
          force: true,
          immediate,
          duration: options?.duration ?? 0.85,
        });
        return clampedY;
      }

      const clampedY = Math.round(Math.max(0, Math.min(topY, docMax)));
      window.scrollTo({
        top: clampedY,
        behavior: immediate ? 'auto' : 'smooth',
      });
      return clampedY;
    },
    []
  );

  /**
   * Scrolls to a Home section by ID, waiting for DOM mount and settling layout shifts
   * (images, fonts, async Firestore sections) without stopping at intermediate sections.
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
        window.removeEventListener('touchmove', onUserInteract);
        window.removeEventListener('keydown', onKeyInteract);
      };

      const finishSession = () => {
        if (cancelled) return;
        cancelled = true;
        teardownListenersOnly();
        if (cleanupSessionRef.current === abort) {
          cleanupSessionRef.current = null;
        }
        // Release activeTargetSection on the next frame so Navbar scrollspy reads settled coordinates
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
      window.addEventListener('touchmove', onUserInteract, { passive: true });
      window.addEventListener('keydown', onKeyInteract);

      const alignToTarget = (
        mode: 'initial' | 'drift' | 'verify' | 'final'
      ): 'initial' | 'adjusted' | 'settled' => {
        if (cancelled) return 'settled';
        const targetY = computeTargetScrollY(sectionId);
        if (targetY === null) return 'settled';

        if (mode === 'initial') {
          hasStartedScroll = true;
          lastIssuedY = scrollToNumericY(targetY, { duration: isCrossRoute ? 0.75 : 0.8 });
          return 'initial';
        }

        const currentY = Math.round(window.scrollY);
        const targetDrifted = lastIssuedY === null || Math.abs(targetY - lastIssuedY) > 10;

        if (mode === 'drift') {
          if (targetDrifted) {
            lastIssuedY = scrollToNumericY(targetY, { duration: 0.4 });
            return 'adjusted';
          }
          return 'settled';
        }

        const positionOff = Math.abs(currentY - targetY) > 12;
        if (mode === 'verify') {
          if (targetDrifted || positionOff) {
            lastIssuedY = scrollToNumericY(targetY, { duration: 0.32 });
            return 'adjusted';
          }
          return 'settled';
        }

        // 'final': guarantee exact landing even if late async images/sections shifted height
        if (targetDrifted || positionOff) {
          lastIssuedY = scrollToNumericY(targetY, { immediate: true });
          return 'adjusted';
        }
        return 'settled';
      };

      let attempts = 0;
      const maxAttempts = 120;

      const waitForElementAndScroll = () => {
        if (cancelled) return;
        attempts += 1;

        const bodyLocked = document.body.style.overflow === 'hidden';
        const targetExists = sectionId === 'home' || Boolean(resolveSectionElement(sectionId));

        if (!targetExists || bodyLocked) {
          if (attempts < maxAttempts) {
            rafId = window.requestAnimationFrame(waitForElementAndScroll);
          } else {
            finishSession();
          }
          return;
        }

        // Wait 2 layout frames after mount/unlock so React + Tailwind layout measurements settle
        rafId = window.requestAnimationFrame(() => {
          if (cancelled) return;
          rafId = window.requestAnimationFrame(() => {
            if (cancelled) return;

            if (isCrossRoute && lenisRef.current) {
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

            // Drift checks during smooth animation
            const driftCheckpoints = isCrossRoute ? [160, 380, 680] : [200, 480];
            for (const ms of driftCheckpoints) {
              timers.push(
                window.setTimeout(() => {
                  alignToTarget('drift');
                }, ms)
              );
            }

            // Post-animation arrival verification
            const verifyAtMs = isCrossRoute ? 950 : 880;
            timers.push(
              window.setTimeout(() => {
                alignToTarget('verify');
              }, verifyAtMs)
            );

            // Second verification & final landing settle
            const settleAtMs = isCrossRoute ? 1350 : 1150;
            timers.push(
              window.setTimeout(() => {
                const status = alignToTarget('verify');
                if (status === 'adjusted') {
                  timers.push(
                    window.setTimeout(() => {
                      alignToTarget('final');
                      finishSession();
                    }, 360)
                  );
                } else {
                  finishSession();
                }
              }, settleAtMs)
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

        const targetUrl = id === 'home' ? '/' : `/#${id}`;

        if (location.pathname !== '/') {
          pendingTargetRef.current = `#${id}`;
          setActiveTargetSection(id);
          navigate(targetUrl);
          return;
        }

        // Already on Home: preserve hash cleanly in URL without re-triggering route effect
        if (window.location.hash !== (id === 'home' ? '' : `#${id}`)) {
          window.history.replaceState(null, '', targetUrl);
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
