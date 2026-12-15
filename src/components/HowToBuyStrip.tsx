import { motion, useReducedMotion } from 'framer-motion';
import { CreditCard, MessageCircle, PackageCheck, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface HowToBuyStripProps {
  hasPricedProducts?: boolean;
  className?: string;
}

function DashedConnectorArrow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden items-center justify-center md:flex"
    >
      <svg
        width="44"
        height="16"
        viewBox="0 0 44 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[56px] text-[#2DD4BF]/60"
      >
        <line
          x1="2"
          y1="8"
          x2="35"
          y2="8"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <path
          d="M32 3.5L39.5 8L32 12.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function HowToBuyStrip({
  hasPricedProducts = true,
  className = '',
}: HowToBuyStripProps) {
  const { t } = useLanguage();
  const { payverify } = usePayVerifySettings();
  const prefersReducedMotion = useReducedMotion();

  // Honest payment copy: only claim bKash/Nagad auto-verify when PayVerify is ON and priced products exist
  const onlinePayReady = payverify.enabled && hasPricedProducts;

  const steps = [
    {
      key: 'pick',
      icon: ShoppingBag,
      title: t.howToBuy.step1Title,
      desc: t.howToBuy.step1Desc,
    },
    {
      key: 'pay',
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
      className={`rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 ${className}`}
    >
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
          {t.howToBuy.eyebrow}
        </p>
        <p className="font-display text-[15px] font-semibold text-[#F4F1EA]">
          {t.howToBuy.title}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)_44px_minmax(0,1fr)] md:items-start md:gap-2">
        {steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <div key={step.key} className="contents">
              <div className="flex items-start gap-3.5 md:flex-col md:items-start md:gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-[15px] font-semibold leading-snug text-[#F4F1EA]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#9AA7B0]">
                    {step.desc}
                  </p>
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className="hidden h-11 items-center justify-center md:flex">
                  <DashedConnectorArrow />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
