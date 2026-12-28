import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  Palette,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import sadikAboutAvif from '../assets/images/sadik-about.avif';
import sadikAboutPhoto from '../assets/images/sadik-about.webp';
import { SceneBackdrop } from '../components/PageSceneShell';
import { SocialRow, sanitizeExternalUrl } from '../components/SocialIcons';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import { BRAND_MEDIA_SWATCHES } from '../types/brandSeoAnalytics';

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function AboutPage() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const siteName = settings.siteName?.trim() || 'XADIK';

  const customPhoto = settings.aboutPhotoUrl?.trim() || '';
  const [imgSrc, setImgSrc] = useState(customPhoto || sadikAboutPhoto);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setImgSrc(customPhoto || sadikAboutPhoto);
  }, [customPhoto]);

  useSeo({
    title: lang === 'bn' ? `আমার গল্প ও মিডিয়া কিট — ${siteName}` : `My Story & Media Kit — ${siteName}`,
    description: settings.aboutText[lang],
  });

  const handleCopy = async (id: string, value: string) => {
    const ok = await copyText(value);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    }
  };

  const timeline = settings.storyTimeline ?? [];
  const values = settings.storyValues ?? [];
  const currentFocus =
    settings.currentFocus &&
    settings.currentFocus.enabled &&
    (settings.currentFocus.titleBn.trim() || settings.currentFocus.textBn.trim())
      ? settings.currentFocus
      : null;

  const logoUrl = sanitizeExternalUrl(settings.siteLogoUrl);
  const contactEmail = settings.contactEmail?.trim() || '';
  const locationText = settings.location?.trim() || '';
  const bioText =
    lang === 'bn'
      ? settings.mediaKitBio?.bn?.trim() || settings.mediaKitBio?.en?.trim() || ''
      : settings.mediaKitBio?.en?.trim() || settings.mediaKitBio?.bn?.trim() || '';
  const currentFocusHref = currentFocus?.linkUrl
    ? sanitizeExternalUrl(currentFocus.linkUrl) ||
      (currentFocus.linkUrl.startsWith('/') ? currentFocus.linkUrl : null)
    : null;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[92px] pb-20 sm:pt-[106px] md:pb-28">
      <SceneBackdrop tone="teal" grid />
      <div className="relative z-10 mx-auto w-full max-w-[1120px] px-4 sm:px-5">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'bn' ? 'হোমপেজে ফিরুন' : 'Back to Home'}</span>
        </Link>

        {/* Hero / Intro */}
        <section className="glass-instrument glass-panel mt-6 grid grid-cols-1 items-center gap-8 rounded-[26px] border border-white/[0.1] p-5 sm:p-8 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-10">
          <div className="mx-auto aspect-[4/5] w-full max-w-[320px] overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#0B0F14]">
            <picture className="block h-full w-full">
              {imgSrc === sadikAboutPhoto && (
                <source srcSet={sadikAboutAvif} type="image/avif" />
              )}
              <img
                src={imgSrc}
                alt={t.about.photoAlt}
                width={800}
                height={1071}
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => {
                  if (imgSrc !== sadikAboutPhoto) setImgSrc(sadikAboutPhoto);
                }}
                className="h-full w-full object-cover object-top"
              />
            </picture>
          </div>

          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-3.5 py-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#2DD4BF]">
              {t.about.eyebrow}
            </span>
            <h1 className="font-display mt-3.5 text-[clamp(1.85rem,4.4vw,2.75rem)] font-extrabold leading-[1.15] text-[#F4F1EA]">
              {settings.aboutTitle[lang]}
            </h1>
            <p className="mt-3.5 max-w-[62ch] whitespace-pre-line text-[15.5px] leading-[1.75] text-[#9AA7B0] sm:text-[16.5px]">
              {settings.aboutText[lang]}
            </p>

            {(locationText || contactEmail) && (
              <div className="mt-4 flex flex-wrap items-center gap-4 text-[13.5px] text-[#9AA7B0]">
                {locationText && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span>{locationText}</span>
                  </span>
                )}
                {contactEmail && (
                  <a
                    href={`mailto:${contactEmail}`}
                    className="inline-flex items-center gap-1.5 text-[#F4F1EA] hover:text-[#2DD4BF]"
                  >
                    <Mail className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span>{contactEmail}</span>
                  </a>
                )}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <SocialRow socials={settings.socials} />
              <Link
                to="/store"
                className="bg-gradient-accent inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 text-[14px] font-semibold text-[#0B0F14]"
              >
                <span>{lang === 'bn' ? 'প্রোডাক্ট দেখুন' : 'Explore Store'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* "এখন যা বানাচ্ছি" Current Focus Card (only shown when enabled and authored by owner) */}
        {currentFocus && (
          <section className="mt-10 rounded-[20px] border border-[#2DD4BF]/30 bg-[#12181F] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.12em] text-[#2DD4BF]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{lang === 'bn' ? 'এখন যা বানাচ্ছি' : 'Currently Building'}</span>
              </span>
              {currentFocus.updatedLabel && (
                <span className="rounded-full border border-[#E9A426]/30 bg-[#E9A426]/12 px-3 py-0.5 text-[11.5px] font-semibold text-[#E9A426]">
                  {currentFocus.updatedLabel}
                </span>
              )}
            </div>
            <h2 className="font-display mt-2.5 text-[21px] font-extrabold text-[#F4F1EA]">
              {lang === 'bn'
                ? currentFocus.titleBn || currentFocus.titleEn
                : currentFocus.titleEn || currentFocus.titleBn}
            </h2>
            <p className="mt-2 max-w-[70ch] whitespace-pre-line text-[15px] leading-[1.7] text-[#9AA7B0]">
              {lang === 'bn'
                ? currentFocus.textBn || currentFocus.textEn
                : currentFocus.textEn || currentFocus.textBn}
            </p>
            {currentFocusHref && (
              <div className="mt-4">
                {currentFocusHref.startsWith('/') ? (
                  <Link
                    to={currentFocusHref}
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#2DD4BF] hover:underline"
                  >
                    <span>
                      {(lang === 'bn'
                        ? currentFocus.linkLabelBn || currentFocus.linkLabelEn
                        : currentFocus.linkLabelEn || currentFocus.linkLabelBn) ||
                        (lang === 'bn' ? 'বিস্তারিত দেখুন' : 'Learn more')}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href={currentFocusHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#2DD4BF] hover:underline"
                  >
                    <span>
                      {(lang === 'bn'
                        ? currentFocus.linkLabelBn || currentFocus.linkLabelEn
                        : currentFocus.linkLabelEn || currentFocus.linkLabelBn) ||
                        (lang === 'bn' ? 'বিস্তারিত দেখুন' : 'Learn more')}
                    </span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </section>
        )}

        {/* "আমার গল্প" Vertical Timeline (strictly hidden when owner hasn't added entries) */}
        {timeline.length > 0 && (
          <section className="mt-12">
            <div className="mb-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                {lang === 'bn' ? 'টাইমলাইন' : 'TIMELINE'}
              </p>
              <h2 className="font-display mt-1.5 text-[24px] font-extrabold text-[#F4F1EA] sm:text-[28px]">
                {lang === 'bn' ? 'আমার গল্প' : 'My Journey'}
              </h2>
            </div>

            <ol className="relative space-y-6 border-l-2 border-[#2DD4BF]/25 pl-6 sm:pl-8">
              {timeline.map((item) => {
                const photo = item.photoUrl ? sanitizeExternalUrl(item.photoUrl) : null;
                return (
                  <li key={item.id} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute top-6 -left-[33px] h-3.5 w-3.5 rounded-full border-2 border-[#0B0F14] bg-[#2DD4BF] sm:-left-[41px]"
                    />
                    <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
                      <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_auto]">
                        <div className="min-w-0">
                          <span className="inline-flex items-center rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-3 py-0.5 font-mono text-[12.5px] font-bold text-[#E9A426]">
                            {item.year}
                          </span>
                          <h3 className="font-display mt-2.5 text-[18px] font-bold text-[#F4F1EA] sm:text-[20px]">
                            {lang === 'bn'
                              ? item.titleBn || item.titleEn
                              : item.titleEn || item.titleBn}
                          </h3>
                          <p className="mt-2 whitespace-pre-line text-[14.5px] leading-[1.7] text-[#9AA7B0]">
                            {lang === 'bn'
                              ? item.textBn || item.textEn
                              : item.textEn || item.textBn}
                          </p>
                        </div>

                        {photo && (
                          <div className="aspect-[4/3] w-full overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#0B0F14] md:w-52">
                            <img
                              src={photo}
                              alt={
                                lang === 'bn'
                                  ? item.titleBn || item.year
                                  : item.titleEn || item.year
                              }
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* Values Cards (strictly hidden when empty) */}
        {values.length > 0 && (
          <section className="mt-12">
            <div className="mb-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                {lang === 'bn' ? 'কাজের দর্শন' : 'PRINCIPLES'}
              </p>
              <h2 className="font-display mt-1.5 text-[24px] font-extrabold text-[#F4F1EA] sm:text-[28px]">
                {lang === 'bn' ? 'যে নীতিতে কাজ করি' : 'Core Values'}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {values.map((val) => (
                <article
                  key={val.id}
                  className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5"
                >
                  <Sparkles className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
                  <h3 className="font-display mt-3 text-[17px] font-bold text-[#F4F1EA]">
                    {lang === 'bn' ? val.titleBn || val.titleEn : val.titleEn || val.titleBn}
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-[14px] leading-[1.68] text-[#9AA7B0]">
                    {lang === 'bn' ? val.textBn || val.textEn : val.textEn || val.textBn}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Press & Media Kit Block */}
        <section
          id="media-kit"
          className="mt-12 rounded-[24px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-5">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2DD4BF]">
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'প্রেস ও মিডিয়া কিট' : 'PRESS & MEDIA KIT'}</span>
              </p>
              <h2 className="font-display mt-1.5 text-[22px] font-extrabold text-[#F4F1EA] sm:text-[25px]">
                {lang === 'bn'
                  ? `${siteName} ব্র্যান্ড রিসোর্স`
                  : `${siteName} Brand Assets`}
              </h2>
              <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
                {lang === 'bn'
                  ? 'আর্টিকেল, ফিচার বা পার্টনারশিপের জন্য অফিসিয়াল রঙ, লোগো ও সংক্ষিপ্ত বায়ো।'
                  : 'Official brand colors, logo, and verified short bio for press and partner use.'}
              </p>
            </div>

            {contactEmail && (
              <button
                type="button"
                onClick={() => void handleCopy('press-email', contactEmail)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
              >
                <Mail className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                <span>{contactEmail}</span>
                {copiedId === 'press-email' ? (
                  <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#9AA7B0]" />
                )}
              </button>
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Brand Colors */}
            <div className={logoUrl ? 'lg:col-span-7' : 'lg:col-span-12'}>
              <h3 className="font-display text-[14.5px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'ব্র্যান্ড কালার প্যালেট' : 'Brand Color Palette'}
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {BRAND_MEDIA_SWATCHES.map((swatch) => {
                  const isCopied = copiedId === swatch.hex;
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => void handleCopy(swatch.hex, swatch.hex)}
                      className="flex cursor-pointer items-center gap-3 rounded-[14px] border border-white/[0.06] bg-[#0B0F14] p-2.5 text-left transition-colors hover:border-[#2DD4BF]/40"
                    >
                      <span
                        className="h-9 w-9 shrink-0 rounded-[10px] border border-white/[0.12]"
                        style={{ backgroundColor: swatch.hex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-[12.5px] font-bold text-[#F4F1EA]">
                          {isCopied ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : swatch.hex}
                        </p>
                        <p className="truncate text-[11px] text-[#9AA7B0]">{swatch.name}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Owner Logo Download (strictly shown when siteLogoUrl is set) */}
            {logoUrl && (
              <div className="rounded-[18px] border border-white/[0.06] bg-[#0B0F14] p-4 lg:col-span-5">
                <h3 className="font-display text-[14.5px] font-bold text-[#F4F1EA]">
                  {lang === 'bn' ? 'অফিসিয়াল লোগো' : 'Official Logo'}
                </h3>
                <div className="mt-3 flex h-24 items-center justify-center rounded-[12px] border border-white/[0.06] bg-[#12181F] p-3">
                  <img
                    src={logoUrl}
                    alt={`${siteName} Logo`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="max-h-16 max-w-full object-contain"
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={logoUrl}
                    download={`${siteName.toLowerCase()}-logo`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-accent inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[12px] px-3.5 text-[12.5px] font-bold text-[#0B0F14]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'লোগো ডাউনলোড' : 'Download Logo'}</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* 1-line Owner Press Bio (strictly shown when authored by owner) */}
          {bioText && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-white/[0.06] bg-[#0B0F14] p-4">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2DD4BF]">
                  {lang === 'bn' ? '১-লাইনের অফিশিয়াল বায়ো' : 'One-Line Official Bio'}
                </p>
                <p className="mt-1 text-[14px] leading-relaxed text-[#F4F1EA]">{bioText}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy('bio', bioText)}
                className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[12px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-3.5 text-[12.5px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
              >
                {copiedId === 'bio' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedId === 'bio'
                    ? lang === 'bn'
                      ? 'কপি হয়েছে'
                      : 'Copied'
                    : lang === 'bn'
                      ? 'বায়ো কপি'
                      : 'Copy Bio'}
                </span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
