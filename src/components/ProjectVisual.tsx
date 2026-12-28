import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getProjectMonogram, type ProjectStatus } from '../types/project';
import { MOTION_EASE, useIsStaticMotion } from './MotionPrimitives';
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
        className={`inline-flex items-center rounded-full border border-[#E9A426]/30 bg-[rgba(11,15,20,0.82)] px-[10px] py-[5px] text-[11px] font-semibold leading-none text-[#E9A426] ${className}`}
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
        className={`inline-flex items-center gap-1.5 rounded-full border border-white/[0.10] bg-[rgba(11,15,20,0.78)] px-[10px] py-[5px] text-[11px] font-semibold leading-none text-[#F4F1EA] ${className}`}
      >
        <span aria-hidden="true" className="h-[6px] w-[6px] rounded-full bg-[#2DD4BF]" />
        <span>{t.portfolio.statusLive}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border border-white/[0.12] bg-[rgba(11,15,20,0.78)] px-[10px] py-[5px] text-[11px] font-semibold leading-none text-[#F4F1EA] ${className}`}
    >
      {t.portfolio.statusAndroid}
    </span>
  );
}

export type ProjectMediaTone = 'teal' | 'cyan' | 'marigold' | 'emerald';

export interface ProductVisualPalette {
  key: string;
  primary: string;
  secondary: string;
  bg: string;
  aura: string;
  auraSecondary: string;
  ring: string;
  tileBorder: string;
  tileGlow: string;
  barGrad: string;
  chipClass: string;
  badgeClass: string;
  accentLine: string;
  dotColor: string;
  iconColor: string;
}

const PALETTE_PRESETS: Record<string, ProductVisualPalette> = {
  payverify: {
    key: 'payverify',
    primary: '#2DD4BF',
    secondary: '#10B981',
    bg: 'linear-gradient(135deg, #092B29 0%, #0A1B21 48%, #070B10 100%)',
    aura: 'radial-gradient(ellipse 68% 62% at 22% 24%, rgba(45, 212, 191, 0.30) 0%, rgba(16, 185, 129, 0.12) 45%, transparent 78%)',
    auraSecondary: 'radial-gradient(circle at 86% 78%, rgba(34, 211, 238, 0.22) 0%, transparent 56%)',
    ring: 'rgba(45, 212, 191, 0.26)',
    tileBorder: 'rgba(45, 212, 191, 0.42)',
    tileGlow: '0 18px 46px rgba(16, 185, 129, 0.22), inset 0 1px 0 rgba(255,255,255,0.22)',
    barGrad: 'linear-gradient(90deg, #2DD4BF 0%, #10B981 100%)',
    chipClass: 'border-[#2DD4BF]/32 bg-[#08201E]/82 text-[#A7F5E9]',
    badgeClass: 'border-[#2DD4BF]/40 bg-[#08201E]/88 text-[#5EEAD4]',
    accentLine: 'bg-[#2DD4BF]/75',
    dotColor: '#2DD4BF',
    iconColor: '#5EEAD4',
  },
  xadikAi: {
    key: 'xadik-ai',
    primary: '#22D3EE',
    secondary: '#818CF8',
    bg: 'linear-gradient(135deg, #0B1F3A 0%, #11162C 50%, #070A12 100%)',
    aura: 'radial-gradient(ellipse 68% 62% at 24% 22%, rgba(34, 211, 238, 0.28) 0%, rgba(99, 102, 241, 0.18) 46%, transparent 78%)',
    auraSecondary: 'radial-gradient(circle at 84% 76%, rgba(129, 140, 248, 0.26) 0%, transparent 58%)',
    ring: 'rgba(99, 102, 241, 0.28)',
    tileBorder: 'rgba(34, 211, 238, 0.44)',
    tileGlow: '0 18px 46px rgba(99, 102, 241, 0.26), inset 0 1px 0 rgba(255,255,255,0.22)',
    barGrad: 'linear-gradient(90deg, #22D3EE 0%, #818CF8 100%)',
    chipClass: 'border-[#67E8F9]/30 bg-[#0B1B30]/82 text-[#BAE6FD]',
    badgeClass: 'border-[#818CF8]/45 bg-[#121633]/88 text-[#C7D2FE]',
    accentLine: 'bg-[#22D3EE]/75',
    dotColor: '#22D3EE',
    iconColor: '#67E8F9',
  },
  kenax: {
    key: 'kenax',
    primary: '#F59E0B',
    secondary: '#FB7185',
    bg: 'linear-gradient(135deg, #2C1A12 0%, #17141E 50%, #09090D 100%)',
    aura: 'radial-gradient(ellipse 68% 62% at 22% 24%, rgba(233, 164, 38, 0.30) 0%, rgba(249, 115, 22, 0.16) 46%, transparent 78%)',
    auraSecondary: 'radial-gradient(circle at 85% 78%, rgba(251, 113, 133, 0.22) 0%, transparent 56%)',
    ring: 'rgba(233, 164, 38, 0.28)',
    tileBorder: 'rgba(245, 158, 11, 0.44)',
    tileGlow: '0 18px 46px rgba(245, 158, 11, 0.20), inset 0 1px 0 rgba(255,255,255,0.22)',
    barGrad: 'linear-gradient(90deg, #E9A426 0%, #FB7185 100%)',
    chipClass: 'border-[#F59E0B]/34 bg-[#24160C]/82 text-[#FDE68A]',
    badgeClass: 'border-[#E9A426]/45 bg-[#24180A]/88 text-[#FCD34D]',
    accentLine: 'bg-[#E9A426]/80',
    dotColor: '#E9A426',
    iconColor: '#FCD34D',
  },
  shromik: {
    key: 'shromik',
    primary: '#34D399',
    secondary: '#2DD4BF',
    bg: 'linear-gradient(135deg, #092B1E 0%, #0B1B1B 50%, #060B0A 100%)',
    aura: 'radial-gradient(ellipse 68% 62% at 24% 22%, rgba(52, 211, 153, 0.28) 0%, rgba(16, 185, 129, 0.14) 46%, transparent 78%)',
    auraSecondary: 'radial-gradient(circle at 85% 78%, rgba(163, 230, 53, 0.16) 0%, transparent 56%)',
    ring: 'rgba(52, 211, 153, 0.28)',
    tileBorder: 'rgba(52, 211, 153, 0.42)',
    tileGlow: '0 18px 46px rgba(16, 185, 129, 0.22), inset 0 1px 0 rgba(255,255,255,0.22)',
    barGrad: 'linear-gradient(90deg, #34D399 0%, #A3E635 100%)',
    chipClass: 'border-[#34D399]/32 bg-[#082218]/82 text-[#A7F3D0]',
    badgeClass: 'border-[#34D399]/42 bg-[#082218]/88 text-[#6EE7B7]',
    accentLine: 'bg-[#34D399]/80',
    dotColor: '#34D399',
    iconColor: '#6EE7B7',
  },
  garmex: {
    key: 'garmex',
    primary: '#38BDF8',
    secondary: '#3B82F6',
    bg: 'linear-gradient(135deg, #0A233A 0%, #0C1628 50%, #060A12 100%)',
    aura: 'radial-gradient(ellipse 68% 62% at 22% 24%, rgba(56, 189, 248, 0.28) 0%, rgba(59, 130, 246, 0.16) 46%, transparent 78%)',
    auraSecondary: 'radial-gradient(circle at 85% 78%, rgba(45, 212, 191, 0.20) 0%, transparent 56%)',
    ring: 'rgba(56, 189, 248, 0.28)',
    tileBorder: 'rgba(56, 189, 248, 0.44)',
    tileGlow: '0 18px 46px rgba(59, 130, 246, 0.24), inset 0 1px 0 rgba(255,255,255,0.22)',
    barGrad: 'linear-gradient(90deg, #38BDF8 0%, #3B82F6 100%)',
    chipClass: 'border-[#38BDF8]/32 bg-[#081C2E]/82 text-[#BAE6FD]',
    badgeClass: 'border-[#38BDF8]/42 bg-[#081C2E]/88 text-[#7DD3FC]',
    accentLine: 'bg-[#38BDF8]/80',
    dotColor: '#38BDF8',
    iconColor: '#7DD3FC',
  },
  rannaghar: {
    key: 'rannaghar',
    primary: '#FB7185',
    secondary: '#F59E0B',
    bg: 'linear-gradient(135deg, #2E131D 0%, #1B131A 50%, #0A070A 100%)',
    aura: 'radial-gradient(ellipse 68% 62% at 24% 22%, rgba(251, 113, 133, 0.28) 0%, rgba(245, 158, 11, 0.16) 46%, transparent 78%)',
    auraSecondary: 'radial-gradient(circle at 84% 76%, rgba(251, 191, 36, 0.20) 0%, transparent 56%)',
    ring: 'rgba(251, 113, 133, 0.28)',
    tileBorder: 'rgba(251, 113, 133, 0.42)',
    tileGlow: '0 18px 46px rgba(251, 113, 133, 0.22), inset 0 1px 0 rgba(255,255,255,0.22)',
    barGrad: 'linear-gradient(90deg, #FB7185 0%, #F59E0B 100%)',
    chipClass: 'border-[#FB7185]/34 bg-[#261119]/82 text-[#FECDD3]',
    badgeClass: 'border-[#FB7185]/42 bg-[#261119]/88 text-[#FDA4AF]',
    accentLine: 'bg-[#FB7185]/80',
    dotColor: '#FB7185',
    iconColor: '#FDA4AF',
  },
  violet: {
    key: 'violet',
    primary: '#A78BFA',
    secondary: '#E879F9',
    bg: 'linear-gradient(135deg, #1E1338 0%, #131126 50%, #08070F 100%)',
    aura: 'radial-gradient(ellipse 68% 62% at 24% 22%, rgba(167, 139, 250, 0.28) 0%, rgba(232, 121, 249, 0.16) 46%, transparent 78%)',
    auraSecondary: 'radial-gradient(circle at 85% 78%, rgba(56, 189, 248, 0.20) 0%, transparent 56%)',
    ring: 'rgba(167, 139, 250, 0.28)',
    tileBorder: 'rgba(167, 139, 250, 0.44)',
    tileGlow: '0 18px 46px rgba(139, 92, 246, 0.26), inset 0 1px 0 rgba(255,255,255,0.22)',
    barGrad: 'linear-gradient(90deg, #8B5CF6 0%, #E879F9 100%)',
    chipClass: 'border-[#A78BFA]/34 bg-[#1B1230]/82 text-[#DDD6FE]',
    badgeClass: 'border-[#A78BFA]/44 bg-[#1B1230]/88 text-[#C4B5FD]',
    accentLine: 'bg-[#A78BFA]/80',
    dotColor: '#A78BFA',
    iconColor: '#C4B5FD',
  },
};

const PALETTE_LIST: ProductVisualPalette[] = [
  PALETTE_PRESETS.payverify,
  PALETTE_PRESETS.xadikAi,
  PALETTE_PRESETS.kenax,
  PALETTE_PRESETS.shromik,
  PALETTE_PRESETS.garmex,
  PALETTE_PRESETS.rannaghar,
  PALETTE_PRESETS.violet,
];

function hashKey(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Deterministic curated accent palette per product/project so every visual panel looks distinct. */
export function resolveProductVisualPalette(
  slug?: string,
  name?: string,
  fallbackTone?: ProjectMediaTone
): ProductVisualPalette {
  const key = `${slug || ''} ${name || ''}`.toLowerCase();
  if (key.includes('payverify')) return PALETTE_PRESETS.payverify;
  if (key.includes('xadik-ai') || key.includes('xadik ai')) return PALETTE_PRESETS.xadikAi;
  if (key.includes('kenax')) return PALETTE_PRESETS.kenax;
  if (key.includes('shromik')) return PALETTE_PRESETS.shromik;
  if (key.includes('garmex')) return PALETTE_PRESETS.garmex;
  if (key.includes('rannaghar')) return PALETTE_PRESETS.rannaghar;
  if (key.includes('gemini')) return PALETTE_PRESETS.garmex;
  if (key.includes('muse')) return PALETTE_PRESETS.violet;
  if (key.includes('chatgpt') || key.includes('gpt')) return PALETTE_PRESETS.shromik;
  if (key.includes('claude')) return PALETTE_PRESETS.kenax;
  if (key.includes('capcut')) return PALETTE_PRESETS.xadikAi;

  const seed = (slug || name || '').trim();
  if (seed) {
    return PALETTE_LIST[hashKey(seed) % PALETTE_LIST.length];
  }
  if (fallbackTone === 'cyan') return PALETTE_PRESETS.xadikAi;
  if (fallbackTone === 'marigold') return PALETTE_PRESETS.kenax;
  if (fallbackTone === 'emerald') return PALETTE_PRESETS.shromik;
  return PALETTE_PRESETS.payverify;
}

interface ProjectMediaProps {
  name: string;
  imageUrl: string;
  /** Optional product/project slug for deterministic per-product hue palette */
  slug?: string;
  zoomOnHover?: boolean;
  priority?: boolean;
  /** Optional real category kicker shown in spacious fallback posters */
  category?: string;
  /** Optional real feature/tech chips (max 3 shown, FULL text wrapped, never truncated) */
  chips?: string[];
  /** Optional real price or demo badge (e.g. "৳2,500", "Demo Ready", never fake data) */
  badgeText?: string;
  /** Optional subtle accent tone fallback when slug/name doesn't match a curated preset */
  accentTone?: ProjectMediaTone;
  /** Show the product/project name beneath the monogram when container is wide enough */
  showLabel?: boolean;
  /** Visual density: 'compact' (thumbs/admin), 'card' (product card w/ mini mock), 'showcase' (full rich panel w/ wrapped chips + mock UI) */
  variant?: 'auto' | 'compact' | 'card' | 'showcase';
}

/** Labelled abstract preview UI mock (zero fake numbers/claims — purely decorative interface rhythm) */
function MiniPreviewMock({
  palette,
  previewLabel,
  compact = false,
  animateBars = false,
}: {
  palette: ProductVisualPalette;
  previewLabel: string;
  compact?: boolean;
  animateBars?: boolean;
}) {
  const staticMotion = useIsStaticMotion();
  const shouldAnimate = animateBars && !staticMotion;
  return (
    <div
      aria-hidden="true"
      className={`w-full rounded-[14px] border border-white/[0.12] bg-[#0B0F15]/78 shadow-[0_14px_34px_rgba(0,0,0,0.44),inset_0_1px_0_rgba(255,255,255,0.1)] ${
        compact ? 'p-2.5' : 'p-3 sm:p-3.5'
      }`}
    >
      {/* Window chrome + honest "Preview" label */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-2">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white/25" />
          <span className="h-2 w-2 rounded-full bg-white/18" />
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.dotColor }} />
        </div>
        <span className="font-mono text-[9.5px] font-semibold tracking-[0.12em] uppercase text-[#9AA7B0]/85">
          {previewLabel}
        </span>
      </div>

      {/* Abstract gradient accent bar */}
      <div className="mt-2.5 space-y-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 flex-1 rounded-full opacity-90"
            style={{ background: palette.barGrad }}
          />
          <span className="h-2.5 w-10 rounded-full bg-white/[0.12]" />
        </div>

        {/* 2 mini abstract metric/feature cards (no fake figures) */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div className="rounded-[9px] border border-white/[0.08] bg-white/[0.03] p-2">
            <span className="block h-1.5 w-8 rounded-full bg-white/[0.22]" />
            <span
              className="mt-1.5 block h-2 w-12 rounded-full opacity-75"
              style={{ backgroundColor: palette.primary }}
            />
          </div>
          <div className="rounded-[9px] border border-white/[0.08] bg-white/[0.03] p-2">
            <span className="block h-1.5 w-9 rounded-full bg-white/[0.22]" />
            <span
              className="mt-1.5 block h-2 w-10 rounded-full opacity-70"
              style={{ backgroundColor: palette.secondary }}
            />
          </div>
        </div>

        {/* Abstract activity bars */}
        {!compact && (
          <div className="flex h-8 items-end gap-1.5 pt-1">
            {[38, 62, 48, 84, 58, 72, 92].map((pct, i) => (
              <motion.span
                key={i}
                initial={shouldAnimate ? { scaleY: 0, opacity: 0.35 } : false}
                animate={{ scaleY: 1, opacity: 0.78 }}
                transition={{
                  duration: shouldAnimate ? 0.56 : 0,
                  delay: shouldAnimate ? 0.16 + i * 0.05 : 0,
                  ease: MOTION_EASE,
                }}
                className="flex-1 origin-bottom rounded-t-[4px]"
                style={{
                  height: `${pct}%`,
                  background: i >= 5 ? palette.barGrad : 'rgba(255,255,255,0.14)',
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ProjectMedia({
  name,
  imageUrl,
  slug,
  zoomOnHover = false,
  priority = false,
  category,
  chips,
  badgeText,
  accentTone = 'teal',
  showLabel = true,
  variant = 'auto',
}: ProjectMediaProps) {
  const { lang } = useLanguage();
  const staticMotion = useIsStaticMotion();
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
  const palette = resolveProductVisualPalette(slug, name, accentTone);
  const cleanChips = (chips ?? [])
    .map((c) => c.trim())
    .filter((c) => c.length > 0)
    .slice(0, 3);
  const previewLabel = lang === 'bn' ? 'প্রিভিউ' : 'Preview UI';

  const zoomClass = zoomOnHover
    ? 'transition-transform duration-350 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]'
    : '';

  // Rich Showcase Mode (/product/*, /project/*, Portfolio Gallery Panels)
  if (variant === 'showcase') {
    return (
      <div
        className={`relative flex h-full min-h-full w-full flex-col justify-between overflow-hidden bg-[#070B0F] p-4 sm:p-6 [container-type:inline-size] ${zoomClass}`}
      >
        {/* Multi-stop per-product gradient mesh */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: palette.bg }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: palette.aura }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: palette.auraSecondary }}
        />
        {/* Architectural grid fading cleanly */}
        <div
          aria-hidden="true"
          className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-75 [mask-image:radial-gradient(ellipse_88%_88%_at_50%_46%,#000_34%,transparent_100%)]"
        />
        {/* Concentric glow rings (outer ring slowly rotates when motion enabled & visible) */}
        <span
          aria-hidden="true"
          style={{ borderColor: palette.ring }}
          className="panel-glow-spin pointer-events-none absolute top-1/2 left-1/3 h-[58cqw] w-[58cqw] max-h-[290px] max-w-[290px] rounded-full border border-dashed opacity-70"
        />
        <span
          aria-hidden="true"
          style={{ borderColor: palette.ring }}
          className="pointer-events-none absolute top-1/2 left-1/3 h-[90cqw] w-[90cqw] max-h-[440px] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full border opacity-30"
        />
        {/* Specular diagonal sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(155deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0) 40%, rgba(0,0,0,0.44) 100%)',
          }}
        />

        {/* Top Chrome Row: Category Eyebrow + Price / Demo Badge */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          {category ? (
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F4F1EA]/82">
              <span aria-hidden="true" className={`h-px w-4 ${palette.accentLine}`} />
              <span>{category}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F4F1EA]/70">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: palette.dotColor }}
              />
              <span>{previewLabel}</span>
            </span>
          )}

          {badgeText && (
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-[11.5px] font-bold leading-none tabular-nums ${palette.badgeClass}`}
            >
              {badgeText}
            </span>
          )}
        </div>

        {/* Middle Composition: Big Glass Monogram Tile + Name + Mini UI Mock */}
        <div className="relative z-10 my-4 grid grid-cols-1 items-center gap-4 @[420px]:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] @[420px]:gap-5">
          {/* Brand Monogram & Full Name */}
          <div className="flex flex-col items-start text-left">
            <div
              style={{
                borderColor: palette.tileBorder,
                boxShadow: palette.tileGlow,
              }}
              className="relative flex h-16 w-16 items-center justify-center rounded-[20px] border bg-[#0B1017]/72 sm:h-[76px] sm:w-[76px] sm:rounded-[22px]"
            >
              <span
                aria-hidden="true"
                className="font-display select-none text-[26px] font-extrabold leading-none tracking-[-0.03em] sm:text-[32px]"
                style={{
                  backgroundImage: palette.barGrad,
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                {monogram}
              </span>
            </div>

            {showLabel && (
              <p className="font-display mt-3 text-[clamp(1.15rem,4.4cqw,1.8rem)] font-extrabold leading-[1.12] tracking-[-0.02em] text-[#F4F1EA] [text-wrap:balance]">
                {name}
              </p>
            )}
          </div>

          {/* Labelled Abstract UI Mock */}
          <div className="w-full">
            <MiniPreviewMock palette={palette} previewLabel={previewLabel} animateBars />
          </div>
        </div>

        {/* Bottom Wrapped Feature Chips — FULL text, never truncated with ellipsis */}
        {cleanChips.length > 0 && (
          <div className="relative z-10 flex flex-wrap items-start gap-2 pt-1">
            {cleanChips.map((chip, idx) => (
              <motion.span
                key={chip}
                initial={staticMotion ? false : { opacity: 0, y: 8, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: staticMotion ? 0 : 0.36,
                  delay: staticMotion ? 0 : 0.24 + idx * 0.08,
                  ease: MOTION_EASE,
                }}
                className={`inline-flex max-w-full items-center rounded-[12px] border px-2.5 py-1.5 text-left text-[11.5px] font-medium leading-[1.35] break-words whitespace-normal ${palette.chipClass}`}
              >
                {chip}
              </motion.span>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Card Mode (ProductCard / PortfolioCard — distinct per-product glow + monogram + compact UI mock, no duplicate title!)
  if (variant === 'card') {
    return (
      <div
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#070B0F] p-4 sm:p-5 [container-type:inline-size] ${zoomClass}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: palette.bg }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: palette.aura }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: palette.auraSecondary }}
        />
        <div
          aria-hidden="true"
          className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_85%_85%_at_50%_45%,#000_32%,transparent_100%)]"
        />
        <span
          aria-hidden="true"
          style={{ borderColor: palette.ring }}
          className="pointer-events-none absolute top-1/2 left-1/4 h-[62cqw] w-[62cqw] max-h-[210px] max-w-[210px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed opacity-60"
        />

        {/* Top row leaving safe space on right for wishlist heart button */}
        <div className="relative z-10 flex items-center gap-2 pr-12">
          {category && (
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#F4F1EA]/80">
              <span aria-hidden="true" className={`h-px w-3 ${palette.accentLine}`} />
              <span>{category}</span>
            </span>
          )}
          {badgeText && (
            <span
              className={`ml-auto inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold leading-none tabular-nums ${palette.badgeClass}`}
            >
              {badgeText}
            </span>
          )}
        </div>

        {/* Center split: big glass monogram tile + compact labelled UI mock */}
        <div className="relative z-10 mt-auto grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3.5 pt-3">
          <div
            style={{
              borderColor: palette.tileBorder,
              boxShadow: palette.tileGlow,
            }}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] border bg-[#0B1017]/74 sm:h-16 sm:w-16 sm:rounded-[20px]"
          >
            <span
              aria-hidden="true"
              className="font-display select-none text-[22px] font-extrabold leading-none tracking-[-0.03em] sm:text-[26px]"
              style={{
                backgroundImage: palette.barGrad,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              {monogram}
            </span>
          </div>

          <MiniPreviewMock palette={palette} previewLabel={previewLabel} compact />
        </div>
      </div>
    );
  }

  // Default / Compact Mode (safe for tiny Admin/Checkout/Blog thumbnails)
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#070B0F] p-3 text-center [container-type:inline-size] ${zoomClass}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: palette.bg }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: palette.aura }}
      />
      <div
        aria-hidden="true"
        className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-75 [mask-image:radial-gradient(ellipse_84%_84%_at_50%_46%,#000_32%,transparent_100%)]"
      />
      <span
        aria-hidden="true"
        style={{ borderColor: palette.ring }}
        className="pointer-events-none absolute top-1/2 left-1/2 h-[56cqw] w-[56cqw] max-h-[240px] max-w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed opacity-65"
      />

      <div className="relative z-10 flex max-w-[92%] flex-col items-center justify-center">
        <div
          style={{
            borderColor: palette.tileBorder,
            boxShadow: palette.tileGlow,
          }}
          className="relative flex h-[clamp(36px,32cqw,96px)] w-[clamp(36px,32cqw,96px)] items-center justify-center rounded-[clamp(10px,8cqw,26px)] border bg-[#0B1017]/88"
        >
          <span
            aria-hidden="true"
            className="font-display select-none text-[clamp(13px,15cqw,44px)] font-extrabold leading-none tracking-[-0.03em]"
            style={{
              backgroundImage: palette.barGrad,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            {monogram}
          </span>
        </div>

        {showLabel && (
          <span
            aria-hidden="true"
            className="font-display mt-2.5 hidden max-w-full text-[clamp(11px,5cqw,18px)] font-extrabold leading-tight text-[#F4F1EA]/92 @[220px]:block"
          >
            {name}
          </span>
        )}
      </div>
    </div>
  );
}
