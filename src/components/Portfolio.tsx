import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useProjects } from '../context/ProjectsContext';
import type { PortfolioProject } from '../types/project';
import { ProjectMedia, ProjectStatusBadge } from './ProjectVisual';
import { SectionHeader } from './SectionHeader';
import { sanitizeExternalUrl } from './SocialIcons';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface PortfolioCardProps {
  project: PortfolioProject;
  index?: number;
}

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
      {/* Top Image / Monogram Placeholder Area */}
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.06]">
        <ProjectMedia name={project.name} imageUrl={cardImageUrl} zoomOnHover />
        <div className="absolute top-3.5 left-3.5 z-10">
          <ProjectStatusBadge status={project.status} liveUrl={project.liveUrl} />
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-[22px]">
        <h3 className="font-display text-[20px] font-bold leading-snug text-[#F4F1EA]">
          {project.name}
        </h3>

        <p className="mt-2 line-clamp-2 text-[15px] leading-[1.6] text-[#9AA7B0]">{tagline}</p>

        {/* Tech Chips */}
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

        {/* Actions Row */}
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

export function Portfolio() {
  const { t } = useLanguage();
  const { projects } = useProjects();

  return (
    <section id="portfolio" className="scroll-mt-20 py-14 md:py-24">
      <div className="mx-auto w-full max-w-[1200px] px-5">
        <SectionHeader
          eyebrow={t.portfolio.eyebrow}
          title={t.portfolio.title}
          subtitle={t.portfolio.subtitle}
        />

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, index) => (
            <PortfolioCard key={project.slug} project={project} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
