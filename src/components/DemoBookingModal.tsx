import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarCheck, CheckCircle2, Loader2, X } from 'lucide-react';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { trackPublicEvent } from '../services/brandSeoService';
import { isValidBdMobile, submitDemoBooking } from '../services/messageService';
import { subscribeToActiveProducts } from '../services/productsService';
import type { Product } from '../types/product';
import { buildWhatsAppLink } from '../utils/format';
import { WhatsAppIcon } from './SocialIcons';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const DEFAULT_WHATSAPP_URL = 'https://wa.me/8801887713212';

type TimeSlotKey = 'morning' | 'noon' | 'afternoon' | 'night';

const TIME_SLOT_KEYS: TimeSlotKey[] = ['morning', 'noon', 'afternoon', 'night'];

interface FormErrors {
  name?: string;
  phone?: string;
  product?: string;
  time?: string;
}

export function DemoBookingModal() {
  const { isOpen, initialProduct, closeDemoModal } = useDemoBooking();
  const { t } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();

  const [ownProducts, setOwnProducts] = useState<Product[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [timeSlot, setTimeSlot] = useState<TimeSlotKey>('afternoon');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState<{
    name: string;
    product: string;
    time: string;
  } | null>(null);

  // Load active own-built products while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeToActiveProducts((all) => {
      setOwnProducts(all.filter((p) => p.category === 'own'));
    });
    return () => unsub();
  }, [isOpen]);

  // Sync pre-selected product whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setSubmittedInfo(null);
    setSubmitError('');
    setErrors({});
    setSelectedProduct(initialProduct || t.demoBooking.customProjectOption);
  }, [isOpen, initialProduct, t.demoBooking.customProjectOption]);

  // Lock body scroll & close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        closeDemoModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, submitting, closeDemoModal]);

  const productOptions: string[] = [];
  const seen = new Set<string>();
  if (initialProduct && !seen.has(initialProduct.toLowerCase())) {
    productOptions.push(initialProduct);
    seen.add(initialProduct.toLowerCase());
  }
  for (const prod of ownProducts) {
    if (!seen.has(prod.name.toLowerCase())) {
      productOptions.push(prod.name);
      seen.add(prod.name.toLowerCase());
    }
  }
  const customLabel = t.demoBooking.customProjectOption;
  if (!seen.has(customLabel.toLowerCase())) {
    productOptions.push(customLabel);
  }

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!name.trim()) {
      next.name = t.demoBooking.errors.nameRequired;
    }
    if (!phone.trim()) {
      next.phone = t.demoBooking.errors.phoneRequired;
    } else if (!isValidBdMobile(phone)) {
      next.phone = t.demoBooking.errors.phoneInvalid;
    }
    if (!selectedProduct.trim()) {
      next.product = t.demoBooking.errors.productRequired;
    }
    if (!timeSlot) {
      next.time = t.demoBooking.errors.timeRequired;
    }
    return next;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const validation = validate();
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const preferredTimeLabel = t.demoBooking.timeSlots[timeSlot];
    setSubmitting(true);
    try {
      await submitDemoBooking({
        name,
        phone,
        demoProduct: selectedProduct,
        preferredTime: preferredTimeLabel,
        message,
      });
      void trackPublicEvent({
        eventType: 'demo_book',
        pagePath: typeof window !== 'undefined' ? window.location.pathname : '/',
        targetId: 'demo-modal',
        targetLabel: selectedProduct.trim() || 'Demo',
      });
      setSubmittedInfo({
        name: name.trim(),
        product: selectedProduct.trim(),
        time: preferredTimeLabel,
      });
      // Reset fields cleanly after confirmed write
      setName('');
      setPhone('');
      setMessage('');
      setErrors({});
    } catch {
      // Never lose typed input on error
      setSubmitError(t.demoBooking.submitError);
    } finally {
      setSubmitting(false);
    }
  };

  const rawWhatsappBase = settings.socials.whatsapp?.trim() || DEFAULT_WHATSAPP_URL;
  const successWhatsappHref = submittedInfo
    ? buildWhatsAppLink(
        rawWhatsappBase,
        t.demoBooking.whatsappPrefillTemplate
          .replace('{product}', submittedInfo.product)
          .replace('{name}', submittedInfo.name)
          .replace('{time}', submittedInfo.time)
      ) || rawWhatsappBase
    : rawWhatsappBase;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => {
            if (!submitting) closeDemoModal();
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B0F14]/80 p-3 backdrop-blur-sm sm:items-center sm:p-5"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-booking-title"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.28, ease: EASE_CURVE }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[min(90dvh,720px)] w-full max-w-[500px] flex-col overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#12181F] shadow-[0_24px_64px_rgba(0,0,0,0.68)]"
          >
            {/* Pinned Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/[0.06] px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                  <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.demoBooking.eyebrow}</span>
                </p>
                <h2
                  id="demo-booking-title"
                  className="font-display mt-1.5 text-[20px] font-bold leading-snug text-[#F4F1EA]"
                >
                  {submittedInfo ? t.demoBooking.successTitle : t.demoBooking.title}
                </h2>
                {!submittedInfo && (
                  <p className="mt-1 text-[13px] leading-relaxed text-[#9AA7B0]">
                    {t.demoBooking.subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={closeDemoModal}
                aria-label={t.demoBooking.closeLabel}
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#0B0F14]/70 text-[#9AA7B0] transition-colors hover:text-[#F4F1EA] disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {submittedInfo ? (
              <div
                data-lenis-prevent
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6"
              >
                <div className="rounded-[16px] border border-[#2DD4BF]/25 bg-[#2DD4BF]/8 p-5 text-center">
                  <CheckCircle2
                    className="mx-auto h-10 w-10 text-[#2DD4BF]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-[14px] leading-relaxed text-[#F4F1EA]">
                    {t.demoBooking.successBody}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[12px] text-[#9AA7B0]">
                    <span className="rounded-full border border-white/[0.08] bg-[#0B0F14]/80 px-3 py-1 font-medium text-[#F4F1EA]">
                      {submittedInfo.product}
                    </span>
                    <span className="rounded-full border border-[#E9A426]/30 bg-[#E9A426]/12 px-3 py-1 font-semibold text-[#E9A426]">
                      {submittedInfo.time}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3">
                  <a
                    href={successWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-accent inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    <span>{t.demoBooking.whatsappFallbackCta}</span>
                  </a>
                  <button
                    type="button"
                    onClick={closeDemoModal}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[14px] border border-white/[0.10] px-5 py-2.5 text-[14px] font-medium text-[#9AA7B0] transition-colors hover:border-white/[0.2] hover:text-[#F4F1EA]"
                  >
                    {t.demoBooking.doneButton}
                  </button>
                </div>
              </div>
            ) : (
              <form
                noValidate
                onSubmit={handleSubmit}
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
              >
                {/* Internally Scrollable Form Fields */}
                <div
                  data-lenis-prevent
                  className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-7 sm:py-5"
                >
                  {/* Name */}
                  <div>
                    <label
                      htmlFor="demo-name"
                      className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                    >
                      {t.demoBooking.nameLabel}
                    </label>
                    <input
                      id="demo-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                      }}
                      placeholder={t.demoBooking.namePlaceholder}
                      aria-invalid={Boolean(errors.name)}
                      className={`min-h-[44px] w-full rounded-[12px] border bg-[#0B0F14] px-3.5 py-2.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 ${
                        errors.name ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                      }`}
                    />
                    {errors.name && (
                      <p role="alert" className="mt-1 text-[12px] text-[#F87171]">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  {/* Mobile */}
                  <div>
                    <label
                      htmlFor="demo-phone"
                      className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                    >
                      {t.demoBooking.phoneLabel}
                    </label>
                    <input
                      id="demo-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      placeholder={t.demoBooking.phonePlaceholder}
                      aria-invalid={Boolean(errors.phone)}
                      className={`min-h-[44px] w-full rounded-[12px] border bg-[#0B0F14] px-3.5 py-2.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 ${
                        errors.phone ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                      }`}
                    />
                    {errors.phone && (
                      <p role="alert" className="mt-1 text-[12px] text-[#F87171]">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  {/* Product / Service select */}
                  <div>
                    <label
                      htmlFor="demo-product"
                      className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                    >
                      {t.demoBooking.productLabel}
                    </label>
                    <select
                      id="demo-product"
                      value={selectedProduct}
                      onChange={(e) => {
                        setSelectedProduct(e.target.value);
                        if (errors.product) setErrors((p) => ({ ...p, product: undefined }));
                      }}
                      aria-invalid={Boolean(errors.product)}
                      className={`min-h-[44px] w-full rounded-[12px] border bg-[#0B0F14] px-3.5 py-2.5 text-[15px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 ${
                        errors.product ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                      }`}
                    >
                      {productOptions.map((option) => (
                        <option key={option} value={option} className="bg-[#0B0F14] text-[#F4F1EA]">
                          {option}
                        </option>
                      ))}
                    </select>
                    {errors.product && (
                      <p role="alert" className="mt-1 text-[12px] text-[#F87171]">
                        {errors.product}
                      </p>
                    )}
                  </div>

                  {/* Preferred time chips */}
                  <div>
                    <span className="mb-2 block text-[13px] font-medium text-[#F4F1EA]">
                      {t.demoBooking.timeLabel}
                    </span>
                    <div
                      role="radiogroup"
                      aria-label={t.demoBooking.timeLabel}
                      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                    >
                      {TIME_SLOT_KEYS.map((slotKey) => {
                        const active = timeSlot === slotKey;
                        return (
                          <button
                            key={slotKey}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => {
                              setTimeSlot(slotKey);
                              if (errors.time) setErrors((p) => ({ ...p, time: undefined }));
                            }}
                            className={`min-h-[44px] cursor-pointer rounded-[12px] border px-3 py-2 text-[14px] font-semibold transition-colors ${
                              active
                                ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]'
                                : 'border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:border-white/[0.18] hover:text-[#F4F1EA]'
                            }`}
                          >
                            {t.demoBooking.timeSlots[slotKey]}
                          </button>
                        );
                      })}
                    </div>
                    {errors.time && (
                      <p role="alert" className="mt-1 text-[12px] text-[#F87171]">
                        {errors.time}
                      </p>
                    )}
                  </div>

                  {/* Short Message */}
                  <div>
                    <label
                      htmlFor="demo-message"
                      className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                    >
                      {t.demoBooking.messageLabel}
                    </label>
                    <textarea
                      id="demo-message"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t.demoBooking.messagePlaceholder}
                      className="w-full rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3.5 py-2.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25"
                    />
                  </div>
                </div>

                {/* Sticky Bottom Submit Bar */}
                <div className="shrink-0 space-y-2.5 border-t border-white/[0.06] bg-[#12181F] px-5 py-4 sm:px-7">
                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2 text-[13px] text-[#F87171]"
                    >
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-accent inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>{t.demoBooking.submittingButton}</span>
                      </>
                    ) : (
                      <span>{t.demoBooking.submitButton}</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
