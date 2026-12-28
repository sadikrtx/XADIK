import { motion } from 'framer-motion';
import { useRef, useState, type MouseEvent, type ReactNode, type TouchEvent } from 'react';
import { MOTION_EASE, useIsStaticMotion, WordMaskTitle } from './MotionPrimitives';

export type SceneTone = 'teal' | 'cyan' | 'marigold' | 'emerald' | 'slate' | 'finale';

const MESH_CLASS: Record<SceneTone, string> = {
  teal: 'scene-mesh-teal',
  cyan: 'scene-mesh-cyan',
  marigold: 'scene-mesh-marigold',
  emerald: 'scene-mesh-emerald',
  slate: 'scene-mesh-slate',
  finale: 'scene-mesh-finale',
};

const EYEBROW_COLOR: Record<SceneTone, string> = {
  teal: 'text-[#2DD4BF]',
  cyan: 'text-[#22D3EE]',
  marigold: 'text-[#E9A426]',
  emerald: 'text-emerald-400',
  slate: 'text-sky-300',
  finale: 'text-[#2DD4BF]',
};

const HAIRLINE_COLOR: Record<SceneTone, string> = {
  teal: 'bg-[#2DD4BF]/65',
  cyan: 'bg-[#22D3EE]/65',
  marigold: 'bg-[#E9A426]/65',
  emerald: 'bg-emerald-400/65',
  slate: 'bg-sky-300/65',
  finale: 'bg-[#2DD4BF]/65',
};

interface SceneBackdropProps {
  tone?: SceneTone;
  withGrid?: boolean;
  /** Alias for withGrid */
  grid?: boolean;
}

/** Atmospheric ambient gradient mesh + optional architectural grid fade for any inner page or scene. */
export function SceneBackdrop({ tone = 'teal', withGrid = true, grid }: SceneBackdropProps) {
  const showGrid = grid ?? withGrid;
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[560px] ${MESH_CLASS[tone]}`}
      />
      {showGrid && (
        <div
          aria-hidden="true"
          className="hero-grid-pattern pointer-events-none absolute inset-x-0 top-0 h-[440px] opacity-40 [mask-image:radial-gradient(ellipse_78%_72%_at_50%_18%,#000_26%,transparent_100%)]"
        />
      )}
    </>
  );
}

interface PageSceneHeroProps {
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  tone?: SceneTone;
  backLink?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Shared editorial header scene giving every inner page cohesive award-level polish. */
export function PageSceneHero({
  eyebrow,
  title,
  subtitle,
  tone = 'teal',
  backLink,
  action,
  className = '',
}: PageSceneHeroProps) {
  const staticMotion = useIsStaticMotion();

  return (
    <motion.header
      initial={staticMotion ? false : { opacity: 0.92, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: staticMotion ? 0 : 0.42, ease: MOTION_EASE }}
      className={`relative pb-8 sm:pb-10 ${className}`}
    >
      {backLink && (
        <motion.div
          initial={staticMotion ? false : { opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: staticMotion ? 0 : 0.34, ease: MOTION_EASE }}
          className="mb-5"
        >
          {backLink}
        </motion.div>
      )}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[760px]">
          <motion.p
            initial={staticMotion ? false : { opacity: 0, scale: 0.94, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: staticMotion ? 0 : 0.38, ease: MOTION_EASE }}
            className={`inline-flex items-center gap-2.5 text-[12.5px] font-semibold tracking-[0.06em] ${EYEBROW_COLOR[tone]}`}
          >
            <span aria-hidden="true" className={`h-px w-6 ${HAIRLINE_COLOR[tone]}`} />
            <span>{eyebrow}</span>
          </motion.p>
          {typeof title === 'string' ? (
            <WordMaskTitle
              text={title}
              as="h1"
              delay={0.04}
              className="font-display mt-3.5 text-[clamp(2rem,5vw,3.45rem)] font-extrabold leading-[1.07] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]"
            />
          ) : (
            <h1 className="font-display mt-3.5 text-[clamp(2rem,5vw,3.45rem)] font-extrabold leading-[1.07] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]">
              {title}
            </h1>
          )}
          {subtitle && (
            <motion.p
              initial={staticMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: staticMotion ? 0 : 0.44, delay: staticMotion ? 0 : 0.14, ease: MOTION_EASE }}
              className="mt-3.5 max-w-[60ch] text-[15.5px] leading-[1.68] text-[#9AA7B0] sm:text-[16.5px]"
            >
              {subtitle}
            </motion.p>
          )}
        </div>
        {action && (
          <motion.div
            initial={staticMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: staticMotion ? 0 : 0.42, delay: staticMotion ? 0 : 0.18, ease: MOTION_EASE }}
            className="shrink-0"
          >
            {action}
          </motion.div>
        )}
      </div>
      <motion.div
        aria-hidden="true"
        initial={staticMotion ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: staticMotion ? 0 : 0.56, delay: staticMotion ? 0 : 0.12, ease: MOTION_EASE }}
        className="mt-7 h-px w-full origin-left bg-gradient-to-r from-white/[0.14] via-white/[0.06] to-transparent sm:mt-8"
      />
    </motion.header>
  );
}

interface TiltGlassFrameProps {
  children: ReactNode;
  className?: string;
  maxDeg?: number;
}

/** Interactive subtle 3D tilt + specular glare sheen wrapper (transform/opacity only, hover + touch, disabled in reduced/lite motion). */
export function TiltGlassFrame({ children, className = '', maxDeg = 7 }: TiltGlassFrameProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const [isHovering, setIsHovering] = useState(false);

  const applyTilt = (clientX: number, clientY: number) => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (document.documentElement.classList.contains('xadik-lite-mode')) return;
    const el = frameRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const rx = (0.5 - py) * (maxDeg * 2);
    const ry = (px - 0.5) * (maxDeg * 2);

    el.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    if (glareRef.current) {
      glareRef.current.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      glareRef.current.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
    }
    if (!isHovering) setIsHovering(true);
  };

  const handleMove = (event: MouseEvent<HTMLDivElement>) => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    applyTilt(event.clientX, event.clientY);
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    applyTilt(touch.clientX, touch.clientY);
  };

  const handleLeave = () => {
    setIsHovering(false);
    if (frameRef.current) {
      frameRef.current.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
    }
  };

  return (
    <div
      ref={frameRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleLeave}
      onTouchCancel={handleLeave}
      className={`relative transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
      style={{ transformStyle: 'preserve-3d' }}
    >
      {children}
      <div
        ref={glareRef}
        aria-hidden="true"
        className={`glass-specular-glare pointer-events-none absolute inset-0 z-20 rounded-[inherit] ${
          isHovering ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
