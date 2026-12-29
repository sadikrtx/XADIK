import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useProjects } from '../context/ProjectsContext';
import { type PortfolioProject } from '../types/project';
import { ProjectMedia, ProjectStatusBadge, sanitizeProjectImageUrl } from './ProjectVisual';
import { sanitizeExternalUrl } from './SocialIcons';
import { subscribeScroll } from '../utils/scrollHub';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const MONOGRAM_PALETTES = [
  'from-[#0F3136] via-[#0E1E25] to-[#0B0F14]',
  'from-[#102B38] via-[#0E1A22] to-[#0B0F14]',
  'from-[#162C2B] via-[#0E181C] to-[#0B0F14]',
  'from-[#1C2832] via-[#101820] to-[#0B0F14]',
  'from-[#1A2D2F] via-[#0F1B1F] to-[#0B0F14]',
  'from-[#262317] via-[#13191D] to-[#0B0F14]',
] as const;

interface PortfolioCardProps {
  project: PortfolioProject;
  index?: number;
}

/** Preserved for ProjectDetailPage related-projects section. */
export function PortfolioCard({ project, index = 0 }: PortfolioCardProps) {
  const { lang, t } = useLanguage();
  const { prefetchProject } = useProjects();
  const prefersReducedMotion = useReducedMotion();

  const tagline = lang === 'bn' ? project.taglineBn : project.taglineEn;
  const liveHref = sanitizeExternalUrl(project.liveUrl);
  const cardImageUrl = project.imageUrl?.trim() || project.galleryImages?.[0]?.trim() || '';

  const handlePrefetch = () => {
    prefetchProject(project.slug);
  };

  return (
    <motion.article
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.65,
        delay: prefersReducedMotion ? 0 : (index % 3) * 0.08,
        ease: EASE_CURVE,
      }}
      className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] transition-[transform,border-color] duration-350 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-[6px] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[rgba(45,212,191,0.45)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.06]">
        <ProjectMedia
          name={project.name}
          slug={project.slug}
          imageUrl={cardImageUrl}
          category={project.category?.trim() || project.tech[0]}
          variant="card"
          showLabel={false}
          zoomOnHover
        />
        <div className="absolute top-3.5 right-3.5 z-10">
          <ProjectStatusBadge status={project.status} liveUrl={project.liveUrl} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-[22px]">
        <h3 className="font-display text-[20px] font-bold leading-snug text-[#F4F1EA]">
          {project.name}
        </h3>

        <p className="mt-2 line-clamp-2 text-[15px] leading-[1.6] text-[#9AA7B0]">{tagline}</p>

        {project.tech.length > 0 && (
          <div className="mt-[14px] flex flex-wrap gap-2">
            {project.tech.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.04] px-[11px] py-[5px] text-[12px] leading-none text-[#9AA7B0]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-[18px]">
          <Link
            to={`/project/${project.slug}`}
            onMouseEnter={handlePrefetch}
            onFocus={handlePrefetch}
            className="bg-gradient-accent inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-[14px] px-4 py-2 text-[14px] font-semibold text-[#0B0F14] transition-opacity duration-200 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {t.portfolio.detailsButton}
          </Link>

          {liveHref && (
            <a
              href={liveHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center whitespace-nowrap px-1 text-[14px] font-semibold text-[#2DD4BF] transition-opacity duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              {t.portfolio.viewLive}
            </a>
          )}
        </div>
      </div>
    </motion.article>
  );
}

interface GalleryPanelProps {
  project: PortfolioProject;
  index: number;
  className?: string;
}

function GalleryPanel({ project, index, className = '' }: GalleryPanelProps) {
  const { lang } = useLanguage();
  const { prefetchProject } = useProjects();
  const [imgFailed, setImgFailed] = useState(false);

  const indexLabel = String(index + 1).padStart(2, '0');
  const tagline = lang === 'bn' ? project.taglineBn : project.taglineEn;
  const category = project.category?.trim() || project.tech[0] || 'Web App';
  const liveHref = sanitizeExternalUrl(project.liveUrl);
  const rawImage = project.imageUrl?.trim() || project.galleryImages?.[0]?.trim() || '';
  const safeImage = !imgFailed ? sanitizeProjectImageUrl(rawImage) : '';
  const palette = MONOGRAM_PALETTES[index % MONOGRAM_PALETTES.length];

  const handlePrefetch = () => prefetchProject(project.slug);

  return (
    <article
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-white/[0.09] bg-[#10161D] transition-[transform,border-color,box-shadow] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-1.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#2DD4BF]/55 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_24px_70px_rgba(0,0,0,0.6),0_0_40px_rgba(45,212,191,0.12)] ${className}`}
    >
      {/* Rich Per-Product Visual Panel OR Real Admin Image with subtle parallax zoom */}
      <div className={`relative min-h-[250px] w-full overflow-hidden border-b border-white/[0.07] bg-gradient-to-br ${palette} sm:min-h-[270px] lg:min-h-[300px]`}>
        {safeImage ? (
          <>
            <img
              src={safeImage}
              alt={project.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10161D] via-[#10161D]/25 to-transparent"
            />
            {/* Top-left Status Badge */}
            <div className="absolute top-4 left-4 z-10">
              <ProjectStatusBadge status={project.status} liveUrl={project.liveUrl} />
            </div>
          </>
        ) : (
          <ProjectMedia
            name={project.name}
            slug={project.slug}
            imageUrl=""
            category={category}
            chips={project.tech.slice(0, 3)}
            badgeText={
              liveHref
                ? lang === 'bn'
                  ? 'লাইভ'
                  : 'Live'
                : project.status === 'coming-soon'
                  ? lang === 'bn'
                    ? 'শীঘ্রই'
                    : 'Coming Soon'
                  : lang === 'bn'
                    ? 'ডেমো'
                    : 'Preview'
            }
            variant="showcase"
            showLabel={false}
          />
        )}

        {/* Giant Outlined Background Index Numeral */}
        <span
          aria-hidden="true"
          className="portfolio-index-bg pointer-events-none absolute right-5 bottom-1 z-[1] select-none font-display text-[80px] font-extrabold leading-none tabular-nums opacity-45 sm:text-[108px] lg:text-[132px]"
        >
          {indexLabel}
        </span>
      </div>

      {/* Panel Body */}
      <div className="relative flex flex-1 flex-col p-5 sm:p-7 lg:p-8">
        <div className="flex items-center gap-2 text-[12px] font-medium text-[#2DD4BF]">
          <span className="font-mono tabular-nums">{indexLabel}</span>
          <span aria-hidden="true" className="text-white/[0.25]">·</span>
          <span className="truncate text-[#9AA7B0]">{category}</span>
        </div>

        <h3 className="font-display mt-2.5 text-[clamp(1.5rem,3vw,2.55rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA]">
          {project.name}
        </h3>

        <p className="mt-2.5 line-clamp-2 max-w-[600px] pr-6 text-[14.5px] leading-[1.65] text-[#9AA7B0] sm:pr-0 sm:text-[15.5px]">
          {tagline}
        </p>

        {project.tech.length > 0 && (
          <p className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-[#9AA7B0]/80">
            {project.tech.slice(0, 4).map((tag, tagIdx) => (
              <span key={tag} className="inline-flex items-center gap-2.5">
                <span>{tag}</span>
                {tagIdx < Math.min(project.tech.length, 4) - 1 && (
                  <span aria-hidden="true" className="text-[#2DD4BF]/50">·</span>
                )}
              </span>
            ))}
          </p>
        )}

        {/* Actions (existing routes only) */}
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
          <Link
            to={`/project/${project.slug}`}
            onMouseEnter={handlePrefetch}
            onFocus={handlePrefetch}
            className="bg-gradient-accent btn-shine inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 py-2.5 text-[14px] font-semibold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.26)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <span>{lang === 'bn' ? 'বিস্তারিত দেখুন' : 'View details'}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>

          {liveHref && (
            <a
              href={liveHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-white/[0.14] bg-[#0B0F14]/80 px-5 py-2.5 text-[14px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              <span>{lang === 'bn' ? 'লাইভ ডেমো' : 'Live demo'}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function Portfolio() {
  const { lang, t } = useLanguage();
  const { projects } = useProjects();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const pinWrapRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const mobileCarouselRef = useRef<HTMLDivElement | null>(null);

  const [pinDistance, setPinDistance] = useState(0);
  const [activeDesktopIdx, setActiveDesktopIdx] = useState(0);
  const [activeMobileIdx, setActiveMobileIdx] = useState(0);

  const totalCount = projects.length;
  const totalLabel = String(totalCount).padStart(2, '0');

  // Measure horizontal overflow width cleanly for desktop pinned scroll distance
  useEffect(() => {
    if (prefersReducedMotion || totalCount <= 1) {
      setPinDistance(0);
      return;
    }

    const measure = () => {
      if (window.innerWidth < 1024) {
        setPinDistance(0);
        return;
      }
      const track = trackRef.current;
      if (!track) return;
      const dist = Math.max(0, track.scrollWidth - window.innerWidth + 80);
      setPinDistance(dist);
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro && trackRef.current) ro.observe(trackRef.current);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [prefersReducedMotion, totalCount]);

  // Shared scrollHub vertical-to-horizontal track translation on desktop
  useEffect(() => {
    if (prefersReducedMotion || pinDistance <= 0) return;

    return subscribeScroll((snap) => {
      const wrap = pinWrapRef.current;
      const track = trackRef.current;
      if (!wrap || !track || snap.vw < 1024) return;

      const rect = wrap.getBoundingClientRect();
      const headerOffset = snap.headerHeight || 72;
      const scrollable = Math.max(1, rect.height - (snap.vh - headerOffset));
      const traveled = headerOffset - rect.top;
      const progress = Math.max(0, Math.min(1, traveled / scrollable));

      track.style.transform = `translate3d(${(-progress * pinDistance).toFixed(1)}px, 0, 0)`;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      const nextIdx = Math.min(
        totalCount - 1,
        Math.round(progress * Math.max(0, totalCount - 1))
      );
      setActiveDesktopIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    });
  }, [prefersReducedMotion, pinDistance, totalCount]);

  // Mobile snap-carousel active dot sync
  useEffect(() => {
    const el = mobileCarouselRef.current;
    if (!el || prefersReducedMotion) return;

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const max = Math.max(1, el.scrollWidth - el.clientWidth);
        const ratio = Math.max(0, Math.min(1, el.scrollLeft / max));
        const idx = Math.round(ratio * Math.max(0, totalCount - 1));
        setActiveMobileIdx((prev) => (prev === idx ? prev : idx));
      });
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', onScroll);
    };
  }, [prefersReducedMotion, totalCount]);

  const scrollMobileTo = (index: number) => {
    const el = mobileCarouselRef.current;
    if (!el) return;
    const child = el.children[index] as HTMLElement | undefined;
    if (child) {
      el.scrollTo({
        left: child.offsetLeft - 16,
        behavior: 'smooth',
      });
    }
  };

  if (totalCount === 0) return null;

  // Reduced-motion fallback: clean static vertical stack, zero pin or horizontal drive
  if (prefersReducedMotion) {
    return (
      <section
        id="portfolio"
        className="scroll-mt-20 bg-[#0B0F14] py-16 md:py-24"
      >
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-5">
          <div className="max-w-[720px]">
            <p className="inline-flex items-center gap-2.5 text-[12.5px] font-medium tracking-[0.06em] text-[#2DD4BF]">
              <span className="font-mono tabular-nums">04</span>
              <span aria-hidden="true" className="text-white/[0.25]">—</span>
              <span>{lang === 'bn' ? 'পোর্টফোলিও' : 'Portfolio'}</span>
            </p>
            <h2 className="font-display mt-3 text-[clamp(2rem,5vw,3.4rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA]">
              {t.portfolio.title}
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.65] text-[#9AA7B0]">
              {t.portfolio.subtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, index) => (
              <GalleryPanel key={project.slug} project={project} index={index} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="portfolio"
      className="scene-mesh-emerald relative scroll-mt-20 overflow-x-clip bg-[#0B0F14]"
    >

      {/* DESKTOP (>=1024px): Pinned vertical-to-horizontal scroll gallery */}
      <div
        ref={pinWrapRef}
        className="hidden lg:block"
        style={{
          height: pinDistance > 0 ? `calc(100svh - 72px + ${pinDistance}px)` : 'auto',
        }}
      >
        <div className="sticky top-[72px] flex h-[calc(100svh-72px)] flex-col justify-center overflow-hidden">
          {/* Giant scroll-drifting ghost word behind horizontal gallery */}
          <span
            aria-hidden="true"
            data-ghost-word
            className="ghost-word-bg pointer-events-none absolute top-1/2 left-[-4vw] z-0 -translate-y-1/2 font-display text-[22vw] font-extrabold leading-none tracking-[-0.04em] select-none"
          >
            WORK
          </span>
          {/* Header + Live Progress Line */}
          <div className="relative z-10 mx-auto w-full max-w-[1200px] px-5">
            <div className="flex items-end justify-between gap-6">
              <div className="max-w-[700px]">
                <p className="inline-flex items-center gap-2.5 text-[12.5px] font-medium tracking-[0.06em] text-[#2DD4BF]">
                  <span className="font-mono tabular-nums">04</span>
                  <span aria-hidden="true" className="text-white/[0.25]">—</span>
                  <span>{lang === 'bn' ? 'পোর্টফোলিও' : 'Portfolio'}</span>
                </p>
                <h2 className="font-display mt-3 text-[clamp(2.1rem,4.4vw,3.3rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA]">
                  {t.portfolio.title}
                </h2>
              </div>
              <p className="font-mono text-[13px] tracking-[0.12em] text-[#9AA7B0] tabular-nums">
                <span className="font-semibold text-[#2DD4BF]">
                  {String(activeDesktopIdx + 1).padStart(2, '0')}
                </span>
                <span className="mx-1.5 text-white/[0.25]">/</span>
                <span>{totalLabel}</span>
              </p>
            </div>

            <div
              aria-hidden="true"
              className="mt-5 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.07]"
            >
              <div
                ref={progressRef}
                style={{ transform: 'scaleX(0)' }}
                className="h-full w-full origin-left bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE] will-change-transform"
              />
            </div>
          </div>

          {/* Horizontal Translating Track */}
          <div className="mt-8 w-full overflow-visible">
            <div
              ref={trackRef}
              className="flex items-stretch gap-7 pl-[max(20px,calc((100vw-1200px)/2+20px))] pr-16 will-change-transform"
            >
              {projects.map((project, index) => (
                <GalleryPanel
                  key={project.slug}
                  project={project}
                  index={index}
                  className="w-[70vw] max-w-[880px] shrink-0"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE & TABLET (<1024px): Native swipe snap carousel with dots + counter (zero pin jank) */}
      <div className="pt-16 pb-24 lg:hidden">
        <div className="mx-auto w-full max-w-[1200px] px-5">
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-[12px] font-medium tracking-[0.06em] text-[#2DD4BF]">
                <span className="font-mono tabular-nums">04</span>
                <span aria-hidden="true" className="text-white/[0.25]">—</span>
                <span>{lang === 'bn' ? 'পোর্টফোলিও' : 'Portfolio'}</span>
              </p>
              <h2 className="font-display mt-2.5 text-[clamp(1.85rem,6vw,2.6rem)] font-extrabold leading-[1.1] tracking-[-0.02em] text-[#F4F1EA]">
                {t.portfolio.title}
              </h2>
            </div>
            <p className="shrink-0 font-mono text-[12px] tracking-[0.12em] text-[#9AA7B0] tabular-nums">
              <span className="font-semibold text-[#2DD4BF]">
                {String(activeMobileIdx + 1).padStart(2, '0')}
              </span>
              <span className="mx-1 text-white/[0.25]">/</span>
              <span>{totalLabel}</span>
            </p>
          </div>
          <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#9AA7B0]">
            {t.portfolio.subtitle}
          </p>
        </div>

        <div
          ref={mobileCarouselRef}
          className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-2"
        >
          {projects.map((project, index) => (
            <GalleryPanel
              key={project.slug}
              project={project}
              index={index}
              className="w-[85vw] max-w-[360px] shrink-0 snap-center sm:max-w-[440px]"
            />
          ))}
        </div>

        {/* Dots Indicator (>=36px clickable tap target around 8px visual dot / active pill) */}
        <div
          aria-label={lang === 'bn' ? 'প্রজেক্ট স্লাইড' : 'Project slides'}
          className="mt-3 flex items-center justify-center"
        >
          {projects.map((project, index) => {
            const active = index === activeMobileIdx;
            return (
              <button
                key={project.slug}
                type="button"
                aria-label={`${String(index + 1).padStart(2, '0')} ${project.name}`}
                aria-current={active ? 'true' : undefined}
                onClick={() => scrollMobileTo(index)}
                className="inline-flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-full px-2 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#2DD4BF]"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2 rounded-full transition-all duration-250 ${
                    active
                      ? 'w-6 bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE]'
                      : 'w-2 bg-white/[0.26]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
