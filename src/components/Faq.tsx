import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { buildFaqJsonLd, StructuredData } from './StructuredData';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Faq() {
  const { t } = useLanguage();
  const { payverify } = usePayVerifySettings();
  const prefersReducedMotion = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(t.faq.items[0]?.id ?? null);

  const renderedItems = useMemo(
    () =>
      t.faq.items.map((item) => ({
        ...item,
        displayAnswer:
          !payverify.enabled && item.id === 'payment'
            ? t.faq.manualPaymentAnswer
            : !payverify.enabled && item.id === 'delivery'
              ? t.faq.manualDeliveryAnswer
              : item.answer,
      })),
    [t.faq.items, t.faq.manualPaymentAnswer, t.faq.manualDeliveryAnswer, payverify.enabled]
  );

  const faqJsonLd = useMemo(
    () =>
      buildFaqJsonLd(
        renderedItems.map((item) => ({
          question: item.question,
          answer: item.displayAnswer,
        }))
      ),
    [renderedItems]
  );

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      className="scene-mesh-slate relative scroll-mt-20 overflow-x-clip border-t border-white/[0.06] bg-[#0B0F14] py-16 md:py-24"
    >
      <StructuredData id="faq-page" data={faqJsonLd} />

      <div className="relative z-10 mx-auto w-full max-w-[1040px] px-4 sm:px-5">
        {/* Chapter 09 Header */}
        <div className="mx-auto max-w-[680px] text-center">
          <p className="inline-flex items-center gap-2.5 text-[12.5px] font-semibold tracking-[0.06em] text-[#2DD4BF]">
            <span className="font-mono text-[#2DD4BF]/90 tabular-nums">09</span>
            <span aria-hidden="true" className="h-px w-5 bg-[#2DD4BF]/55" />
            <span>{t.faq.eyebrow}</span>
          </p>
          <h2 className="font-display mt-3.5 text-[clamp(2rem,4.8vw,3.35rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]">
            {t.faq.title}
          </h2>
        </div>

        {/* Elegant Accordion Rows: big index, Sora question, plus->minus morph, 350ms height/opacity */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: prefersReducedMotion ? 0 : 0.05,
              },
            },
          }}
          className="mt-12 border-t border-white/[0.08] md:mt-16"
        >
          {renderedItems.map((item, idx) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-trigger-${item.id}`;
            const indexLabel = String(idx + 1).padStart(2, '0');

            return (
              <motion.div
                key={item.id}
                variants={{
                  hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0.45, y: 14 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.45, ease: EASE_CURVE },
                  },
                }}
                className={`group border-b transition-colors duration-300 ${
                  isOpen
                    ? 'border-[#2DD4BF]/35 bg-gradient-to-r from-[#2DD4BF]/[0.05] via-transparent to-transparent'
                    : 'border-white/[0.08] hover:border-white/[0.16]'
                }`}
              >
                <button
                  id={buttonId}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="flex min-h-[64px] w-full cursor-pointer items-center gap-4 px-2 py-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2DD4BF] sm:min-h-[76px] sm:gap-7 sm:px-4 sm:py-6"
                >
                  {/* Big Outlined -> Filled Index Numeral */}
                  <span
                    aria-hidden="true"
                    className={`font-display w-11 shrink-0 select-none text-[clamp(1.55rem,3.6vw,2.45rem)] font-extrabold leading-none tracking-[-0.04em] tabular-nums sm:w-16 ${
                      isOpen ? 'service-index-filled' : 'service-index-outlined'
                    }`}
                  >
                    {indexLabel}
                  </span>

                  {/* Question (Sora) */}
                  <span
                    className={`font-display min-w-0 flex-1 text-[16.5px] font-bold leading-snug transition-colors duration-250 sm:text-[20px] ${
                      isOpen
                        ? 'text-[#F4F1EA]'
                        : 'text-[#F4F1EA]/88 group-hover:text-[#F4F1EA]'
                    }`}
                  >
                    {item.question}
                  </span>

                  {/* Plus -> × Morph Icon */}
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-11 sm:w-11 ${
                      isOpen
                        ? 'rotate-45 border-[#2DD4BF]/50 bg-[#2DD4BF]/12 text-[#2DD4BF]'
                        : 'rotate-0 border-white/[0.12] bg-[#12181F]/70 text-[#9AA7B0] group-hover:border-[#2DD4BF]/40 group-hover:text-[#F4F1EA]'
                    }`}
                  >
                    <span className="absolute h-[1.75px] w-4 rounded-full bg-current" />
                    <span className="absolute h-4 w-[1.75px] rounded-full bg-current" />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: EASE_CURVE }}
                      className="overflow-hidden"
                    >
                      <div className="pr-4 pb-6 pl-[68px] text-[15px] leading-[1.72] text-[#9AA7B0] sm:pr-16 sm:pb-7 sm:pl-[108px] sm:text-[16px]">
                        {item.displayAnswer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
