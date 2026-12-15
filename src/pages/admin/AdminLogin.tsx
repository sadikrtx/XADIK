import { motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  MailCheck,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BrandWordmark } from '../../components/BrandWordmark';
import { useLanguage } from '../../context/LanguageContext';

export type AdminLoginMode =
  | 'checking'
  | 'login'
  | 'mfa'
  | 'link-google'
  | 'verify-email'
  | 'denied';

interface AdminLoginProps {
  mode: AdminLoginMode;
  signedInEmail?: string | null;
  pendingLinkEmail?: string | null;
  activeMethod?: 'email' | 'google' | 'mfa' | 'link' | 'reset' | 'verify' | null;
  errorMessage?: string | null;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  onForgotPassword: (email: string) => Promise<boolean>;
  onVerifyMfa: (code: string) => Promise<void>;
  onCancelMfa: () => void;
  onCompleteGoogleLink: (password: string) => Promise<void>;
  onCancelGoogleLink: () => void;
  onSendVerifyEmail: () => Promise<boolean>;
  onRecheckVerifyEmail: () => Promise<void>;
  onLogout: () => void;
  onClearError: () => void;
}

const inputBaseClass =
  'min-h-[46px] w-full rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-3.5 py-2.5 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/50 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 disabled:cursor-not-allowed disabled:opacity-60';

function GoogleLogoG() {
  return (
    <svg className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AdminLogin({
  mode,
  signedInEmail,
  pendingLinkEmail,
  activeMethod = null,
  errorMessage,
  onEmailLogin,
  onGoogleLogin,
  onForgotPassword,
  onVerifyMfa,
  onCancelMfa,
  onCompleteGoogleLink,
  onCancelGoogleLink,
  onSendVerifyEmail,
  onRecheckVerifyEmail,
  onLogout,
  onClearError,
}: AdminLoginProps) {
  const { t } = useLanguage();
  const copy = t.adminAuth;
  const prefersReducedMotion = useReducedMotion();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const [mfaCode, setMfaCode] = useState('');
  const [linkPassword, setLinkPassword] = useState('');
  const [showLinkPassword, setShowLinkPassword] = useState(false);
  const [verifySent, setVerifySent] = useState(false);

  const busy = activeMethod !== null;

  const handleEmailSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    await onEmailLogin(email, password);
  };

  const handleForgotSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const ok = await onForgotPassword(email);
    if (ok) {
      setResetSent(true);
    }
  };

  const handleMfaSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    await onVerifyMfa(mfaCode);
  };

  const handleLinkSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    await onCompleteGoogleLink(linkPassword);
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-clip bg-[#0B0F14] px-4 py-10 text-[#F4F1EA]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/2 left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(45,212,191,0.08)] blur-[110px]"
      />

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[420px] rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.6)] sm:p-8"
      >
        <div className="flex justify-center">
          <BrandWordmark variant="navbar" />
        </div>

        {/* Checking account state */}
        {mode === 'checking' && (
          <div className="mt-8 flex flex-col items-center gap-3 py-4 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#2DD4BF]" aria-hidden="true" />
            <p className="text-[14px] text-[#9AA7B0]">{copy.checkingAccount}</p>
          </div>
        )}

        {/* Primary Login + Forgot Password sub-view */}
        {mode === 'login' && !forgotMode && (
          <div className="mt-6">
            <div className="text-center">
              <h1 className="font-display text-[22px] font-bold text-[#F4F1EA]">
                {copy.loginTitle}
              </h1>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#9AA7B0]">
                {copy.loginSubtitle}
              </p>
            </div>

            <form onSubmit={handleEmailSubmit} className="mt-6 space-y-4 text-left" noValidate>
              <div>
                <label
                  htmlFor="admin-login-email"
                  className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                >
                  {copy.emailLabel}
                </label>
                <input
                  id="admin-login-email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  disabled={busy}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) onClearError();
                  }}
                  placeholder={copy.emailPlaceholder}
                  className={`${inputBaseClass} font-sans`}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-login-password"
                    className="block text-[13px] font-medium text-[#F4F1EA]"
                  >
                    {copy.passwordLabel}
                  </label>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      onClearError();
                      setResetSent(false);
                      setForgotMode(true);
                    }}
                    className="inline-flex min-h-[32px] cursor-pointer items-center text-[13px] font-medium text-[#2DD4BF] transition-opacity hover:underline disabled:opacity-60"
                  >
                    {copy.forgotPasswordLink}
                  </button>
                </div>

                <div className="relative">
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    disabled={busy}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) onClearError();
                    }}
                    placeholder={copy.passwordPlaceholder}
                    className={`${inputBaseClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? copy.hidePasswordAria : copy.showPasswordAria}
                    className="absolute top-1/2 right-1 inline-flex h-[44px] w-[44px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[10px] text-[#9AA7B0] transition-colors hover:text-[#F4F1EA]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                      <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 px-3.5 py-2.5 text-[13px] leading-snug text-[#F87171]"
                >
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="bg-gradient-accent inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0"
              >
                {activeMethod === 'email' ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    <span>{copy.loggingInButton}</span>
                  </>
                ) : (
                  <span>{copy.loginButton}</span>
                )}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-white/[0.08]" />
              <span className="text-[12px] font-medium text-[#9AA7B0]">{copy.dividerOr}</span>
              <span className="h-px flex-1 bg-white/[0.08]" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void onGoogleLogin()}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[14px] border border-white/[0.14] bg-[#0B0F14] px-5 py-3 text-[15px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {activeMethod === 'google' ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
                  <span>{copy.googleLoadingButton}</span>
                </>
              ) : (
                <>
                  <GoogleLogoG />
                  <span>{copy.googleButton}</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Forgot Password sub-view */}
        {mode === 'login' && forgotMode && (
          <div className="mt-6">
            <div className="text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#2DD4BF]/12 text-[#2DD4BF]">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="font-display mt-3 text-[20px] font-bold text-[#F4F1EA]">
                {copy.forgotPasswordTitle}
              </h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#9AA7B0]">
                {copy.forgotPasswordSubtitle}
              </p>
            </div>

            <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4 text-left" noValidate>
              <div>
                <label
                  htmlFor="admin-reset-email"
                  className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                >
                  {copy.emailLabel}
                </label>
                <input
                  id="admin-reset-email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  disabled={busy}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) onClearError();
                    if (resetSent) setResetSent(false);
                  }}
                  placeholder={copy.emailPlaceholder}
                  className={inputBaseClass}
                />
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 px-3.5 py-2.5 text-[13px] leading-snug text-[#F87171]"
                >
                  {errorMessage}
                </p>
              )}

              {resetSent && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-[12px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3.5 py-3 text-[13px] leading-snug text-[#2DD4BF]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.resetNeutralSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="bg-gradient-accent inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {activeMethod === 'reset' ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    <span>{copy.sendingResetButton}</span>
                  </>
                ) : (
                  <span>{copy.sendResetButton}</span>
                )}
              </button>
            </form>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                onClearError();
                setResetSent(false);
                setForgotMode(false);
              }}
              className="mt-4 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[12px] text-[13px] font-medium text-[#9AA7B0] transition-colors hover:text-[#F4F1EA]"
            >
              {copy.backToLogin}
            </button>
          </div>
        )}

        {/* Native Firebase 2FA (TOTP) Sign-In Challenge */}
        {mode === 'mfa' && (
          <div className="mt-6">
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#2DD4BF]/12 text-[#2DD4BF]">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="font-display mt-4 text-[20px] font-bold text-[#F4F1EA]">
                {copy.mfaTitle}
              </h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#9AA7B0]">
                {copy.mfaSubtitle}
              </p>
            </div>

            <form onSubmit={handleMfaSubmit} className="mt-5 space-y-4 text-left" noValidate>
              <div>
                <label
                  htmlFor="admin-mfa-code"
                  className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                >
                  {copy.mfaCodeLabel}
                </label>
                <input
                  id="admin-mfa-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  disabled={busy}
                  value={mfaCode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setMfaCode(digits);
                    if (errorMessage) onClearError();
                  }}
                  placeholder={copy.mfaCodePlaceholder}
                  className={`${inputBaseClass} text-center font-mono tracking-[0.3em] tabular-nums`}
                />
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 px-3.5 py-2.5 text-[13px] leading-snug text-[#F87171]"
                >
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="bg-gradient-accent inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {activeMethod === 'mfa' ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    <span>{copy.mfaVerifyingButton}</span>
                  </>
                ) : (
                  <span>{copy.mfaVerifyButton}</span>
                )}
              </button>
            </form>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setMfaCode('');
                onCancelMfa();
              }}
              className="mt-4 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[12px] text-[13px] font-medium text-[#9AA7B0] transition-colors hover:text-[#F4F1EA]"
            >
              {copy.backToLogin}
            </button>
          </div>
        )}

        {/* Email+Password first -> Google link resolution */}
        {mode === 'link-google' && (
          <div className="mt-6">
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E9A426]/15 text-[#E9A426]">
                <GoogleLogoG />
              </div>
              <h1 className="font-display mt-4 text-[20px] font-bold text-[#F4F1EA]">
                {copy.linkGoogleTitle}
              </h1>
              {pendingLinkEmail && (
                <p className="mt-1.5 break-all font-mono text-[13px] text-[#2DD4BF]">
                  {pendingLinkEmail}
                </p>
              )}
              <p className="mt-2 text-[13px] leading-relaxed text-[#9AA7B0]">
                {copy.linkGoogleSubtitle}
              </p>
            </div>

            <form onSubmit={handleLinkSubmit} className="mt-5 space-y-4 text-left" noValidate>
              <div>
                <label
                  htmlFor="admin-link-password"
                  className="mb-1.5 block text-[13px] font-medium text-[#F4F1EA]"
                >
                  {copy.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="admin-link-password"
                    type={showLinkPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    disabled={busy}
                    value={linkPassword}
                    onChange={(e) => {
                      setLinkPassword(e.target.value);
                      if (errorMessage) onClearError();
                    }}
                    placeholder={copy.passwordPlaceholder}
                    className={`${inputBaseClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLinkPassword((prev) => !prev)}
                    aria-label={showLinkPassword ? copy.hidePasswordAria : copy.showPasswordAria}
                    className="absolute top-1/2 right-1 inline-flex h-[44px] w-[44px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-[10px] text-[#9AA7B0] transition-colors hover:text-[#F4F1EA]"
                  >
                    {showLinkPassword ? (
                      <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                      <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 px-3.5 py-2.5 text-[13px] leading-snug text-[#F87171]"
                >
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="bg-gradient-accent inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {activeMethod === 'link' ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    <span>{copy.linkGoogleSubmitting}</span>
                  </>
                ) : (
                  <span>{copy.linkGoogleSubmit}</span>
                )}
              </button>
            </form>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setLinkPassword('');
                onCancelGoogleLink();
              }}
              className="mt-4 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[12px] text-[13px] font-medium text-[#9AA7B0] transition-colors hover:text-[#F4F1EA]"
            >
              {copy.backToLogin}
            </button>
          </div>
        )}

        {/* Email verification required when owner signed in via Console-created unverified password user */}
        {mode === 'verify-email' && (
          <div className="mt-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E9A426]/15 text-[#E9A426]">
              <MailCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-[19px] font-bold text-[#F4F1EA]">
              {copy.verifyEmailTitle}
            </h1>
            {signedInEmail && (
              <p className="mt-1.5 break-all font-mono text-[13px] text-[#2DD4BF]">
                {signedInEmail}
              </p>
            )}
            <p className="mt-2 text-[13px] leading-relaxed text-[#9AA7B0]">
              {copy.verifyEmailSubtitle}
            </p>

            {verifySent && (
              <p
                role="status"
                className="mt-4 rounded-[12px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3.5 py-2.5 text-[13px] text-[#2DD4BF]"
              >
                {copy.verifyEmailSent}
              </p>
            )}

            {errorMessage && (
              <p
                role="alert"
                className="mt-4 rounded-[12px] border border-[#F87171]/30 bg-[#F87171]/10 px-3.5 py-2.5 text-[13px] text-[#F87171]"
              >
                {errorMessage}
              </p>
            )}

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const ok = await onSendVerifyEmail();
                  if (ok) setVerifySent(true);
                }}
                className="bg-gradient-accent inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-[14px] font-bold text-[#0B0F14] disabled:opacity-65"
              >
                {activeMethod === 'verify' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{copy.sendVerifyEmailButton}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void onRecheckVerifyEmail()}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[14px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-2 text-[14px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/15 disabled:opacity-65"
              >
                {copy.recheckVerifyButton}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={onLogout}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.14] bg-[#0B0F14] px-5 py-2 text-[14px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#F87171]/50 hover:text-[#F87171]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{copy.logoutButton}</span>
              </button>
            </div>
          </div>
        )}

        {/* Access denied for non-owner authenticated accounts */}
        {mode === 'denied' && (
          <div className="mt-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F87171]/15 text-[#F87171]">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-[19px] font-bold text-[#F4F1EA]">
              {copy.deniedTitle}
            </h1>
            {signedInEmail && (
              <p className="mt-2 break-all font-mono text-[13px] text-[#9AA7B0]">
                {signedInEmail}
              </p>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="mt-6 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.14] bg-[#0B0F14] px-5 py-2.5 text-[14px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{copy.logoutButton}</span>
            </button>
          </div>
        )}
      </motion.div>

      <Link
        to="/"
        className="relative z-10 mt-5 inline-flex min-h-[44px] items-center justify-center px-3 text-[14px] font-medium text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
      >
        {copy.backToSite}
      </Link>
    </div>
  );
}
