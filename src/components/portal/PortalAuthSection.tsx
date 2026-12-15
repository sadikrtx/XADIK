import { KeyRound, Loader2, LogIn, Mail, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  mapPortalAuthError,
  resetCustomerPassword,
  signInCustomerEmail,
  signInCustomerGoogle,
  signUpCustomerEmail,
} from '../../services/portalService';

interface PortalAuthSectionProps {
  onToast: (msg: string) => void;
}

export function PortalAuthSection({ onToast }: PortalAuthSectionProps) {
  const { lang } = useLanguage();
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogle = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await signInCustomerGoogle();
      onToast(lang === 'bn' ? 'সফলভাবে লগইন হয়েছে' : 'Signed in successfully');
    } catch (error) {
      setErrorMsg(mapPortalAuthError(error, lang));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim()) {
      setErrorMsg(lang === 'bn' ? 'ইমেইল লিখুন' : 'Please enter your email');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      if (mode === 'reset') {
        await resetCustomerPassword(email);
        onToast(
          lang === 'bn'
            ? 'পাসওয়ার্ড রিসেট লিংক ইমেইলে পাঠানো হয়েছে'
            : 'Password reset link sent to your email'
        );
        setMode('login');
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setErrorMsg(lang === 'bn' ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন' : 'Minimum 6 characters required');
          setLoading(false);
          return;
        }
        await signUpCustomerEmail(displayName, email, password);
        onToast(lang === 'bn' ? 'অ্যাকাউন্ট তৈরি হয়েছে' : 'Account created');
      } else {
        await signInCustomerEmail(email, password);
        onToast(lang === 'bn' ? 'লগইন সম্পন্ন হয়েছে' : 'Signed in');
      }
    } catch (error) {
      setErrorMsg(mapPortalAuthError(error, lang));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <h2 className="font-display text-[19px] font-bold text-[#F4F1EA]">
            {lang === 'bn' ? 'ক্লায়েন্ট পোর্টালে লগইন করুন' : 'Sign in to Client Portal'}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
            {lang === 'bn'
              ? 'আপনার সব কেনা প্রোডাক্ট, মেয়াদ, অনবোর্ডিং, ইনভয়েস ও সাপোর্ট এক জায়গায়।'
              : 'Access your products, expiry tracking, onboarding steps, invoices, and support in one place.'}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void handleGoogle()}
        disabled={loading}
        className="mt-5 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[14px] border border-white/[0.12] bg-[#0B0F14] px-5 text-[15px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:opacity-60"
      >
        <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>{lang === 'bn' ? 'Google দিয়ে এক-ক্লিকে ঢুকুন' : 'Continue with Google'}</span>
      </button>

      <div className="my-5 flex items-center gap-3 text-[12px] text-[#9AA7B0]">
        <div className="h-px flex-1 bg-white/[0.08]" />
        <span>{lang === 'bn' ? 'অথবা ইমেইল ও পাসওয়ার্ড' : 'or with email & password'}</span>
        <div className="h-px flex-1 bg-white/[0.08]" />
      </div>

      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setErrorMsg(null);
          }}
          className={`inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border text-[13px] font-semibold transition-colors ${
            mode === 'login'
              ? 'border-[#2DD4BF]/50 bg-[#2DD4BF]/12 text-[#2DD4BF]'
              : 'border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]'
          }`}
        >
          <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{lang === 'bn' ? 'লগইন' : 'Sign In'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('signup');
            setErrorMsg(null);
          }}
          className={`inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border text-[13px] font-semibold transition-colors ${
            mode === 'signup'
              ? 'border-[#2DD4BF]/50 bg-[#2DD4BF]/12 text-[#2DD4BF]'
              : 'border-white/[0.08] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{lang === 'bn' ? 'নতুন অ্যাকাউন্ট' : 'Create Account'}</span>
        </button>
      </div>

      <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
        {mode === 'signup' && (
          <div>
            <label htmlFor="portal-name" className="mb-1.5 block text-[13.5px] font-medium text-[#F4F1EA]">
              {lang === 'bn' ? 'আপনার নাম' : 'Your Name'}
            </label>
            <input
              id="portal-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: রাকিব হাসান' : 'e.g. Rakib Hasan'}
              className="min-h-[44px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>
        )}

        <div>
          <label htmlFor="portal-email" className="mb-1.5 block text-[13.5px] font-medium text-[#F4F1EA]">
            {lang === 'bn' ? 'ইমেইল' : 'Email'}
          </label>
          <input
            id="portal-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="min-h-[44px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none"
          />
        </div>

        {mode !== 'reset' && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="portal-password" className="text-[13.5px] font-medium text-[#F4F1EA]">
                {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => setMode('reset')}
                  className="cursor-pointer text-[12px] text-[#2DD4BF] hover:underline"
                >
                  {lang === 'bn' ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
                </button>
              )}
            </div>
            <input
              id="portal-password"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="min-h-[44px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[15px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2.5 text-[13px] text-[#FCA5A5]">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_24px_rgba(45,212,191,0.25)] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : mode === 'reset' ? (
            <Mail className="h-4 w-4" aria-hidden="true" />
          ) : (
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {mode === 'reset'
              ? lang === 'bn'
                ? 'রিসেট লিংক পাঠান'
                : 'Send Reset Link'
              : mode === 'signup'
              ? lang === 'bn'
                ? 'অ্যাকাউন্ট খুলুন'
                : 'Create Account'
              : lang === 'bn'
              ? 'পোর্টালে প্রবেশ করুন'
              : 'Sign In'}
          </span>
        </button>

        {mode === 'reset' && (
          <button
            type="button"
            onClick={() => setMode('login')}
            className="w-full cursor-pointer py-1 text-center text-[13px] text-[#9AA7B0] hover:text-[#F4F1EA]"
          >
            {lang === 'bn' ? 'লগইনে ফিরে যান' : 'Back to sign in'}
          </button>
        )}
      </form>
    </div>
  );
}
