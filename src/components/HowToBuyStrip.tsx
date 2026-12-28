import { motion, useReducedMotion } from 'framer-motion';
import { CreditCard, MessageCircle, PackageCheck, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface HowToBuyStripProps {
  hasPricedProducts?: boolean;
  className?: string;
}

export function HowToBuyStrip({
  hasPricedProducts = true,
  className = '',
}: HowToBuyStripProps) {
  const { lang, t } = useLanguage();
  const { payverify } = usePayVerifySettings();
  const prefersReducedMotion = useReducedMotion();

  // Honest payment copy: only claim bKash/Nagad auto-verify when PayVerify is ON and priced products exist
  const onlinePayReady = payverify.enabled && hasPricedProducts;

  const steps = [
    {
      key: 'pick',
      num: '01',
      tag: lang === 'bn' ? 'অর্ডার' : 'Order',
      icon: ShoppingBag,
      title: t.howToBuy.step1Title,
      desc: t.howToBuy.step1Desc,
    },
    {
      key: 'pay',
      num: '02',
      tag: lang === 'bn' ? 'পেমেন্ট' : 'Pay',
      icon: onlinePayReady ? CreditCard : MessageCircle,
      title: onlinePayReady
        ? t.howToBuy.step2TitlePayVerify
        : t.howToBuy.step2TitleWhatsapp,
      desc: onlinePayReady
        ? t.howToBuy.step2DescPayVerify
        : t.howToBuy.step2DescWhatsapp,
    },
    {
      key: 'deliver',
      num: '03',
      tag: lang === 'bn' ? 'ডেলিভারি' : 'Delivery',
      icon: PackageCheck,
      title: t.howToBuy.step3Title,
      desc: onlinePayReady
        ? t.howToBuy.step3DescPayVerify
        : t.howToBuy.step3DescManual,
    },
  ];

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, ease: EASE_CURVE }}
      aria-label={t.howToBuy.title}
      className={`glass-instrument relative overflow-hidden rounded-[24px] border border-white/[0.08] p-5 sm:p-8 ${className}`}
    >
      {/* Subtle warm marigold ambient accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(233,164,38,0.09)_0%,transparent_70%)]"
      />

      <div className="relative z-10 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.06] pb-5">
        <p className="font-mono text-[11.5px] font-medium tracking-[0.14em] text-[#E9A426]">
          {t.howToBuy.eyebrow}
        </p>
        <p className="font-display text-[15.5px] font-bold text-[#F4F1EA]">
          {t.howToBuy.title}
        </p>
      </div>

      {/* Desktop horizontal numbered line / Mobile vertical numbered rail */}
      <ol className="relative z-10 mt-6 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
        {/* Continuous connecting gradient hairline across steps on desktop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[22px] right-[16%] left-[44px] hidden h-px bg-gradient-to-r from-[#E9A426]/55 via-[#2DD4BF]/45 to-[#22D3EE]/35 md:block"
        />

        {steps.map((step, index) => {
          const Icon = step.icon;
          const isLast = index === steps.length - 1;
          return (
            <li key={step.key} className="relative flex gap-4 md:flex-col md:gap-4">
              {/* Vertical mobile connector */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-12 bottom-[-20px] left-[21px] w-px bg-gradient-to-b from-[#E9A426]/40 to-[#2DD4BF]/25 md:hidden"
                />
              )}

              <div className="relative flex items-center gap-3">
                <span className="font-display relative z-10 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E9A426]/45 bg-[#0E141B] text-[14px] font-extrabold text-[#E9A426] shadow-[0_0_24px_rgba(233,164,38,0.14)] tabular-nums">
                  {step.num}
                </span>
                <span className="hidden items-center gap-1.5 text-[12px] font-medium text-[#9AA7B0] md:inline-flex">
                  <Icon className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{step.tag}</span>
                  {!isLast && (
                    <span aria-hidden="true" className="ml-1 text-[#E9A426]/70">
                      →
                    </span>
                  )}
                </span>
              </div>

              <div className="min-w-0 pt-0.5 md:pt-0">
                <div className="flex items-center gap-2 text-[11.5px] font-medium text-[#9AA7B0] md:hidden">
                  <Icon className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{step.tag}</span>
                </div>
                <h3 className="font-display mt-0.5 text-[16px] font-bold leading-snug text-[#F4F1EA] md:mt-0">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#9AA7B0]">
                  {step.desc}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </motion.div>
  );
}
