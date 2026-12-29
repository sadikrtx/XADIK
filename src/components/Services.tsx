import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  Bot,
  Calculator,
  CalendarCheck,
  Check,
  Globe,
  ShoppingBag,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useRef, useState, type ComponentType, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import type { ServiceItemCopy } from '../i18n/translations';
import { formatTaka } from '../utils/format';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SERVICE_ICONS: Record<ServiceItemCopy['id'], ComponentType<{ className?: string }>> = {
  webApp: Globe,
  aiAgent: Bot,
  ecommerce: ShoppingBag,
  paymentAutomation: Zap,
};

const SERVICE_EXAMPLE_LINKS: Record<
  ServiceItemCopy['id'],
  { projectSlug: string; projectName: string; secondaryAnchor?: '#live-demo' | '#store' }
> = {
  webApp: { projectSlug: 'kenax-bd', projectName: 'KenaX BD' },
  aiAgent: { projectSlug: 'xadik-ai', projectName: 'XADIK AI', secondaryAnchor: '#live-demo' },
  ecommerce: { projectSlug: 'kenax-bd', projectName: 'KenaX BD', secondaryAnchor: '#store' },
  paymentAutomation: {
    projectSlug: 'payverify-bd',
    projectName: 'PayVerify BD',
    secondaryAnchor: '#live-demo',
  },
};

function ServiceMiniSchematic({ id }: { id: ServiceItemCopy['id'] }) {
  if (id === 'webApp') {
    return (
      <div aria-hidden="true" className="mt-3 grid grid-cols-3 gap-1.5 opacity-80 lg:mt-5 lg:gap-2">
        <div className="col-span-3 flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0B0F14]/70 px-2.5 py-1.5 lg:py-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF]/70" />
          <span className="h-1.5 w-10 rounded-full bg-white/[0.18]" />
          <span className="ml-auto h-1.5 w-6 rounded-full bg-[#22D3EE]/45" />
        </div>
        <div className="h-6 rounded-lg border border-white/[0.07] bg-white/[0.03] lg:h-9" />
        <div className="col-span-2 h-6 rounded-lg border border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.07] lg:h-9" />
      </div>
    );
  }
  if (id === 'aiAgent') {
    return (
      <div aria-hidden="true" className="mt-3 space-y-1.5 opacity-85 lg:mt-5 lg:space-y-2">
        <div className="w-3/4 rounded-xl rounded-bl-sm border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 lg:px-3 lg:py-2">
          <span className="block h-1.5 w-full rounded-full bg-white/[0.2]" />
        </div>
        <div className="ml-auto w-4/5 rounded-xl rounded-br-sm border border-[#2DD4BF]/30 bg-[#2DD4BF]/[0.09] px-2.5 py-1.5 lg:px-3 lg:py-2">
          <span className="block h-1.5 w-11/12 rounded-full bg-[#2DD4BF]/65" />
          <span className="mt-1 block h-1.5 w-2/3 rounded-full bg-[#22D3EE]/45 lg:mt-1.5" />
        </div>
      </div>
    );
  }
  if (id === 'ecommerce') {
    return (
      <div aria-hidden="true" className="mt-3 grid grid-cols-3 gap-1.5 opacity-85 lg:mt-5 lg:gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-lg border border-white/[0.07] bg-[#0B0F14]/70 p-1.5 lg:p-2"
          >
            <div className="h-3.5 rounded bg-gradient-to-br from-[#2DD4BF]/20 to-transparent lg:h-5" />
            <div className="mt-1.5 h-1.5 w-3/4 rounded-full bg-white/[0.2] lg:mt-2" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div aria-hidden="true" className="mt-3 space-y-1.5 opacity-85 lg:mt-5 lg:space-y-2">
      <div className="flex items-center gap-2 rounded-lg border border-[#2DD4BF]/30 bg-[#2DD4BF]/[0.08] px-2.5 py-1.5 lg:gap-2.5 lg:px-3 lg:py-2">
        <Check className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" strokeWidth={2.5} />
        <span className="h-1.5 flex-1 rounded-full bg-[#2DD4BF]/55" />
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0B0F14]/70 px-2.5 py-1.5 lg:gap-2.5 lg:px-3 lg:py-2">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#E9A426]/80" />
        <span className="h-1.5 w-2/3 rounded-full bg-white/[0.18]" />
      </div>
    </div>
  );
}

interface MiniVisualCardProps {
  service: ServiceItemCopy;
  reducedMotion: boolean;
}

function ServiceMiniVisual({ service, reducedMotion }: MiniVisualCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const Icon = SERVICE_ICONS[service.id];

  const handleMove = (event: MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !cardRef.current) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({
      rx: Math.max(-5, Math.min(5, -ny * 5)),
      ry: Math.max(-5, Math.min(5, nx * 5)),
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: reducedMotion
          ? undefined
          : `perspective(800px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="relative overflow-hidden rounded-[18px] border border-white/[0.09] bg-gradient-to-br from-[#131C24] via-[#0F161D] to-[#0B0F14] p-3.5 shadow-[0_18px_44px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] lg:rounded-[20px] lg:p-5"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.22)_0%,transparent_70%)] blur-xl lg:h-32 lg:w-32"
      />
      <div className="relative flex items-center justify-between gap-3">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#2DD4BF]/25 bg-[#2DD4BF]/12 text-[#2DD4BF] shadow-[0_0_24px_rgba(45,212,191,0.18)] lg:h-12 lg:w-12 lg:rounded-[14px]">
          <Icon className="h-5 w-5 lg:h-6 lg:w-6" aria-hidden="true" />
        </div>
        <span className="h-1.5 w-1.5 rounded-full bg-[#E9A426]/80" aria-hidden="true" />
      </div>
      <ServiceMiniSchematic id={service.id} />
    </div>
  );
}

export function Services() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { openDemoModal } = useDemoBooking();
  const { scrollTo } = useSmoothScroll();
  const prefersReducedMotion = Boolean(useReducedMotion());

  // First service expanded by default; only one panel expanded at a time
  const [expandedId, setExpandedId] = useState<ServiceItemCopy['id'] | null>(
    () => t.services.items[0]?.id ?? 'webApp'
  );

  const packages = settings.servicePackages ?? [];
  const packagesGridClass =
    packages.length === 1
      ? 'mx-auto max-w-[420px] grid-cols-1'
      : packages.length === 2
        ? 'mx-auto max-w-[820px] grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  const handleDesktopHover = (id: ServiceItemCopy['id']) => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      setExpandedId(id);
    }
  };

  const handleRowToggle = (id: ServiceItemCopy['id']) => {
    setExpandedId((current) => {
      if (typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches) {
        return id;
      }
      return current === id ? null : id;
    });
  };

  return (
    <section
      id="services"
      className="scene-mesh-teal relative flex flex-col justify-center scroll-mt-20 overflow-x-clip bg-[#0B0F14] pt-16 pb-24 md:py-24 lg:min-h-[100svh]"
    >

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-5">
        {/* Chapter Header */}
        <div className="max-w-[760px]">
          <p className="inline-flex items-center gap-2.5 text-[12.5px] font-medium tracking-[0.06em] text-[#2DD4BF]">
            <span className="font-mono tabular-nums text-[#2DD4BF]">02</span>
            <span aria-hidden="true" className="text-white/[0.25]">—</span>
            <span>{lang === 'bn' ? 'সার্ভিস' : 'Services'}</span>
          </p>

          <h2 className="font-display mt-3.5 text-[clamp(2rem,5vw,3.5rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]">
            {t.services.title}
          </h2>

          <p className="mt-4 max-w-[580px] text-[15.5px] leading-[1.65] text-[#9AA7B0] sm:text-[17px]">
            {t.services.subtitle}
          </p>
        </div>

        {/* Stacked Full-Width Interactive Service Panels (NO card grid) */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: prefersReducedMotion ? 0 : 0.07,
              },
            },
          }}
          className="mt-10 border-t border-white/[0.08] sm:mt-14"
        >
          {t.services.items.map((service, idx) => {
            const indexLabel = String(idx + 1).padStart(2, '0');
            const isExpanded = expandedId === service.id;
            const example = SERVICE_EXAMPLE_LINKS[service.id];
            const panelId = `service-panel-${service.id}`;
            const headerId = `service-trigger-${service.id}`;

            return (
              <motion.article
                key={service.id}
                variants={{
                  hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.55, ease: EASE_CURVE },
                  },
                }}
                onMouseEnter={() => handleDesktopHover(service.id)}
                className={`group relative border-b transition-colors duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isExpanded
                    ? 'border-[#2DD4BF]/35 bg-gradient-to-r from-[#2DD4BF]/[0.09] via-[#22D3EE]/[0.03] to-transparent'
                    : 'border-white/[0.08] bg-transparent hover:bg-white/[0.015]'
                }`}
              >
                {/* Interactive Row Header (tap target >= 64px on mobile) */}
                <button
                  id={headerId}
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  onClick={() => handleRowToggle(service.id)}
                  className="flex min-h-[72px] w-full cursor-pointer items-center gap-4 px-2 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2DD4BF] sm:gap-6 sm:px-4 sm:py-6 lg:gap-8"
                >
                  {/* Big Index Numeral (outlined -> filled gradient on expand) */}
                  <span
                    aria-hidden="true"
                    className={`font-display w-[46px] shrink-0 text-[30px] font-extrabold leading-none tabular-nums transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[68px] sm:text-[42px] lg:w-[84px] lg:text-[52px] ${
                      isExpanded ? 'service-index-filled scale-[1.04]' : 'service-index-outlined group-hover:scale-[1.03]'
                    }`}
                  >
                    {indexLabel}
                  </span>

                  {/* Service Name + Collapsed One-Line Outcome */}
                  <div className="min-w-0 flex-1">
                    <h3
                      className={`font-display text-[clamp(1.2rem,2.6vw,2.05rem)] font-bold leading-snug tracking-[-0.015em] transition-colors duration-300 ${
                        isExpanded ? 'text-[#F4F1EA]' : 'text-[#F4F1EA]/85 group-hover:text-[#F4F1EA]'
                      }`}
                    >
                      {service.title}
                    </h3>
                    {!isExpanded && (
                      <p className="mt-1 hidden truncate text-[14.5px] text-[#9AA7B0] md:block">
                        {service.description}
                      </p>
                    )}
                  </div>

                  {/* Right Arrow Affordance */}
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-11 sm:w-11 ${
                      isExpanded
                        ? 'rotate-45 scale-105 border-[#2DD4BF]/55 bg-[#2DD4BF]/12 text-[#2DD4BF]'
                        : 'border-white/[0.12] bg-transparent text-[#9AA7B0] group-hover:rotate-12 group-hover:scale-105 group-hover:border-[#2DD4BF]/45 group-hover:text-[#F4F1EA]'
                    }`}
                  >
                    <ArrowUpRight className="h-[18px] w-[18px]" />
                  </span>
                </button>

                {/* Expanded Panel Content */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={headerId}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1, height: 'auto' }
                          : { opacity: 0, height: 0 }
                      }
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0, height: 0 }
                          : { opacity: 0, height: 0 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.4, ease: EASE_CURVE }
                      }
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-1 gap-6 px-2 pb-7 sm:px-4 sm:pb-8 lg:grid-cols-[minmax(0,1fr)_270px] lg:items-center lg:gap-10 lg:pl-[116px]">
                        {/* Left: Full Description, 3 Outcome Bullets, Example / Live Links */}
                        <div className="min-w-0">
                          <p className="max-w-[580px] text-[15px] leading-[1.68] text-[#9AA7B0] sm:text-[16px]">
                            {service.description}
                          </p>

                          <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4">
                            {service.bullets.slice(0, 3).map((bullet, bulletIdx) => (
                              <motion.li
                                key={bullet}
                                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.34,
                                  delay: prefersReducedMotion ? 0 : 0.08 + bulletIdx * 0.06,
                                  ease: EASE_CURVE,
                                }}
                                className="flex items-start gap-2.5 text-[14px] leading-snug text-[#F4F1EA]/90"
                              >
                                <Check
                                  className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]"
                                  strokeWidth={2.5}
                                  aria-hidden="true"
                                />
                                <span>{bullet}</span>
                              </motion.li>
                            ))}
                          </ul>

                          <div className="mt-6 flex flex-wrap items-center gap-4">
                            <Link
                              to={`/project/${example.projectSlug}`}
                              className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-5 py-2 text-[13.5px] font-semibold text-[#2DD4BF] transition-colors duration-200 hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                            >
                              <span>
                                {lang === 'bn'
                                  ? `দেখুন: ${example.projectName}`
                                  : `Example: ${example.projectName}`}
                              </span>
                              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                            </Link>

                            {example.secondaryAnchor && (
                              <button
                                type="button"
                                onClick={() => scrollTo(example.secondaryAnchor!)}
                                className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 whitespace-nowrap px-2 text-[13.5px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:text-[#F4F1EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                              >
                                <span>
                                  {example.secondaryAnchor === '#live-demo'
                                    ? lang === 'bn'
                                      ? 'লাইভ ডেমো দেখুন'
                                      : 'Try Live Demo'
                                    : lang === 'bn'
                                      ? 'স্টোর দেখুন'
                                      : 'View Store'}
                                </span>
                                <span aria-hidden="true">→</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Right: Crafted Mini Visual Panel with subtle desktop 3D tilt (max 5deg) */}
                        <div className="w-full max-w-[320px] lg:max-w-none">
                          <ServiceMiniVisual
                            service={service}
                            reducedMotion={prefersReducedMotion}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </motion.div>

        {/* Owner-Managed Service Packages (strictly preserved; hidden when empty) */}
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

        {/* Instant Quote Builder + Free Demo Booking CTAs (preserved) */}
        <div className="mt-10 flex flex-col items-start gap-3 pr-14 sm:flex-row sm:items-center sm:justify-center sm:pr-0">
          <button
            type="button"
            onClick={() => scrollTo('#quote-builder')}
            className="bg-gradient-accent inline-flex min-h-[48px] w-full max-w-[300px] cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-[14px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(45,212,191,0.38)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto sm:max-w-none sm:gap-2.5 sm:px-7 sm:text-[15px]"
          >
            <Calculator className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn' ? 'আপনার প্রজেক্টের দাম জানুন' : 'Get an Instant Project Quote'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openDemoModal()}
            className="inline-flex min-h-[48px] w-full max-w-[300px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-[#12181F]/90 px-5 py-3 text-[14px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto sm:max-w-none sm:gap-2.5 sm:px-7 sm:text-[15px]"
          >
            <CalendarCheck className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            <span>{t.demoBooking.ctaButton}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
