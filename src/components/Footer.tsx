import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUp,
  ArrowUpRight,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { usePosts } from '../context/PostsContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { useSystemStatus } from '../context/StatusContext';
import { NAV_ITEMS } from '../i18n/translations';
import {
  subscribeMobileFloatContext,
  subscribeScroll,
  subscribeScrollActive,
} from '../utils/scrollHub';
import { sanitizeExternalUrl, SocialRow, WhatsAppIcon } from './SocialIcons';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const FEATURED_SOLUTIONS = [
  { slug: 'payverify-bd', label: 'PayVerify BD' },
  { slug: 'xadik-ai', label: 'XADIK AI' },
  { slug: 'kenax-bd', label: 'KenaX BD' },
  { slug: 'shromik-sathi', label: 'Shromik Sathi' },
  { slug: 'garmex-bd', label: 'GarmeX BD' },
  { slug: 'rannaghar', label: 'Rannaghar' },
];

/** Pure code-text wordmark (gradient X + brushed metallic ADIK, zero image/SVG) */
function CodeWordmark({ size = 'md' }: { size?: 'lg' | 'md' | 'sm' }) {
  const xClass =
    size === 'lg'
      ? 'text-[clamp(2.4rem,6vw,4.2rem)]'
      : size === 'sm'
        ? 'text-[14px]'
        : 'text-[28px]';
  const restClass =
    size === 'lg'
      ? 'text-[clamp(2.05rem,5.2vw,3.6rem)]'
      : size === 'sm'
        ? 'text-[12.5px]'
        : 'text-[24px]';

  return (
    <span className="font-display inline-flex items-baseline whitespace-nowrap font-extrabold leading-none tracking-[0.04em] select-none">
      <span className={`brand-x-glossy ${xClass}`}>X</span>
      <span className={`brand-ivory-metallic ${restClass}`}>ADIK</span>
    </span>
  );
}

export function Footer() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { payverify } = usePayVerifySettings();
  const { scrollTo } = useSmoothScroll();
  const { publishedPosts } = usePosts();
  const { aggregateStatus } = useSystemStatus();
  const prefersReducedMotion = useReducedMotion();

  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const hasBottomMobileBar =
    pathname.startsWith('/product/') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/compare/');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const [quoteInView, setQuoteInView] = useState(false);
  const [portfolioInView, setPortfolioInView] = useState(false);
  const [footerInView, setFooterInView] = useState(false);

  const phone = settings.contactPhone.trim();
  const phoneHref = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '';
  const email = settings.contactEmail.trim();
  const whatsappUrl = sanitizeExternalUrl(settings.socials.whatsapp);
  const brandName = settings.siteName?.trim() || 'XADIK';

  // Reveal back-to-top ring via shared scrollHub (quantized to 2% steps to minimize React re-renders)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let footerEl: HTMLElement | null = document.querySelector('footer');

    return subscribeScroll((snap) => {
      const pct = Math.min(100, Math.round(snap.progress * 50) * 2);
      setScrollPct((prev) => (prev === pct ? prev : pct));

      if (!footerEl) footerEl = document.querySelector('footer');
      const footerTop = footerEl ? footerEl.getBoundingClientRect().top : Infinity;
      const footerNear = footerTop < snap.vh + 120;
      const inView = footerTop < snap.vh - 24;
      setFooterInView((prev) => (prev === inView ? prev : inView));
      const shouldShow = footerNear || snap.y > 560;
      setShowBackToTop((prev) => (prev === shouldShow ? prev : shouldShow));
    });
  }, []);

  useEffect(() => {
    return subscribeScrollActive(setIsScrolling, 600);
  }, []);

  useEffect(() => {
    if (!isHome) {
      setQuoteInView(false);
      setPortfolioInView(false);
      return;
    }
    return subscribeMobileFloatContext((ctx) => {
      setQuoteInView(ctx.quoteInView);
      setPortfolioInView(ctx.portfolioInView);
    });
  }, [isHome]);

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault();
    scrollTo(href);
  };

  const handleBackToTop = () => {
    if (document.getElementById('home')) {
      scrollTo('#home');
    } else {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.06,
      },
    },
  };

  const itemVariants = {
    hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.55, ease: EASE_CURVE },
    },
  };

  return (
    <>
      <footer className="relative overflow-x-clip border-t border-white/[0.08] bg-[#090D12] pt-16 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-24">
        {/* Subtle teal highlight hairline across top of footer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2DD4BF]/45 to-transparent"
        />

        {/* Soft top ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-[220px] w-[min(760px,100vw)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.06)_0%,transparent_72%)]"
        />

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
          className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5"
        >
          {/* Large Code-Text XADIK Brand Signature Header */}
          <motion.div
            variants={itemVariants}
            className="flex flex-col items-start justify-between gap-4 border-b border-white/[0.07] pb-10 sm:flex-row sm:items-end"
          >
            <a
              href="#home"
              onClick={(e) => handleNavClick(e, '#home')}
              className="brand-wordmark-link inline-flex items-center whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
              aria-label={brandName}
            >
              <CodeWordmark size="lg" />
            </a>
            <p className="max-w-[380px] text-[14.5px] leading-[1.68] text-[#9AA7B0] sm:text-right">
              {settings.footerAbout[lang]}
            </p>
          </motion.div>

          {/* 4-Column Executive Footer Layout */}
          <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
            {/* Column 1: Location + Social Links */}
            <motion.div variants={itemVariants} className="space-y-4 sm:col-span-2 lg:col-span-4">
              <div className="flex items-center gap-2 text-[13.5px] text-[#9AA7B0]">
                <MapPin className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                <span>{t.footer.locationNote}</span>
              </div>

              <SocialRow socials={settings.socials} className="pt-1" />
            </motion.div>

            {/* Column 2: Quick Navigation */}
            <motion.div variants={itemVariants} className="lg:col-span-2">
              <h2 className="font-display text-[15px] font-bold tracking-[-0.01em] text-[#F4F1EA]">
                {t.footer.quickLinks}
              </h2>
              <ul className="mt-3 flex flex-col gap-0.5 lg:mt-4 lg:gap-2.5">
                {NAV_ITEMS.map((item) => (
                  <li key={item.id}>
                    {item.href.startsWith('/') ? (
                      <Link
                        to={item.href}
                        className="footer-link-slide inline-flex min-h-[44px] items-center text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                      >
                        {t.nav[item.id]}
                      </Link>
                    ) : (
                      <a
                        href={`/${item.href}`}
                        onClick={(e) => handleNavClick(e, item.href)}
                        className="footer-link-slide inline-flex min-h-[44px] items-center text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                      >
                        {t.nav[item.id]}
                      </a>
                    )}
                  </li>
                ))}
                {publishedPosts.length > 0 && (
                  <li>
                    <Link
                      to="/blog"
                      className="footer-link-slide inline-flex min-h-[44px] items-center text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                    >
                      {t.footer.blogLink}
                    </Link>
                  </li>
                )}
                <li>
                  <Link
                    to="/changelog"
                    className="footer-link-slide inline-flex min-h-[44px] items-center text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                  >
                    {lang === 'bn' ? 'নতুন যা এলো' : 'Changelog'}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/status"
                    className="inline-flex min-h-[44px] items-center gap-2 text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                  >
                    {aggregateStatus === 'all-up' && (
                      <span
                        aria-label={lang === 'bn' ? 'সব সিস্টেম চালু' : 'All systems operational'}
                        className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.75)]"
                      />
                    )}
                    {aggregateStatus === 'degraded' && (
                      <span
                        aria-label={lang === 'bn' ? 'কিছু সার্ভিস ধীর' : 'Partial slowdown'}
                        className="h-2 w-2 shrink-0 rounded-full bg-amber-400"
                      />
                    )}
                    {aggregateStatus === 'down' && (
                      <span
                        aria-label={lang === 'bn' ? 'সার্ভিস বিঘ্ন' : 'Service disruption'}
                        className="h-2 w-2 shrink-0 rounded-full bg-rose-400"
                      />
                    )}
                    <span>{lang === 'bn' ? 'সিস্টেম স্ট্যাটাস' : 'System Status'}</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/affiliate"
                    className="inline-flex min-h-[44px] items-center text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                  >
                    {lang === 'bn' ? 'অ্যাফিলিয়েট' : 'Affiliate'}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/my-purchases"
                    className="inline-flex min-h-[44px] items-center text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                  >
                    {t.footer.myPurchasesLink}
                  </Link>
                </li>
              </ul>
            </motion.div>

            {/* Column 3: Flagship Products & Solutions */}
            <motion.div variants={itemVariants} className="lg:col-span-3">
              <h2 className="font-display text-[15px] font-bold tracking-[-0.01em] text-[#F4F1EA]">
                {t.footer.solutionsTitle}
              </h2>
              <ul className="mt-3 flex flex-col gap-0.5 lg:mt-4 lg:gap-2.5">
                {FEATURED_SOLUTIONS.map((solution) => (
                  <li key={solution.slug}>
                    <Link
                      to={`/project/${solution.slug}`}
                      className="group inline-flex min-h-[44px] items-center gap-1.5 text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                    >
                      <span>{solution.label}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
                <li className="mt-1.5 border-t border-white/[0.06] pt-2">
                  <Link
                    to="/compare/payverify"
                    className="inline-flex min-h-[44px] items-center text-[13.5px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                  >
                    {lang === 'bn'
                      ? 'তুলনা: ম্যানুয়াল বনাম PayVerify'
                      : 'Compare: Manual vs PayVerify'}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/compare/xadik-ai"
                    className="inline-flex min-h-[44px] items-center text-[13.5px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                  >
                    {lang === 'bn'
                      ? 'তুলনা: মডারেটর বনাম XADIK AI'
                      : 'Compare: Moderator vs XADIK AI'}
                  </Link>
                </li>
              </ul>
            </motion.div>

            {/* Column 4: Direct Contact */}
            <motion.div variants={itemVariants} className="lg:col-span-3">
              <h2 className="font-display text-[15px] font-bold tracking-[-0.01em] text-[#F4F1EA]">
                {t.footer.contact}
              </h2>
              <div className="mt-3 flex flex-col items-start gap-1 lg:mt-4 lg:gap-3">
                {phone && (
                  <a
                    href={phoneHref}
                    className="inline-flex min-h-[44px] items-center gap-2.5 text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span className="tabular-nums">{phone}</span>
                  </a>
                )}

                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="inline-flex min-h-[44px] items-center gap-2.5 text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] lg:min-h-0"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span className="break-all">{email}</span>
                  </a>
                )}

                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-accent btn-shine mt-1.5 inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-[14px] font-semibold text-[#0B0F14] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_24px_rgba(45,212,191,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <WhatsAppIcon className="h-[18px] w-[18px]" />
                    <span>{t.footer.whatsappCta}</span>
                  </a>
                )}
              </div>
            </motion.div>
          </div>

          {/* Copyright & Policy Row */}
          <motion.div
            variants={itemVariants}
            className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/[0.06] pt-6 text-[13px] text-[#9AA7B0] md:flex-row"
          >
            <p className="text-center md:text-left">
              {`© 2026 ${brandName}. ${t.footer.allRightsReserved}`}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 sm:gap-x-4 md:justify-end">
              <Link
                to="/privacy"
                className="inline-flex min-h-[44px] items-center transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] lg:min-h-0"
              >
                {t.footer.privacy}
              </Link>
              <span aria-hidden="true" className="hidden text-white/20 sm:inline">·</span>
              <Link
                to="/terms"
                className="inline-flex min-h-[44px] items-center transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] lg:min-h-0"
              >
                {t.footer.terms}
              </Link>
              <span aria-hidden="true" className="hidden text-white/20 sm:inline">·</span>
              <Link
                to="/refund-policy"
                className="inline-flex min-h-[44px] items-center transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] lg:min-h-0"
              >
                {t.footer.refundPolicy}
              </Link>
              <span aria-hidden="true" className="hidden text-white/20 sm:inline">·</span>
              <Link
                to="/sitemap"
                className="inline-flex min-h-[44px] items-center transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] lg:min-h-0"
              >
                {t.footer.sitemapLink}
              </Link>
              <span aria-hidden="true" className="hidden text-white/20 sm:inline">·</span>
              <span className="inline-flex min-h-[44px] items-center gap-1.5 text-[#9AA7B0]/90 lg:min-h-0">
                {payverify.enabled ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>{t.footer.payWithPayVerify}</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                    <span>{t.footer.directWhatsappSupport}</span>
                  </>
                )}
              </span>
            </div>
          </motion.div>
        </motion.div>
      </footer>

      {/* Back-to-top button with live circular SVG scroll-progress ring: right stack directly above WhatsApp on mobile & desktop */}
      <AnimatePresence>
        {showBackToTop && (
          <div
            className={`fixed right-2.5 z-40 transition-[bottom,opacity,transform] duration-200 sm:right-4 lg:right-6 ${
              isScrolling || (isHome && portfolioInView)
                ? 'opacity-[0.55] scale-[0.833] lg:opacity-100 lg:scale-100'
                : 'opacity-100 scale-100'
            } ${
              (hasBottomMobileBar && !footerInView) || (isHome && quoteInView)
                ? 'bottom-[calc(200px+env(safe-area-inset-bottom))] lg:bottom-[92px]'
                : isHome
                  ? 'bottom-[calc(126px+env(safe-area-inset-bottom))] lg:bottom-[136px]'
                  : 'bottom-[calc(126px+env(safe-area-inset-bottom))] lg:bottom-[92px]'
            }`}
          >
            <motion.button
              type="button"
              onClick={handleBackToTop}
              aria-label={`${lang === 'bn' ? 'উপরে ফিরে যান' : 'Back to top'} (${scrollPct}%)`}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 10 }}
              transition={{ duration: 0.24, ease: EASE_CURVE }}
              className="relative inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-[#0E141B]/95 text-[#F4F1EA] shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition-[border-color,color] duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] lg:h-11 lg:w-11"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 44 44"
                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              >
                <circle
                  cx="22"
                  cy="22"
                  r="19"
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="2"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="19"
                  fill="none"
                  stroke="url(#xadikScrollRing)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 19}`}
                  strokeDashoffset={`${(2 * Math.PI * 19) * (1 - scrollPct / 100)}`}
                />
                <defs>
                  <linearGradient id="xadikScrollRing" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#2DD4BF" />
                    <stop offset="100%" stopColor="#22D3EE" />
                  </linearGradient>
                </defs>
              </svg>
              <ArrowUp className="relative z-10 h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            </motion.button>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
