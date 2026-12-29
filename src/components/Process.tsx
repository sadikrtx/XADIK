import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { subscribeScroll } from '../utils/scrollHub';

export function Process() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();

  const timelineRef = useRef<HTMLDivElement | null>(null);
  const progressLineRef = useRef<HTMLDivElement | null>(null);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);

  // Under prefers-reduced-motion: all steps are active and line is full from first paint
  const [activeSteps, setActiveSteps] = useState<boolean[]>(() =>
    t.process.steps.map((_, idx) => (prefersReducedMotion ? true : idx === 0))
  );

  useEffect(() => {
    const count = t.process.steps.length;
    if (prefersReducedMotion || typeof window === 'undefined') {
      if (progressLineRef.current) {
        progressLineRef.current.style.transform = 'scaleY(1)';
      }
      setActiveSteps(Array.from({ length: count }, () => true));
      return;
    }

    return subscribeScroll((snap) => {
      const container = timelineRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const centerProbe = snap.vh * 0.56;
      const rawProgress = (centerProbe - rect.top) / Math.max(1, rect.height);
      const clamped = Math.max(0, Math.min(1, rawProgress));

      // READ PHASE: measure step positions before writing spine transform
      const next = stepRefs.current.slice(0, count).map((el, idx) => {
        if (!el) return idx === 0;
        const r = el.getBoundingClientRect();
        return r.top + r.height * 0.35 <= snap.vh * 0.62;
      });

      // WRITE PHASE
      if (progressLineRef.current) {
        progressLineRef.current.style.transform = `scaleY(${clamped.toFixed(4)})`;
      }

      setActiveSteps((prev) => {
        if (prev.length === next.length && prev.every((v, i) => v === next[i])) {
          return prev;
        }
        return next;
      });
    });
  }, [prefersReducedMotion, t.process.steps.length]);

  return (
    <section
      id="process"
      className="scene-mesh-slate relative scroll-mt-20 overflow-x-clip border-t border-white/[0.06] bg-[#0B0F14] py-16 md:py-24"
    >

      <div className="relative z-10 mx-auto w-full max-w-[1160px] px-4 sm:px-5">
        {/* Chapter Header */}
        <div className="mx-auto max-w-[680px] text-center">
          <p className="inline-flex items-center gap-2.5 text-[12.5px] font-semibold tracking-[0.06em] text-[#2DD4BF]">
            <span className="font-mono text-[#2DD4BF]/90 tabular-nums">08</span>
            <span aria-hidden="true" className="h-px w-5 bg-[#2DD4BF]/55" />
            <span>{t.process.eyebrow}</span>
          </p>
          <h2 className="font-display mt-3.5 text-[clamp(2rem,4.8vw,3.35rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]">
            {t.process.title}
          </h2>
          <p className="mx-auto mt-3.5 max-w-[44ch] text-[15px] leading-[1.66] text-[#9AA7B0] [text-wrap:balance] sm:max-w-[54ch] sm:text-[16.5px]">
            {t.process.subtitle}
          </p>
        </div>

        {/* Vertical Scroll-Drawn Timeline */}
        <div ref={timelineRef} className="relative mt-14 md:mt-20">
          {/* Track background line: fixed left 24px on mobile, centered on md+ */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-[24px] w-[2px] -translate-x-1/2 rounded-full bg-white/[0.08] md:left-1/2"
          />

          {/* Scroll-drawn gradient line (scaleY transform only) */}
          <div
            ref={progressLineRef}
            aria-hidden="true"
            style={{ transform: prefersReducedMotion ? 'scaleY(1)' : 'scaleY(0)' }}
            className="pointer-events-none absolute top-0 bottom-0 left-[24px] w-[2px] origin-top -translate-x-1/2 rounded-full bg-gradient-to-b from-[#2DD4BF] via-[#22D3EE] to-[#E9A426] shadow-[0_0_16px_rgba(45,212,191,0.45)] will-change-transform md:left-1/2"
          />

          <ol className="relative space-y-8 md:space-y-12">
            {t.process.steps.map((step, index) => {
              const deliverable = settings.processDeliverables?.[index]?.[lang]?.trim();
              const isActive = Boolean(prefersReducedMotion || activeSteps[index]);
              const isRightOnDesktop = index % 2 === 1;
              const numLabel = String(index + 1).padStart(2, '0');

              return (
                <li
                  key={step.number}
                  ref={(el) => {
                    stepRefs.current[index] = el;
                  }}
                  className="group relative pl-[58px] md:grid md:grid-cols-2 md:items-center md:gap-12 md:pl-0"
                >
                  {/* Timeline Node */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-7 left-[24px] z-10 h-4 w-4 -translate-x-1/2 rounded-full border-2 transition-all duration-300 md:top-1/2 md:left-1/2 md:-translate-y-1/2 ${
                      isActive
                        ? 'scale-125 border-[#0B0F14] bg-gradient-to-br from-[#2DD4BF] to-[#22D3EE] shadow-[0_0_0_4px_rgba(45,212,191,0.22),0_0_22px_rgba(45,212,191,0.65)]'
                        : 'border-white/[0.22] bg-[#0B0F14]'
                    }`}
                  />

                  {/* Glass Step Card */}
                  <div
                    className={
                      isRightOnDesktop
                        ? 'md:col-start-2 md:text-left'
                        : 'md:col-start-1 md:text-right'
                    }
                  >
                    <article
                      className={`glass-instrument relative overflow-hidden rounded-[24px] border p-5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-7 ${
                        isActive
                          ? 'translate-x-0 border-[#2DD4BF]/40 opacity-100 shadow-[0_20px_54px_rgba(0,0,0,0.45),0_0_32px_rgba(45,212,191,0.1)]'
                          : `${isRightOnDesktop ? 'md:translate-x-4' : 'md:-translate-x-4'} border-white/[0.07] opacity-80`
                      }`}
                    >
                      {/* Active soft gradient wash */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 bg-gradient-to-br from-[#2DD4BF]/[0.08] via-transparent to-transparent transition-opacity duration-400 ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                      />

                      <div
                        className={`relative z-10 flex items-baseline justify-between gap-4 ${
                          isRightOnDesktop ? 'md:flex-row' : 'md:flex-row-reverse'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`font-display select-none text-[clamp(2.4rem,5vw,3.6rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums transition-all duration-400 ${
                            isActive ? 'service-index-filled' : 'service-index-outlined'
                          }`}
                        >
                          {numLabel}
                        </span>
                        <span className="font-mono text-[11.5px] font-medium text-[#9AA7B0] tabular-nums">
                          {lang === 'bn' ? `ধাপ ${step.number}` : `Step ${step.number}`}
                        </span>
                      </div>

                      <h3 className="font-display relative z-10 mt-3 text-[22px] font-extrabold leading-snug text-[#F4F1EA] sm:text-[25px]">
                        {step.title}
                      </h3>
                      <p className="relative z-10 mt-2 text-[14.5px] leading-[1.68] text-[#9AA7B0] sm:text-[15.5px]">
                        {step.description}
                      </p>
                      {deliverable && (
                        <p className="relative z-10 mt-3 border-t border-white/[0.06] pt-3 text-[13.5px] font-medium leading-[1.58] text-[#F4F1EA]/85">
                          {deliverable}
                        </p>
                      )}
                    </article>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
