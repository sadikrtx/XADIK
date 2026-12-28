import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function PwaInstallPrompt() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const { canPromptNative, canShowIOSGuide, shouldShow, install, dismiss } = usePWAInstall();
  const [iosModalOpen, setIosModalOpen] = useState(false);

  // Never show in /admin or during checkout payment flow
  const hiddenRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/order-success');

  if (hiddenRoute || (!shouldShow && !iosModalOpen)) {
    return null;
  }

  // Lift cleanly above bottom safe-area, XADIK AI pill (left), WhatsApp float (right), and product sticky buy bar
  const isProductPage = pathname.startsWith('/product/');
  const bottomOffsetClass = isProductPage
    ? 'bottom-[158px] sm:bottom-[98px]'
    : 'bottom-[calc(env(safe-area-inset-bottom)+88px)] sm:bottom-[98px]';

  return (
    <>
      <AnimatePresence>
        {shouldShow && !iosModalOpen && (
          <motion.aside
            aria-label={t.pwaInstall.title}
            data-testid="pwa-install-banner"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.35, ease: EASE_CURVE }}
            className={`fixed left-3 right-3 z-40 sm:left-1/2 sm:right-auto sm:w-[376px] sm:-translate-x-1/2 ${bottomOffsetClass}`}
          >
            <div className="flex items-center gap-2.5 rounded-[18px] border border-white/[0.10] bg-[#12181F]/96 px-3 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.58)] backdrop-blur-md sm:gap-3 sm:rounded-[20px] sm:p-3.5">
              <img
                src="/pwa-192x192.png"
                alt="XADIK"
                width={40}
                height={40}
                className="h-9 w-9 shrink-0 rounded-[10px] border border-white/[0.08] sm:h-11 sm:w-11 sm:rounded-[12px]"
              />
              <div className="min-w-0 flex-1">
                <p className="font-display truncate text-[13px] font-bold leading-snug text-[#F4F1EA] sm:text-[14px]">
                  {t.pwaInstall.title}
                </p>
                <p className="mt-0.5 line-clamp-1 text-[11.5px] leading-snug text-[#9AA7B0] sm:line-clamp-2 sm:text-[12px]">
                  {t.pwaInstall.subtitle}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {canPromptNative ? (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-bold text-[#0B0F14] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.pwaInstall.installButton}</span>
                  </button>
                ) : canShowIOSGuide ? (
                  <button
                    type="button"
                    onClick={() => setIosModalOpen(true)}
                    className="bg-gradient-accent inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-bold text-[#0B0F14] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.pwaInstall.iosHowToButton}</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={dismiss}
                  aria-label={t.pwaInstall.dismissAria}
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#9AA7B0] transition-colors hover:bg-white/[0.06] hover:text-[#F4F1EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* iOS Safari Add-to-Home-Screen Guide Modal */}
      <AnimatePresence>
        {iosModalOpen && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              setIosModalOpen(false);
              dismiss();
            }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B0F14]/80 p-4 backdrop-blur-sm sm:items-center"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-pwa-modal-title"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE_CURVE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[380px] rounded-[20px] border border-white/[0.08] bg-[#12181F] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-start justify-between gap-3">
                <h2
                  id="ios-pwa-modal-title"
                  className="font-display text-[17px] font-bold text-[#F4F1EA]"
                >
                  {t.pwaInstall.iosModalTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setIosModalOpen(false);
                    dismiss();
                  }}
                  aria-label={t.pwaInstall.dismissAria}
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] text-[#9AA7B0] hover:text-[#F4F1EA]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-5 space-y-3.5 text-[14px] text-[#F4F1EA]">
                <li className="flex items-center gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/80 p-3.5">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
                    <Share className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{t.pwaInstall.iosStep1}</span>
                </li>
                <li className="flex items-center gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/80 p-3.5">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
                    <PlusSquare className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{t.pwaInstall.iosStep2}</span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => {
                  setIosModalOpen(false);
                  dismiss();
                }}
                className="bg-gradient-accent mt-6 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14]"
              >
                {t.pwaInstall.iosDoneButton}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
