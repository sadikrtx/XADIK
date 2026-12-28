import { motion, useReducedMotion } from 'framer-motion';
import {
  Briefcase,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  ExternalLink,
  TrendingUp,
  UserCheck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  GhostParallaxWord,
  InnerScrollProgressBar,
  MagneticCta,
  MOTION_EASE,
  RevealBlock,
  useIsStaticMotion,
  WordMaskTitle,
} from '../components/MotionPrimitives';
import { SceneBackdrop, TiltGlassFrame } from '../components/PageSceneShell';
import { PortfolioCard } from '../components/Portfolio';
import {
  ProjectMedia,
  ProjectStatusBadge,
  sanitizeProjectImageUrl,
} from '../components/ProjectVisual';
import { sanitizeExternalUrl, WhatsAppIcon } from '../components/SocialIcons';
import { buildProjectJsonLd, StructuredData } from '../components/StructuredData';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { getCanonicalUrl, useSeo } from '../hooks/useSeo';
import { resolveProjectSlugTitle } from '../utils/routeSeo';
import {
  findLinkedProductForProject,
  getActiveProductsCached,
  peekActiveProductsCache,
} from '../services/productsService';
import { fetchProjectBySlugFast } from '../services/projectsService';
import type { Product } from '../types/product';
import { inferProjectCategory, type PortfolioProject } from '../types/project';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function pickRelatedProjects(
  allProjects: PortfolioProject[],
  current: PortfolioProject
): PortfolioProject[] {
  const candidates = allProjects.filter(
    (item) => item.active && item.slug !== current.slug
  );
  if (candidates.length === 0) return [];

  const currentCategory = inferProjectCategory(current);

  const isLiveWithUrl = (item: PortfolioProject) =>
    item.status === 'live' && Boolean(sanitizeExternalUrl(item.liveUrl));

  const sameCategory = candidates
    .filter((item) => inferProjectCategory(item) === currentCategory)
    .sort((a, b) => {
      const aLive = isLiveWithUrl(a) ? 0 : 1;
      const bLive = isLiveWithUrl(b) ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;
      return a.sortOrder - b.sortOrder;
    });

  const liveOthers = candidates
    .filter(
      (item) =>
        inferProjectCategory(item) !== currentCategory && isLiveWithUrl(item)
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const remaining = candidates
    .filter(
      (item) =>
        inferProjectCategory(item) !== currentCategory && !isLiveWithUrl(item)
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return [...sameCategory, ...liveOthers, ...remaining].slice(0, 2);
}

interface InteractiveGalleryProps {
  projectName: string;
  images: string[];
  title: string;
  tapToEnlargeLabel: string;
  onOpenLightbox: (index: number) => void;
}

function InteractiveScreenshotGallery({
  projectName,
  images,
  title,
  tapToEnlargeLabel,
  onOpenLightbox,
}: InteractiveGalleryProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedIdx(0);
    setFailedUrls({});
  }, [projectName, images]);

  const visibleImages = images.filter((url) => !failedUrls[url]);
  if (visibleImages.length === 0) return null;

  const activeIdx = Math.min(selectedIdx, visibleImages.length - 1);
  const activeUrl = visibleImages[activeIdx];

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">{title}</h2>
        <span className="text-[12.5px] text-[#9AA7B0]">{tapToEnlargeLabel}</span>
      </div>

      {/* Main Active Screenshot Preview */}
      <button
        type="button"
        onClick={() => onOpenLightbox(activeIdx)}
        className="group relative mt-4 block aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#12181F] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
        aria-label={`${projectName} — ${activeIdx + 1} (${tapToEnlargeLabel})`}
      >
        <img
          src={activeUrl}
          alt={`${projectName} — ${activeIdx + 1}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrls((prev) => ({ ...prev, [activeUrl]: true }))}
          className="block h-full w-full object-cover object-center transition-transform duration-350 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.02]"
        />
        <span className="pointer-events-none absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/[0.15] bg-[#0B0F14]/92 px-3 py-1.5 text-[12px] font-medium text-[#F4F1EA]">
          <Expand className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
          <span className="tabular-nums">
            {activeIdx + 1} / {visibleImages.length}
          </span>
        </span>
      </button>

      {/* Thumbnail Strip (when >= 2 images) */}
      {visibleImages.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-6 md:grid-cols-8">
          {visibleImages.map((src, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                aria-label={`${projectName} thumbnail ${idx + 1}`}
                aria-pressed={isSelected}
                className={`aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-[12px] border bg-[#12181F] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                  isSelected
                    ? 'border-[#2DD4BF] ring-2 ring-[#2DD4BF]/30'
                    : 'border-white/[0.08] opacity-70 hover:border-white/[0.24] hover:opacity-100'
                }`}
              >
                <img
                  src={src}
                  alt={`${projectName} — ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setFailedUrls((prev) => ({ ...prev, [src]: true }))}
                  className="block h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

interface LightboxModalProps {
  open: boolean;
  images: string[];
  index: number;
  projectName: string;
  closeLabel: string;
  prevLabel: string;
  nextLabel: string;
  onClose: () => void;
  onChangeIndex: (next: number) => void;
}

function LightboxModal({
  open,
  images,
  index,
  projectName,
  closeLabel,
  prevLabel,
  nextLabel,
  onClose,
  onChangeIndex,
}: LightboxModalProps) {
  const touchStartX = useRef<number | null>(null);

  const handlePrev = useCallback(() => {
    if (images.length <= 1) return;
    onChangeIndex((index - 1 + images.length) % images.length);
  }, [images.length, index, onChangeIndex]);

  const handleNext = useCallback(() => {
    if (images.length <= 1) return;
    onChangeIndex((index + 1) % images.length);
  }, [images.length, index, onChangeIndex]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft') handlePrev();
      else if (event.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, handlePrev, handleNext]);

  if (!open || images.length === 0) return null;

  const safeIdx = Math.max(0, Math.min(index, images.length - 1));
  const currentUrl = images[safeIdx];

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta > 0) handlePrev();
      else handleNext();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={projectName}
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0F14]/95 p-4 backdrop-blur-md"
    >
      {/* Top Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mb-3 flex w-full max-w-[1100px] items-center justify-between gap-3"
      >
        <p className="font-display text-[14px] font-semibold text-[#F4F1EA]">
          {projectName}
          <span className="ml-2 font-sans text-[13px] font-normal text-[#9AA7B0] tabular-nums">
            {safeIdx + 1} / {images.length}
          </span>
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.14] bg-[#12181F] text-[#F4F1EA] transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Main Enlarged Image + Prev/Next */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-[1100px] items-center justify-center"
      >
        {images.length > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label={prevLabel}
            className="absolute left-2 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/[0.16] bg-[#0B0F14]/85 text-[#F4F1EA] backdrop-blur-sm transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF] sm:left-4"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}

        <img
          src={currentUrl}
          alt={`${projectName} — ${safeIdx + 1}`}
          referrerPolicy="no-referrer"
          className="max-h-[78vh] w-auto max-w-full rounded-[16px] border border-white/[0.1] bg-[#12181F] object-contain shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        />

        {images.length > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label={nextLabel}
            className="absolute right-2 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/[0.16] bg-[#0B0F14]/85 text-[#F4F1EA] backdrop-blur-sm transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF] sm:right-4"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const { projects, syncing } = useProjects();
  const { settings } = useSettings();
  const { scrollTo } = useSmoothScroll();
  const { openDemoModal } = useDemoBooking();
  const prefersReducedMotion = useReducedMotion();
  const staticMotion = useIsStaticMotion();

  const cachedMatch = useMemo(
    () => projects.find((item) => item.slug === slug && item.active) ?? null,
    [projects, slug]
  );

  // Fast single-doc lookup ONLY when a cold direct visit targets a brand-new Admin slug not yet in cache
  const [directProject, setDirectProject] = useState<PortfolioProject | null>(null);
  const [directCheckedSlug, setDirectCheckedSlug] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setLightboxIndex(null);
    if (!slug || cachedMatch) {
      setDirectProject(null);
      setDirectCheckedSlug(slug ?? null);
      return;
    }

    let active = true;
    void fetchProjectBySlugFast(slug).then((fetched) => {
      if (!active) return;
      setDirectProject(fetched);
      setDirectCheckedSlug(slug);
    });

    return () => {
      active = false;
    };
  }, [slug, cachedMatch]);

  const project = cachedMatch ?? (directProject?.slug === slug ? directProject : null);

  // Non-blocking Store product lookup (initializes synchronously if already cached; never blocks main paint)
  const [activeProducts, setActiveProducts] = useState<Product[]>(
    () => peekActiveProductsCache() ?? []
  );

  useEffect(() => {
    let active = true;
    void getActiveProductsCached().then((items) => {
      if (active) {
        setActiveProducts(items);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const linkedProduct = useMemo(() => {
    if (!project || activeProducts.length === 0) return null;
    return findLinkedProductForProject(activeProducts, project);
  }, [project, activeProducts]);

  const relatedProjects = useMemo(() => {
    if (!project) return [];
    return pickRelatedProjects(projects, project);
  }, [projects, project]);

  const siteName = settings.siteName?.trim() || 'XADIK';

  const heroResolvedImage = useMemo(() => {
    if (!project) return '';
    return (
      sanitizeProjectImageUrl(project.imageUrl) ||
      (project.galleryImages ?? [])
        .map((url) => sanitizeProjectImageUrl(url))
        .find((u): u is string => Boolean(u)) ||
      ''
    );
  }, [project]);

  const projectSlugTitle = resolveProjectSlugTitle(slug || '');
  useSeo({
    title: project
      ? `${project.name} — ${siteName}`
      : projectSlugTitle
        ? `${projectSlugTitle} — ${siteName}`
        : `Portfolio — ${siteName}`,
    description: project
      ? lang === 'bn'
        ? project.taglineBn || project.descriptionBn
        : project.taglineEn || project.descriptionEn
      : undefined,
    image: heroResolvedImage || undefined,
  });

  const projectJsonLd = useMemo(() => {
    if (!project) return null;
    const desc =
      lang === 'bn'
        ? project.taglineBn || project.descriptionBn
        : project.taglineEn || project.descriptionEn;
    return buildProjectJsonLd(project, {
      url: getCanonicalUrl(),
      siteName,
      description: desc,
    });
  }, [project, lang, siteName]);

  const handleAnchorReturn = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault();
    scrollTo(href);
  };

  // Only while waiting on a completely unknown custom slug
  const isResolvingUnknownSlug =
    !project && Boolean(slug) && (syncing || directCheckedSlug !== slug);

  if (isResolvingUnknownSlug) {
    return (
      <article className="mx-auto w-full max-w-[900px] px-5 pt-[92px] pb-10 sm:pt-[112px] md:pb-16">
        <a
          href="#portfolio"
          onClick={(e) => handleAnchorReturn(e, '#portfolio')}
          className="inline-flex min-h-[40px] items-center text-[15px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF]"
        >
          {t.portfolio.backToAll}
        </a>
        <div className="mt-6 h-10 w-2/3 rounded-lg bg-white/[0.06]" />
        <div className="mt-4 h-5 w-full max-w-xl rounded bg-white/[0.04]" />
        <div className="mt-8 aspect-[16/9] w-full rounded-[20px] border border-white/[0.06] bg-[#12181F]" />
      </article>
    );
  }

  if (!project) {
    return (
      <section className="mx-auto flex min-h-[55vh] w-full max-w-[900px] flex-col items-center justify-center px-5 pt-[92px] pb-10 text-center sm:pt-[112px] md:pb-16">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_CURVE }}
          className="w-full max-w-md rounded-[20px] border border-white/[0.06] bg-[#12181F] px-7 py-10"
        >
          <h1 className="font-display text-[clamp(1.6rem,4vw,2.2rem)] font-extrabold text-[#F4F1EA]">
            {t.portfolio.notFoundTitle}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#9AA7B0]">
            {t.portfolio.notFoundSubtitle}
          </p>
          <a
            href="#portfolio"
            onClick={(e) => handleAnchorReturn(e, '#portfolio')}
            className="bg-gradient-accent mt-7 inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            {t.portfolio.backToPortfolio}
          </a>
        </motion.div>
      </section>
    );
  }

  const tagline = lang === 'bn' ? project.taglineBn : project.taglineEn;
  const description = lang === 'bn' ? project.descriptionBn : project.descriptionEn;
  const features = lang === 'bn' ? project.featuresBn : project.featuresEn;
  const liveHref = sanitizeExternalUrl(project.liveUrl);
  const whatsappUrl = sanitizeExternalUrl(settings.socials.whatsapp);

  // Up to 8 valid gallery screenshots from Admin
  const galleryImages = Array.from(
    new Set(
      (project.galleryImages ?? [])
        .map((url) => sanitizeProjectImageUrl(url))
        .filter((url): url is string => Boolean(url))
    )
  ).slice(0, 8);

  // Combined screenshots for Lightbox (hero first if valid, then unique gallery images)
  const lightboxImages = Array.from(
    new Set(
      [sanitizeProjectImageUrl(project.imageUrl), ...galleryImages].filter((u): u is string =>
        Boolean(u)
      )
    )
  );

  // Optional Case-Study metadata (only shown when at least 1 is filled)
  const metaItems = [
    project.client?.trim()
      ? { key: 'client', label: t.portfolio.clientLabel, value: project.client.trim(), icon: Briefcase }
      : null,
    project.timeline?.trim()
      ? { key: 'timeline', label: t.portfolio.timelineLabel, value: project.timeline.trim(), icon: Clock }
      : null,
    project.role?.trim()
      ? { key: 'role', label: t.portfolio.roleLabel, value: project.role.trim(), icon: UserCheck }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  // Optional 3-part Case-Study narrative (Problem → Solution → Result)
  const problemText =
    lang === 'bn'
      ? project.problemBn?.trim() || project.problemEn?.trim() || ''
      : project.problemEn?.trim() || project.problemBn?.trim() || '';
  const solutionText =
    lang === 'bn'
      ? project.solutionBn?.trim() || project.solutionEn?.trim() || ''
      : project.solutionEn?.trim() || project.solutionBn?.trim() || '';
  const resultText =
    lang === 'bn'
      ? project.resultBn?.trim() || project.resultEn?.trim() || ''
      : project.resultEn?.trim() || project.resultBn?.trim() || '';

  const storySteps = [
    problemText ? { num: '01', title: t.portfolio.problemTitle, body: problemText } : null,
    solutionText ? { num: '02', title: t.portfolio.solutionTitle, body: solutionText } : null,
    resultText ? { num: '03', title: t.portfolio.resultTitle, body: resultText } : null,
  ].filter((step): step is NonNullable<typeof step> => step !== null);

  // Optional real owner-entered metric pairs (value + label)
  const metrics = (project.metrics ?? []).filter(
    (m) => m.label.trim().length > 0 && m.value.trim().length > 0
  );

  // Legacy/simple owner-entered result lines (shown if entered)
  const rawResults =
    lang === 'bn'
      ? project.resultsBn?.length
        ? project.resultsBn
        : project.resultsEn ?? []
      : project.resultsEn?.length
        ? project.resultsEn
        : project.resultsBn ?? [];
  const results = rawResults
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 3);

  const resultsGridClass =
    results.length === 1
      ? 'grid-cols-1'
      : results.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-3';

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14]">
      <InnerScrollProgressBar />
      <SceneBackdrop tone="emerald" grid />
      <GhostParallaxWord word={project.name.split(/\s+/)[0] || project.name} />
      <article className="relative z-10 mx-auto w-full max-w-[900px] px-4 pt-[92px] pb-14 sm:px-5 sm:pt-[112px] md:pb-20">
        <StructuredData id="project-detail" data={projectJsonLd} />
        <div>
        {/* Top Back Link */}
        <motion.a
          href="#portfolio"
          onClick={(e) => handleAnchorReturn(e, '#portfolio')}
          initial={staticMotion ? false : { opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: staticMotion ? 0 : 0.34, ease: MOTION_EASE }}
          className="inline-flex min-h-[40px] items-center text-[15px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
        >
          {t.portfolio.backToAll}
        </motion.a>

        {/* Giant Editorial Header (paints immediately on frame 1) */}
        <header className="mt-5 border-b border-white/[0.08] pb-7 sm:pb-9">
          <motion.div
            initial={staticMotion ? false : { opacity: 0, scale: 0.94, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: staticMotion ? 0 : 0.38, ease: MOTION_EASE }}
            className="mb-4 flex flex-wrap items-center gap-3"
          >
            <span className="inline-flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
              <span aria-hidden="true" className="h-px w-6 bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE]" />
              <span>{inferProjectCategory(project)}</span>
            </span>
            <ProjectStatusBadge
              status={project.status}
              liveUrl={project.liveUrl}
            />
          </motion.div>

          <WordMaskTitle
            text={project.name}
            as="h1"
            delay={0.04}
            className="font-display text-[clamp(2.2rem,5.5vw,3.8rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]"
          />

          <motion.p
            initial={staticMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: staticMotion ? 0 : 0.44, delay: staticMotion ? 0 : 0.14, ease: MOTION_EASE }}
            className="mt-3.5 max-w-[66ch] text-[16.5px] leading-[1.68] text-[#9AA7B0] sm:text-[18.5px]"
          >
            {tagline}
          </motion.p>

          {/* Optional Metadata Row (Client/Industry + Timeline + Role) */}
          {metaItems.length > 0 && (
            <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {metaItems.map((meta, idx) => {
                const Icon = meta.icon;
                return (
                  <motion.div
                    key={meta.key}
                    initial={staticMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: staticMotion ? 0 : 0.38,
                      delay: staticMotion ? 0 : 0.2 + idx * 0.06,
                      ease: MOTION_EASE,
                    }}
                    className="glass-instrument rounded-[18px] border border-white/[0.09] px-4 py-3.5"
                  >
                    <dt className="flex items-center gap-1.5 text-[12px] font-medium text-[#9AA7B0]">
                      <Icon className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                      <span>{meta.label}</span>
                    </dt>
                    <dd className="font-display mt-1 text-[14.5px] font-semibold text-[#F4F1EA]">
                      {meta.value}
                    </dd>
                  </motion.div>
                );
              })}
            </dl>
          )}
        </header>

        {/* Hero Visual Area (16/9, eager priority load inside 3D TiltGlassFrame; clickable to open Lightbox if real image exists) */}
        <motion.div
          initial={staticMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: staticMotion ? 0 : 0.5, delay: staticMotion ? 0 : 0.14, ease: MOTION_EASE }}
          className="relative mt-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-[34px] bg-[radial-gradient(circle_at_40%_30%,rgba(45,212,191,0.18)_0%,rgba(16,185,129,0.09)_48%,transparent_76%)] opacity-80"
          />
          {heroResolvedImage ? (
            <TiltGlassFrame
              maxDeg={6}
              className="glass-instrument relative overflow-hidden rounded-[24px] border border-white/[0.12] shadow-[0_28px_72px_rgba(0,0,0,0.52)]"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="group relative block min-h-[260px] w-full cursor-zoom-in bg-[#0A0E14] text-left sm:aspect-[16/9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                aria-label={`${project.name} (${t.portfolio.tapToEnlarge})`}
              >
                <ProjectMedia
                  name={project.name}
                  slug={project.slug}
                  imageUrl={heroResolvedImage}
                  category={inferProjectCategory(project)}
                  chips={features.length > 0 ? features.slice(0, 3) : project.tech.slice(0, 3)}
                  badgeText={
                    liveHref
                      ? t.portfolio.statusLive
                      : project.status === 'coming-soon'
                        ? t.portfolio.statusComingSoon
                        : lang === 'bn'
                          ? 'কেস স্টাডি'
                          : 'Case Study'
                  }
                  variant="showcase"
                  priority
                />
                <span className="pointer-events-none absolute right-3.5 bottom-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/[0.15] bg-[#0B0F14]/92 px-3 py-1.5 text-[12px] font-medium text-[#F4F1EA] opacity-95 transition-opacity group-hover:opacity-100">
                  <Expand className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{t.portfolio.tapToEnlarge}</span>
                </span>
              </button>
            </TiltGlassFrame>
          ) : (
            <TiltGlassFrame
              maxDeg={6}
              className="glass-instrument relative min-h-[320px] w-full overflow-hidden rounded-[24px] border border-white/[0.12] bg-[#0A0E14] shadow-[0_28px_72px_rgba(0,0,0,0.52)] sm:aspect-[16/9]"
            >
              <ProjectMedia
                name={project.name}
                slug={project.slug}
                imageUrl=""
                category={inferProjectCategory(project)}
                chips={features.length > 0 ? features.slice(0, 3) : project.tech.slice(0, 3)}
                badgeText={
                  liveHref
                    ? t.portfolio.statusLive
                    : project.status === 'coming-soon'
                      ? t.portfolio.statusComingSoon
                      : lang === 'bn'
                        ? 'কেস স্টাডি'
                        : 'Case Study'
                }
                variant="showcase"
                priority
              />
            </TiltGlassFrame>
          )}
        </motion.div>

        {/* Description Paragraph */}
        <RevealBlock>
          <p className="mt-8 text-[16px] leading-[1.78] text-[#F4F1EA]/90">{description}</p>
        </RevealBlock>

        {/* Big Metrics Numbers Block (ONLY when owner entered real metrics pairs in Admin) */}
        {metrics.length > 0 && (
          <RevealBlock>
            <section className="mt-10">
              <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
                {t.portfolio.metricsTitle}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                {metrics.map((metric, idx) => (
                  <motion.div
                    key={`${metric.label}-${idx}`}
                    initial={staticMotion ? false : { opacity: 0, y: 14, scale: 0.96 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: staticMotion ? 0 : 0.4,
                      delay: staticMotion ? 0 : idx * 0.06,
                      ease: MOTION_EASE,
                    }}
                    className="glass-instrument rounded-[20px] border border-[#2DD4BF]/25 p-5"
                  >
                    <p className="font-display text-[clamp(1.6rem,3.5vw,2.25rem)] font-extrabold leading-none text-[#2DD4BF] tabular-nums">
                      {metric.value}
                    </p>
                    <p className="mt-2 text-[13.5px] leading-snug text-[#9AA7B0]">{metric.label}</p>
                  </motion.div>
                ))}
              </div>
            </section>
          </RevealBlock>
        )}

        {/* Editorial Case-Study Story: Problem → Solution → Result (ONLY when filled) */}
        {storySteps.length > 0 && (
          <RevealBlock>
            <section className="mt-10">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                {t.portfolio.storyEyebrow}
              </p>
              <div className="mt-4 space-y-4">
                {storySteps.map((step, idx) => (
                  <motion.div
                    key={step.num}
                    initial={staticMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: staticMotion ? 0 : 0.42,
                      delay: staticMotion ? 0 : idx * 0.08,
                      ease: MOTION_EASE,
                    }}
                    className="glass-instrument rounded-[22px] border border-white/[0.08] p-5 sm:p-6"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-display inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/12 text-[13px] font-bold text-[#2DD4BF] tabular-nums">
                        {step.num}
                      </span>
                      <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                        {step.title}
                      </h2>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-[15.5px] leading-[1.8] text-[#9AA7B0]">
                      {step.body}
                    </p>
                  </motion.div>
                ))}
              </div>
            </section>
          </RevealBlock>
        )}

        {/* Simple Results Lines Block (backward compatible when owner entered resultsBn/resultsEn) */}
        {results.length > 0 && (
          <RevealBlock>
            <section className="mt-10">
              <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
                {t.portfolio.resultsTitle}
              </h2>
              <div className={`mt-4 grid gap-4 ${resultsGridClass}`}>
                {results.map((item, idx) => (
                  <motion.div
                    key={`${item}-${idx}`}
                    initial={staticMotion ? false : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: staticMotion ? 0 : 0.38,
                      delay: staticMotion ? 0 : idx * 0.07,
                      ease: MOTION_EASE,
                    }}
                    className="glass-instrument flex items-start gap-3 rounded-[18px] border border-white/[0.08] p-5"
                  >
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[rgba(45,212,191,0.12)] text-[#2DD4BF]">
                      <TrendingUp className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="font-display text-[15px] font-semibold leading-snug text-[#F4F1EA]">
                      {item}
                    </p>
                  </motion.div>
                ))}
              </div>
            </section>
          </RevealBlock>
        )}

        {/* Interactive Screenshot Gallery + Lightbox (renders ONLY when gallery images exist in Admin) */}
        {galleryImages.length > 0 && (
          <RevealBlock>
            <InteractiveScreenshotGallery
              projectName={project.name}
              images={galleryImages}
              title={t.portfolio.galleryTitle}
              tapToEnlargeLabel={t.portfolio.tapToEnlarge}
              onOpenLightbox={(galleryIdx) => {
                const targetUrl = galleryImages[galleryIdx];
                const mapped = lightboxImages.indexOf(targetUrl);
                setLightboxIndex(mapped >= 0 ? mapped : 0);
              }}
            />
          </RevealBlock>
        )}

        {/* Features Section */}
        {features.length > 0 && (
          <RevealBlock>
            <section className="mt-10">
              <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
                {t.portfolio.whatsInside}
              </h2>
              <ul className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {features.map((feature, idx) => (
                  <motion.li
                    key={feature}
                    initial={staticMotion ? false : { opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: staticMotion ? 0 : 0.34,
                      delay: staticMotion ? 0 : Math.min(idx, 6) * 0.045,
                      ease: MOTION_EASE,
                    }}
                    className="glass-instrument flex items-start gap-3 rounded-[16px] border border-white/[0.08] px-4 py-3.5 text-[15px] leading-snug text-[#F4F1EA]"
                  >
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                    <span>{feature}</span>
                  </motion.li>
                ))}
              </ul>
            </section>
          </RevealBlock>
        )}

        {/* Tech Used Row */}
        {project.tech.length > 0 && (
          <RevealBlock>
            <section className="mt-10">
              <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
                {t.portfolio.techUsed}
              </h2>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {project.tech.map((tag, idx) => (
                  <motion.span
                    key={tag}
                    initial={staticMotion ? false : { opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: staticMotion ? 0 : 0.3,
                      delay: staticMotion ? 0 : Math.min(idx, 8) * 0.035,
                      ease: MOTION_EASE,
                    }}
                    className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.04] px-3.5 py-1.5 text-[13px] font-medium text-[#9AA7B0]"
                  >
                    {tag}
                  </motion.span>
                ))}
              </div>
            </section>
          </RevealBlock>
        )}

        {/* Action Buttons Row: Live Demo + "এরকম প্রজেক্ট চাই" (opens Demo Booking modal prefilled) + Store Link */}
        <RevealBlock className="mt-10 flex flex-wrap items-center gap-3.5 border-t border-white/[0.06] pt-8">
          {liveHref ? (
            <MagneticCta strength={5}>
              <a
                href={liveHref}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-accent btn-shine inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-7 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.32)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.42)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <span>{t.portfolio.viewLiveProject}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </MagneticCta>
          ) : project.status === 'coming-soon' ? (
            <span className="inline-flex min-h-[44px] items-center rounded-full border border-[#E9A426]/35 bg-[#E9A426]/10 px-5 py-2.5 text-[14px] font-semibold text-[#E9A426]">
              {t.portfolio.comingSoonNote}
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => openDemoModal(project.name)}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border border-[#2DD4BF]/45 bg-[#2DD4BF]/10 px-6 py-3 text-[15px] font-semibold text-[#2DD4BF] transition-colors duration-200 hover:bg-[#2DD4BF]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.portfolio.wantSimilarCta}</span>
          </button>

          {linkedProduct && (
            <Link
              to={`/product/${linkedProduct.slug}`}
              className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-[14px] border border-white/[0.16] bg-transparent px-6 py-3 text-[15px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              {t.portfolio.seeInStore}
            </Link>
          )}
        </RevealBlock>

        {/* Related Projects ("আরও প্রজেক্ট") */}
        {relatedProjects.length > 0 && (
          <section className="mt-14 border-t border-white/[0.06] pt-10">
            <h2 className="font-display text-[22px] font-bold text-[#F4F1EA]">
              {t.portfolio.relatedTitle}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              {relatedProjects.map((related, index) => (
                <PortfolioCard key={related.slug} project={related} index={index} />
              ))}
            </div>
          </section>
        )}

        {/* Slim Contact CTA Band above Footer */}
        <section className="mt-12">
          <div
            className="rounded-[20px] p-[1px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(45, 212, 191, 0.38) 0%, rgba(34, 211, 238, 0.24) 100%)',
            }}
          >
            <div className="relative overflow-hidden rounded-[19px] bg-[#0E151C] px-6 py-8 text-center sm:px-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[rgba(45,212,191,0.06)]"
              />
              <div className="relative z-10 flex flex-col items-center">
                <h2 className="font-display text-[clamp(1.35rem,3vw,1.8rem)] font-extrabold leading-tight text-[#F4F1EA] [text-wrap:balance]">
                  {t.portfolio.detailCtaTitle}
                </h2>
                <div className="mt-5 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
                  <button
                    type="button"
                    onClick={() => openDemoModal(project.name)}
                    className="bg-gradient-accent inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-7 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.32)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
                  >
                    <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.portfolio.wantSimilarCta}</span>
                  </button>
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] border border-white/[0.14] bg-[#12181F] px-6 py-3 text-[14.5px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
                    >
                      <WhatsAppIcon className="h-4 w-4 shrink-0" />
                      <span>{t.portfolio.detailCtaButton}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Full-Screen Lightbox Modal */}
      <LightboxModal
        open={lightboxIndex !== null}
        images={lightboxImages}
        index={lightboxIndex ?? 0}
        projectName={project.name}
        closeLabel={t.portfolio.lightboxClose}
        prevLabel={t.portfolio.lightboxPrev}
        nextLabel={t.portfolio.lightboxNext}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
      </article>
    </div>
  );
}
