import { WifiOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

export function OfflineIndicator() {
  const { lang } = useLanguage();
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setDismissed(false);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setDismissed(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-[72px] left-1/2 z-[85] flex w-[min(calc(100vw-24px),420px)] -translate-x-1/2 items-center justify-between gap-3 rounded-[16px] border border-[#E9A426]/40 bg-[#12181F]/95 px-4 py-2.5 text-[13px] text-[#F4F1EA] shadow-[0_14px_40px_rgba(0,0,0,0.6)] backdrop-blur-md"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E9A426]/15 text-[#E9A426]">
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="truncate font-medium">
          {lang === 'bn'
            ? 'অফলাইন — ক্যাশ করা পেজ দেখা যাচ্ছে'
            : 'Offline — showing cached pages'}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={lang === 'bn' ? 'বার্তা বন্ধ করুন' : 'Dismiss offline notice'}
        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#9AA7B0] hover:text-[#F4F1EA]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
