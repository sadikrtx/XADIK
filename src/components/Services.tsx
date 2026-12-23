import { motion, useReducedMotion } from 'framer-motion';
import { Bot, Calculator, CalendarCheck, Check, Globe, ShoppingBag, Sparkles, Zap } from 'lucide-react';
import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import type { ServiceItemCopy } from '../i18n/translations';
import { formatTaka } from '../utils/format';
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
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { openDemoModal } = useDemoBooking();
  const { scrollTo } = useSmoothScroll();
  const prefersReducedMotion = useReducedMotion();

  const packages = settings.servicePackages ?? [];
  const packagesGridClass =
    packages.length === 1
      ? 'mx-auto max-w-[420px] grid-cols-1'
      : packages.length === 2
        ? 'mx-auto max-w-[820px] grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section
      id="services"
      className="scroll-mt-20 py-12 md:py-16"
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

        {/* Owner-Managed Service Packages (strictly hidden when empty — never fake packages) */}
        {packages.length > 0 && (
          <div className="mt-16 border-t border-white/[0.06] pt-14">
            <div className="mx-auto max-w-[660px] text-center">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                {t.services.packagesEyebrow}
              </p>
              <h3 className="font-display mt-2 text-[clamp(1.5rem,3.4vw,2.1rem)] font-extrabold leading-tight text-[#F4F1EA]">
                {t.services.packagesTitle}
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#9AA7B0]">
                {t.services.packagesSubtitle}
              </p>
            </div>

            <div className={`mt-10 grid items-stretch gap-5 ${packagesGridClass}`}>
              {packages.map((pkg, idx) => {
                const pkgName =
                  lang === 'bn' ? pkg.nameBn || pkg.nameEn : pkg.nameEn || pkg.nameBn;
                const pkgFeatures =
                  lang === 'bn'
                    ? pkg.featuresBn.length > 0
                      ? pkg.featuresBn
                      : pkg.featuresEn
                    : pkg.featuresEn.length > 0
                      ? pkg.featuresEn
                      : pkg.featuresBn;
                const ctaLabel =
                  (lang === 'bn' ? pkg.ctaBn || pkg.ctaEn : pkg.ctaEn || pkg.ctaBn) ||
                  t.services.defaultPackageCta;
                const hasStartingPrice = Number.isFinite(pkg.startingPrice) && pkg.startingPrice > 0;
                const priceDisplay = hasStartingPrice
                  ? t.services.startingFromTemplate.replace('{price}', formatTaka(pkg.startingPrice))
                  : t.services.byDiscussion;

                const isHighlighted = pkg.popular;

                return (
                  <motion.div
                    key={pkg.id || `${pkgName}-${idx}`}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.55,
                      delay: prefersReducedMotion ? 0 : idx * 0.08,
                      ease: EASE_CURVE,
                    }}
                    className={`relative flex flex-col rounded-[20px] border p-6 sm:p-7 ${
                      isHighlighted
                        ? 'border-[#2DD4BF]/55 bg-[#12181F] shadow-[0_18px_48px_rgba(45,212,191,0.12)] lg:-translate-y-1.5'
                        : 'border-white/[0.06] bg-[#12181F]'
                    }`}
                  >
                    {isHighlighted && (
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E9A426]/40 bg-[#E9A426]/12 px-3 py-1 text-[11.5px] font-bold text-[#E9A426]">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.services.popularBadge}</span>
                        </span>
                      </div>
                    )}

                    <h4 className="font-display text-[20px] font-extrabold leading-snug text-[#F4F1EA]">
                      {pkgName}
                    </h4>

                    <div className="mt-4 border-b border-white/[0.06] pb-5">
                      <p
                        className={`font-display text-[24px] font-extrabold leading-tight tabular-nums ${
                          hasStartingPrice ? 'text-[#E9A426]' : 'text-[#2DD4BF]'
                        }`}
                      >
                        {priceDisplay}
                      </p>
                    </div>

                    {pkgFeatures.length > 0 && (
                      <ul className="mt-5 flex-1 space-y-3">
                        {pkgFeatures.map((feat, fIdx) => (
                          <li
                            key={`${feat}-${fIdx}`}
                            className="flex items-start gap-2.5 text-[14.5px] leading-snug text-[#F4F1EA]/90"
                          >
                            <Check
                              className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]"
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <button
                      type="button"
                      onClick={() => openDemoModal(pkgName)}
                      className={`mt-7 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[14.5px] font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                        isHighlighted
                          ? 'bg-gradient-accent text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(45,212,191,0.38)]'
                          : 'border border-white/[0.14] bg-[#0B0F14] text-[#F4F1EA] hover:border-[#2DD4BF] hover:text-[#2DD4BF]'
                      }`}
                    >
                      <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{ctaLabel}</span>
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* Instant Quote Builder + Free Demo Booking CTAs */}
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => scrollTo('#quote-builder')}
            className="bg-gradient-accent inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[14px] px-7 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(45,212,191,0.38)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
          >
            <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'আপনার প্রজেক্টের দাম জানুন' : 'Get an Instant Project Quote'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openDemoModal()}
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[14px] border border-[#2DD4BF]/40 bg-[#12181F] px-7 py-3 text-[15px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
          >
            <CalendarCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <span>{t.demoBooking.ctaButton}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
