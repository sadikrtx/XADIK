import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  Clock,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MOTION_EASE, RevealBlock, useIsStaticMotion, WordMaskTitle } from '../components/MotionPrimitives';
import { SceneBackdrop } from '../components/PageSceneShell';
import { RoiCalculator } from '../components/RoiCalculator';
import { sanitizeExternalUrl, WhatsAppIcon } from '../components/SocialIcons';
import { useDemoBooking } from '../context/DemoBookingContext';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import { buildWhatsAppLink, formatTaka } from '../utils/format';

const DEFAULT_WHATSAPP_URL = 'https://wa.me/8801887713212';

export function ComparePayVerifyPage() {
  const { lang } = useLanguage();
  const { products } = useProducts();
  const { settings } = useSettings();
  const { openDemoModal } = useDemoBooking();
  const staticMotion = useIsStaticMotion();

  const product = useMemo(
    () => products.find((p) => p.slug === 'payverify-bd') ?? null,
    [products]
  );

  const siteName = settings.siteName?.trim() || 'XADIK';
  const hasPrice = Boolean(product && Number.isFinite(product.price) && product.price > 0);
  const priceDisplay = hasPrice && product ? formatTaka(product.price) : null;

  useSeo({
    title: `ম্যানুয়াল চেক বনাম PayVerify BD — Manual Payment Check vs PayVerify | ${siteName}`,
    description:
      'বাংলাদেশের অনলাইন ব্যবসার জন্য ম্যানুয়াল bKash/Nagad TrxID চেক বনাম PayVerify BD অটো-ভেরিফিকেশন তুলনা — সময়, ভুল TrxID ঝুঁকি, রাতের অর্ডার ও খরচ। Compare manual payment checks vs PayVerify BD.',
    image: product?.imageUrl || undefined,
  });

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp) || DEFAULT_WHATSAPP_URL;
  const whatsappHref =
    buildWhatsAppLink(
      whatsappBase,
      'হ্যালো XADIK, ম্যানুয়াল চেক বনাম PayVerify BD তুলনা দেখলাম — PayVerify BD নিয়ে বিস্তারিত জানতে চাই।'
    ) || whatsappBase;

  const comparisonRows = [
    {
      criteriaBn: 'সময়',
      criteriaEn: 'Time Spent',
      manualBn: 'প্রতিটি অর্ডারের SMS খুঁজে ম্যানুয়ালি TrxID ও টাকা মেলাতে সময় নষ্ট হয়।',
      manualEn: 'Staff manually search SMS inbox to match TrxID and amount for every order.',
      xadikBn: 'পেমেন্ট SMS আসার সাথে সাথেই সেকেন্ডের মধ্যে স্বয়ংক্রিয়ভাবে যাচাই হয়।',
      xadikEn: 'Automatically matches incoming payment SMS within seconds.',
    },
    {
      criteriaBn: 'ভুল TrxID',
      criteriaEn: 'Wrong / Fake TrxID',
      manualBn: 'তাড়াহুড়োয় ডুপ্লিকেট বা ফেক স্ক্রিনশট/TrxID চোখ এড়িয়ে যাওয়ার ঝুঁকি থাকে।',
      manualEn: 'Easy to miss duplicate TrxIDs or edited screenshots during rush hours.',
      xadikBn: 'প্রতিটি TrxID ও আসল অ্যামাউন্ট সিস্টেম মিলিয়ে দেখে — ডুপ্লিকেট বা ভুল আটকে দেয়।',
      xadikEn: 'Verifies exact TrxID and amount against real SMS — blocks duplicates and mismatches.',
    },
    {
      criteriaBn: 'রাতের অর্ডার',
      criteriaEn: 'Night Orders',
      manualBn: 'রাতে বা ছুটির সময় কেউ অনলাইনে না থাকলে অর্ডার কনফার্ম করতে সকাল পর্যন্ত অপেক্ষা।',
      manualEn: 'Customers wait until morning when nobody is awake to verify payments.',
      xadikBn: 'রাত ৩টা হোক বা ছুটির দিন — ২৪/৭ স্বয়ংক্রিয়ভাবে পেমেন্ট কনফার্ম হয়।',
      xadikEn: 'Confirms payments 24/7 automatically — even at 3 AM or on holidays.',
    },
    {
      criteriaBn: 'খরচ',
      criteriaEn: 'Cost',
      manualBn: 'অর্ডার বাড়ার সাথে সাথে শুধু পেমেন্ট চেক করার জন্য আলাদা সময় বা স্টাফ খরচ বাড়ে।',
      manualEn: 'Growing order volume demands more manual staff hours just to check SMS.',
      xadikBn: priceDisplay
        ? `স্পষ্ট নির্ধারিত মূল্য ${priceDisplay} — প্রতিদিনের ম্যানুয়াল চেকের বাড়তি শ্রম কমে।`
        : 'স্বচ্ছ মূল্য (দাম জানতে WhatsApp করুন বা ফ্রি ডেমো দেখুন) — ম্যানুয়াল শ্রম কমায়।',
      xadikEn: priceDisplay
        ? `Clear listed price ${priceDisplay} — cuts repetitive manual verification work.`
        : 'Transparent pricing (ask on WhatsApp or book a free demo) — eliminates repetitive checks.',
    },
  ];

  return (
    <article className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[88px] pb-0 sm:pt-[100px]">
      <SceneBackdrop tone="emerald" grid />
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 pb-16 sm:px-5 md:pb-24">
        <Link
          to="/product/payverify-bd"
          className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'bn' ? 'PayVerify BD প্রোডাক্ট পেজে ফিরুন' : 'Back to PayVerify BD'}</span>
        </Link>

        {/* Header */}
        <header className="mt-6 max-w-[780px]">
          <p className="inline-flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#2DD4BF]">
            <span aria-hidden="true" className="h-px w-5 bg-[#2DD4BF]/60" />
            <span>{lang === 'bn' ? 'স্বচ্ছ তুলনা' : 'HONEST COMPARISON'}</span>
          </p>
          <WordMaskTitle
            text={
              lang === 'bn'
                ? 'ম্যানুয়াল পেমেন্ট চেক বনাম PayVerify BD'
                : 'Manual Payment Check vs PayVerify BD'
            }
            as="h1"
            delay={0.04}
            className="font-display mt-3.5 text-[clamp(1.9rem,4.5vw,3.1rem)] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]"
          />
          <p className="mt-3 text-[15.5px] leading-[1.7] text-[#9AA7B0]">
            {lang === 'bn'
              ? 'প্রতিদিন bKash বা Nagad TrxID হাতে মিলিয়ে দেখা আর অটোমেটেড ভেরিফিকেশনের বাস্তব পার্থক্য দেখুন — কোনো বাড়িয়ে বলা দাবি ছাড়া।'
              : 'See the real workflow difference between checking bKash/Nagad TrxIDs by hand and automating verification — with zero inflated claims.'}
          </p>
        </header>

        {/* Two-Column Summary Cards */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Manual Side */}
          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'ম্যানুয়াল পেমেন্ট চেক' : 'Manual Payment Check'}
              </h2>
              <span className="rounded-full border border-white/[0.10] bg-[#0B0F14] px-3 py-1 text-[11.5px] font-semibold text-[#9AA7B0]">
                {lang === 'bn' ? 'পুরোনো পদ্ধতি' : 'Traditional'}
              </span>
            </div>
            <ul className="mt-5 space-y-3.5">
              {comparisonRows.map((row) => (
                <li key={row.criteriaEn} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F87171]/15 text-[#F87171]">
                    <X className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                  <div className="text-[14px] leading-relaxed text-[#9AA7B0]">
                    <strong className="font-semibold text-[#F4F1EA]">
                      {lang === 'bn' ? row.criteriaBn : row.criteriaEn}:
                    </strong>{' '}
                    {lang === 'bn' ? row.manualBn : row.manualEn}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* PayVerify Side — Gradient Border + "স্মার্ট পছন্দ" Badge */}
          <section className="rounded-[20px] bg-gradient-to-br from-[#2DD4BF] via-[#22D3EE]/70 to-[#2DD4BF]/25 p-[1.5px] shadow-[0_18px_52px_rgba(45,212,191,0.14)]">
            <div className="flex h-full flex-col justify-between rounded-[19px] bg-[#12181F] p-6 sm:p-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-[20px] font-extrabold text-[#F4F1EA]">
                    PayVerify BD
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E9A426] px-3 py-1 text-[11.5px] font-extrabold text-[#0B0F14]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'স্মার্ট পছন্দ' : 'Smart Choice'}</span>
                  </span>
                </div>

                {priceDisplay && (
                  <p className="font-display mt-3 text-[24px] font-extrabold text-[#E9A426] tabular-nums">
                    {priceDisplay}
                  </p>
                )}

                <ul className="mt-5 space-y-3.5">
                  {comparisonRows.map((row, idx) => (
                    <motion.li
                      key={row.criteriaEn}
                      initial={staticMotion ? false : { opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{
                        duration: staticMotion ? 0 : 0.34,
                        delay: staticMotion ? 0 : idx * 0.06,
                        ease: MOTION_EASE,
                      }}
                      className="flex items-start gap-3"
                    >
                      <motion.span
                        initial={staticMotion ? false : { scale: 0.5, opacity: 0 }}
                        whileInView={{ scale: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{
                          duration: staticMotion ? 0 : 0.28,
                          delay: staticMotion ? 0 : idx * 0.06 + 0.06,
                          ease: MOTION_EASE,
                        }}
                        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/18 text-[#2DD4BF]"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                      </motion.span>
                      <div className="text-[14px] leading-relaxed text-[#F4F1EA]/90">
                        <strong className="font-semibold text-[#F4F1EA]">
                          {lang === 'bn' ? row.criteriaBn : row.criteriaEn}:
                        </strong>{' '}
                        {lang === 'bn' ? row.xadikBn : row.xadikEn}
                      </div>
                    </motion.li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                {hasPrice && product ? (
                  <Link
                    to={`/checkout/${product.slug}`}
                    className="bg-gradient-accent inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14.5px] font-bold text-[#0B0F14]"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span>{lang === 'bn' ? 'এখনই শুরু করুন' : 'Get Started'}</span>
                  </Link>
                ) : (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gradient-accent inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14.5px] font-bold text-[#0B0F14]"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>{lang === 'bn' ? 'WhatsApp-এ জিজ্ঞেস করুন' : 'Ask on WhatsApp'}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => openDemoModal('PayVerify BD')}
                  className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#2DD4BF]/40 bg-[#0B0F14] px-5 py-2.5 text-[14px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                >
                  <CalendarCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'ফ্রি ডেমো' : 'Free Demo'}</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Structured Comparison Table */}
        <RevealBlock>
          <section className="mt-10 overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F]">
            <div className="border-b border-white/[0.06] px-5 py-4 sm:px-6">
              <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'বিষয়ভিত্তিক তুলনা টেবিল' : 'Side-by-Side Breakdown'}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-white/[0.06] bg-[#0B0F14]/70 text-[12.5px] uppercase tracking-[0.06em] text-[#9AA7B0]">
                    <th className="px-5 py-3.5 font-semibold">
                      {lang === 'bn' ? 'বিষয়' : 'Criteria'}
                    </th>
                    <th className="px-5 py-3.5 font-semibold">
                      {lang === 'bn' ? 'ম্যানুয়াল চেক' : 'Manual Check'}
                    </th>
                    <th className="bg-[#2DD4BF]/[0.07] px-5 py-3.5 font-semibold text-[#2DD4BF]">
                      PayVerify BD
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {comparisonRows.map((row, idx) => (
                    <motion.tr
                      key={row.criteriaEn}
                      initial={staticMotion ? false : { opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: staticMotion ? 0 : 0.34,
                        delay: staticMotion ? 0 : idx * 0.06,
                        ease: MOTION_EASE,
                      }}
                    >
                      <td className="px-5 py-4 font-display font-bold text-[#F4F1EA]">
                        {lang === 'bn' ? row.criteriaBn : row.criteriaEn}
                      </td>
                      <td className="px-5 py-4 text-[#9AA7B0]">
                        {lang === 'bn' ? row.manualBn : row.manualEn}
                      </td>
                      <td className="bg-[#2DD4BF]/[0.05] px-5 py-4 font-medium text-[#F4F1EA]">
                        {lang === 'bn' ? row.xadikBn : row.xadikEn}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </RevealBlock>

        {/* Reuse PayVerify Honest ROI Calculator */}
        <div className="mt-12">
          <RoiCalculator variant="card" mode="payverify" />
        </div>

        {/* Cross-link to XADIK AI Compare */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            <p className="text-[14.5px] text-[#F4F1EA]">
              {lang === 'bn'
                ? 'কাস্টমার ইনবক্স অটোমেশনও দেখতে চান?'
                : 'Also comparing customer support automation?'}
            </p>
          </div>
          <Link
            to="/compare/xadik-ai"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#2DD4BF]/40 bg-[#0B0F14] px-4 py-2 text-[13.5px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/10"
          >
            <span>
              {lang === 'bn' ? 'মডারেটর বনাম XADIK AI দেখুন →' : 'Compare Moderator vs XADIK AI →'}
            </span>
          </Link>
        </div>
      </div>

      {/* Mobile Sticky Bottom CTA Bar */}
      <div className="sticky bottom-0 z-30 border-t border-white/[0.08] bg-[#0B0F14]/96 px-4 py-3 lg:hidden">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-[14px] font-bold text-[#F4F1EA]">
              PayVerify BD
            </p>
            <p className="truncate text-[12px] text-[#E9A426]">
              {priceDisplay || (lang === 'bn' ? 'ফ্রি ডেমো দেখুন' : 'Book a free demo')}
            </p>
          </div>
          {hasPrice && product ? (
            <Link
              to={`/checkout/${product.slug}`}
              className="bg-gradient-accent inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-5 py-2 text-[13.5px] font-bold text-[#0B0F14]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'শুরু করুন' : 'Buy Now'}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openDemoModal('PayVerify BD')}
              className="bg-gradient-accent inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-[13.5px] font-bold text-[#0B0F14]"
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'bn' ? 'ফ্রি ডেমো' : 'Free Demo'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
