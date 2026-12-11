import { motion, useReducedMotion } from 'framer-motion';
import { Bot, Check, Globe, ShoppingBag, Zap } from 'lucide-react';
import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import type { ServiceItemCopy } from '../i18n/translations';
import { SectionHeader } from './SectionHeader';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SERVICE_ICONS: Record<ServiceItemCopy['id'], ComponentType<{ className?: string }>> = {
  webApp: Globe,
  aiAgent: Bot,
  ecommerce: ShoppingBag,
  paymentAutomation: Zap,
};

const SERVICE_EXAMPLE_PROJECT: Record<ServiceItemCopy['id'], { slug: string; name: string }> = {
  webApp: { slug: 'kenax-bd', name: 'KenaX BD' },
  aiAgent: { slug: 'xadik-ai', name: 'XADIK AI' },
  ecommerce: { slug: 'kenax-bd', name: 'KenaX BD' },
  paymentAutomation: { slug: 'payverify-bd', name: 'PayVerify BD' },
};

export function Services() {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="services"
      className="scroll-mt-20 py-14 md:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-5">
        <SectionHeader
          eyebrow={t.services.eyebrow}
          title={t.services.title}
          subtitle={t.services.subtitle}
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
          className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4"
        >
          {t.services.items.map((service) => {
            const Icon = SERVICE_ICONS[service.id];
            const example = SERVICE_EXAMPLE_PROJECT[service.id];

            return (
              <motion.article
                key={service.id}
                variants={{
                  hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.65, ease: EASE_CURVE },
                  },
                }}
                className="group flex flex-col rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-7 transition-[transform,border-color] duration-350 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-[6px] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[rgba(45,212,191,0.45)]"
              >
                {/* 52px Icon Tile */}
                <div className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] bg-[rgba(45,212,191,0.12)] text-[#2DD4BF] transition-shadow duration-350 [@media(hover:hover)_and_(pointer:fine)]:group-hover:shadow-[0_0_24px_rgba(45,212,191,0.28)]">
                  <Icon className="h-[26px] w-[26px]" aria-hidden="true" />
                </div>

                {/* Title */}
                <h3 className="font-display mt-[18px] text-[19px] font-bold leading-snug text-[#F4F1EA]">
                  {service.title}
                </h3>

                {/* Description */}
                <p className="mt-[10px] text-[15px] leading-[1.6] text-[#9AA7B0]">
                  {service.description}
                </p>

                {/* Feature Bullets */}
                <ul className="mt-auto space-y-2.5 pt-6">
                  {service.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-[14px] leading-snug text-[#9AA7B0]"
                    >
                      <Check
                        className="mt-0.5 h-[14px] w-[14px] shrink-0 text-[#2DD4BF]"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                {/* Relevant Example Project Link */}
                <div className="mt-5 border-t border-white/[0.06] pt-4">
                  <Link
                    to={`/project/${example.slug}`}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-[#2DD4BF] transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <span>
                      {t.services.examplePrefix} {example.name}
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
