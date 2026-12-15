import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getProjectMonogram, type ProjectStatus } from '../types/project';
import { sanitizeExternalUrl } from './SocialIcons';

export function sanitizeProjectImageUrl(raw: string | undefined): string | null {
  const external = sanitizeExternalUrl(raw);
  if (external) return external;
  const trimmed = raw?.trim();
  if (trimmed && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  return null;
}

interface ProjectStatusBadgeProps {
  status: ProjectStatus;
  liveUrl?: string;
  className?: string;
}

/**
 * Status pill honesty rule:
 * - "Live" pill appears ONLY when a non-empty valid liveUrl exists.
 * - When no liveUrl exists, show "Coming Soon" ONLY if saved status is 'coming-soon', otherwise render no pill.
 */
export function ProjectStatusBadge({
  status,
  liveUrl,
  className = '',
}: ProjectStatusBadgeProps) {
  const { t } = useLanguage();
  const hasLiveUrl = Boolean(sanitizeExternalUrl(liveUrl));

  if (status === 'coming-soon') {
    return (
      <span
        className={`inline-flex items-center rounded-full border border-[#E9A426]/30 bg-[rgba(11,15,20,0.82)] px-[10px] py-[5px] text-[11px] font-semibold leading-none text-[#E9A426] backdrop-blur-md ${className}`}
      >
        {t.portfolio.statusComingSoon}
      </span>
    );
  }

  if (!hasLiveUrl) {
    return null;
  }

  if (status === 'live') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-white/[0.10] bg-[rgba(11,15,20,0.78)] px-[10px] py-[5px] text-[11px] font-semibold leading-none text-[#F4F1EA] backdrop-blur-md ${className}`}
      >
        <span aria-hidden="true" className="h-[6px] w-[6px] rounded-full bg-[#2DD4BF]" />
        <span>{t.portfolio.statusLive}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border border-white/[0.12] bg-[rgba(11,15,20,0.78)] px-[10px] py-[5px] text-[11px] font-semibold leading-none text-[#F4F1EA] backdrop-blur-md ${className}`}
    >
      {t.portfolio.statusAndroid}
    </span>
  );
}

interface ProjectMediaProps {
  name: string;
  imageUrl: string;
  zoomOnHover?: boolean;
  priority?: boolean;
}

export function ProjectMedia({
  name,
  imageUrl,
  zoomOnHover = false,
  priority = false,
}: ProjectMediaProps) {
  const safeImageUrl = sanitizeProjectImageUrl(imageUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [safeImageUrl]);

  if (safeImageUrl && !imgFailed) {
    return (
      <img
        src={safeImageUrl}
        alt={name}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`block h-full w-full object-cover object-center ${
          zoomOnHover
            ? 'transition-transform duration-350 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105'
            : ''
        }`}
      />
    );
  }

  const monogram = getProjectMonogram(name);

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#070B0F] [container-type:inline-size] ${
        zoomOnHover
          ? 'transition-transform duration-350 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105'
          : ''
      }`}
    >
      {/* Deep teal to near-black designed gradient panel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(135deg, #0F2E35 0%, #0C1B23 44%, #080C11 78%, #05070A 100%)',
        }}
      />
      {/* Subtle radial teal aura behind metallic monogram */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 58% 58% at 50% 48%, rgba(45, 212, 191, 0.22) 0%, rgba(34, 211, 238, 0.06) 45%, transparent 78%)',
        }}
      />
      {/* Subtle grid pattern fading cleanly toward edges */}
      <div
        aria-hidden="true"
        className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-80 [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,#000_35%,transparent_100%)]"
      />
      {/* Glossy metallic diagonal highlight sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(155deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0) 42%, rgba(0, 0, 0, 0.35) 100%)',
        }}
      />
      {/* Container-responsive metallic initials that never clip at any thumbnail size */}
      <span
        aria-hidden="true"
        className="font-display brand-x-glossy relative z-10 select-none text-[clamp(13px,34cqw,56px)] font-extrabold leading-none tracking-[-0.03em]"
      >
        {monogram}
      </span>
    </div>
  );
}
