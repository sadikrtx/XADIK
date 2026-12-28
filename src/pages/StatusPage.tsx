import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  History,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { MOTION_EASE, useIsStaticMotion, WordMaskTitle } from '../components/MotionPrimitives';
import { SceneBackdrop } from '../components/PageSceneShell';
import { sanitizeExternalUrl } from '../components/SocialIcons';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSystemStatus } from '../context/StatusContext';
import { useSeo } from '../hooks/useSeo';
import { formatRelativeTimeLocalized } from '../types/proofAndUpdates';
import type { OwnServiceStatus } from '../types/status';
import { toBengaliDigits } from '../utils/format';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getStatusBadgeMeta(status: OwnServiceStatus, lang: 'bn' | 'en') {
  switch (status) {
    case 'up':
      return {
        dotClass: 'status-dot-pulse bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]',
        badgeClass: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
        label: lang === 'bn' ? 'চালু' : 'Operational',
      };
    case 'slow':
      return {
        dotClass: 'status-dot-pulse bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.65)]',
        badgeClass: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
        label: lang === 'bn' ? 'ধীর' : 'Slow',
      };
    case 'down':
      return {
        dotClass: 'status-dot-pulse bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.65)]',
        badgeClass: 'border-rose-400/25 bg-rose-400/10 text-rose-300',
        label: lang === 'bn' ? 'বন্ধ' : 'Down',
      };
    default:
      return {
        dotClass: 'bg-[#9AA7B0]/55',
        badgeClass: 'border-white/[0.08] bg-white/[0.03] text-[#9AA7B0]',
        label: lang === 'bn' ? 'পরীক্ষা শুরু হয়নি' : 'Not checked yet',
      };
  }
}

export function StatusPage() {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const { services, incidents, aggregateStatus } = useSystemStatus();
  const prefersReducedMotion = useReducedMotion();
  const staticMotion = useIsStaticMotion();

  const siteName = settings.siteName?.trim() || 'XADIK';

  useSeo({
    title: lang === 'bn' ? `সিস্টেম স্ট্যাটাস — ${siteName}` : `System Status — ${siteName}`,
    description:
      lang === 'bn'
        ? `${siteName}-এর নিজস্ব প্রোডাক্টগুলোর রিয়েল-টাইম সার্ভার স্ট্যাটাস, ৩০ দিনের আপটাইম ও ইনসিডেন্ট হিস্ট্রি।`
        : `Real server-checked status, 30-day uptime, and incident history for ${siteName} products.`,
  });

  const bannerMeta =
    aggregateStatus === 'all-up'
      ? {
          dotClass: 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.75)]',
          borderClass: 'border-emerald-400/25 bg-emerald-500/[0.06]',
          title: lang === 'bn' ? 'সব পরীক্ষিত সিস্টেম চালু আছে' : 'All checked systems operational',
          subtitle:
            lang === 'bn'
              ? 'সার্ভার-সাইড হেলথ চেক অনুযায়ী সক্রিয় প্রোডাক্টগুলো স্বাভাবিকভাবে কাজ করছে।'
              : 'All actively monitored products are responding normally according to server-side checks.',
        }
      : aggregateStatus === 'degraded'
        ? {
            dotClass: 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.75)]',
            borderClass: 'border-amber-400/25 bg-amber-500/[0.06]',
            title: lang === 'bn' ? 'কিছু সার্ভিস ধীর গতিতে চলছে' : 'Some services are responding slowly',
            subtitle:
              lang === 'bn'
                ? 'সার্ভার হেলথ চেকে এক বা একাধিক সার্ভিসে বাড়তি ল্যাটেন্সি দেখা গেছে।'
                : 'Elevated response latency detected on one or more services.',
          }
        : aggregateStatus === 'down'
          ? {
              dotClass: 'bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.75)]',
              borderClass: 'border-rose-400/25 bg-rose-500/[0.06]',
              title: lang === 'bn' ? 'এক বা একাধিক সার্ভিসে সমস্যা আছে' : 'Service disruption detected',
              subtitle:
                lang === 'bn'
                  ? 'আমরা বিষয়টি দেখছি। নিচে বিস্তারিত স্ট্যাটাস ও ইনসিডেন্ট নোট দেখুন।'
                  : 'We are investigating. See service details and incident updates below.',
            }
          : {
              dotClass: 'bg-[#9AA7B0]/60',
              borderClass: 'border-white/[0.08] bg-[#12181F]',
              title: lang === 'bn' ? 'পরীক্ষা শুরু হয়নি' : 'Automated checks not started yet',
              subtitle:
                lang === 'bn'
                  ? 'এখনো কোনো সার্ভার-সাইড হেলথ চেক রান হয়নি — আমরা কখনো ভুয়া ১০০% আপটাইম দেখাই না। প্রথম চেক সম্পন্ন হলেই এখানে আসল ডেটা দেখাবে।'
                  : 'No server-side health checks have run yet — we never display fake 100% uptime. Real status and uptime data will appear here after the first check.',
            };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[92px] pb-20 sm:pt-[108px] md:pb-28">
      <SceneBackdrop tone="emerald" grid />
      <div className="relative z-10 mx-auto w-full max-w-[1000px] px-4 sm:px-5">
        {/* Giant Editorial Scene Header */}
        <motion.header
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0.45, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, ease: EASE_CURVE }}
          className="border-b border-white/[0.08] pb-8 sm:pb-10"
        >
          <span className="inline-flex items-center gap-2.5 text-[12px] font-semibold tracking-[0.14em] uppercase text-[#2DD4BF]">
            <span aria-hidden="true" className="h-px w-6 bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE]" />
            <span>{lang === 'bn' ? 'সিস্টেম স্ট্যাটাস' : 'System Status'}</span>
          </span>

          <WordMaskTitle
            text={lang === 'bn' ? 'সার্ভিস হেলথ ও আপটাইম' : 'Service Health & Uptime'}
            as="h1"
            delay={0.04}
            className="font-display mt-4 text-[clamp(2.2rem,5.4vw,3.75rem)] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]"
          />
          <p className="mt-3.5 max-w-[660px] text-[15.5px] leading-[1.7] text-[#9AA7B0] sm:text-[17px]">
            {lang === 'bn'
              ? 'XADIK-এর নিজস্ব প্রতিটি প্রোডাক্টের রিয়েল সার্ভার-সাইড চেক রেজাল্ট ও ইনসিডেন্ট হিস্ট্রি। কোনো বানানো সংখ্যা নয় — শুধু আসল চেক ডেটা।'
              : 'Real server-side health check results and incident history for each XADIK product. No invented numbers — real check data only.'}
          </p>
        </motion.header>

        {/* Aggregate Glass Status Banner */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.06, ease: EASE_CURVE }}
          className={`glass-instrument mt-8 rounded-[24px] border p-5 sm:p-7 ${bannerMeta.borderClass}`}
        >
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${bannerMeta.dotClass} ${
                aggregateStatus !== 'unchecked' ? 'status-dot-pulse' : ''
              }`}
            />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-[19px] font-bold text-[#F4F1EA] sm:text-[22px]">
                {bannerMeta.title}
              </h2>
              <p className="mt-1.5 text-[14.5px] leading-[1.68] text-[#9AA7B0]">
                {bannerMeta.subtitle}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Services List */}
        <section aria-label={lang === 'bn' ? 'সার্ভিস তালিকা' : 'Services list'} className="mt-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[19px] font-bold text-[#F4F1EA] sm:text-[21px]">
              {lang === 'bn' ? 'আমাদের নিজস্ব প্রোডাক্টসমূহ' : 'Own Products'}
            </h2>
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[#9AA7B0]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              <span>
                {lang === 'bn' ? 'সার্ভার-সাইড হেলথ মনিটরিং' : 'Server-side health monitoring'}
              </span>
            </span>
          </div>

          <div className="glass-instrument divide-y divide-white/[0.06] overflow-hidden rounded-[24px] border border-white/[0.09]">
            {services.map((service, idx) => {
              const meta = getStatusBadgeMeta(service.status, lang);
              const safeLiveUrl = sanitizeExternalUrl(service.liveUrl);
              const hasRealCheck = service.status !== 'unchecked' && service.lastCheckedAt !== null;
              const hasRealUptime = service.uptime30d !== null && service.totalChecks30d > 0;
              const uptimeDisplay = hasRealUptime
                ? `${lang === 'bn' ? toBengaliDigits(service.uptime30d!.toFixed(service.uptime30d! % 1 === 0 ? 0 : 2)) : service.uptime30d!.toFixed(service.uptime30d! % 1 === 0 ? 0 : 2)}%`
                : lang === 'bn'
                  ? 'পরীক্ষা শুরু হয়নি'
                  : 'Not checked yet';

              return (
                <motion.div
                  key={service.id}
                  initial={staticMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{
                    duration: staticMotion ? 0 : 0.36,
                    delay: staticMotion ? 0 : Math.min(idx, 6) * 0.055,
                    ease: MOTION_EASE,
                  }}
                  className="flex flex-col gap-3.5 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotClass}`}
                      />
                      <h3 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                        {service.name}
                      </h3>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[#9AA7B0]">
                      {safeLiveUrl ? (
                        <a
                          href={safeLiveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#2DD4BF] hover:underline"
                        >
                          <span className="max-w-[230px] truncate sm:max-w-[320px]">
                            {safeLiveUrl.replace(/^https?:\/\//i, '')}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-[#9AA7B0]/65">
                          {lang === 'bn' ? 'লাইভ লিংক এখনো যুক্ত হয়নি' : 'Live URL not added yet'}
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#9AA7B0]/70" aria-hidden="true" />
                        <span>
                          {hasRealCheck
                            ? lang === 'bn'
                              ? `শেষ চেক: ${formatRelativeTimeLocalized(service.lastCheckedAt, 'bn')}`
                              : `Checked ${formatRelativeTimeLocalized(service.lastCheckedAt, 'en')}`
                            : lang === 'bn'
                              ? 'শেষ চেক: এখনো হয়নি'
                              : 'Last checked: Never'}
                        </span>
                      </span>

                      {hasRealCheck && service.latencyMs !== null && (
                        <span className="tabular-nums text-[#9AA7B0]/85">
                          {lang === 'bn'
                            ? `${toBengaliDigits(service.latencyMs)} ms`
                            : `${service.latencyMs} ms`}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 30-day Uptime (growing bar strictly ONLY when real server checks exist) */}
                  <div className="flex items-center justify-between border-t border-white/[0.05] pt-2.5 sm:min-w-[145px] sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <span className="text-[11.5px] text-[#9AA7B0]">
                      {lang === 'bn' ? '৩০ দিনের আপটাইম' : '30-day uptime'}
                    </span>
                    <span
                      className={`mt-0.5 tabular-nums text-[14px] font-bold ${
                        hasRealUptime ? 'text-[#F4F1EA]' : 'text-[#9AA7B0]'
                      }`}
                    >
                      {uptimeDisplay}
                    </span>
                    {hasRealUptime && (
                      <div
                        aria-hidden="true"
                        className="mt-1.5 hidden h-1.5 w-28 overflow-hidden rounded-full bg-white/[0.08] sm:block"
                      >
                        <motion.div
                          initial={staticMotion ? false : { scaleX: 0 }}
                          whileInView={{ scaleX: Math.max(0, Math.min(1, (service.uptime30d ?? 0) / 100)) }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{
                            duration: staticMotion ? 0 : 0.65,
                            delay: staticMotion ? 0 : Math.min(idx, 6) * 0.06 + 0.1,
                            ease: MOTION_EASE,
                          }}
                          className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#2DD4BF] to-emerald-400"
                        />
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Incident History */}
        <section
          aria-label={lang === 'bn' ? 'ইনসিডেন্ট হিস্ট্রি' : 'Incident history'}
          className="mt-10"
        >
          <div className="mb-4 flex items-center gap-2">
            <History className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
            <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
              {lang === 'bn' ? 'ইনসিডেন্ট হিস্ট্রি' : 'Incident History'}
            </h2>
          </div>

          {incidents.length === 0 ? (
            <div className="glass-instrument rounded-[24px] border border-white/[0.08] p-7 text-center sm:p-9">
              <CheckCircle2
                className="mx-auto h-7 w-7 text-[#2DD4BF]/70"
                aria-hidden="true"
              />
              <p className="mt-2.5 text-[15px] font-semibold text-[#F4F1EA]">
                {lang === 'bn' ? 'কোনো ইনসিডেন্ট রেকর্ড নেই' : 'No incidents recorded'}
              </p>
              <p className="mt-1 text-[13.5px] text-[#9AA7B0]">
                {lang === 'bn'
                  ? 'কোনো সার্ভিসে ডাউনটাইম বা রক্ষণাবেক্ষণ হলে তারিখ ও বিস্তারিত নোট এখানে যুক্ত করা হবে।'
                  : 'Any service downtime or scheduled maintenance will be logged here with dates and resolution notes.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {incidents.map((incident) => (
                <article
                  key={incident.id}
                  className="glass-instrument glass-panel-hover rounded-[22px] border border-white/[0.08] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12.5px] tabular-nums text-[#9AA7B0]">
                        {incident.date}
                      </span>
                      <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[12px] font-semibold text-[#F4F1EA]">
                        {incident.productName}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${
                        incident.resolved
                          ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'
                          : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                      }`}
                    >
                      {incident.resolved ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {incident.resolved
                          ? lang === 'bn'
                            ? 'সমাধান হয়েছে'
                            : 'Resolved'
                          : lang === 'bn'
                            ? 'চলমান'
                            : 'Ongoing'}
                      </span>
                    </span>
                  </div>
                  <p className="mt-3 text-[14.5px] leading-[1.7] text-[#F4F1EA]/90">
                    {lang === 'bn' ? incident.noteBn : incident.noteEn}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Footer CTA link to Changelog */}
        <div className="glass-instrument mt-10 flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-white/[0.08] px-6 py-5">
          <p className="text-[14px] text-[#9AA7B0]">
            {lang === 'bn'
              ? 'প্রোডাক্টের নতুন ফিচার ও রোডম্যাপ দেখতে চান?'
              : 'Want to see recent product updates and our public roadmap?'}
          </p>
          <Link
            to="/changelog"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-4 py-2 text-[13.5px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/15"
          >
            <span>{lang === 'bn' ? 'নতুন যা এলো দেখুন' : 'View Changelog & Roadmap'}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
