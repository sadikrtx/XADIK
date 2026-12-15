import { ArrowLeft, Compass, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';

interface NotFoundPageProps {
  mode?: 'default' | 'checkout';
}

export function NotFoundPage({ mode = 'default' }: NotFoundPageProps) {
  const { t } = useLanguage();
  const { settings } = useSettings();
  const siteName = settings.siteName?.trim() || 'XADIK';

  const title =
    mode === 'checkout' ? t.notFound.checkoutMissingTitle : t.notFound.title;
  const subtitle =
    mode === 'checkout' ? t.notFound.checkoutMissingSubtitle : t.notFound.subtitle;

  useSeo({
    title: `404 — ${title} — ${siteName}`,
    description: subtitle,
  });

  return (
    <section className="mx-auto flex min-h-[70vh] w-full max-w-[900px] flex-col items-center justify-center px-5 pt-[112px] pb-20 text-center">
      <div className="w-full max-w-[500px] rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-10 sm:px-9 sm:py-12">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3.5 py-1 text-[12px] font-semibold tracking-[0.06em] uppercase text-[#2DD4BF]">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.notFound.eyebrow}</span>
        </span>

        <p
          aria-hidden="true"
          className="font-display text-gradient-accent mt-5 text-[56px] font-extrabold leading-none tracking-[-0.03em] tabular-nums sm:text-[68px]"
        >
          404
        </p>

        <h1 className="font-display mt-3 text-[clamp(1.5rem,4vw,2rem)] font-extrabold leading-tight text-[#F4F1EA]">
          {title}
        </h1>

        <p className="mt-2.5 text-[15px] leading-relaxed text-[#9AA7B0]">{subtitle}</p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to="/"
            className="bg-gradient-accent inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.notFound.homeButton}</span>
          </Link>

          <Link
            to="/store"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border border-white/[0.14] bg-[#0B0F14]/70 px-6 py-3 text-[15px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            <span>{t.notFound.storeButton}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
