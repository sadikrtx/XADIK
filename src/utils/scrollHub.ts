export interface ScrollSnapshot {
  y: number;
  vh: number;
  vw: number;
  maxScroll: number;
  progress: number;
  headerHeight: number;
}

type ScrollListener = (snap: ScrollSnapshot) => void;

const listeners = new Set<ScrollListener>();
let attached = false;
let rafId = 0;
let resizeTimer = 0;
let ro: ResizeObserver | null = null;

// Cached layout measurements so scroll frames never trigger synchronous reflow via scrollHeight/header reads
let cachedDocHeight = 0;
let cachedHeaderHeight = 72;
let cachedVh = 800;
let cachedVw = 1200;

function measureLayoutCache() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  cachedVh = window.innerHeight || 800;
  cachedVw = window.innerWidth || 1200;
  cachedDocHeight = Math.max(
    document.documentElement.scrollHeight,
    document.body ? document.body.scrollHeight : 0
  );
  const header = document.querySelector('header');
  if (header) {
    const h = Math.round(header.getBoundingClientRect().height);
    if (h > 0) cachedHeaderHeight = h;
  }
}

function buildSnapshot(): ScrollSnapshot {
  const y = typeof window !== 'undefined' ? window.scrollY || 0 : 0;
  const maxScroll = Math.max(0, cachedDocHeight - cachedVh);
  const progress = maxScroll > 0 ? Math.max(0, Math.min(1, y / maxScroll)) : 0;
  return {
    y,
    vh: cachedVh,
    vw: cachedVw,
    maxScroll,
    progress,
    headerHeight: cachedHeaderHeight,
  };
}

function flush() {
  rafId = 0;
  const snap = buildSnapshot();
  listeners.forEach((fn) => {
    try {
      fn(snap);
    } catch {
      // keep remaining subscribers healthy
    }
  });
}

function scheduleFlush() {
  if (!rafId && typeof window !== 'undefined') {
    rafId = window.requestAnimationFrame(flush);
  }
}

function onResize() {
  if (resizeTimer) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    resizeTimer = 0;
    measureLayoutCache();
    scheduleFlush();
  }, 150);
}

function attach() {
  if (attached || typeof window === 'undefined') return;
  attached = true;
  measureLayoutCache();
  window.addEventListener('scroll', scheduleFlush, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  if (typeof ResizeObserver !== 'undefined' && document.body) {
    ro = new ResizeObserver(() => {
      const nextHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body ? document.body.scrollHeight : 0
      );
      if (Math.abs(nextHeight - cachedDocHeight) > 4) {
        cachedDocHeight = nextHeight;
        scheduleFlush();
      }
    });
    ro.observe(document.body);
  }
}

function detachIfEmpty() {
  if (!attached || listeners.size > 0 || typeof window === 'undefined') return;
  attached = false;
  if (rafId) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
  if (resizeTimer) {
    window.clearTimeout(resizeTimer);
    resizeTimer = 0;
  }
  window.removeEventListener('scroll', scheduleFlush);
  window.removeEventListener('resize', onResize);
  ro?.disconnect();
  ro = null;
}

export function getScrollSnapshot(): ScrollSnapshot {
  if (typeof window !== 'undefined' && cachedDocHeight === 0) {
    measureLayoutCache();
  }
  return buildSnapshot();
}

export function refreshScrollLayout(): void {
  measureLayoutCache();
  scheduleFlush();
}

export function subscribeScroll(listener: ScrollListener, emitInitial = true): () => void {
  attach();
  listeners.add(listener);
  if (emitInitial && typeof window !== 'undefined') {
    measureLayoutCache();
    listener(buildSnapshot());
  }
  return () => {
    listeners.delete(listener);
    detachIfEmpty();
  };
}

/**
 * Fires `true` immediately when scrolling begins and `false` after `idleMs` of stillness.
 * Reuses the single passive scrollHub listener so floating buttons never add extra listeners.
 */
export function subscribeScrollActive(
  onChange: (active: boolean) => void,
  idleMs = 200
): () => void {
  if (typeof window === 'undefined') return () => {};
  let active = false;
  let lastY = window.scrollY || 0;
  let idleTimer = 0;

  const unsubscribe = subscribeScroll((snap) => {
    if (Math.abs(snap.y - lastY) < 1) return;
    lastY = snap.y;
    if (!active) {
      active = true;
      onChange(true);
    }
    if (idleTimer) window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      idleTimer = 0;
      active = false;
      onChange(false);
    }, idleMs);
  }, false);

  return () => {
    if (idleTimer) {
      window.clearTimeout(idleTimer);
      idleTimer = 0;
    }
    unsubscribe();
  };
}

/**
 * Fires `true` while the user is actively scrolling DOWN, and `false` as soon as
 * they scroll UP or stop scrolling for `idleMs`. Reuses the single scrollHub listener.
 */
export function subscribeScrollDimDown(
  onChange: (dimmed: boolean) => void,
  idleMs = 200
): () => void {
  if (typeof window === 'undefined') return () => {};
  let dimmed = false;
  let lastY = window.scrollY || 0;
  let idleTimer = 0;

  const setDim = (next: boolean) => {
    if (dimmed === next) return;
    dimmed = next;
    onChange(next);
  };

  const unsubscribe = subscribeScroll((snap) => {
    const dy = snap.y - lastY;
    if (Math.abs(dy) < 2) return;
    lastY = snap.y;

    if (dy > 0) {
      setDim(true);
      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        idleTimer = 0;
        setDim(false);
      }, idleMs);
    } else {
      if (idleTimer) {
        window.clearTimeout(idleTimer);
        idleTimer = 0;
      }
      setDim(false);
    }
  }, false);

  return () => {
    if (idleTimer) {
      window.clearTimeout(idleTimer);
      idleTimer = 0;
    }
    unsubscribe();
  };
}

export interface MobileFloatContext {
  quoteInView: boolean;
  portfolioInView: boolean;
}

/**
 * Tracks whether #quote-builder or #portfolio currently overlaps the mobile bottom float zone.
 * Reuses the single passive scrollHub listener with cached element references.
 */
export function subscribeMobileFloatContext(
  onChange: (ctx: MobileFloatContext) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  let quoteEl: HTMLElement | null = document.getElementById('quote-builder');
  let portfolioEl: HTMLElement | null = document.getElementById('portfolio');
  let prevQuote = false;
  let prevPortfolio = false;

  const unsubscribe = subscribeScroll((snap) => {
    if (snap.vw >= 1024) {
      if (prevQuote || prevPortfolio) {
        prevQuote = false;
        prevPortfolio = false;
        onChange({ quoteInView: false, portfolioInView: false });
      }
      return;
    }

    if (!quoteEl || !quoteEl.isConnected) {
      quoteEl = document.getElementById('quote-builder');
    }
    if (!portfolioEl || !portfolioEl.isConnected) {
      portfolioEl = document.getElementById('portfolio');
    }

    let nextQuote = false;
    if (quoteEl) {
      const r = quoteEl.getBoundingClientRect();
      nextQuote = r.top < snap.vh - 100 && r.bottom > 160;
    }

    let nextPortfolio = false;
    if (portfolioEl) {
      const r = portfolioEl.getBoundingClientRect();
      nextPortfolio = r.top < snap.vh - 80 && r.bottom > 160;
    }

    if (nextQuote !== prevQuote || nextPortfolio !== prevPortfolio) {
      prevQuote = nextQuote;
      prevPortfolio = nextPortfolio;
      onChange({ quoteInView: nextQuote, portfolioInView: nextPortfolio });
    }
  });

  return unsubscribe;
}
