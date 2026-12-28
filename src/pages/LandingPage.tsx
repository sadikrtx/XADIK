import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SceneBackdrop } from '../components/PageSceneShell';
import { ProjectMedia } from '../components/ProjectVisual';
import { WhatsAppIcon } from '../components/SocialIcons';
import {
  buildFaqJsonLd,
  buildProductJsonLd,
  StructuredData,
} from '../components/StructuredData';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { useSettings } from '../context/SettingsContext';
import { getCanonicalUrl, useSeo } from '../hooks/useSeo';
import {
  getPublishedLandingPageBySlug,
  subscribePublishedLandingPages,
  trackPublicEvent,
} from '../services/brandSeoService';
import type { LandingPage as LandingPageDoc } from '../types/brandSeoAnalytics';
import { buildWhatsAppLink, formatTaka } from '../utils/format';
import { formatSlugFallback } from '../utils/routeSeo';

const DEFAULT_WHATSAPP_URL = 'https://wa.me/8801887713212';

export function LandingPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const { products } = useProducts();
  const { openDemoModal } = useDemoBooking();

  const [fetched, setFetched] = useState<LandingPageDoc | null>(null);
  const [liveList, setLiveList] = useState<LandingPageDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  const normalizedSlug = slug.trim().toLowerCase();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFetched(null);

    void getPublishedLandingPageBySlug(normalizedSlug).then((docSnap) => {
      if (!active) return;
      setFetched(docSnap);
      setLoading(false);
    });

    const unsub = subscribePublishedLandingPages((items) => {
      if (!active) return;
      setLiveList(items);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [normalizedSlug]);

  const page = useMemo(() => {
    const liveMatch = liveList.find((p) => p.slug === normalizedSlug && p.published) ?? null;
    if (liveMatch) return liveMatch;
    return fetched && fetched.published ? fetched : null;
  }, [liveList, fetched, normalizedSlug]);

  const linkedProduct = useMemo(() => {
    if (!page?.linkedProductSlug) return null;
    const targetSlug = page.linkedProductSlug.trim().toLowerCase();
    return products.find((p) => p.active && p.slug === targetSlug) ?? null;
  }, [page, products]);

  const siteName = settings.siteName?.trim() || 'XADIK';
  const title = page
    ? lang === 'bn'
      ? page.heroTitleBn || page.heroTitleEn
      : page.heroTitleEn || page.heroTitleBn
    : '';
  const subtitle = page
    ? lang === 'bn'
      ? page.heroSubtitleBn || page.heroSubtitleEn
      : page.heroSubtitleEn || page.heroSubtitleBn
    : '';
  const seoDesc = page
    ? (lang === 'bn'
        ? page.seoDescriptionBn || page.heroSubtitleBn
        : page.seoDescriptionEn || page.heroSubtitleEn) || undefined
    : undefined;

  const lpFallbackTitle = formatSlugFallback(normalizedSlug);
  useSeo({
    title: page
      ? `${title} — ${siteName}`
      : loading && lpFallbackTitle
        ? `${lpFallbackTitle} — ${siteName}`
        : `${lang === 'bn' ? 'পেজ পাওয়া যায়নি' : 'Page Not Found'} — ${siteName}`,
    description: seoDesc,
    ogType: linkedProduct && linkedProduct.price > 0 ? 'product' : 'website',
  });

  useEffect(() => {
    if (!page) return;
    void trackPublicEvent({
      eventType: 'view',
      pagePath: `/lp/${page.slug}`,
      targetId: page.slug,
      targetLabel: page.heroTitleBn || page.slug,
      dedupeSessionKey: `lp-${page.slug}`,
    });
  }, [page]);

  const faqSchema = useMemo(() => {
    if (!page || page.faqs.length === 0) return null;
    return buildFaqJsonLd(
      page.faqs.map((item) => ({
        question: lang === 'bn' ? item.questionBn || item.questionEn : item.questionEn || item.questionBn,
        answer: lang === 'bn' ? item.answerBn || item.answerEn : item.answerEn || item.answerBn,
      }))
    );
  }, [page, lang]);

  const productSchema = useMemo(() => {
    if (!linkedProduct || !(linkedProduct.price > 0)) return null;
    return buildProductJsonLd(linkedProduct, {
      url: `${window.location.origin}/product/${linkedProduct.slug}`,
      siteName,
      description:
        (lang === 'bn' ? linkedProduct.taglineBn : linkedProduct.taglineEn) || linkedProduct.name,
    });
  }, [linkedProduct, siteName, lang]);

  if (loading && !page) {
    return (
      <div className="min-h-screen bg-[#0B0F14] pt-[96px] pb-24">
        <div className="mx-auto max-w-[1000px] space-y-6 px-4 sm:px-5" aria-hidden="true">
          <div className="h-6 w-40 animate-pulse rounded-full bg-[#12181F]" />
          <div className="h-12 w-3/4 animate-pulse rounded-xl bg-[#12181F]" />
          <div className="h-24 w-full animate-pulse rounded-[20px] bg-[#12181F]" />
        </div>
      </div>
    );
  }

  if (!page) {
    return (
      <div className="min-h-screen bg-[#0B0F14] pt-[112px] pb-24">
        <div className="mx-auto max-w-[540px] px-4 text-center sm:px-5">
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-8 sm:p-10">
            <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
              {lang === 'bn' ? 'ল্যান্ডিং পেজটি পাওয়া যায়নি' : 'Landing page not found'}
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#9AA7B0]">
              {lang === 'bn'
                ? 'এই লিংকটি এখনো পাবলিশ করা হয়নি অথবা সরানো হয়েছে।'
                : 'This landing page is either unpublished or unavailable.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/"
                className="bg-gradient-accent inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-[14.5px] font-bold text-[#0B0F14]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{lang === 'bn' ? 'হোমপেজে ফিরুন' : 'Back to Home'}</span>
              </Link>
              <Link
                to="/store"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[14px] border border-white/[0.12] bg-[#0B0F14] px-5 py-2.5 text-[14.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50"
              >
                <ShoppingBag className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                <span>{lang === 'bn' ? 'স্টোর দেখুন' : 'Browse Store'}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const audience =
    lang === 'bn'
      ? page.audienceTagBn || page.audienceTagEn
      : page.audienceTagEn || page.audienceTagBn;
  const problemTitle =
    lang === 'bn'
      ? page.problemTitleBn || page.problemTitleEn
      : page.problemTitleEn || page.problemTitleBn;
  const problemText =
    lang === 'bn'
      ? page.problemTextBn || page.problemTextEn
      : page.problemTextEn || page.problemTextBn;
  const solutionTitle =
    lang === 'bn'
      ? page.solutionTitleBn || page.solutionTitleEn
      : page.solutionTitleEn || page.solutionTitleBn;
  const solutionText =
    lang === 'bn'
      ? page.solutionTextBn || page.solutionTextEn
      : page.solutionTextEn || page.solutionTextBn;
  const ctaLabel =
    lang === 'bn'
      ? page.ctaLabelBn || page.ctaLabelEn || 'লাইভ ডেমো বুক করুন'
      : page.ctaLabelEn || page.ctaLabelBn || 'Book a Live Demo';

  const whatsappBase = settings.socials.whatsapp?.trim() || DEFAULT_WHATSAPP_URL;
  const whatsappHref =
    buildWhatsAppLink(
      whatsappBase,
      lang === 'bn'
        ? `হ্যালো, আমি "${title}" সম্পর্কে বিস্তারিত জানতে চাই (${getCanonicalUrl()})।`
        : `Hi, I would like to know more about "${title}" (${getCanonicalUrl()}).`
    ) || whatsappBase;

  const hasLinkedPrice = Boolean(linkedProduct && Number.isFinite(linkedProduct.price) && linkedProduct.price > 0);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[92px] pb-20 sm:pt-[108px] md:pb-28">
      <SceneBackdrop tone="teal" grid />
      <StructuredData id={`lp-faq-${page.slug}`} data={faqSchema} />
      <StructuredData id={`lp-product-${page.slug}`} data={productSchema} />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        {/* Hero Card */}
        <section className="glass-instrument glass-panel rounded-[26px] border border-white/[0.1] p-6 sm:p-10 lg:p-12">
          <div className="max-w-[780px]">
            {audience && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3.5 py-1 text-[12px] font-semibold text-[#2DD4BF]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{audience}</span>
              </span>
            )}

            <h1 className="font-display mt-4 text-[clamp(1.9rem,4.6vw,3.15rem)] font-extrabold leading-[1.15] text-[#F4F1EA] [text-wrap:balance]">
              {title}
            </h1>

            {subtitle && (
              <p className="mt-4 text-[16px] leading-[1.7] text-[#9AA7B0] sm:text-[18px]">
                {subtitle}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  void trackPublicEvent({
                    eventType: 'cta_click',
                    pagePath: `/lp/${page.slug}`,
                    targetId: page.slug,
                    targetLabel: ctaLabel,
                  });
                  openDemoModal(linkedProduct?.name || title);
                }}
                className="bg-gradient-accent inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-full px-7 py-3 text-[15px] font-bold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                <span>{ctaLabel}</span>
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void trackPublicEvent({
                    eventType: 'whatsapp_click',
                    pagePath: `/lp/${page.slug}`,
                    targetId: page.slug,
                    targetLabel: title,
                  });
                }}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-[14px] border border-white/[0.14] bg-[#0B0F14] px-6 py-3 text-[15px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                <span>{lang === 'bn' ? 'WhatsApp-এ কথা বলুন' : 'Chat on WhatsApp'}</span>
              </a>
            </div>
          </div>
        </section>

        {/* Problem & Solution Split */}
        {(problemText || solutionText) && (
          <section className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            {problemText && (
              <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 sm:p-7">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E9A426]/30 bg-[#E9A426]/10 text-[#E9A426]">
                  <AlertCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="font-display mt-4 text-[21px] font-extrabold text-[#F4F1EA]">
                  {problemTitle || (lang === 'bn' ? 'মূল সমস্যা' : 'The Challenge')}
                </h2>
                <p className="mt-2.5 text-[15px] leading-[1.75] text-[#9AA7B0] whitespace-pre-line">
                  {problemText}
                </p>
              </div>
            )}

            {solutionText && (
              <div className="rounded-[20px] border border-[#2DD4BF]/25 bg-[#12181F] p-6 sm:p-7">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/12 text-[#2DD4BF]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="font-display mt-4 text-[21px] font-extrabold text-[#F4F1EA]">
                  {solutionTitle || (lang === 'bn' ? 'সমাধান' : 'The Solution')}
                </h2>
                <p className="mt-2.5 text-[15px] leading-[1.75] text-[#9AA7B0] whitespace-pre-line">
                  {solutionText}
                </p>
              </div>
            )}
          </section>
        )}

        {/* Linked Real Product Highlight (strictly real price/data only) */}
        {linkedProduct && (
          <section className="mt-8 overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[14px] bg-[#0B0F14] sm:w-[210px]">
                <ProjectMedia name={linkedProduct.name} imageUrl={linkedProduct.imageUrl} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                    {lang === 'bn' ? 'সংশ্লিষ্ট প্রোডাক্ট' : 'Featured Solution'}
                  </span>
                  {hasLinkedPrice && (
                    <span className="rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2.5 py-0.5 text-[12px] font-bold text-[#E9A426] tabular-nums">
                      {formatTaka(linkedProduct.price)}
                    </span>
                  )}
                </div>

                <h2 className="font-display mt-2.5 text-[22px] font-extrabold text-[#F4F1EA]">
                  {linkedProduct.name}
                </h2>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#9AA7B0]">
                  {lang === 'bn'
                    ? linkedProduct.taglineBn || linkedProduct.taglineEn
                    : linkedProduct.taglineEn || linkedProduct.taglineBn}
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to={`/product/${linkedProduct.slug}`}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[14px] border border-[#2DD4BF]/40 bg-[#2DD4BF]/12 px-4 py-2 text-[13.5px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20"
                  >
                    <span>{lang === 'bn' ? 'প্রোডাক্ট বিস্তারিত দেখুন' : 'View Product Details'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* FAQ Accordion */}
        {page.faqs.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-[22px] font-extrabold text-[#F4F1EA] sm:text-[26px]">
              {lang === 'bn' ? 'সাধারণ প্রশ্নোত্তর' : 'Frequently Asked Questions'}
            </h2>
            <div className="mt-5 space-y-3">
              {page.faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                const q = lang === 'bn' ? faq.questionBn || faq.questionEn : faq.questionEn || faq.questionBn;
                const a = lang === 'bn' ? faq.answerBn || faq.answerEn : faq.answerEn || faq.answerBn;
                return (
                  <div
                    key={faq.id}
                    className="rounded-[18px] border border-white/[0.06] bg-[#12181F]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left text-[15px] font-bold text-[#F4F1EA] transition-colors hover:text-[#2DD4BF]"
                    >
                      <span>{q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#9AA7B0] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#2DD4BF]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-white/[0.06] px-5 pt-3.5 pb-4 text-[14.5px] leading-[1.7] text-[#9AA7B0] whitespace-pre-line">
                        {a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
