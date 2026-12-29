import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarCheck, Check, Loader2, Mail, Phone } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSound } from '../context/SoundContext';
import { isValidBdMobile, submitContactMessage } from '../services/messageService';
import { sanitizeExternalUrl, SocialRow, WhatsAppIcon } from './SocialIcons';
import { useSafeReveal } from './MotionPrimitives';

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

/** Subtle desktop magnetic hover wrapper (disabled on touch devices & prefers-reduced-motion) */
function MagneticButton({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width * 0.5)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height * 0.5)) * 0.18;
    const cx = Math.max(-9, Math.min(9, dx));
    const cy = Math.max(-7, Math.min(7, dy));
    el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      {children}
    </div>
  );
}

export function Contact() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { openDemoModal } = useDemoBooking();
  const { playTone } = useSound();
  const prefersReducedMotion = useReducedMotion();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [shakeCount, setShakeCount] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showToast, setShowToast] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const finaleHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const finaleRevealed = useSafeReveal(finaleHeadingRef, {
    disabled: Boolean(prefersReducedMotion),
  });

  const contactPhone = settings.contactPhone.trim();
  const phoneHref = contactPhone ? `tel:${contactPhone.replace(/[^\d+]/g, '')}` : '';
  const contactEmail = settings.contactEmail.trim();
  const whatsappUrl = sanitizeExternalUrl(settings.socials.whatsapp);
  const hasOtherSocials = Object.entries(settings.socials).some(
    ([platform, url]) => platform !== 'whatsapp' && Boolean(sanitizeExternalUrl(url))
  );

  const finaleWords =
    lang === 'bn'
      ? ['চলুন', 'আপনার', 'প্রোডাক্ট', 'বানাই']
      : ["Let's", 'build', 'your', 'product'];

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
      setShakeCount((c) => c + 1);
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
      playTone('success');

      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setShowToast(false);
      }, 4000);
    } catch {
      // Keep typed values intact; never show fake success.
      setSubmitStatus('error');
      setShakeCount((c) => c + 1);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <section
        id="contact"
        className="scene-mesh-finale relative flex min-h-[100svh] scroll-mt-20 flex-col justify-center overflow-x-clip border-t border-white/[0.06] bg-[#0B0F14] pt-20 pb-20 md:pt-28 md:pb-24"
      >
        {/* Subtle hairline perspective grid fade */}
        <div
          aria-hidden="true"
          className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_40%,#000_25%,transparent_100%)]"
        />
        {/* Slow drifting ambient teal-cyan glow orbs (pre-feathered radial-gradient, zero CSS blur pass) */}
        <div
          aria-hidden="true"
          className="ambient-orb-drift-a pointer-events-none absolute top-[8%] left-[-10%] h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.16)_0%,rgba(45,212,191,0.04)_42%,transparent_72%)]"
        />
        <div
          aria-hidden="true"
          className="ambient-orb-drift-b pointer-events-none absolute right-[-8%] bottom-[10%] h-[340px] w-[340px] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.14)_0%,rgba(34,211,238,0.04)_42%,transparent_72%)]"
        />
        <span
          aria-hidden="true"
          data-ghost-word
          className="ghost-word-bg pointer-events-none absolute top-[18%] right-[-2vw] z-0 hidden font-display text-[17vw] font-extrabold leading-none tracking-[-0.04em] select-none lg:block"
        >
          HELLO
        </span>

        <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
          {/* Giant Kinetic Finale Headline + Magnetic CTAs */}
          <div className="max-w-[900px]">
            <p className="inline-flex items-center gap-2.5 text-[12.5px] font-semibold tracking-[0.06em] text-[#2DD4BF]">
              <span className="font-mono text-[#2DD4BF]/90 tabular-nums">10</span>
              <span aria-hidden="true" className="h-px w-5 bg-[#2DD4BF]/55" />
              <span>{t.contact.eyebrow}</span>
            </p>

            <h2
              ref={finaleHeadingRef}
              data-reveal={finaleRevealed ? 'shown' : 'pending'}
              className="font-display mt-4 flex flex-wrap gap-x-[0.28em] gap-y-1 text-[clamp(2.35rem,6.8vw,5.15rem)] font-extrabold leading-[1.03] tracking-[-0.03em] text-[#F4F1EA]"
            >
              {finaleWords.map((word, idx) => (
                <span key={`${word}-${idx}`} className="inline-block pb-1">
                  <motion.span
                    className={`inline-block ${
                      idx === finaleWords.length - 1 ? 'text-gradient-accent' : ''
                    }`}
                    initial={prefersReducedMotion || finaleRevealed ? false : { y: 20, opacity: 0.55 }}
                    animate={finaleRevealed ? { y: 0, opacity: 1 } : { y: 20, opacity: 0.55 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.52,
                      delay: prefersReducedMotion || !finaleRevealed ? 0 : idx * 0.06,
                      ease: EASE_CURVE,
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h2>

            <p className="mt-5 max-w-[56ch] text-[16px] leading-[1.7] text-[#9AA7B0] sm:text-[17.5px]">
              {t.contact.subtitle}
            </p>

            {/* Primary Magnetic WhatsApp CTA + Secondary Book Demo CTA */}
            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center">
              {whatsappUrl && (
                <MagneticButton className="w-full sm:w-auto">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-accent btn-shine inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-8 py-3.5 text-[15.5px] font-bold text-[#0B0F14] shadow-[0_12px_36px_rgba(45,212,191,0.32)] transition-shadow duration-200 hover:shadow-[0_16px_44px_rgba(45,212,191,0.46)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
                  >
                    <WhatsAppIcon className="h-5 w-5 shrink-0" />
                    <span>{t.contact.ctaBandButton}</span>
                  </a>
                </MagneticButton>
              )}

              <MagneticButton className="w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => openDemoModal()}
                  className="inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-white/[0.16] bg-[#12181F]/92 px-7 py-3.5 text-[15.5px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/65 hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] sm:w-auto"
                >
                  <CalendarCheck className="h-5 w-5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'ফ্রি ডেমো বুক করুন' : 'Book a demo'}</span>
                </button>
              </MagneticButton>
            </div>
          </div>

          {/* Admin Contact Channels + Glass Contact Form */}
          <div className="mt-14 grid grid-cols-1 gap-8 border-t border-white/[0.08] pt-12 lg:mt-16 lg:grid-cols-[minmax(0,40fr)_minmax(0,60fr)] lg:items-start lg:gap-12">
            {/* Left: Admin Phone / WhatsApp / Email / Socials (strictly hides empty values) */}
            <div className="flex flex-col gap-3.5">
              <h3 className="font-display text-[20px] font-bold text-[#F4F1EA]">
                {t.contact.title}
              </h3>

              {contactPhone && (
                <a
                  href={phoneHref}
                  className="glass-instrument group flex items-center gap-4 rounded-[18px] border border-white/[0.08] px-5 py-4 transition-colors duration-200 hover:border-[#2DD4BF]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#9AA7B0]">
                      {t.contact.infoPhoneLabel}
                    </div>
                    <div className="font-display mt-0.5 text-[16px] font-semibold text-[#F4F1EA] tabular-nums transition-colors group-hover:text-[#2DD4BF]">
                      {contactPhone}
                    </div>
                  </div>
                </a>
              )}

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-instrument group flex items-center gap-4 rounded-[18px] border border-white/[0.08] px-5 py-4 transition-colors duration-200 hover:border-[#2DD4BF]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
                    <WhatsAppIcon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#9AA7B0]">
                      {t.contact.infoWhatsappLabel}
                    </div>
                    <div className="font-display mt-0.5 text-[16px] font-semibold text-[#F4F1EA] tabular-nums transition-colors group-hover:text-[#2DD4BF]">
                      {contactPhone || 'WhatsApp'}
                    </div>
                  </div>
                </a>
              )}

              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  className="glass-instrument group flex items-center gap-4 rounded-[18px] border border-white/[0.08] px-5 py-4 transition-colors duration-200 hover:border-[#2DD4BF]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#2DD4BF]/12 text-[#2DD4BF]">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#9AA7B0]">
                      {t.contact.infoEmailLabel}
                    </div>
                    <div className="mt-0.5 break-all text-[15px] font-semibold text-[#F4F1EA] transition-colors group-hover:text-[#2DD4BF]">
                      {contactEmail}
                    </div>
                  </div>
                </a>
              )}

              {hasOtherSocials && (
                <SocialRow socials={settings.socials} className="pt-2" />
              )}
            </div>

            {/* Right: Sleek Glass Contact Form with Floating Labels & Subtle Error Shake */}
            <div
              key={shakeCount > 0 ? `form-shake-${shakeCount}` : 'form-clean'}
              className={`glass-instrument relative overflow-hidden rounded-[26px] border border-white/[0.09] p-5 sm:p-8 ${
                shakeCount > 0 ? 'form-error-shake' : ''
              }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 h-52 w-52 rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.11)_0%,transparent_70%)]"
              />

              <form noValidate onSubmit={handleSubmit} className="relative z-10 space-y-5">
                {/* Name (floating label) */}
                <div>
                  <div className="relative">
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder=" "
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      className={`peer min-h-[56px] w-full rounded-[14px] border bg-[#0B0F14]/85 px-4 pt-6 pb-2 text-[16px] text-[#F4F1EA] transition-all duration-200 focus:border-[#2DD4BF] focus:shadow-[0_0_0_3px_rgba(45,212,191,0.16)] focus:outline-none sm:text-[15px] ${
                        errors.name ? 'border-[#F87171]/75' : 'border-white/[0.11]'
                      }`}
                    />
                    <label
                      htmlFor="contact-name"
                      className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[14.5px] text-[#9AA7B0] transition-all duration-200 peer-focus:top-2.5 peer-focus:translate-y-0 peer-focus:text-[11.5px] peer-focus:font-medium peer-focus:text-[#2DD4BF] peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[11.5px] peer-[:not(:placeholder-shown)]:font-medium peer-[:not(:placeholder-shown)]:text-[#9AA7B0]"
                    >
                      {t.contact.form.nameLabel}
                    </label>
                  </div>
                  {errors.name && (
                    <p
                      id="contact-name-error"
                      role="alert"
                      className="mt-1.5 text-[13px] font-medium text-[#F87171]"
                    >
                      {t.contact.form.errors[errors.name]}
                    </p>
                  )}
                </div>

                {/* Phone (floating label) */}
                <div>
                  <div className="relative">
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder=" "
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                      className={`peer min-h-[56px] w-full rounded-[14px] border bg-[#0B0F14]/85 px-4 pt-6 pb-2 text-[16px] text-[#F4F1EA] tabular-nums transition-all duration-200 focus:border-[#2DD4BF] focus:shadow-[0_0_0_3px_rgba(45,212,191,0.16)] focus:outline-none sm:text-[15px] ${
                        errors.phone ? 'border-[#F87171]/75' : 'border-white/[0.11]'
                      }`}
                    />
                    <label
                      htmlFor="contact-phone"
                      className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[14.5px] text-[#9AA7B0] transition-all duration-200 peer-focus:top-2.5 peer-focus:translate-y-0 peer-focus:text-[11.5px] peer-focus:font-medium peer-focus:text-[#2DD4BF] peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[11.5px] peer-[:not(:placeholder-shown)]:font-medium peer-[:not(:placeholder-shown)]:text-[#9AA7B0]"
                    >
                      {t.contact.form.phoneLabel}
                    </label>
                  </div>
                  {errors.phone && (
                    <p
                      id="contact-phone-error"
                      role="alert"
                      className="mt-1.5 text-[13px] font-medium text-[#F87171]"
                    >
                      {t.contact.form.errors[errors.phone]}
                    </p>
                  )}
                </div>

                {/* Message (floating label) */}
                <div>
                  <div className="relative">
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      value={message}
                      onChange={(e) => handleMessageChange(e.target.value)}
                      placeholder=" "
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'contact-message-error' : undefined}
                      className={`peer min-h-[132px] w-full resize-y rounded-[14px] border bg-[#0B0F14]/85 px-4 pt-7 pb-3 text-[16px] leading-relaxed text-[#F4F1EA] transition-all duration-200 focus:border-[#2DD4BF] focus:shadow-[0_0_0_3px_rgba(45,212,191,0.16)] focus:outline-none sm:text-[15px] ${
                        errors.message ? 'border-[#F87171]/75' : 'border-white/[0.11]'
                      }`}
                    />
                    <label
                      htmlFor="contact-message"
                      className="pointer-events-none absolute top-4 left-4 text-[14.5px] text-[#9AA7B0] transition-all duration-200 peer-focus:top-2.5 peer-focus:text-[11.5px] peer-focus:font-medium peer-focus:text-[#2DD4BF] peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:text-[11.5px] peer-[:not(:placeholder-shown)]:font-medium peer-[:not(:placeholder-shown)]:text-[#9AA7B0]"
                    >
                      {t.contact.form.messageLabel}
                    </label>
                  </div>
                  {errors.message && (
                    <p
                      id="contact-message-error"
                      role="alert"
                      className="mt-1.5 text-[13px] font-medium text-[#F87171]"
                    >
                      {t.contact.form.errors[errors.message]}
                    </p>
                  )}
                </div>

                {/* Submit Button & Honest Feedback */}
                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isSending}
                    className="bg-gradient-accent btn-shine inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full px-8 py-3.5 text-[15.5px] font-bold text-[#0B0F14] shadow-[0_10px_30px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(45,212,191,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-75 disabled:hover:translate-y-0 sm:w-auto"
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
                    <p role="alert" className="mt-3 text-[14px] font-medium text-[#F87171]">
                      {t.contact.form.errorSubmit}
                    </p>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Success Toast (top centre mobile, top right desktop below header, auto-hide 4s) */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: EASE_CURVE }}
            className="fixed top-[78px] left-1/2 z-[90] flex w-[min(calc(100vw-32px),380px)] -translate-x-1/2 items-center gap-3 rounded-[16px] border border-[rgba(45,212,191,0.35)] bg-[#12181F]/96 px-4 py-3.5 text-[14px] font-medium text-[#F4F1EA] shadow-[0_18px_48px_rgba(0,0,0,0.55)] backdrop-blur-md min-[900px]:top-[88px] sm:right-6 sm:left-auto sm:w-auto sm:max-w-[400px] sm:translate-x-0"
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
