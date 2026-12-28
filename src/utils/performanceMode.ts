export type PerformanceTier = 'full' | 'mobile' | 'lite';

let runtimeLiteForced = false;
const liteListeners = new Set<(isLite: boolean) => void>();

export function detectIsLowPowerDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return true;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;
  return false;
}

export function detectReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isLiteModeActive(): boolean {
  return runtimeLiteForced || detectReducedMotion() || detectIsLowPowerDevice();
}

export function getPerformanceTier(): PerformanceTier {
  if (isLiteModeActive()) return 'lite';
  if (typeof window !== 'undefined' && window.innerWidth < 768) return 'mobile';
  return 'full';
}

function syncRootClasses() {
  if (typeof document === 'undefined') return;
  const lite = isLiteModeActive();
  document.documentElement.classList.toggle('xadik-lite-mode', lite);
}

/** Called silently if sustained FPS drops below 45 for 2s */
export function activateRuntimeLiteMode(): void {
  if (runtimeLiteForced) return;
  runtimeLiteForced = true;
  syncRootClasses();
  liteListeners.forEach((fn) => fn(true));
}

export function subscribeLiteMode(fn: (isLite: boolean) => void): () => void {
  liteListeners.add(fn);
  return () => {
    liteListeners.delete(fn);
  };
}

let globalLifecycleReady = false;

/**
 * Initializes document-level visibility pausing + IntersectionObserver off-screen pausing
 * for all infinite CSS animations marked with [data-anim-pause].
 */
export function initMotionLifecycle(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  syncRootClasses();

  if (globalLifecycleReady) return () => {};
  globalLifecycleReady = true;

  const onVisibility = () => {
    document.documentElement.classList.toggle('xadik-tab-hidden', document.hidden);
  };
  onVisibility();
  document.addEventListener('visibilitychange', onVisibility, { passive: true });

  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onReducedChange = () => {
    syncRootClasses();
    const lite = isLiteModeActive();
    liteListeners.forEach((fn) => fn(lite));
  };
  mediaQuery.addEventListener?.('change', onReducedChange);

  let io: IntersectionObserver | null = null;
  let mo: MutationObserver | null = null;
  const observed = new WeakSet<Element>();

  const scanAnimated = () => {
    if (!io) return;
    const targets = document.querySelectorAll<HTMLElement>(
      '[data-anim-pause], .portrait-float, .phone-float, .phone-float-6s, .demo-orbit-ring-a, .demo-orbit-ring-b, .demo-chip-float, .xona-concentric-ring, .xona-concentric-ring-active, .xona-orb-core, .xona-avatar-ring, .about-border-breathe, .ambient-orb-drift-a, .ambient-orb-drift-b, .quote-orb-drift-a, .quote-orb-drift-b, .quote-node-pulse, .quote-shine-loop, .panel-glow-spin, .skills-marquee-track, .demo-cta-pulse, .status-dot-pulse, .notfound-float-glow'
    );
    targets.forEach((el) => {
      if (observed.has(el)) return;
      observed.add(el);
      io!.observe(el);
    });
  };

  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
        }
      },
      { threshold: 0.01, rootMargin: '80px 0px 80px 0px' }
    );
    scanAnimated();
  }

  let scanTimer = 0;
  if (typeof MutationObserver !== 'undefined' && document.body) {
    mo = new MutationObserver(() => {
      if (scanTimer) return;
      scanTimer = window.setTimeout(() => {
        scanTimer = 0;
        scanAnimated();
      }, 280);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  return () => {
    globalLifecycleReady = false;
    if (scanTimer) window.clearTimeout(scanTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    mediaQuery.removeEventListener?.('change', onReducedChange);
    io?.disconnect();
    mo?.disconnect();
  };
}
