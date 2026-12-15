import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Menu, X } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { usePosts } from '../context/PostsContext';
import { useSettings } from '../context/SettingsContext';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { useWishlist } from '../context/WishlistContext';
import { NAV_ITEMS } from '../i18n/translations';
import { BrandWordmark } from './BrandWordmark';
import { sanitizeExternalUrl, WhatsAppIcon } from './SocialIcons';

type NavActiveId = 'home' | 'services' | 'portfolio' | 'store' | 'blog' | 'about' | 'contact';

const HOME_SECTION_IDS: readonly ('home' | 'services' | 'portfolio' | 'about' | 'contact')[] = [
  'home',
  'services',
  'portfolio',
  'about',
  'contact',
];

export function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const { settings } = useSettings();
  const { scrollTo, activeTargetSection } = useSmoothScroll();
  const { publishedPosts } = usePosts();
  const { hasUsedWishlist, wishlistCount } = useWishlist();
  const location = useLocation();

  const [isScrolled, setIsScrolled] = useState(false);
  const [activeHomeSection, setActiveHomeSection] = useState<
    'home' | 'services' | 'portfolio' | 'about' | 'contact'
  >('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const showBlogLink = Boolean(settings.showBlogInNav) && publishedPosts.length > 0;

  const whatsappUrl = sanitizeExternalUrl(settings.socials.whatsapp);
  const brandName = settings.siteName?.trim() || 'XADIK';

  useEffect(() => {
    const updateScrollState = () => {
      const y = window.scrollY;
      setIsScrolled(y > 40);

      if (location.pathname !== '/') return;

      const maxScroll = Math.max(
        0,
        Math.max(
          document.documentElement.scrollHeight,
          document.body ? document.body.scrollHeight : 0
        ) - window.innerHeight
      );
      const atBottom = maxScroll > 0 && y >= maxScroll - 48;
      if (atBottom) {
        setActiveHomeSection('contact');
        return;
      }

      const headerHeight =
        Math.round(document.querySelector('header')?.getBoundingClientRect().height ?? 72) || 72;
      const activationLine = headerHeight + 24;
      let current: 'home' | 'services' | 'portfolio' | 'about' | 'contact' = 'home';

      for (const sectionId of HOME_SECTION_IDS) {
        const el = document.getElementById(sectionId);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= activationLine) {
          current = sectionId;
        } else if (sectionId === 'contact') {
          const heading = el.querySelector('h2');
          if (heading) {
            const headingTop = heading.getBoundingClientRect().top;
            if (headingTop <= headerHeight + 160) {
              current = 'contact';
            }
          }
        }
      }
      setActiveHomeSection(current);
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [location.pathname, location.hash, activeTargetSection]);

  const activeNavId: NavActiveId | null = (() => {
    const path = location.pathname;
    if (path === '/') {
      if (
        activeTargetSection &&
        (HOME_SECTION_IDS as readonly string[]).includes(activeTargetSection)
      ) {
        return activeTargetSection as NavActiveId;
      }
      return activeHomeSection;
    }
    if (
      path === '/store' ||
      path.startsWith('/product/') ||
      path.startsWith('/checkout') ||
      path === '/my-purchases' ||
      path.startsWith('/order-success/')
    ) {
      return 'store';
    }
    if (path.startsWith('/project/')) return 'portfolio';
    if (path === '/blog' || path.startsWith('/blog/')) return 'blog';
    return null;
  })();

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault();
    if (mobileMenuOpen) {
      document.body.style.overflow = '';
      setMobileMenuOpen(false);
    }
    scrollTo(href);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${
          isScrolled
            ? 'border-b border-white/[0.06] bg-[rgba(11,15,20,0.82)] backdrop-blur-[14px]'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-[64px] w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-5 min-[900px]:h-[72px] min-[900px]:gap-6">
          {/* Left: Wordmark */}
          <a
            href="#home"
            onClick={(e) => handleNavClick(e, '#home')}
            className="brand-wordmark-link inline-flex shrink-0 items-center whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
            aria-label={brandName}
          >
            <BrandWordmark variant="navbar" />
          </a>

          {/* Centre/Right: Desktop Navigation Links */}
          <nav
            aria-label="Primary"
            className="hidden min-[900px]:flex min-[900px]:items-center min-[900px]:gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNavId === item.id;
              const linkClass = `group relative shrink-0 whitespace-nowrap py-1 text-[15px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] ${
                isActive ? 'text-[#2DD4BF]' : 'text-[#9AA7B0] hover:text-[#2DD4BF]'
              }`;
              const underline = isActive ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[2px] origin-left scale-x-100 rounded-full bg-[#2DD4BF] transition-transform duration-200 ease-out"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1px] origin-left scale-x-0 rounded-full bg-[#2DD4BF]/55 transition-transform duration-200 ease-out group-hover:scale-x-100"
                />
              );

              if (item.href.startsWith('/')) {
                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={linkClass}
                  >
                    {t.nav[item.id]}
                    {underline}
                  </Link>
                );
              }

              return (
                <a
                  key={item.id}
                  href={item.href === '#home' ? '/' : `/${item.href}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className={linkClass}
                >
                  {t.nav[item.id]}
                  {underline}
                </a>
              );
            })}
            {showBlogLink && (
              <Link
                to="/blog"
                aria-current={activeNavId === 'blog' ? 'page' : undefined}
                className={`group relative shrink-0 whitespace-nowrap py-1 text-[15px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] ${
                  activeNavId === 'blog'
                    ? 'text-[#2DD4BF]'
                    : 'text-[#9AA7B0] hover:text-[#2DD4BF]'
                }`}
              >
                {t.nav.blog}
                {activeNavId === 'blog' ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[2px] origin-left scale-x-100 rounded-full bg-[#2DD4BF] transition-transform duration-200 ease-out"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1px] origin-left scale-x-0 rounded-full bg-[#2DD4BF]/55 transition-transform duration-200 ease-out group-hover:scale-x-100"
                  />
                )}
              </Link>
            )}
          </nav>

          {/* Right: Desktop Controls (Wishlist + BN/EN Toggle + WhatsApp CTA) */}
          <div className="hidden min-[900px]:flex min-[900px]:shrink-0 min-[900px]:items-center min-[900px]:gap-3">
            {hasUsedWishlist && (
              <Link
                to="/wishlist"
                aria-label={t.nav.wishlist}
                className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] transition-colors duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <Heart
                  className={`h-[18px] w-[18px] ${wishlistCount > 0 ? 'fill-[#E9A426] text-[#E9A426]' : ''}`}
                  aria-hidden="true"
                />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex min-w-[18px] items-center justify-center rounded-full bg-[#E9A426] px-1 text-[10px] leading-tight font-bold text-[#0B0F14] tabular-nums">
                    {wishlistCount > 99 ? '99+' : wishlistCount}
                  </span>
                )}
              </Link>
            )}
            <div
              role="group"
              aria-label={t.nav.languageSwitcherLabel}
              className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#12181F] p-1"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                aria-pressed={lang === 'bn'}
                className={`cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                  lang === 'bn'
                    ? 'bg-[#2DD4BF] text-[#0B0F14]'
                    : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                  lang === 'en'
                    ? 'bg-[#2DD4BF] text-[#0B0F14]'
                    : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                EN
              </button>
            </div>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-accent inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[14px] px-4 py-2.5 text-[14px] font-semibold text-[#0B0F14] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_24px_rgba(45,212,191,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                <span>{t.nav.whatsapp}</span>
              </a>
            )}
          </div>

          {/* Mobile (< 900px): Wishlist (when used) + Quick Language Toggle + Hamburger Button */}
          <div className="flex shrink-0 items-center gap-2 min-[900px]:hidden">
            {hasUsedWishlist && (
              <Link
                to="/wishlist"
                aria-label={t.nav.wishlist}
                className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F]/85 text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <Heart
                  className={`h-[18px] w-[18px] ${wishlistCount > 0 ? 'fill-[#E9A426] text-[#E9A426]' : ''}`}
                  aria-hidden="true"
                />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex min-w-[18px] items-center justify-center rounded-full bg-[#E9A426] px-1 text-[10px] leading-tight font-bold text-[#0B0F14] tabular-nums">
                    {wishlistCount > 99 ? '99+' : wishlistCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              aria-label={t.nav.languageSwitcherLabel}
              className="inline-flex h-11 min-w-[48px] cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F]/85 px-3 text-[13px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.nav.openMenu}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F]/85 text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-in Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-[60] min-[900px]:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-black/65 backdrop-blur-xs"
              aria-hidden="true"
            />

            {/* Drawer Panel */}
            <motion.aside
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="absolute inset-y-0 right-0 flex w-[min(320px,86vw)] flex-col justify-between overflow-y-auto border-l border-white/[0.06] bg-[#12181F] p-5 shadow-2xl sm:p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <a
                    href="#home"
                    onClick={(e) => handleNavClick(e, '#home')}
                    className="brand-wordmark-link inline-flex shrink-0 items-center whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                    aria-label={brandName}
                  >
                    <BrandWordmark variant="navbar" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={t.nav.closeMenu}
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#0B0F14]/60 text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <nav aria-label="Mobile links" className="mt-8 flex flex-col gap-1.5">
                  {NAV_ITEMS.map((item) => {
                    const isActive = activeNavId === item.id;
                    const mobileClass = `flex min-h-[46px] items-center rounded-[12px] px-3 text-[17px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] ${
                      isActive
                        ? 'bg-[#2DD4BF]/12 text-[#2DD4BF]'
                        : 'text-[#9AA7B0] hover:bg-white/[0.04] hover:text-[#2DD4BF]'
                    }`;

                    if (item.href.startsWith('/')) {
                      return (
                        <Link
                          key={item.id}
                          to={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          aria-current={isActive ? 'page' : undefined}
                          className={mobileClass}
                        >
                          {t.nav[item.id]}
                        </Link>
                      );
                    }

                    return (
                      <a
                        key={item.id}
                        href={`/${item.href}`}
                        onClick={(e) => handleNavClick(e, item.href)}
                        className={mobileClass}
                      >
                        {t.nav[item.id]}
                      </a>
                    );
                  })}
                  {showBlogLink && (
                    <Link
                      to="/blog"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={activeNavId === 'blog' ? 'page' : undefined}
                      className={`flex min-h-[46px] items-center rounded-[12px] px-3 text-[17px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF] ${
                        activeNavId === 'blog'
                          ? 'bg-[#2DD4BF]/12 text-[#2DD4BF]'
                          : 'text-[#9AA7B0] hover:bg-white/[0.04] hover:text-[#2DD4BF]'
                      }`}
                    >
                      {t.nav.blog}
                    </Link>
                  )}
                  {hasUsedWishlist && (
                    <Link
                      to="/wishlist"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[46px] items-center justify-between rounded-[12px] px-3 text-[17px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:bg-white/[0.04] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
                    >
                      <span>{t.nav.wishlist}</span>
                      {wishlistCount > 0 && (
                        <span className="rounded-full bg-[#E9A426]/18 px-2.5 py-0.5 text-[12px] font-bold text-[#E9A426] tabular-nums">
                          {wishlistCount}
                        </span>
                      )}
                    </Link>
                  )}
                </nav>
              </div>

              <div className="flex flex-col gap-4 border-t border-white/[0.06] pt-6">
                <div
                  role="group"
                  aria-label={t.nav.languageSwitcherLabel}
                  className="grid grid-cols-2 rounded-full border border-white/[0.08] bg-[#0B0F14] p-1"
                >
                  <button
                    type="button"
                    onClick={() => setLang('bn')}
                    aria-pressed={lang === 'bn'}
                    className={`cursor-pointer rounded-full py-2 text-[14px] font-semibold transition-colors duration-200 ${
                      lang === 'bn'
                        ? 'bg-[#2DD4BF] text-[#0B0F14]'
                        : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                    }`}
                  >
                    বাংলা
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    aria-pressed={lang === 'en'}
                    className={`cursor-pointer rounded-full py-2 text-[14px] font-semibold transition-colors duration-200 ${
                      lang === 'en'
                        ? 'bg-[#2DD4BF] text-[#0B0F14]'
                        : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
                    }`}
                  >
                    EN
                  </button>
                </div>

                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="bg-gradient-accent inline-flex w-full items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[15px] font-semibold text-[#0B0F14] transition-opacity duration-200 hover:opacity-95"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    <span>{t.nav.whatsapp}</span>
                  </a>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
