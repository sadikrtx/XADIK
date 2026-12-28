import { motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Compass,
  Sparkles,
  ThumbsUp,
  Wrench,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MOTION_EASE, useIsStaticMotion, WordMaskTitle } from '../components/MotionPrimitives';
import { SceneBackdrop } from '../components/PageSceneShell';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import {
  getVotedRoadmapIds,
  subscribeToChangelog,
  subscribeToRoadmap,
  voteForRoadmapItem,
} from '../services/updatesService';
import type {
  ChangelogEntry,
  ChangelogType,
  RoadmapColumn,
  RoadmapItem,
} from '../types/proofAndUpdates';
import { toBengaliDigits } from '../utils/format';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getChangelogTypeMeta(type: ChangelogType, lang: 'bn' | 'en') {
  switch (type) {
    case 'new':
      return {
        label: lang === 'bn' ? 'নতুন' : 'New',
        badgeClass: 'border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]',
        Icon: Sparkles,
      };
    case 'fix':
      return {
        label: lang === 'bn' ? 'ফিক্স' : 'Fix',
        badgeClass: 'border-[#E9A426]/30 bg-[#E9A426]/10 text-[#E9A426]',
        Icon: Wrench,
      };
    default:
      return {
        label: lang === 'bn' ? 'উন্নতি' : 'Improvement',
        badgeClass: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
        Icon: Zap,
      };
  }
}

const ROADMAP_COLUMNS: {
  id: RoadmapColumn;
  titleBn: string;
  titleEn: string;
  dotClass: string;
}[] = [
  {
    id: 'in-progress',
    titleBn: 'এখন চলছে',
    titleEn: 'In Progress',
    dotClass: 'bg-[#2DD4BF] shadow-[0_0_8px_rgba(45,212,191,0.7)]',
  },
  {
    id: 'soon',
    titleBn: 'শীঘ্রই',
    titleEn: 'Coming Soon',
    dotClass: 'bg-[#E9A426] shadow-[0_0_8px_rgba(233,164,38,0.6)]',
  },
  {
    id: 'considering',
    titleBn: 'ভাবনায়',
    titleEn: 'Considering',
    dotClass: 'bg-[#9AA7B0]',
  },
];

export function ChangelogPage() {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const prefersReducedMotion = useReducedMotion();
  const staticMotion = useIsStaticMotion();
  const [searchParams, setSearchParams] = useSearchParams();

  const [entries, setEntries] = useState<ChangelogEntry[]>([]);
  const [roadmapItems, setRoadmapItems] = useState<RoadmapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [votedIds, setVotedIds] = useState<string[]>(() => getVotedRoadmapIds());
  const [votingId, setVotingId] = useState<string | null>(null);
  const [voteFeedback, setVoteFeedback] = useState<string | null>(null);

  const selectedProduct = (searchParams.get('product') || 'all').trim().toLowerCase();
  const siteName = settings.siteName?.trim() || 'XADIK';

  useSeo({
    title:
      lang === 'bn'
        ? `নতুন যা এলো ও রোডম্যাপ — ${siteName}`
        : `Changelog & Roadmap — ${siteName}`,
    description:
      lang === 'bn'
        ? `${siteName}-এর প্রোডাক্টগুলোর সর্বশেষ আপডেট, ফিক্স এবং আসন্ন ফিচারের পাবলিক রোডম্যাপ।`
        : `Latest product updates, fixes, and public feature roadmap for ${siteName}.`,
  });

  useEffect(() => {
    let clDone = false;
    let rmDone = false;
    const doneCheck = () => {
      if (clDone && rmDone) setLoading(false);
    };

    const unsubCl = subscribeToChangelog(
      (list) => {
        setEntries(list);
        clDone = true;
        doneCheck();
      },
      () => {
        clDone = true;
        doneCheck();
      }
    );

    const unsubRm = subscribeToRoadmap(
      (list) => {
        setRoadmapItems(list);
        rmDone = true;
        doneCheck();
      },
      () => {
        rmDone = true;
        doneCheck();
      }
    );

    return () => {
      unsubCl();
      unsubRm();
    };
  }, []);

  const productFilterChips = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of entries) {
      if (entry.productSlug && entry.productSlug !== 'all') {
        map.set(entry.productSlug.toLowerCase(), entry.productName);
      }
    }
    return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (selectedProduct === 'all') return entries;
    return entries.filter((e) => e.productSlug.toLowerCase() === selectedProduct);
  }, [entries, selectedProduct]);

  const handleSelectProduct = (slug: string) => {
    if (slug === 'all') {
      searchParams.delete('product');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ product: slug }, { replace: true });
    }
  };

  const handleVote = async (itemId: string) => {
    if (votingId || votedIds.includes(itemId)) return;
    setVotingId(itemId);
    setVoteFeedback(null);
    const result = await voteForRoadmapItem(itemId);
    setVotingId(null);
    if (result === 'voted') {
      setVotedIds(getVotedRoadmapIds());
      setVoteFeedback(lang === 'bn' ? 'আপনার ভোট যুক্ত হয়েছে!' : 'Your vote has been counted!');
    } else if (result === 'already-voted') {
      setVotedIds(getVotedRoadmapIds());
      setVoteFeedback(
        lang === 'bn' ? 'এই ডিভাইস থেকে আগেই ভোট দেওয়া হয়েছে।' : 'Already voted from this device.'
      );
    } else {
      setVoteFeedback(
        lang === 'bn' ? 'ভোট দিতে সমস্যা হয়েছে, পরে আবার চেষ্টা করুন।' : 'Could not save vote, please try again.'
      );
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[92px] pb-20 sm:pt-[108px] md:pb-28">
      <SceneBackdrop tone="cyan" grid />
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        {/* Header */}
        <motion.header
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0.45, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_CURVE }}
          className="max-w-[740px] pb-8"
        >
          <span className="inline-flex items-center gap-2.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#22D3EE]">
            <span aria-hidden="true" className="h-px w-5 bg-[#22D3EE]/60" />
            <span>{lang === 'bn' ? 'নতুন যা এলো' : 'Changelog & Roadmap'}</span>
          </span>
          <WordMaskTitle
            text={lang === 'bn' ? 'প্রোডাক্ট আপডেট ও পাবলিক রোডম্যাপ' : 'Product Updates & Public Roadmap'}
            as="h1"
            delay={0.04}
            className="font-display mt-3.5 text-[clamp(1.95rem,4.6vw,3.1rem)] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#F4F1EA]"
          />
          <p className="mt-2.5 text-[15px] leading-[1.7] text-[#9AA7B0]">
            {lang === 'bn'
              ? 'প্রতিটি প্রোডাক্টে নতুন কী যোগ হলো, কী উন্নত হলো এবং সামনে কী আসছে — সব এক জায়গায়। আপনার পছন্দের ফিচারে ভোট দিন।'
              : 'Every real release, improvement, and fix across our products, plus what is coming next. Vote for the features you want most.'}
          </p>
        </motion.header>

        {/* Changelog Section */}
        <section aria-labelledby="changelog-timeline-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="changelog-timeline-heading"
              className="font-display text-[20px] font-bold text-[#F4F1EA]"
            >
              {lang === 'bn' ? 'সাম্প্রতিক আপডেট' : 'Recent Updates'}
            </h2>

            {productFilterChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectProduct('all')}
                  className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                    selectedProduct === 'all'
                      ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/15 text-[#2DD4BF]'
                      : 'border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                  }`}
                >
                  {lang === 'bn' ? 'সব প্রোডাক্ট' : 'All Products'}
                </button>
                {productFilterChips.map((chip) => (
                  <button
                    key={chip.slug}
                    type="button"
                    onClick={() => handleSelectProduct(chip.slug)}
                    className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                      selectedProduct === chip.slug
                        ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/15 text-[#2DD4BF]'
                        : 'border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {chip.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <div className="mt-5 space-y-4">
              <div className="h-32 animate-pulse rounded-[20px] border border-white/[0.06] bg-[#12181F]" />
              <div className="h-32 animate-pulse rounded-[20px] border border-white/[0.06] bg-[#12181F]" />
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="mt-5 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-7 text-center sm:p-10">
              <Sparkles className="mx-auto h-7 w-7 text-[#2DD4BF]/70" aria-hidden="true" />
              <p className="mt-3 font-display text-[17px] font-bold text-[#F4F1EA]">
                {lang === 'bn' ? 'এখনো কোনো আপডেট প্রকাশ করা হয়নি' : 'No updates published yet'}
              </p>
              <p className="mx-auto mt-1.5 max-w-[440px] text-[14px] leading-relaxed text-[#9AA7B0]">
                {selectedProduct !== 'all'
                  ? lang === 'bn'
                    ? 'এই প্রোডাক্টের জন্য এখনো কোনো চেঞ্জলগ এন্ট্রি যুক্ত হয়নি।'
                    : 'No changelog entries have been posted for this product yet.'
                  : lang === 'bn'
                    ? 'নতুন ফিচার বা ফিক্স রিলিজ হলেই এখানে তারিখ ও বিস্তারিত সহ যুক্ত করা হবে।'
                    : 'New feature releases and fixes will appear here as soon as they ship.'}
              </p>
              {selectedProduct !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleSelectProduct('all')}
                  className="mt-4 inline-flex items-center rounded-full border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/40"
                >
                  {lang === 'bn' ? 'সব আপডেট দেখুন' : 'View all updates'}
                </button>
              )}
            </div>
          ) : (
            <div className="relative mt-6 space-y-4">
              {/* Animated vertical gradient timeline line */}
              <motion.span
                aria-hidden="true"
                initial={staticMotion ? false : { scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{ duration: staticMotion ? 0 : 0.72, ease: MOTION_EASE }}
                className="pointer-events-none absolute top-4 bottom-4 left-[15px] hidden w-[2px] origin-top rounded-full bg-gradient-to-b from-[#2DD4BF] via-[#22D3EE]/55 to-white/[0.06] sm:block"
              />
              {filteredEntries.map((entry, idx) => {
                const typeMeta = getChangelogTypeMeta(entry.type, lang);
                const TypeIcon = typeMeta.Icon;
                const lines = lang === 'bn' ? entry.linesBn : entry.linesEn;
                const slideX = idx % 2 === 0 ? -12 : 12;

                return (
                  <motion.article
                    key={entry.id}
                    initial={staticMotion ? false : { opacity: 0, x: slideX, y: 12 }}
                    whileInView={{ opacity: 1, x: 0, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{
                      duration: staticMotion ? 0 : 0.42,
                      delay: staticMotion ? 0 : Math.min(idx, 5) * 0.06,
                      ease: MOTION_EASE,
                    }}
                    className="relative rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:ml-9 sm:p-6"
                  >
                    <motion.span
                      aria-hidden="true"
                      initial={staticMotion ? false : { scale: 0 }}
                      whileInView={{ scale: 1 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: staticMotion ? 0 : 0.28,
                        delay: staticMotion ? 0 : Math.min(idx, 5) * 0.06 + 0.08,
                        ease: MOTION_EASE,
                      }}
                      className="absolute top-7 -left-[26px] hidden h-3 w-3 rounded-full border-2 border-[#0B0F14] bg-[#2DD4BF] sm:block"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12.5px] tabular-nums text-[#9AA7B0]">
                        {entry.date}
                      </span>
                      <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[12px] font-semibold text-[#F4F1EA]">
                        {entry.productName}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${typeMeta.badgeClass}`}
                      >
                        <TypeIcon className="h-3 w-3" aria-hidden="true" />
                        <span>{typeMeta.label}</span>
                      </span>
                    </div>

                    <h3 className="font-display mt-3 text-[18px] font-bold text-[#F4F1EA]">
                      {lang === 'bn' ? entry.titleBn : entry.titleEn}
                    </h3>

                    {lines.length > 0 && (
                      <ul className="mt-3 space-y-1.5 text-[14.5px] leading-[1.65] text-[#9AA7B0]">
                        {lines.map((line, lineIdx) => (
                          <li key={lineIdx} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2DD4BF]"
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Public Roadmap Section */}
        <section
          id="roadmap"
          aria-labelledby="roadmap-heading"
          className="mt-14 border-t border-white/[0.06] pt-12"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[#2DD4BF]">
                <Compass className="h-5 w-5" aria-hidden="true" />
                <span className="text-[12px] font-semibold uppercase tracking-[0.08em]">
                  {lang === 'bn' ? 'পাবলিক রোডম্যাপ' : 'Public Roadmap'}
                </span>
              </div>
              <h2
                id="roadmap-heading"
                className="font-display mt-1.5 text-[22px] font-bold text-[#F4F1EA] sm:text-[26px]"
              >
                {lang === 'bn' ? 'সামনে কী আসছে — ভোট দিন' : 'What is Coming Next — Vote'}
              </h2>
            </div>

            {voteFeedback && (
              <p
                role="status"
                className="rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3.5 py-1.5 text-[12.5px] font-medium text-[#2DD4BF]"
              >
                {voteFeedback}
              </p>
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {ROADMAP_COLUMNS.map((col) => {
              const colItems = roadmapItems.filter((item) => item.column === col.id);

              return (
                <div
                  key={col.id}
                  className="flex flex-col rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${col.dotClass}`}
                      />
                      <h3 className="font-display text-[16px] font-bold text-[#F4F1EA]">
                        {lang === 'bn' ? col.titleBn : col.titleEn}
                      </h3>
                    </div>
                    <span className="rounded-full bg-white/[0.05] px-2.5 py-0.5 text-[12px] font-semibold tabular-nums text-[#9AA7B0]">
                      {lang === 'bn' ? toBengaliDigits(colItems.length) : colItems.length}
                    </span>
                  </div>

                  {colItems.length === 0 ? (
                    <p className="py-6 text-center text-[13.5px] text-[#9AA7B0]/80">
                      {lang === 'bn' ? 'এই কলামে এখনো কিছু নেই।' : 'Nothing in this column yet.'}
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {colItems.map((item) => {
                        const hasVoted = votedIds.includes(item.id);
                        const isBusy = votingId === item.id;
                        const desc = lang === 'bn' ? item.descriptionBn : item.descriptionEn;

                        return (
                          <article
                            key={item.id}
                            className="rounded-[16px] border border-white/[0.06] bg-[#0B0F14]/85 p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <span className="inline-block rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-[#9AA7B0]">
                                  {item.productName}
                                </span>
                                <h4 className="font-display mt-2 text-[15px] font-bold leading-snug text-[#F4F1EA]">
                                  {lang === 'bn' ? item.titleBn : item.titleEn}
                                </h4>
                                {desc && (
                                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#9AA7B0]">
                                    {desc}
                                  </p>
                                )}
                              </div>

                              <button
                                type="button"
                                disabled={hasVoted || isBusy}
                                onClick={() => void handleVote(item.id)}
                                aria-label={
                                  hasVoted
                                    ? lang === 'bn'
                                      ? 'ভোট দেওয়া হয়েছে'
                                      : 'Voted'
                                    : lang === 'bn'
                                      ? 'ভোট দিন'
                                      : 'Vote for this feature'
                                }
                                className={`flex min-w-[54px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[14px] border px-2.5 py-2 text-[12px] font-bold tabular-nums transition-colors ${
                                  hasVoted
                                    ? 'cursor-default border-[#2DD4BF]/35 bg-[#2DD4BF]/15 text-[#2DD4BF]'
                                    : 'border-white/[0.08] bg-[#12181F] text-[#F4F1EA] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]'
                                }`}
                              >
                                {hasVoted ? (
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                <span>
                                  {lang === 'bn' ? toBengaliDigits(item.votes) : item.votes}
                                </span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Cross-link to Status */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-white/[0.06] bg-[#12181F] px-5 py-4">
          <p className="text-[14px] text-[#9AA7B0]">
            {lang === 'bn'
              ? 'সব সার্ভিসের বর্তমান আপটাইম ও স্ট্যাটাস দেখতে চান?'
              : 'Want to check live server uptime and incident status?'}
          </p>
          <Link
            to="/status"
            className="text-[14px] font-semibold text-[#2DD4BF] hover:underline"
          >
            {lang === 'bn' ? 'সিস্টেম স্ট্যাটাস দেখুন →' : 'View System Status →'}
          </Link>
        </div>
      </div>
    </div>
  );
}
