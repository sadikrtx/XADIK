import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import {
  initMotionLifecycle,
  isLiteModeActive,
  subscribeLiteMode,
} from '../utils/performanceMode';
import { subscribeScroll } from '../utils/scrollHub';

export interface StoryChapter {
  id: string;
  triggerId: string;
  num: string;
  labelBn: string;
  labelEn: string;
}

/**
 * Exact 10-chapter journey order matching the live Home page sections.
 * Chapter numbers always stay Latin mono ("01" .. "10"); labels translate BN/EN.
 */
export const HOME_CHAPTERS: readonly StoryChapter[] = [
  { id: 'home', triggerId: 'home', num: '01', labelBn: 'হিরো', labelEn: 'Hero' },
  { id: 'services', triggerId: 'services', num: '02', labelBn: 'সার্ভিস', labelEn: 'Services' },
  { id: 'quote-builder', triggerId: 'quote-builder', num: '03', labelBn: 'কোট', labelEn: 'Quote' },
  { id: 'portfolio', triggerId: 'portfolio', num: '04', labelBn: 'পোর্টফোলিও', labelEn: 'Portfolio' },
  { id: 'live-demo', triggerId: 'live-demo', num: '05', labelBn: 'লাইভ ডেমো', labelEn: 'Live Demo' },
  { id: 'store', triggerId: 'store', num: '06', labelBn: 'স্টোর', labelEn: 'Store' },
  { id: 'about', triggerId: 'about', num: '07', labelBn: 'আমার সম্পর্কে', labelEn: 'About' },
  { id: 'process', triggerId: 'process', num: '08', labelBn: 'প্রসেস', labelEn: 'Process' },
  { id: 'faq', triggerId: 'faq', num: '09', labelBn: 'FAQ', labelEn: 'FAQ' },
  { id: 'contact', triggerId: 'contact', num: '10', labelBn: 'যোগাযোগ', labelEn: 'Contact' },
];

const TOTAL_CHAPTERS_LABEL = String(HOME_CHAPTERS.length).padStart(2, '0');

/**
 * Desktop-only subtle teal ring cursor glow following the mouse with gentle lag.
 * Native cursor stays 100% visible; disabled on touch devices and prefers-reduced-motion.
 */
function CustomCursorGlow() {
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches || isLiteModeActive()) return;

    const ring = ringRef.current;
    if (!ring) return;

    let visible = false;
    let hovering = false;
    let tx = -100;
    let ty = -100;
    let cx = -100;
    let cy = -100;
    let rafId = 0;

    const render = () => {
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;
      const scale = hovering ? 1.72 : 1;
      ring.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`;

      if (Math.abs(tx - cx) > 0.35 || Math.abs(ty - cy) > 0.35) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(render);
      }
    };

    const onMove = (event: MouseEvent) => {
      tx = event.clientX;
      ty = event.clientY;
      if (!visible) {
        visible = true;
        cx = tx;
        cy = ty;
        ring.style.opacity = '1';
      }
      const target = event.target instanceof Element ? event.target : null;
      const nextHover = Boolean(
        target?.closest('a, button, [role="button"], input, textarea, select')
      );
      if (nextHover !== hovering) {
        hovering = nextHover;
        ring.dataset.hover = hovering ? '1' : '0';
      }
      kick();
    };

    const onLeave = () => {
      visible = false;
      ring.style.opacity = '0';
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      data-hover="0"
      className="pointer-events-none fixed top-0 left-0 z-[70] hidden h-7 w-7 rounded-full border border-[#2DD4BF]/55 bg-[#2DD4BF]/[0.04] opacity-0 shadow-[0_0_18px_rgba(45,212,191,0.22)] transition-[opacity,border-color,background-color] duration-200 will-change-transform data-[hover=1]:border-[#22D3EE]/85 data-[hover=1]:bg-[#2DD4BF]/[0.1] [@media(hover:hover)_and_(pointer:fine)]:block"
    />
  );
}

export function ScrollStoryShell() {
  const { pathname } = useLocation();
  const { lang } = useLanguage();
  const { scrollTo } = useSmoothScroll();
  const isHome = pathname === '/';
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');

  const [activeIndex, setActiveIndex] = useState(0);
  const [isLite, setIsLite] = useState(() => isLiteModeActive());
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cleanupLifecycle = initMotionLifecycle();
    const unsubLite = subscribeLiteMode(setIsLite);
    return () => {
      cleanupLifecycle();
      unsubLite();
    };
  }, []);

  // One-time section reveal choreography + image settle on Home
  useEffect(() => {
    if (!isHome) return;
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      document.documentElement.classList.remove('xadik-motion-ready');
      return;
    }

    document.documentElement.classList.add('xadik-motion-ready');
    const observed = new WeakSet<Element>();
    const mainEl = document.getElementById('main-content');
    if (!mainEl) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            io.unobserve(entry.target); // reveal once only, never re-hide on scroll up
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -24px 0px' }
    );

    const registerSections = () => {
      const sections = mainEl.querySelectorAll<HTMLElement>('section');
      const vh = window.innerHeight || 900;
      sections.forEach((section) => {
        // Skip hero (already has kinetic word reveal + WebGL) and marquee ticker
        if (section.id === 'home' || section.classList.contains('skills-marquee-wrapper')) {
          return;
        }
        if (observed.has(section)) {
          const r = section.getBoundingClientRect();
          if (r.top < vh * 1.1 && r.bottom > -60) {
            section.classList.add('is-revealed');
          }
          return;
        }
        observed.add(section);
        section.classList.add('story-reveal-section');

        const rect = section.getBoundingClientRect();
        // Reveal immediately if already inside or above viewport (handles direct hash jumps and scroll-up)
        if (rect.top < vh * 1.05 || rect.bottom <= vh * 1.05) {
          section.classList.add('is-revealed');
        } else {
          io.observe(section);
        }
      });
    };

    registerSections();
    // Re-scan after lazy/Firestore-driven sections mount; guarantee nothing stays hidden after 1s
    const rescanTimer = window.setTimeout(registerSections, 520);
    const safetyTimer = window.setTimeout(() => {
      mainEl.querySelectorAll<HTMLElement>('section.story-reveal-section').forEach((s) => {
        s.classList.add('is-revealed');
      });
    }, 1000);

    return () => {
      window.clearTimeout(rescanTimer);
      window.clearTimeout(safetyTimer);
      io.disconnect();
      document.documentElement.classList.remove('xadik-motion-ready');
    };
  }, [isHome]);

  // Shared scrollHub subscriber: mobile progress bar, chapter rail index, and cached-node gentle parallax
  useEffect(() => {
    if (!isHome) return;
    if (typeof window === 'undefined') return;

    let cachedChapterEls: Array<HTMLElement | null> = [];
    let cachedGhostNodes: Array<{ el: HTMLElement; parent: HTMLElement; dir: number }> = [];

    const cacheNodes = () => {
      cachedChapterEls = HOME_CHAPTERS.map(
        (chapter) =>
          document.getElementById(chapter.triggerId) ||
          (chapter.id === 'faq' ? document.getElementById('contact') : null)
      );
      cachedGhostNodes = [];
      document.querySelectorAll<HTMLElement>('[data-ghost-word]').forEach((el, i) => {
        if (el.parentElement) {
          cachedGhostNodes.push({ el, parent: el.parentElement, dir: i % 2 === 0 ? 1 : -1 });
        }
      });
    };

    cacheNodes();
    const recacheTimer = window.setTimeout(cacheNodes, 650);

    const unsubscribe = subscribeScroll((snap) => {
      // Update mobile progress bar directly via transform (zero React re-renders, zero root style invalidation)
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${snap.progress.toFixed(4)})`;
      }

      // READ PHASE: gather chapter positions before writing any transforms
      if (snap.y >= snap.maxScroll - 48) {
        setActiveIndex((prev) =>
          prev === HOME_CHAPTERS.length - 1 ? prev : HOME_CHAPTERS.length - 1
        );
      } else {
        const probeLine = snap.headerHeight + snap.vh * 0.34;
        let currentIdx = 0;
        for (let i = 0; i < cachedChapterEls.length; i++) {
          const el = cachedChapterEls[i];
          if (el && el.getBoundingClientRect().top <= probeLine) {
            currentIdx = i;
          }
        }
        setActiveIndex((prev) => (prev === currentIdx ? prev : currentIdx));
      }

      // Gentle compositor-only horizontal ghost-word parallax (disabled in Lite Mode)
      if (!isLiteModeActive() && cachedGhostNodes.length > 0) {
        const center = snap.vh * 0.5;
        const writes: Array<{ el: HTMLElement; shift: number }> = [];
        for (const item of cachedGhostNodes) {
          const rect = item.parent.getBoundingClientRect();
          if (rect.bottom < -160 || rect.top > snap.vh + 160) continue;
          const shift = ((rect.top + rect.height * 0.5 - center) / snap.vh) * 44 * item.dir;
          writes.push({ el: item.el, shift: Math.max(-52, Math.min(52, shift)) });
        }
        // WRITE PHASE
        for (const w of writes) {
          w.el.style.transform = `translate3d(${w.shift.toFixed(1)}px, 0, 0)`;
        }
      }
    });

    return () => {
      window.clearTimeout(recacheTimer);
      unsubscribe();
    };
  }, [isHome]);

  if (isAdmin) return null;

  const activeChapter = HOME_CHAPTERS[activeIndex] ?? HOME_CHAPTERS[0];

  return (
    <>
      {!isLite && <CustomCursorGlow />}

      {isHome && (
        <>
          {/* Mobile & Tablet (<1024px): slim 2px teal-cyan scroll progress bar directly under header */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-[64px] z-40 h-[2px] bg-white/[0.04] min-[900px]:top-[72px] lg:hidden"
          >
            <div
              ref={progressBarRef}
              style={{ transform: 'scaleX(0)' }}
              className="h-full w-full origin-left bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE] will-change-transform"
            />
          </div>

          {/* Desktop (>=1024px): fixed right-edge chapter rail (labels float cleanly left — zero edge clipping) */}
          <nav
            aria-label={lang === 'bn' ? 'সেকশন নেভিগেশন' : 'Page chapters'}
            className="fixed top-1/2 right-5 z-30 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex"
          >
            {HOME_CHAPTERS.map((chapter, idx) => {
              const isActive = idx === activeIndex;
              const label = lang === 'bn' ? chapter.labelBn : chapter.labelEn;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => scrollTo(`#${chapter.triggerId}`)}
                  aria-label={`${chapter.num} ${label}`}
                  aria-current={isActive ? 'location' : undefined}
                  className="group relative flex h-4 w-5 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <span
                    className={`pointer-events-none absolute top-1/2 right-full mr-3 -translate-y-1/2 select-none whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium shadow-[0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-200 ${
                      isActive
                        ? 'border-[#2DD4BF]/35 bg-[#0E141B]/95 text-[#F4F1EA] opacity-0 translate-x-1 group-hover:translate-x-0 group-hover:opacity-100'
                        : 'border-white/[0.1] bg-[#0E141B]/92 text-[#9AA7B0] opacity-0 translate-x-1 group-hover:translate-x-0 group-hover:opacity-100'
                    }`}
                  >
                    <span className="mr-1.5 font-mono text-[10px] text-[#2DD4BF] tabular-nums">
                      {chapter.num}
                    </span>
                    {label}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`block rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? 'h-6 w-[5px] bg-gradient-to-b from-[#2DD4BF] to-[#22D3EE] shadow-[0_0_12px_rgba(45,212,191,0.65)]'
                        : 'h-2 w-2 bg-white/[0.24] group-hover:scale-125 group-hover:bg-[#2DD4BF]/80'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Desktop (>=1024px): fixed bottom-right scene counter cleanly ABOVE WhatsApp float (bottom-6 + 56px = 80px) */}
          <div
            aria-live="polite"
            aria-label={
              lang === 'bn'
                ? `অধ্যায় ${activeChapter.num} / ${TOTAL_CHAPTERS_LABEL}`
                : `Chapter ${activeChapter.num} of ${TOTAL_CHAPTERS_LABEL}`
            }
            className="pointer-events-none fixed right-6 bottom-[92px] z-30 hidden items-center gap-1.5 rounded-full border border-white/[0.09] bg-[#0E141B]/90 px-3 py-1.5 font-mono text-[11.5px] tracking-[0.12em] shadow-[0_10px_28px_rgba(0,0,0,0.45)] tabular-nums lg:flex"
          >
            <span className="font-semibold text-[#2DD4BF]">{activeChapter.num}</span>
            <span className="text-[#9AA7B0]/55">/</span>
            <span className="text-[#9AA7B0]">{TOTAL_CHAPTERS_LABEL}</span>
          </div>
        </>
      )}
    </>
  );
}
