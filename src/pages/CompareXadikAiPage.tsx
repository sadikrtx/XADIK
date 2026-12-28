import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bot,
  CalendarCheck,
  Check,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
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

export function CompareXadikAiPage() {
  const { lang } = useLanguage();
  const { products } = useProducts();
  const { settings } = useSettings();
  const { openDemoModal } = useDemoBooking();
  const staticMotion = useIsStaticMotion();

  // Strictly starts at 0 — visitor enters their own salary figure
  const [visitorSalary, setVisitorSalary] = useState<number>(0);

  const product = useMemo(
    () => products.find((p) => p.slug === 'xadik-ai') ?? null,
    [products]
  );

  const siteName = settings.siteName?.trim() || 'XADIK';
  const hasPrice = Boolean(product && Number.isFinite(product.price) && product.price > 0);
  const priceDisplay = hasPrice && product ? formatTaka(product.price) : null;

  useSeo({
    title: `হিউম্যান মডারেটর বনাম XADIK AI — Human Moderator vs XADIK AI | ${siteName}`,
    description:
      '২৪/৭ সাপোর্ট, খরচ, রিপ্লাই গতি এবং ছুটি — হিউম্যান মডারেটর বনাম XADIK AI কাস্টমার এজেন্টের বাস্তব ও সৎ তুলনা। Compare human moderator vs XADIK AI.',
    image: product?.imageUrl || undefined,
  });

  const whatsappBase = sanitizeExternalUrl(settings.socials.whatsapp) || DEFAULT_WHATSAPP_URL;
  const whatsappHref =
    buildWhatsAppLink(
      whatsappBase,
      visitorSalary > 0
        ? `হ্যালো XADIK, মডারেটর (৳${visitorSalary}/মাস) বনাম XADIK AI তুলনা দেখলাম — XADIK AI নিয়ে বিস্তারিত জানতে চাই।`
        : 'হ্যালো XADIK, হিউম্যান মডারেটর বনাম XADIK AI তুলনা দেখলাম — XADIK AI নিয়ে বিস্তারিত জানতে চাই।'
    ) || whatsappBase;

  const humanCostTextBn =
    visitorSalary > 0
      ? `আপনার দেওয়া হিসাব অনুযায়ী প্রতি মাসে ${formatTaka(visitorSalary)} বেতন (১ বছরে ${formatTaka(visitorSalary * 12)})।`
      : 'উপরে আপনার মডারেটরের মাসিক বেতন বসালে এখানে সরাসরি হিসাব দেখাবে (কোনো অনুমান নয়)।';

  const humanCostTextEn =
    visitorSalary > 0
      ? `Based on your input: ${formatTaka(visitorSalary)}/month (${formatTaka(visitorSalary * 12)}/year).`
      : 'Enter your own monthly moderator salary above to see your real cost figure (zero guesswork).';

  const comparisonRows = [
    {
      criteriaBn: '২৪/৭ সাপোর্ট',
      criteriaEn: '24/7 Coverage',
      humanBn: 'একজন মডারেটর সাধারণত ৮–১০ ঘণ্টা কাজ করতে পারেন; রাতে মেসেজ জমে থাকে।',
      humanEn: 'One moderator typically covers 8–10 hours; late-night messages wait until morning.',
      xadikBn: 'দিন-রাত ২৪ ঘণ্টা তাৎক্ষণিক উত্তর দেয়, আর জটিল প্রশ্ন মানুষের কাছে হ্যান্ডঅফ করে।',
      xadikEn: 'Answers instantly 24/7 and hands off nuanced or sensitive queries to a human.',
    },
    {
      criteriaBn: 'খরচ',
      criteriaEn: 'Cost',
      humanBn: humanCostTextBn,
      humanEn: humanCostTextEn,
      xadikBn: priceDisplay
        ? `XADIK AI নির্ধারিত মূল্য ${priceDisplay} — নিয়মিত রিপিটেটিভ প্রশ্নগুলো অটোমেট করে।`
        : 'স্বচ্ছ প্ল্যান (দাম জানতে WhatsApp করুন বা ফ্রি ডেমো বুক করুন) — রিপিটেটিভ কাজের চাপ কমায়।',
      xadikEn: priceDisplay
        ? `XADIK AI listed price ${priceDisplay} — automates repetitive customer questions.`
        : 'Transparent setup (ask on WhatsApp or book a demo) — cuts repetitive inbox load.',
    },
    {
      criteriaBn: 'গতি',
      criteriaEn: 'Reply Speed',
      humanBn: 'একসাথে অনেক মেসেজ এলে প্রতিটি কাস্টমারকে উত্তর দিতে কয়েক মিনিট থেকে ঘণ্টা লাগে।',
      humanEn: 'During peak traffic, replies can slow down from minutes to hours.',
      xadikBn: 'একসাথে বহু কাস্টমারের মেসেজে কয়েক সেকেন্ডেই বাংলা/ইংরেজিতে উত্তর দেয়।',
      xadikEn: 'Replies simultaneously to many customers within seconds in Bangla or English.',
    },
    {
      criteriaBn: 'ছুটি',
      criteriaEn: 'Leave & Holidays',
      humanBn: 'সাপ্তাহিক ছুটি, ঈদ বা অসুস্থতার সময় ইনবক্স সামলানো কঠিন হয়ে পড়ে।',
      humanEn: 'Weekends, holidays, or sick leave leave gaps in inbox coverage.',
      xadikBn: 'কোনো ছুটি বা বিরতি নেই — ঈদ, শুক্রবার ও গভীর রাতেও একই গতিতে সচল।',
      xadikEn: 'No holidays or downtime — stays active on Fridays, Eid, and overnight.',
    },
  ];

  return (
    <article className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[88px] pb-0 sm:pt-[100px]">
      <SceneBackdrop tone="cyan" grid />
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 pb-16 sm:px-5 md:pb-24">
        <Link
          to="/product/xadik-ai"
          className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'bn' ? 'XADIK AI প্রোডাক্ট পেজে ফিরুন' : 'Back to XADIK AI'}</span>
        </Link>

        {/* Header */}
        <header className="mt-6 max-w-[780px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-[#12181F] px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#2DD4BF]">
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'স্বচ্ছ তুলনা' : 'HONEST COMPARISON'}</span>
          </span>
          <WordMaskTitle
            text={
              lang === 'bn'
                ? 'হিউম্যান মডারেটর বনাম XADIK AI'
                : 'Human Moderator vs XADIK AI'
            }
            as="h1"
            delay={0.04}
            className="font-display mt-4 text-[clamp(1.85rem,4.4vw,2.9rem)] font-extrabold leading-[1.15] text-[#F4F1EA] [text-wrap:balance]"
          />
          <p className="mt-3 text-[15.5px] leading-[1.7] text-[#9AA7B0]">
            {lang === 'bn'
              ? 'মানুষের সহানুভূতি ও কাস্টম ডিলের বিকল্প নেই — তবে প্রতিদিনের একই প্রশ্ন ও রাতের ইনবক্স সামলাতে XADIK AI কীভাবে আপনার টিমকে হালকা করে, নিজের হিসাব দিয়েই যাচাই করুন।'
              : 'Human empathy is irreplaceable for complex deals — test with your own numbers how XADIK AI handles 24/7 repetitive inbox questions alongside your team.'}
          </p>
        </header>

        {/* Visitor's Own Salary Input Card (Starts at 0 — zero invented salary) */}
        <div className="mt-8 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <label
                htmlFor="compare-ai-salary"
                className="font-display block text-[16px] font-bold text-[#F4F1EA]"
              >
                {lang === 'bn'
                  ? 'আপনার মডারেটরের মাসিক বেতন বসান (ঐচ্ছিক, আপনার নিজস্ব হিসাব)'
                  : 'Enter your monthly moderator salary (optional, your own figure)'}
              </label>
              <p className="mt-1 text-[13px] text-[#9AA7B0]">
                {lang === 'bn'
                  ? 'আমরা কোনো বেতন অনুমান করি না — ০-এর বেশি মান দিলে নিচের তুলনায় আপনার হিসাব দেখাবে।'
                  : 'We never assume a salary — enter a value above 0 to compare with your real cost.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display text-[18px] font-bold text-[#E9A426]">৳</span>
              <input
                id="compare-ai-salary"
                data-testid="compare-ai-salary-input"
                type="number"
                min={0}
                max={200000}
                step={500}
                value={visitorSalary}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVisitorSalary(Number.isFinite(val) && val >= 0 ? Math.min(200000, Math.round(val)) : 0);
                }}
                className="min-h-[46px] w-[140px] rounded-[12px] border border-white/[0.12] bg-[#0B0F14] px-3.5 py-2 text-right font-display text-[17px] font-bold text-[#F4F1EA] tabular-nums focus:border-[#2DD4BF] focus:outline-none"
              />
              <span className="text-[13px] text-[#9AA7B0]">
                {lang === 'bn' ? '/মাস' : '/mo'}
              </span>
            </div>
          </div>
        </div>

        {/* Two-Column Summary Cards */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Human Moderator Side */}
          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[20px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'শুধু হিউম্যান মডারেটর' : 'Human Moderator Only'}
              </h2>
              <span className="rounded-full border border-white/[0.10] bg-[#0B0F14] px-3 py-1 text-[11.5px] font-semibold text-[#9AA7B0]">
                {lang === 'bn' ? 'ম্যানুয়াল ইনবক্স' : 'Manual Inbox'}
              </span>
            </div>
            {visitorSalary > 0 && (
              <p className="font-display mt-3 text-[22px] font-extrabold text-[#F4F1EA] tabular-nums">
                {formatTaka(visitorSalary)}
                <span className="ml-1 text-[13px] font-normal text-[#9AA7B0]">
                  {lang === 'bn' ? '/মাস' : '/month'}
                </span>
              </p>
            )}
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
                    {lang === 'bn' ? row.humanBn : row.humanEn}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* XADIK AI Side — Gradient Border + "স্মার্ট পছন্দ" Badge */}
          <section className="rounded-[20px] bg-gradient-to-br from-[#2DD4BF] via-[#22D3EE]/70 to-[#2DD4BF]/25 p-[1.5px] shadow-[0_18px_52px_rgba(45,212,191,0.14)]">
            <div className="flex h-full flex-col justify-between rounded-[19px] bg-[#12181F] p-6 sm:p-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-[20px] font-extrabold text-[#F4F1EA]">
                    XADIK AI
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
                  onClick={() => openDemoModal('XADIK AI')}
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
                      {lang === 'bn' ? 'হিউম্যান মডারেটর' : 'Human Moderator'}
                    </th>
                    <th className="bg-[#2DD4BF]/[0.07] px-5 py-3.5 font-semibold text-[#2DD4BF]">
                      XADIK AI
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
                        {lang === 'bn' ? row.humanBn : row.humanEn}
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

        {/* Reuse XADIK AI Honest ROI Calculator */}
        <div className="mt-12">
          <RoiCalculator variant="card" mode="xadik-ai" />
        </div>

        {/* Cross-link to PayVerify Compare */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
          <p className="text-[14.5px] text-[#F4F1EA]">
            {lang === 'bn'
              ? 'পেমেন্ট ভেরিফিকেশন অটোমেশনও তুলনা করে দেখতে চান?'
              : 'Want to compare payment verification automation too?'}
          </p>
          <Link
            to="/compare/payverify"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#2DD4BF]/40 bg-[#0B0F14] px-4 py-2 text-[13.5px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/10"
          >
            <span>
              {lang === 'bn'
                ? 'ম্যানুয়াল চেক বনাম PayVerify দেখুন →'
                : 'Compare Manual vs PayVerify →'}
            </span>
          </Link>
        </div>
      </div>

      {/* Mobile Sticky Bottom CTA Bar */}
      <div className="sticky bottom-0 z-30 border-t border-white/[0.08] bg-[#0B0F14]/96 px-4 py-3 lg:hidden">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-[14px] font-bold text-[#F4F1EA]">XADIK AI</p>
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
              onClick={() => openDemoModal('XADIK AI')}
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
