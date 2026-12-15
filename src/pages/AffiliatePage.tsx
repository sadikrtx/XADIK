import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Gift,
  Link2,
  QrCode,
  ShieldCheck,
  Share2,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import {
  hasOwnerConfiguredReferralRates,
  resolveCategoryCommissionRule,
} from '../types/growthCampaigns';
import { DEFAULT_REFERRAL_SETTINGS } from '../types/settings';
import { formatTaka } from '../utils/format';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function AffiliatePage() {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();

  const siteName = settings.siteName?.trim() || 'XADIK';
  const refCfg = settings.referralSettings ?? DEFAULT_REFERRAL_SETTINGS;
  const ratesMeta = hasOwnerConfiguredReferralRates(refCfg);
  const defaultRule = resolveCategoryCommissionRule('own', refCfg);
  const categoryEntries = Object.entries(refCfg.categoryCommissions ?? {}).filter(
    ([, rule]) => Number(rule?.value || 0) > 0
  );

  useSeo({
    title:
      lang === 'bn'
        ? `অ্যাফিলিয়েট ও রেফারেল প্রোগ্রাম — ${siteName}`
        : `Affiliate & Referral Program — ${siteName}`,
    description:
      lang === 'bn'
        ? `${siteName} ডিজিটাল প্রোডাক্ট শেয়ার করে রেফারেল আয় ও ওয়ালেট পেআউট নিন।`
        : `Share ${siteName} digital products and track referrals in your client portal.`,
  });

  const steps =
    lang === 'bn'
      ? [
          {
            icon: Link2,
            title: '১. নিজের রেফারেল লিংক ও QR নিন',
            desc: 'ক্লায়েন্ট পোর্টালে সাইন-ইন করলেই আপনার ইউনিক রেফারেল কোড, লিংক ও QR কোড তৈরি হয়ে যায়।',
          },
          {
            icon: Share2,
            title: '২. বন্ধু বা ক্লায়েন্টের সাথে শেয়ার করুন',
            desc: 'WhatsApp, Facebook বা সরাসরি লিংকের মাধ্যমে শেয়ার করলে ৩০ দিন পর্যন্ত রেফারেল ট্র্যাক থাকে।',
          },
          {
            icon: Wallet,
            title: '৩. অর্ডার কনফার্ম হলে ওয়ালেট থেকে তুলুন',
            desc: 'পেইড অর্ডারের কমিশন ওয়ালেটে যুক্ত হয় এবং অনুমোদনের পর bKash/Nagad-এ পেআউট রিকোয়েস্ট করা যায়।',
          },
        ]
      : [
          {
            icon: Link2,
            title: '1. Get Your Unique Link & QR',
            desc: 'Sign in to the Client Portal to access your personal referral code, link, and QR code.',
          },
          {
            icon: Share2,
            title: '2. Share With Your Network',
            desc: 'Visitors using your link are attributed for 30 days with transparent, fraud-safe tracking.',
          },
          {
            icon: Wallet,
            title: '3. Track & Withdraw',
            desc: 'Approved commissions on paid orders can be withdrawn via bKash or Nagad right from your portal.',
          },
        ];

  return (
    <div className="min-h-screen bg-[#0B0F14] pt-[92px] pb-24 sm:pt-[108px]">
      <div className="mx-auto w-full max-w-[1040px] px-4 sm:px-5">
        <motion.header
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_CURVE }}
          className="max-w-[720px]"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-[#12181F] px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'অ্যাফিলিয়েট প্রোগ্রাম' : 'Affiliate Program'}</span>
          </span>

          <h1 className="font-display mt-4 text-[clamp(1.9rem,4.5vw,2.75rem)] font-extrabold leading-[1.14] tracking-[-0.02em] text-[#F4F1EA]">
            {lang === 'bn'
              ? 'শেয়ার করুন, রেফার করুন এবং পোর্টাল থেকে আয় ট্র্যাক করুন'
              : 'Share Digital Products & Track Referrals in One Place'}
          </h1>

          <p className="mt-3 text-[15.5px] leading-[1.7] text-[#9AA7B0]">
            {lang === 'bn'
              ? `${siteName}-এর প্রতিটি ক্রেতা বা অংশীদার পোর্টাল থেকে ইউনিক রেফারেল লিংক ও QR কোড পাবেন।`
              : `Every signed-in user in ${siteName} Client Portal gets a personal referral link and QR code.`}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/portal"
              className="bg-gradient-accent inline-flex min-h-[48px] items-center gap-2 rounded-full px-6 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span>{lang === 'bn' ? 'পোর্টালে গিয়ে আপনার লিংক নিন' : 'Get Your Link in Portal'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/store"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-[14px] border border-white/[0.1] bg-[#12181F] px-5 text-[14.5px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
            >
              <span>{lang === 'bn' ? 'স্টোর দেখুন' : 'Browse Store'}</span>
            </Link>
          </div>
        </motion.header>

        {/* 3-Step Guide */}
        <section className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="font-display mt-4 text-[17px] font-bold text-[#F4F1EA]">
                  {step.title}
                </h2>
                <p className="mt-2 text-[14px] leading-[1.65] text-[#9AA7B0]">{step.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Honest Owner-Configured Rates Card (never invents percentages if owner hasn't set any) */}
        <section className="mt-8 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-6 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-[19px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'কমিশন ও ক্রেতা ডিসকাউন্ট নীতি' : 'Commission & Buyer Discount Terms'}
              </h2>
              <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
                {lang === 'bn'
                  ? 'সব হার সরাসরি সাইট ওনার কর্তৃক নির্ধারিত।'
                  : 'All rates are set directly by the store owner.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-3 py-1 text-[12px] font-semibold text-[#2DD4BF]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? '৩০ দিনের ট্র্যাকিং + সেলফ-রেফারেল ব্লক' : '30-Day Attribution'}</span>
            </span>
          </div>

          {!refCfg.enabled ? (
            <div className="mt-5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/75 p-4 text-[14px] text-[#9AA7B0]">
              {lang === 'bn'
                ? 'রেফারেল কমিশন সুবিধাটি বর্তমানে ওনার দ্বারা বন্ধ রাখা হয়েছে।'
                : 'Referral commission payouts are currently paused by the store owner.'}
            </div>
          ) : !ratesMeta.anyConfigured ? (
            <div className="mt-5 rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/75 p-4 text-[14px] leading-relaxed text-[#9AA7B0]">
              {lang === 'bn'
                ? 'অ্যাফিলিয়েট লিংক ও ভিজিট/অর্ডার ট্র্যাকিং চালু আছে; ওনার এখনো নির্দিষ্ট কমিশন বা ডিসকাউন্ট হার নির্ধারণ করেননি।'
                : 'Referral link & order tracking is active; the owner has not set commission or discount rates yet.'}
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {ratesMeta.hasCommissionRate && (
                <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/75 p-4">
                  <p className="text-[12px] font-medium text-[#9AA7B0]">
                    {lang === 'bn' ? 'ডিফল্ট কমিশন' : 'Default Commission'}
                  </p>
                  <p className="font-display mt-1 text-[22px] font-extrabold text-[#E9A426] tabular-nums">
                    {defaultRule.type === 'fixed'
                      ? formatTaka(defaultRule.value)
                      : `${defaultRule.value}%`}
                  </p>
                </div>
              )}

              {ratesMeta.hasBuyerDiscount && (
                <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/75 p-4">
                  <p className="text-[12px] font-medium text-[#9AA7B0]">
                    {lang === 'bn' ? 'রেফারেল ক্রেতা ছাড়' : 'Referred Buyer Discount'}
                  </p>
                  <p className="font-display mt-1 text-[22px] font-extrabold text-[#2DD4BF] tabular-nums">
                    {refCfg.buyerDiscountType === 'fixed'
                      ? formatTaka(refCfg.buyerDiscountValue)
                      : `${refCfg.buyerDiscountValue}%`}
                  </p>
                </div>
              )}

              <div className="rounded-[14px] border border-white/[0.06] bg-[#0B0F14]/75 p-4">
                <p className="text-[12px] font-medium text-[#9AA7B0]">
                  {lang === 'bn' ? 'ন্যূনতম পেআউট' : 'Minimum Payout'}
                </p>
                <p className="font-display mt-1 text-[22px] font-extrabold text-[#F4F1EA] tabular-nums">
                  {formatTaka(refCfg.minPayoutAmount)}
                </p>
              </div>
            </div>
          )}

          {refCfg.enabled && categoryEntries.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {categoryEntries.map(([cat, rule]) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.08] bg-[#0B0F14] px-3 py-1.5 text-[12.5px] text-[#F4F1EA]"
                >
                  <Gift className="h-3.5 w-3.5 text-[#E9A426]" />
                  <span>{cat}:</span>
                  <strong className="text-[#E9A426]">
                    {rule.type === 'fixed' ? formatTaka(rule.value) : `${rule.value}%`}
                  </strong>
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-4 text-[12.5px] text-[#9AA7B0]">
            <span className="inline-flex items-center gap-1.5">
              <QrCode className="h-4 w-4 text-[#2DD4BF]" />
              <span>{lang === 'bn' ? 'পোর্টালে QR কোড ও WhatsApp শেয়ার রেডি আছে' : 'QR code & instant share inside Client Portal'}</span>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
