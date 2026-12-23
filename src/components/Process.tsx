import { motion, useReducedMotion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { SectionHeader } from './SectionHeader';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Process() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="py-12 md:py-16">
      <div className="mx-auto w-full max-w-[1200px] px-5">
        <SectionHeader
          eyebrow={t.process.eyebrow}
          title={t.process.title}
          subtitle={t.process.subtitle}
        />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: prefersReducedMotion ? 0 : 0.08,
              },
            },
          }}
          className="relative mt-12 md:mt-14"
        >
          {/* Desktop horizontal connecting line behind the 48px circles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[23px] right-[12.5%] left-[12.5%] hidden h-[2px] bg-white/[0.08] md:block"
          />

          <ol className="relative grid grid-cols-1 gap-6 md:grid-cols-4 md:gap-6">
            {t.process.steps.map((step, index) => {
              const deliverable = settings.processDeliverables?.[index]?.[lang]?.trim();

              return (
                <motion.li
                  key={step.number}
                  variants={{
                    hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.65, ease: EASE_CURVE },
                    },
                  }}
                  className="relative flex items-start gap-4 text-left md:flex-col md:items-center md:gap-0 md:text-center"
                >
                  {/* Mobile vertical connecting line between this circle and the next */}
                  {index < t.process.steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-12 -bottom-6 left-[23px] w-[2px] bg-white/[0.08] md:hidden"
                    />
                  )}

                  {/* 48px Number Circle */}
                  <div className="bg-gradient-accent font-display relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[18px] font-extrabold text-[#0B0F14] tabular-nums shadow-[0_6px_22px_rgba(45,212,191,0.24)]">
                    {step.number}
                  </div>

                  {/* Step Copy */}
                  <div className="min-w-0 pt-0.5 md:mt-4 md:pt-0">
                    <h3 className="font-display text-[17px] font-bold leading-snug text-[#F4F1EA]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#9AA7B0] md:mx-auto md:mt-2 md:max-w-[240px]">
                      {step.description}
                    </p>
                    {deliverable && (
                      <p className="mt-1.5 text-[13px] leading-[1.55] text-[#9AA7B0]/80 md:mx-auto md:max-w-[240px]">
                        {deliverable}
                      </p>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </motion.div>
      </div>
    </section>
  );
}
