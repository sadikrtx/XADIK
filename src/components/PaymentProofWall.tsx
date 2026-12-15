import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { subscribeToPublicPaymentProofs } from '../services/proofMetricsService';
import {
  formatRelativeTimeLocalized,
  type PaymentProof,
} from '../types/proofAndUpdates';
import { formatTaka } from '../utils/format';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function formatMethodLabel(method: PaymentProof['paymentMethod']): string {
  switch (method) {
    case 'bkash':
      return 'bKash';
    case 'nagad':
      return 'Nagad';
    case 'rocket':
      return 'Rocket';
    case 'upay':
      return 'Upay';
    default:
      return 'Verified';
  }
}

export interface PaymentProofWallProps {
  variant: 'home' | 'store';
}

export function PaymentProofWall({ variant }: PaymentProofWallProps) {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();

  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [paused, setPaused] = useState(false);

  const isWallEnabled = settings.paymentProofWallEnabled !== false;

  useEffect(() => {
    if (!isWallEnabled) {
      setProofs([]);
      return;
    }
    const unsub = subscribeToPublicPaymentProofs(setProofs);
    return () => unsub();
  }, [isWallEnabled]);

  // Zero real visible paid orders OR owner disabled -> strictly hidden, never fake proofs
  if (!isWallEnabled || proofs.length === 0) {
    return null;
  }

  const privacyNote =
    lang === 'bn'
      ? 'ক্রেতাদের গোপনীয়তা রক্ষায় শুধু প্রথম নাম ও নম্বরের শেষ ৪ ডিজিট দেখানো হয় — কখনো সম্পূর্ণ নম্বর প্রকাশ করা হয় না।'
      : 'For buyer privacy, only the first name and last 4 digits are shown — full phone numbers are never published.';

  if (variant === 'store') {
    return (
      <section
        aria-label={lang === 'bn' ? 'আসল পেমেন্ট প্রমাণ' : 'Real Payment Proofs'}
        className="mb-8 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-4 sm:p-5"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <h2 className="font-display text-[15px] font-bold text-[#F4F1EA]">
              {lang === 'bn' ? 'আসল পেমেন্ট, আসল প্রমাণ' : 'Real Payments, Real Proof'}
            </h2>
          </div>
          <span className="text-[12px] text-[#9AA7B0]">
            {lang === 'bn' ? 'সাম্প্রতিক ভেরিফায়েড অর্ডার' : 'Recent verified orders'}
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1">
          {proofs.slice(0, 12).map((proof, idx) => (
            <motion.article
              key={proof.id}
              initial={prefersReducedMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: 14 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.35,
                delay: prefersReducedMotion || paused ? 0 : Math.min(idx * 0.05, 0.25),
                ease: EASE_CURVE,
              }}
              className="w-[248px] shrink-0 rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/85 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{formatMethodLabel(proof.paymentMethod)}</span>
                </span>
                <span className="font-display text-[15px] font-extrabold tabular-nums text-[#E9A426]">
                  {formatTaka(proof.amount)}
                </span>
              </div>
              <p className="mt-2 truncate text-[13.5px] font-semibold text-[#F4F1EA]">
                {proof.productName}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11.5px] text-[#9AA7B0]">
                <span className="truncate font-medium text-[#F4F1EA]/85">{proof.maskedBuyer}</span>
                <span className="shrink-0">
                  {formatRelativeTimeLocalized(proof.paidAt, lang)}
                </span>
              </div>
            </motion.article>
          ))}
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-[#9AA7B0]/85">
          <Lock className="h-3 w-3 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
          <span>{privacyNote}</span>
        </p>
      </section>
    );
  }

  return (
    <section
      id="payment-proofs"
      aria-labelledby="payment-proofs-heading"
      className="relative py-[56px] md:py-[96px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        <motion.header
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: EASE_CURVE }}
          className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between"
        >
          <div className="max-w-[640px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.06] bg-[#12181F] px-[14px] py-[6px] text-[12px] font-semibold tracking-[0.06em] uppercase text-[#2DD4BF]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'ভেরিফায়েড অর্ডার ফিড' : 'Verified Order Feed'}</span>
            </span>
            <h2
              id="payment-proofs-heading"
              className="font-display mt-3.5 text-[clamp(1.65rem,3.6vw,2.45rem)] font-extrabold leading-[1.18] text-[#F4F1EA]"
            >
              {lang === 'bn' ? 'আসল পেমেন্ট, আসল প্রমাণ' : 'Real Payments, Real Proof'}
            </h2>
            <p className="mt-2 text-[15px] leading-[1.7] text-[#9AA7B0]">
              {lang === 'bn'
                ? 'সম্পন্ন হওয়া আসল পেমেন্ট ও ডেলিভারি অর্ডার থেকে সরাসরি তৈরি — কোনো বানানো রিভিউ বা ডেমো কার্ড নয়।'
                : 'Generated directly from completed real paid orders — never mocked or fabricated.'}
            </p>
          </div>
          {paused && (
            <span className="self-start text-[12px] text-[#9AA7B0]/80 md:self-end">
              {lang === 'bn' ? 'পজ করা হয়েছে' : 'Paused'}
            </span>
          )}
        </motion.header>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {proofs.slice(0, 9).map((proof, idx) => (
            <motion.article
              key={proof.id}
              initial={prefersReducedMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.45,
                delay: prefersReducedMotion || paused ? 0 : Math.min(idx * 0.06, 0.3),
                ease: EASE_CURVE,
              }}
              className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 transition-colors duration-200 hover:border-[#2DD4BF]/25"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{formatMethodLabel(proof.paymentMethod)}</span>
                  </span>
                  <h3 className="font-display mt-2.5 truncate text-[16px] font-bold text-[#F4F1EA]">
                    {proof.productName}
                  </h3>
                </div>
                <span className="font-display shrink-0 text-[18px] font-extrabold tabular-nums text-[#E9A426]">
                  {formatTaka(proof.amount)}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-[13px] text-[#9AA7B0]">
                <span className="truncate font-medium text-[#F4F1EA]/90">{proof.maskedBuyer}</span>
                <span className="shrink-0 text-[12px] text-[#9AA7B0]">
                  {formatRelativeTimeLocalized(proof.paidAt, lang)}
                </span>
              </div>
            </motion.article>
          ))}
        </div>

        <p className="mt-5 flex items-center gap-2 text-[12.5px] text-[#9AA7B0]/85">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
          <span>{privacyNote}</span>
        </p>
      </div>
    </section>
  );
}
