import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Loader2, Mail, Phone } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { isValidBdMobile, submitContactMessage } from '../services/messageService';
import { SectionHeader } from './SectionHeader';
import { sanitizeExternalUrl, SocialRow, WhatsAppIcon } from './SocialIcons';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type FieldErrorKey =
  | 'nameRequired'
  | 'phoneRequired'
  | 'phoneInvalid'
  | 'messageRequired'
  | 'messageMinLength';

interface FieldErrors {
  name?: FieldErrorKey;
  phone?: FieldErrorKey;
  message?: FieldErrorKey;
}

export function Contact() {
  const { t } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSending, setIsSending] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showToast, setShowToast] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const contactPhone = settings.contactPhone.trim();
  const phoneHref = contactPhone ? `tel:${contactPhone.replace(/[^\d+]/g, '')}` : '';
  const contactEmail = settings.contactEmail.trim();
  const whatsappUrl = sanitizeExternalUrl(settings.socials.whatsapp);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const validateAll = (): FieldErrors => {
    const nextErrors: FieldErrors = {};

    if (!name.trim()) {
      nextErrors.name = 'nameRequired';
    }

    if (!phone.trim()) {
      nextErrors.phone = 'phoneRequired';
    } else if (!isValidBdMobile(phone)) {
      nextErrors.phone = 'phoneInvalid';
    }

    const trimmedMsg = message.trim();
    if (!trimmedMsg) {
      nextErrors.message = 'messageRequired';
    } else if (trimmedMsg.length < 10) {
      nextErrors.message = 'messageMinLength';
    }

    return nextErrors;
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (submitStatus !== 'idle') setSubmitStatus('idle');
    if (errors.name && value.trim()) {
      setErrors((prev) => ({ ...prev, name: undefined }));
    }
  };

  const handlePhoneChange = (value: string) => {
    setPhone(value);
    if (submitStatus !== 'idle') setSubmitStatus('idle');
    if (errors.phone) {
      if (value.trim() && isValidBdMobile(value)) {
        setErrors((prev) => ({ ...prev, phone: undefined }));
      } else if (errors.phone === 'phoneRequired' && value.trim()) {
        setErrors((prev) => ({ ...prev, phone: undefined }));
      }
    }
  };

  const handleMessageChange = (value: string) => {
    setMessage(value);
    if (submitStatus !== 'idle') setSubmitStatus('idle');
    if (errors.message && value.trim().length >= 10) {
      setErrors((prev) => ({ ...prev, message: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;

    const validationErrors = validateAll();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitStatus('idle');
      return;
    }

    setErrors({});
    setSubmitStatus('idle');
    setIsSending(true);

    try {
      await submitContactMessage({ name, phone, message });
      setName('');
      setPhone('');
      setMessage('');
      setSubmitStatus('success');
      setShowToast(true);

      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setShowToast(false);
      }, 4000);
    } catch {
      // Keep typed values intact; never show fake success.
      setSubmitStatus('error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {/* Contact CTA Band */}
      <div className="pt-14 md:pt-24">
        <div className="mx-auto w-full max-w-[1200px] px-5">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: EASE_CURVE }}
            className="rounded-[20px] p-[1px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(45, 212, 191, 0.38) 0%, rgba(34, 211, 238, 0.24) 100%)',
            }}
          >
            <div className="relative overflow-hidden rounded-[19px] bg-[#0E151C] px-5 py-7 text-center sm:px-7 sm:py-9">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[rgba(45,212,191,0.06)]"
              />
              <div className="relative z-10 flex flex-col items-center">
                <h2 className="font-display text-[clamp(1.4rem,4vw,2rem)] font-extrabold leading-tight text-[#F4F1EA] [text-wrap:balance]">
                  {t.contact.ctaBandTitle}
                </h2>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-accent mt-6 inline-flex min-h-[48px] max-w-full items-center justify-center gap-2.5 rounded-full px-7 py-[14px] text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_30px_rgba(45,212,191,0.32)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_36px_rgba(45,212,191,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                  >
                    <WhatsAppIcon className="h-5 w-5 shrink-0" />
                    <span>{t.contact.ctaBandButton}</span>
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Contact Section */}
      <section id="contact" className="scroll-mt-20 pt-12 pb-10 md:pt-16 md:pb-14">
        <div className="mx-auto w-full max-w-[1200px] px-5">
          <SectionHeader
            eyebrow={t.contact.eyebrow}
            title={t.contact.title}
            subtitle={t.contact.subtitle}
          />

          <div className="mt-10 grid grid-cols-1 gap-8 min-[900px]:grid-cols-[minmax(0,40fr)_minmax(0,60fr)] min-[900px]:items-start">
            {/* Left Info Column (40% desktop, first on mobile) */}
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
              className="flex flex-col gap-4"
            >
              {contactPhone && (
                <motion.a
                  variants={{
                    hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.6, ease: EASE_CURVE },
                    },
                  }}
                  href={phoneHref}
                  className="group flex items-center gap-4 rounded-[16px] border border-white/[0.06] bg-[#12181F] px-5 py-[18px] transition-colors duration-250 hover:border-[rgba(45,212,191,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[rgba(45,212,191,0.12)] text-[#2DD4BF]">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#9AA7B0]">
                      {t.contact.infoPhoneLabel}
                    </div>
                    <div className="font-display mt-0.5 text-[16px] font-semibold text-[#F4F1EA] tabular-nums transition-colors duration-200 group-hover:text-[#2DD4BF]">
                      {contactPhone}
                    </div>
                  </div>
                </motion.a>
              )}

              {whatsappUrl && (
                <motion.a
                  variants={{
                    hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.6, ease: EASE_CURVE },
                    },
                  }}
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-4 rounded-[16px] border border-white/[0.06] bg-[#12181F] px-5 py-[18px] transition-colors duration-250 hover:border-[rgba(45,212,191,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[rgba(45,212,191,0.12)] text-[#2DD4BF]">
                    <WhatsAppIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#9AA7B0]">
                      {t.contact.infoWhatsappLabel}
                    </div>
                    <div className="font-display mt-0.5 text-[16px] font-semibold text-[#F4F1EA] tabular-nums transition-colors duration-200 group-hover:text-[#2DD4BF]">
                      {contactPhone || 'WhatsApp'}
                    </div>
                  </div>
                </motion.a>
              )}

              {contactEmail && (
                <motion.a
                  variants={{
                    hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.6, ease: EASE_CURVE },
                    },
                  }}
                  href={`mailto:${contactEmail}`}
                  className="group flex items-center gap-4 rounded-[16px] border border-white/[0.06] bg-[#12181F] px-5 py-[18px] transition-colors duration-250 hover:border-[rgba(45,212,191,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[rgba(45,212,191,0.12)] text-[#2DD4BF]">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#9AA7B0]">
                      {t.contact.infoEmailLabel}
                    </div>
                    <div className="mt-0.5 break-all text-[15px] font-semibold text-[#F4F1EA] transition-colors duration-200 group-hover:text-[#2DD4BF]">
                      {contactEmail}
                    </div>
                  </div>
                </motion.a>
              )}

              {Object.entries(settings.socials).some(
                ([platform, url]) =>
                  platform !== 'whatsapp' && Boolean(sanitizeExternalUrl(url))
              ) && (
                <motion.div
                  variants={{
                    hidden: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.6, ease: EASE_CURVE },
                    },
                  }}
                >
                  <SocialRow socials={settings.socials} className="pt-1" />
                </motion.div>
              )}
            </motion.div>

            {/* Right Form Column (60% desktop, second on mobile) */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, ease: EASE_CURVE }}
              className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-5 py-6 sm:px-6 sm:py-7"
            >
              <form noValidate onSubmit={handleSubmit} className="space-y-5">
                {/* Name */}
                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-2 block text-[14px] font-medium text-[#F4F1EA]"
                  >
                    {t.contact.form.nameLabel}
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder={t.contact.form.namePlaceholder}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    className={`w-full rounded-[12px] border bg-[#0B0F14] px-4 py-[13px] text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors duration-200 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px] ${
                      errors.name ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                    }`}
                  />
                  {errors.name && (
                    <p
                      id="contact-name-error"
                      role="alert"
                      className="mt-1.5 text-[13px] text-[#F87171]"
                    >
                      {t.contact.form.errors[errors.name]}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="mb-2 block text-[14px] font-medium text-[#F4F1EA]"
                  >
                    {t.contact.form.phoneLabel}
                  </label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder={t.contact.form.phonePlaceholder}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                    className={`w-full rounded-[12px] border bg-[#0B0F14] px-4 py-[13px] text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors duration-200 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px] ${
                      errors.phone ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                    }`}
                  />
                  {errors.phone && (
                    <p
                      id="contact-phone-error"
                      role="alert"
                      className="mt-1.5 text-[13px] text-[#F87171]"
                    >
                      {t.contact.form.errors[errors.phone]}
                    </p>
                  )}
                </div>

                {/* Message */}
                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-2 block text-[14px] font-medium text-[#F4F1EA]"
                  >
                    {t.contact.form.messageLabel}
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    value={message}
                    onChange={(e) => handleMessageChange(e.target.value)}
                    placeholder={t.contact.form.messagePlaceholder}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    className={`w-full resize-y rounded-[12px] border bg-[#0B0F14] px-4 py-[13px] text-[16px] leading-relaxed text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors duration-200 focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px] ${
                      errors.message ? 'border-[#F87171]/70' : 'border-white/[0.10]'
                    }`}
                  />
                  {errors.message && (
                    <p
                      id="contact-message-error"
                      role="alert"
                      className="mt-1.5 text-[13px] text-[#F87171]"
                    >
                      {t.contact.form.errors[errors.message]}
                    </p>
                  )}
                </div>

                {/* Submit Button & Inline Feedback */}
                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isSending}
                    className="bg-gradient-accent inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full px-8 py-[14px] text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_34px_rgba(45,212,191,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-75 disabled:hover:translate-y-0 sm:w-auto"
                  >
                    {isSending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>{t.contact.form.sendingButton}</span>
                      </>
                    ) : (
                      <span>{t.contact.form.submitButton}</span>
                    )}
                  </button>

                  {submitStatus === 'success' && (
                    <p
                      role="status"
                      className="mt-3 flex items-center gap-2 text-[14px] font-medium text-[#2DD4BF]"
                    >
                      <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                      <span>{t.contact.form.successMessage}</span>
                    </p>
                  )}

                  {submitStatus === 'error' && (
                    <p role="alert" className="mt-3 text-[14px] text-[#F87171]">
                      {t.contact.form.errorSubmit}
                    </p>
                  )}
                </div>
              </form>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Success Toast (bottom centre mobile, bottom right desktop, auto-hide 4s) */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.3, ease: EASE_CURVE }}
            className="fixed bottom-5 left-1/2 z-[70] flex w-[min(calc(100vw-32px),380px)] -translate-x-1/2 items-center gap-3 rounded-[16px] border border-[rgba(45,212,191,0.35)] bg-[#12181F] px-4 py-3.5 text-[14px] font-medium text-[#F4F1EA] shadow-[0_18px_48px_rgba(0,0,0,0.55)] sm:right-6 sm:left-auto sm:w-auto sm:max-w-[400px] sm:translate-x-0"
          >
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(45,212,191,0.16)] text-[#2DD4BF]">
              <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span>{t.contact.form.successMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
