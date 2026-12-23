import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { usePayVerifySettings } from '../context/PayVerifySettingsContext';
import { usePosts } from '../context/PostsContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { useSystemStatus } from '../context/StatusContext';
import { NAV_ITEMS } from '../i18n/translations';
import { BrandWordmark } from './BrandWordmark';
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

export function Footer() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { payverify } = usePayVerifySettings();
  const { scrollTo } = useSmoothScroll();
  const { publishedPosts } = usePosts();
  const { aggregateStatus } = useSystemStatus();
  const prefersReducedMotion = useReducedMotion();

  const currentYear = new Date().getFullYear();
  const phone = settings.contactPhone.trim();
  const phoneHref = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '';
  const email = settings.contactEmail.trim();
  const whatsappUrl = sanitizeExternalUrl(settings.socials.whatsapp);
  const brandName = settings.siteName?.trim() || 'XADIK';

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault();
    scrollTo(href);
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
    <footer className="relative border-t border-white/[0.06] bg-[#0D1218] pt-16 pb-24">
      {/* Subtle architectural teal top highlight line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2DD4BF]/35 to-transparent"
      />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="mx-auto w-full max-w-[1200px] px-5"
      >
        {/* 4-Column Executive Footer Layout */}
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Column 1: Brand Identity + Location + Social Links */}
          <motion.div variants={itemVariants} className="space-y-4 sm:col-span-2 lg:col-span-4">
            <a
              href="#home"
              onClick={(e) => handleNavClick(e, '#home')}
              className="brand-wordmark-link inline-flex items-center whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
              aria-label={brandName}
            >
              <BrandWordmark variant="footer" />
            </a>

            <p className="max-w-[330px] text-[15px] leading-[1.7] text-[#9AA7B0]">
              {settings.footerAbout[lang]}
            </p>

            <div className="flex items-center gap-2 text-[13px] text-[#9AA7B0]/85">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
              <span>{t.footer.locationNote}</span>
            </div>

            <SocialRow socials={settings.socials} className="pt-1" />
          </motion.div>

          {/* Column 2: Quick Navigation */}
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <h2 className="font-display text-[15px] font-bold tracking-[-0.01em] text-[#F4F1EA]">
              {t.footer.quickLinks}
            </h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  {item.href.startsWith('/') ? (
                    <Link
                      to={item.href}
                      className="inline-block text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                    >
                      {t.nav[item.id]}
                    </Link>
                  ) : (
                    <a
                      href={`/${item.href}`}
                      onClick={(e) => handleNavClick(e, item.href)}
                      className="inline-block text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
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
                    className="inline-block text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                  >
                    {t.footer.blogLink}
                  </Link>
                </li>
              )}
              <li>
                <Link
                  to="/changelog"
                  className="inline-block text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                >
                  {lang === 'bn' ? 'নতুন যা এলো' : 'Changelog'}
                </Link>
              </li>
              <li>
                <Link
                  to="/status"
                  className="inline-flex items-center gap-2 text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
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
                  className="inline-block text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                >
                  {lang === 'bn' ? 'অ্যাফিলিয়েট' : 'Affiliate'}
                </Link>
              </li>
              <li>
                <Link
                  to="/my-purchases"
                  className="inline-block text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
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
            <ul className="mt-4 flex flex-col gap-2.5">
              {FEATURED_SOLUTIONS.map((solution) => (
                <li key={solution.slug}>
                  <Link
                    to={`/project/${solution.slug}`}
                    className="group inline-flex items-center gap-1.5 text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                  >
                    <span>{solution.label}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
              <li className="mt-1.5 border-t border-white/[0.06] pt-2.5">
                <Link
                  to="/compare/payverify"
                  className="inline-block text-[13.5px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                >
                  {lang === 'bn' ? 'তুলনা: ম্যানুয়াল বনাম PayVerify' : 'Compare: Manual vs PayVerify'}
                </Link>
              </li>
              <li>
                <Link
                  to="/compare/xadik-ai"
                  className="inline-block text-[13.5px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                >
                  {lang === 'bn' ? 'তুলনা: মডারেটর বনাম XADIK AI' : 'Compare: Moderator vs XADIK AI'}
                </Link>
              </li>
            </ul>
          </motion.div>

          {/* Column 4: Direct Contact + Dedicated Policy Links */}
          <motion.div variants={itemVariants} className="lg:col-span-3">
            <h2 className="font-display text-[15px] font-bold tracking-[-0.01em] text-[#F4F1EA]">
              {t.footer.contact}
            </h2>
            <div className="mt-4 flex flex-col items-start gap-3">
              {phone && (
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2.5 text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  <span className="tabular-nums">{phone}</span>
                </a>
              )}

              {email && (
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-2.5 text-[14px] text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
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
                  className="bg-gradient-accent mt-1.5 inline-flex items-center gap-2 whitespace-nowrap rounded-[14px] px-4 py-2.5 text-[14px] font-semibold text-[#0B0F14] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_24px_rgba(45,212,191,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <WhatsAppIcon className="h-[18px] w-[18px]" />
                  <span>{t.footer.whatsappCta}</span>
                </a>
              )}
            </div>
          </motion.div>
        </div>

        {/* Clean Bottom Bar */}
        <motion.div
          variants={itemVariants}
          className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/[0.06] pt-6 text-[13px] text-[#9AA7B0] md:flex-row"
        >
          <p className="text-center md:text-left">
            {`© ${currentYear} ${brandName}. ${t.footer.allRightsReserved}`}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:justify-end">
            <Link
              to="/privacy"
              className="transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              {t.footer.privacy}
            </Link>
            <span aria-hidden="true" className="text-white/20">·</span>
            <Link
              to="/terms"
              className="transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              {t.footer.terms}
            </Link>
            <span aria-hidden="true" className="text-white/20">·</span>
            <Link
              to="/refund-policy"
              className="transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              {t.footer.refundPolicy}
            </Link>
            <span aria-hidden="true" className="text-white/20">·</span>
            <Link
              to="/sitemap"
              className="transition-colors duration-200 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              {t.footer.sitemapLink}
            </Link>
            <span aria-hidden="true" className="hidden text-white/20 sm:inline">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#9AA7B0]/90">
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
  );
}
