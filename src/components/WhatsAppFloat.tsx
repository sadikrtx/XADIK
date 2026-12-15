import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { trackPublicEvent } from '../services/brandSeoService';
import { buildWhatsAppLink } from '../utils/format';
import { WhatsAppIcon } from './SocialIcons';

const DEFAULT_WHATSAPP_URL = 'https://wa.me/8801887713212';
const TAPPED_SESSION_KEY = 'xadik_whatsapp_float_tapped_v1';

function readHasTapped(): boolean {
  try {
    return window.sessionStorage.getItem(TAPPED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function WhatsAppFloat() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();
  const [hasTapped, setHasTapped] = useState<boolean>(() => readHasTapped());
  const [isHovered, setIsHovered] = useState(false);
  const [footerInView, setFooterInView] = useState(false);

  const isAdmin = pathname.startsWith('/admin');
  const hasBottomMobileBar =
    pathname.startsWith('/product/') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/compare/');

  useEffect(() => {
    if (isAdmin || !hasBottomMobileBar) {
      setFooterInView(false);
      return;
    }

    const updateFooterOverlap = () => {
      const footer = document.querySelector('footer');
      if (!footer) {
        setFooterInView(false);
        return;
      }
      const rect = footer.getBoundingClientRect();
      setFooterInView(rect.top < window.innerHeight - 24);
    };

    updateFooterOverlap();
    window.addEventListener('scroll', updateFooterOverlap, { passive: true });
    window.addEventListener('resize', updateFooterOverlap, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateFooterOverlap);
      window.removeEventListener('resize', updateFooterOverlap);
    };
  }, [isAdmin, hasBottomMobileBar, pathname]);

  // Never render inside /admin
  if (isAdmin) {
    return null;
  }

  const rawBase = settings.socials.whatsapp?.trim() || DEFAULT_WHATSAPP_URL;
  const href =
    buildWhatsAppLink(rawBase, t.whatsappFloat.prefillMessage) ||
    `${DEFAULT_WHATSAPP_URL}?text=${encodeURIComponent(t.whatsappFloat.prefillMessage)}`;

  // Lift cleanly above sticky mobile buy bar on product/checkout pages, and settle into the footer's pb-24 safe zone once footer enters view
  const positionClass =
    hasBottomMobileBar && !footerInView
      ? 'bottom-[88px] right-4 lg:bottom-6 lg:right-6'
      : 'bottom-5 right-4 sm:bottom-6 sm:right-6';

  const handleTap = () => {
    void trackPublicEvent({
      eventType: 'whatsapp_click',
      pagePath: pathname || '/',
      targetId: 'whatsapp-float',
      targetLabel: 'WhatsApp Float',
    });
    if (!hasTapped) {
      setHasTapped(true);
      try {
        window.sessionStorage.setItem(TAPPED_SESSION_KEY, '1');
      } catch {
        // ignore storage restrictions
      }
    }
  };

  return (
    <div
      className={`fixed z-40 flex items-center gap-2.5 transition-[bottom] duration-200 ${positionClass}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Desktop hover tooltip */}
      <span
        aria-hidden={!isHovered}
        className={`pointer-events-none hidden select-none whitespace-nowrap rounded-full border border-white/[0.08] bg-[#12181F]/95 px-3.5 py-2 text-[13px] font-semibold text-[#F4F1EA] shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-200 md:inline-flex ${
          isHovered ? 'translate-x-0 opacity-100' : 'translate-x-2 opacity-0'
        }`}
      >
        {t.whatsappFloat.tooltip}
      </span>

      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleTap}
        aria-label={t.whatsappFloat.ariaLabel}
        className="group relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_28px_rgba(37,211,102,0.38)] transition-transform duration-200 hover:-translate-y-0.5 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2DD4BF]"
      >
        {/* Gentle pulse ring that stops after first tap and respects prefers-reduced-motion */}
        {!hasTapped && !prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            initial={{ scale: 1, opacity: 0.55 }}
            animate={{ scale: [1, 1.38, 1.48], opacity: [0.55, 0.16, 0] }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              repeatDelay: 0.8,
              ease: 'easeOut',
            }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#25D366]"
          />
        )}
        <WhatsAppIcon className="relative z-10 h-7 w-7 text-white" />
      </a>
    </div>
  );
}
