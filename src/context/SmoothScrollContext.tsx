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

    if (typeof target === 'string' && target.startsWith('#')) {
      const id = target.slice(1);
      if (id === 'home') {
        if (lenis) {
          lenis.scrollTo(0);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      const el = document.getElementById(id);
      if (el) {
        if (lenis) {
          lenis.scrollTo(el, { offset: -80 });
        } else {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
      return;
    }

    if (lenis) {
      lenis.scrollTo(target);
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'smooth' });
    }
  }, []);

  // Handle cross-route navigation: scroll to pending anchor on Home, or scroll to top on detail routes.
  useEffect(() => {
    if (location.pathname === '/') {
      const pending = pendingTargetRef.current;
      if (pending !== null) {
        pendingTargetRef.current = null;
        const rafId = window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            performScroll(pending);
          });
        });
        return () => window.cancelAnimationFrame(rafId);
      }

      if (location.hash) {
        const hashTarget = location.hash;
        const rafId = window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            performScroll(hashTarget);
          });
        });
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
