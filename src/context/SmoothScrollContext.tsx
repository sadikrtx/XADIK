import Lenis from 'lenis';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface SmoothScrollContextValue {
  scrollTo: (target: string | number) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
});

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const pendingTargetRef = useRef<string | number | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.1,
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

  const performScroll = useCallback((target: string | number) => {
    const lenis = lenisRef.current;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (typeof target === 'string' && target.startsWith('#')) {
      const id = target.slice(1);
      if (id === 'home') {
        if (lenis) {
          lenis.scrollTo(0);
        } else {
          window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        }
        return true;
      }

      const el = document.getElementById(id);
      if (el) {
        if (lenis) {
          lenis.scrollTo(el, { offset: -80 });
        } else {
          const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 80);
          window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        }
        return true;
      }
      return false;
    }

    if (lenis) {
      lenis.scrollTo(target);
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
    return true;
  }, []);

  // Handle cross-route navigation: wait until Home section mounts in DOM, then smooth-scroll with offset.
  useEffect(() => {
    if (location.pathname === '/') {
      const pending = pendingTargetRef.current;
      const targetToScroll = pending !== null ? pending : location.hash || null;
      if (pending !== null) {
        pendingTargetRef.current = null;
      }

      if (targetToScroll) {
        let rafId = 0;
        let attempts = 0;
        const maxAttempts = 90;

        const tryScroll = () => {
          attempts += 1;
          if (typeof targetToScroll === 'string' && targetToScroll.startsWith('#')) {
            const id = targetToScroll.slice(1);
            if (id !== 'home' && !document.getElementById(id)) {
              if (attempts < maxAttempts) {
                rafId = window.requestAnimationFrame(tryScroll);
              }
              return;
            }
          }
          // Wait 1 extra layout frame after mount so measurements are settled
          rafId = window.requestAnimationFrame(() => {
            performScroll(targetToScroll);
          });
        };

        rafId = window.requestAnimationFrame(tryScroll);
        return () => window.cancelAnimationFrame(rafId);
      }
    } else {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, [location.pathname, location.hash, performScroll]);

  const scrollTo = useCallback(
    (target: string | number) => {
      if (typeof target === 'string' && target.startsWith('#') && location.pathname !== '/') {
        pendingTargetRef.current = target;
        navigate('/');
        return;
      }
      performScroll(target);
    },
    [location.pathname, navigate, performScroll]
  );

  return (
    <SmoothScrollContext.Provider value={{ scrollTo }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll(): SmoothScrollContextValue {
  return useContext(SmoothScrollContext);
}
