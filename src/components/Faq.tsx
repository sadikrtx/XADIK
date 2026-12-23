import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { SectionHeader } from './SectionHeader';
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
    <section className="py-12 md:py-16">
      <StructuredData id="faq-page" data={faqJsonLd} />
      <div className="mx-auto w-full max-w-[1200px] px-5">
        <SectionHeader eyebrow={t.faq.eyebrow} title={t.faq.title} />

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
          className="mx-auto mt-12 flex max-w-[800px] flex-col gap-3"
        >
          {renderedItems.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-trigger-${item.id}`;
            const displayAnswer = item.displayAnswer;

            return (
              <motion.div
                key={item.id}
                variants={{
                  hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.6, ease: EASE_CURVE },
                  },
                }}
                className={`rounded-[16px] border bg-[#12181F] px-[22px] py-[20px] transition-colors duration-250 ${
                  isOpen ? 'border-[rgba(45,212,191,0.3)]' : 'border-white/[0.06]'
                }`}
              >
                <button
                  id={buttonId}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                >
                  <span className="font-display text-[16px] font-semibold leading-snug text-[#F4F1EA]">
                    {item.question}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 text-[#9AA7B0] transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-[#2DD4BF]' : 'rotate-0'
                    }`}
                  />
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
                      <div className="pt-3 text-[15px] leading-[1.65] text-[#9AA7B0]">
                        {displayAnswer}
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
