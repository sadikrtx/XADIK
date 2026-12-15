import { CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { subscribeNewsletterSubscriber } from '../services/brandSeoService';
import { isValidEmail } from '../utils/format';

interface NewsletterSignupCardProps {
  sourcePath?: string;
}

export function NewsletterSignupCard({ sourcePath = '/blog' }: NewsletterSignupCardProps) {
  const { lang } = useLanguage();
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'subscribed' | 'already'>('idle');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const trimmed = email.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      setErrorMsg(lang === 'bn' ? 'সঠিক ইমেইল ঠিকানা লিখুন।' : 'Please enter a valid email address.');
      return;
    }
    if (!consent) {
      setErrorMsg(
        lang === 'bn'
          ? 'সম্মতি চেকবক্সে টিক দিন।'
          : 'Please confirm the newsletter opt-in checkbox.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await subscribeNewsletterSubscriber({
        email: trimmed,
        sourcePath,
        lang,
        doubleOptInConsent: true,
      });
      setStatus(res.alreadySubscribed ? 'already' : 'subscribed');
      setEmail('');
    } catch {
      setErrorMsg(
        lang === 'bn'
          ? 'সাবস্ক্রাইব করা যায়নি, একটু পরে আবার চেষ্টা করুন।'
          : 'Could not subscribe right now. Please try again shortly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label={lang === 'bn' ? 'ব্লগ নিউজলেটার' : 'Blog Newsletter'}
      className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-7"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-[520px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3 py-1 text-[11.5px] font-semibold text-[#2DD4BF]">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'সাপ্তাহিক / প্রোডাক্ট নোট' : 'Product & Builder Notes'}</span>
          </span>
          <h2 className="font-display mt-3 text-[20px] font-extrabold text-[#F4F1EA] sm:text-[22px]">
            {lang === 'bn'
              ? 'নতুন লেখা ও প্রোডাক্ট আপডেট ইমেইলে পেতে চান?'
              : 'Get new guides & product updates in your inbox'}
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[#9AA7B0]">
            {lang === 'bn'
              ? 'বাস্তব কেস স্টাডি, অটোমেশন টিপস ও নতুন রিলিজ — কোনো অপ্রয়োজনীয় স্প্যাম নয়।'
              : 'Real case studies, automation tips, and release updates — zero spam.'}
          </p>
        </div>

        {status !== 'idle' ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[14px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-3.5 text-[13.5px] text-[#F4F1EA] lg:max-w-[420px]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#2DD4BF]">
                {status === 'already'
                  ? lang === 'bn'
                    ? 'আপনি আগে থেকেই সাবস্ক্রাইব করা আছেন'
                    : 'You are already subscribed'
                  : lang === 'bn'
                    ? 'নিউজলেটারে যুক্ত হয়েছেন!'
                    : 'Subscribed to updates!'}
              </p>
              <p className="mt-0.5 text-[12.5px] text-[#9AA7B0]">
                {lang === 'bn'
                  ? 'নতুন ব্লগ ও গুরুত্বপূর্ণ প্রোডাক্ট আপডেট সরাসরি আপনার ইনবক্সে যাবে।'
                  : 'New posts and important product updates will reach your inbox.'}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="w-full max-w-[440px] space-y-3" noValidate>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">
                {lang === 'bn' ? 'ইমেইল ঠিকানা' : 'Email address'}
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={lang === 'bn' ? 'আপনার ইমেইল লিখুন…' : 'Enter your email…'}
                className="min-h-[44px] flex-1 rounded-[14px] border border-white/[0.1] bg-[#0B0F14] px-4 py-2.5 text-[14px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-gradient-accent inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{lang === 'bn' ? 'সাবস্ক্রাইব' : 'Subscribe'}</span>
              </button>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-snug text-[#9AA7B0]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  if (errorMsg) setErrorMsg(null);
                }}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/20 bg-[#0B0F14] accent-[#2DD4BF]"
              />
              <span>
                {lang === 'bn'
                  ? 'হ্যাঁ, আমি নতুন লেখা ও প্রোডাক্ট আপডেট পেতে চাই — কোনো স্প্যাম নয়।'
                  : 'Yes, send me new articles and product updates — no spam.'}
              </span>
            </label>

            {errorMsg && (
              <p role="alert" className="text-[12.5px] font-medium text-[#F87171]">
                {errorMsg}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
