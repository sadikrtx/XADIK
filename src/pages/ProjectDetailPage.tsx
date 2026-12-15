import { motion, useReducedMotion } from 'framer-motion';
import { Check, ExternalLink, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PortfolioCard } from '../components/Portfolio';
import {
  ProjectMedia,
  ProjectStatusBadge,
  sanitizeProjectImageUrl,
} from '../components/ProjectVisual';
import { sanitizeExternalUrl, WhatsAppIcon } from '../components/SocialIcons';
import { buildProjectJsonLd, StructuredData } from '../components/StructuredData';
import { useLanguage } from '../context/LanguageContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { getCanonicalUrl, useSeo } from '../hooks/useSeo';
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

interface GalleryGridProps {
  projectName: string;
  images: string[];
  title: string;
}

function ProjectGallerySection({ projectName, images, title }: GalleryGridProps) {
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setFailedUrls({});
  }, [projectName, images]);

  const visibleImages = images.filter((url) => !failedUrls[url]);
  if (visibleImages.length === 0) return null;

  return (
    <section className="mt-10">
      <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">{title}</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleImages.map((src, index) => (
          <div
            key={`${src}-${index}`}
            className="aspect-[16/10] w-full overflow-hidden rounded-[16px] border border-white/[0.06] bg-[#12181F]"
          >
            <img
              src={src}
              alt={`${projectName} — ${index + 1}`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedUrls((prev) => ({ ...prev, [src]: true }))
              }
              className="block h-full w-full object-cover object-center transition-transform duration-350 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:scale-[1.03]"
            />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const { projects, syncing } = useProjects();
  const { settings } = useSettings();
  const { scrollTo } = useSmoothScroll();
  const prefersReducedMotion = useReducedMotion();

  const cachedMatch = useMemo(
    () => projects.find((item) => item.slug === slug && item.active) ?? null,
    [projects, slug]
  );

  // Fast single-doc lookup ONLY when a cold direct visit targets a brand-new Admin slug not yet in cache
  const [directProject, setDirectProject] = useState<PortfolioProject | null>(null);
  const [directCheckedSlug, setDirectCheckedSlug] = useState<string | null>(null);

  useEffect(() => {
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

  useSeo({
    title: project ? `${project.name} — ${siteName}` : `Portfolio — ${siteName}`,
    description: project
      ? lang === 'bn'
        ? project.taglineBn || project.descriptionBn
        : project.taglineEn || project.descriptionEn
      : undefined,
    image: project?.imageUrl || undefined,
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

  // Only while waiting on a completely unknown custom slug (never shown for cached/seeded projects, and never a full-page spinner)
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

  // Up to 4 valid gallery images from Admin (empty = block does not render)
  const galleryImages = Array.from(
    new Set(
      (project.galleryImages ?? [])
        .map((url) => sanitizeProjectImageUrl(url))
        .filter((url): url is string => Boolean(url))
    )
  ).slice(0, 4);

  // Up to 3 owner-entered result/metric lines (empty = block does not render)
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

  const hasActionButtons =
    Boolean(liveHref) || project.status === 'coming-soon' || Boolean(linkedProduct);

  const resultsGridClass =
    results.length === 1
      ? 'grid-cols-1'
      : results.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-3';

  return (
    <article className="mx-auto w-full max-w-[900px] px-5 pt-[92px] pb-10 sm:pt-[112px] md:pb-16">
      <StructuredData id="project-detail" data={projectJsonLd} />
      <div>
        {/* Top Back Link */}
        <a
          href="#portfolio"
          onClick={(e) => handleAnchorReturn(e, '#portfolio')}
          className="inline-flex min-h-[40px] items-center text-[15px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
        >
          {t.portfolio.backToAll}
        </a>

        {/* Header Block (paints immediately on frame 1) */}
        <header className="mt-5">
          <ProjectStatusBadge
            status={project.status}
            liveUrl={project.liveUrl}
            className="mb-4"
          />

          <h1 className="font-display text-[clamp(2rem,5vw,3rem)] font-extrabold leading-[1.12] text-[#F4F1EA] [text-wrap:balance]">
            {project.name}
          </h1>

          <p className="mt-3 text-[18px] leading-[1.6] text-[#9AA7B0]">{tagline}</p>
        </header>

        {/* Hero Visual Area (16/9, eager priority load) */}
        <div className="mt-8 aspect-[16/9] w-full overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F]">
          <ProjectMedia name={project.name} imageUrl={project.imageUrl} priority />
        </div>

        {/* Description Paragraph */}
        <p className="mt-8 text-[16px] leading-[1.75] text-[#F4F1EA]/90">{description}</p>

        {/* Results Block (renders ONLY when owner added result/metric lines in Admin) */}
        {results.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
              {t.portfolio.resultsTitle}
            </h2>
            <div className={`mt-4 grid gap-4 ${resultsGridClass}`}>
              {results.map((item, idx) => (
                <div
                  key={`${item}-${idx}`}
                  className="flex items-start gap-3 rounded-[16px] border border-white/[0.06] bg-[#12181F] p-5"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[rgba(45,212,191,0.12)] text-[#2DD4BF]">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="font-display text-[15px] font-semibold leading-snug text-[#F4F1EA]">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Gallery Block (renders ONLY when gallery images exist in Admin) */}
        {galleryImages.length > 0 && (
          <ProjectGallerySection
            projectName={project.name}
            images={galleryImages}
            title={t.portfolio.galleryTitle}
          />
        )}

        {/* Features Section */}
        {features.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
              {t.portfolio.whatsInside}
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-3 rounded-[14px] border border-white/[0.06] bg-[#12181F] px-4 py-3.5 text-[15px] leading-snug text-[#F4F1EA]"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Tech Used Row */}
        {project.tech.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
              {t.portfolio.techUsed}
            </h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {project.tech.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.04] px-3.5 py-1.5 text-[13px] font-medium text-[#9AA7B0]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Action Buttons Row (only renders buttons whose real target exists) */}
        {hasActionButtons && (
          <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-8">
            {liveHref ? (
              <a
                href={liveHref}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-accent inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-7 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.32)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <span>{t.portfolio.viewLiveProject}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : project.status === 'coming-soon' ? (
              <span className="inline-flex min-h-[44px] items-center rounded-full border border-[#E9A426]/35 bg-[#E9A426]/10 px-5 py-2.5 text-[14px] font-semibold text-[#E9A426]">
                {t.portfolio.comingSoonNote}
              </span>
            ) : null}

            {linkedProduct && (
              <Link
                to={`/product/${linkedProduct.slug}`}
                className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-[14px] border border-white/[0.16] bg-transparent px-7 py-3 text-[15px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                {t.portfolio.seeInStore}
              </Link>
            )}
          </div>
        )}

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

        {/* Slim Contact CTA Band above Footer (only renders when site WhatsApp URL exists) */}
        {whatsappUrl && (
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
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-accent mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full px-7 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.32)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
                  >
                    <WhatsAppIcon className="h-5 w-5 shrink-0" />
                    <span>{t.portfolio.detailCtaButton}</span>
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
