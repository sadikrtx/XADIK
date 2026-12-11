import { Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { BrandWordmark } from '../../components/BrandWordmark';

interface AdminLoginProps {
  mode: 'login' | 'checking' | 'denied';
  signedInEmail?: string | null;
  signingIn?: boolean;
  errorMessage?: string | null;
  onGoogleLogin: () => void;
  onLogout: () => void;
}

export function AdminLogin({
  mode,
  signedInEmail,
  signingIn = false,
  errorMessage,
  onGoogleLogin,
  onLogout,
}: AdminLoginProps) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#0B0F14] px-4 py-10 text-[#F4F1EA]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(45,212,191,0.09)] blur-[110px]"
      />
      <div className="relative z-10 w-full max-w-[420px] rounded-[24px] border border-white/[0.08] bg-[#12181F]/95 p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.6)] backdrop-blur-md sm:p-8">
        <div className="flex justify-center">
          <BrandWordmark variant="navbar" />
        </div>

        {mode === 'checking' && (
          <div className="mt-8 flex flex-col items-center gap-3 py-4">
            <Loader2 className="h-7 w-7 animate-spin text-[#2DD4BF]" aria-hidden="true" />
            <p className="text-[14px] text-[#9AA7B0]">অ্যাকাউন্ট যাচাই করা হচ্ছে…</p>
          </div>
        )}

        {mode === 'login' && (
          <>
            <h1 className="font-display mt-6 text-[22px] font-bold text-[#F4F1EA]">
              অ্যাডমিন প্যানেল
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-[#9AA7B0]">
              শুধুমাত্র অনুমোদিত ওনার অ্যাকাউন্ট দিয়ে লগইন করুন।
            </p>

            <button
              type="button"
              disabled={signingIn}
              onClick={onGoogleLogin}
              className="bg-gradient-accent mt-7 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[14px] px-5 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.3)] transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {signingIn ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  <span>লগইন হচ্ছে…</span>
                </>
              ) : (
                <>
                  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#0B0F14"
                      d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.92 2.29-1.97 3v2.49h3.18c1.86-1.71 2.94-4.24 2.94-7.24 0-.4-.04-.79-.1-1.17h-.14z"
                    />
                    <path
                      fill="#0B0F14"
                      d="M12.17 22c2.66 0 4.89-.88 6.52-2.39l-3.18-2.49c-.88.59-2.01.94-3.34.94-2.57 0-4.74-1.73-5.52-4.06H3.36v2.56C4.98 19.78 8.31 22 12.17 22z"
                    />
                    <path
                      fill="#0B0F14"
                      d="M6.65 14c-.2-.59-.31-1.22-.31-1.87s.11-1.28.31-1.87V7.7H3.36A9.83 9.83 0 0 0 2.33 12.13c0 1.59.38 3.1 1.03 4.43L6.65 14z"
                    />
                    <path
                      fill="#0B0F14"
                      d="M12.17 6.2c1.45 0 2.75.5 3.77 1.48l2.83-2.83C17.05 3.25 14.82 2.27 12.17 2.27 8.31 2.27 4.98 4.49 3.36 7.7l3.29 2.56c.78-2.33 2.95-4.06 5.52-4.06z"
                    />
                  </svg>
                  <span>Google দিয়ে লগইন</span>
                </>
              )}
            </button>

            {errorMessage && (
              <p role="alert" className="mt-4 text-[13px] text-[#F87171]">
                {errorMessage}
              </p>
            )}
          </>
        )}

        {mode === 'denied' && (
          <div className="mt-7">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F87171]/15 text-[#F87171]">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-[19px] font-bold text-[#F4F1EA]">
              এই অ্যাকাউন্টের অ্যাক্সেস নেই
            </h1>
            {signedInEmail && (
              <p className="mt-2 break-all text-[13px] text-[#9AA7B0]">{signedInEmail}</p>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="mt-6 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-white/[0.14] bg-[#0B0F14] px-5 py-2.5 text-[14px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>লগআউট</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
