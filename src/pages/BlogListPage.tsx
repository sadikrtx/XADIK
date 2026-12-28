import { ArrowRight, BookOpen, Calendar, Clock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { NewsletterSignupCard } from '../components/NewsletterSignupCard';
import { ProjectMedia } from '../components/ProjectVisual';
import { SceneBackdrop } from '../components/PageSceneShell';
import { useLanguage } from '../context/LanguageContext';
import { usePosts } from '../context/PostsContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import {
  estimateReadingMinutes,
  getPostCategoryLabel,
  type BlogPost,
  type PostCategory,
} from '../types/blog';

type BlogCategoryFilter = 'all' | PostCategory;

function formatPostDate(date: Date | null, lang: 'bn' | 'en'): string {
  if (!date) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function getPostTitle(post: BlogPost, lang: 'bn' | 'en'): string {
  return lang === 'bn' ? post.titleBn || post.titleEn : post.titleEn || post.titleBn;
}

function getPostExcerpt(post: BlogPost, lang: 'bn' | 'en'): string {
  return lang === 'bn' ? post.excerptBn || post.excerptEn : post.excerptEn || post.excerptBn;
}

export function BlogListPage() {
  const { lang, t } = useLanguage();
  const { publishedPosts, loading } = usePosts();
  const { settings } = useSettings();
  const [category, setCategory] = useState<BlogCategoryFilter>('all');

  const siteName = settings.siteName?.trim() || 'XADIK';

  useSeo({
    title: `${t.blog.title} — ${siteName}`,
    description: t.blog.subtitle,
  });

  const filteredPosts = useMemo(() => {
    if (category === 'all') return publishedPosts;
    return publishedPosts.filter((post) => post.category === category);
  }, [publishedPosts, category]);

  const featuredPost = filteredPosts[0] ?? null;
  const secondaryPosts = filteredPosts.slice(1);

  const chips: { id: BlogCategoryFilter; label: string }[] = [
    { id: 'all', label: t.blog.categoryAll },
    { id: 'case-study', label: t.blog.categoryCaseStudy },
    { id: 'guide', label: t.blog.categoryGuide },
    { id: 'news', label: t.blog.categoryNews },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[84px] pb-20 sm:pt-[96px] md:pb-28">
      <SceneBackdrop tone="teal" grid />
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        {/* Editorial Header */}
        <header className="max-w-[720px] pb-7 sm:pb-9">
          <p className="inline-flex items-center gap-2.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
            <span aria-hidden="true" className="h-px w-5 bg-[#2DD4BF]/60" />
            <span>{t.blog.eyebrow}</span>
          </p>
          <h1 className="font-display mt-3.5 text-[clamp(2rem,4.6vw,3.2rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[#F4F1EA] [text-wrap:balance]">
            {t.blog.title}
          </h1>
          <p className="mt-3 text-[15.5px] leading-[1.7] text-[#9AA7B0] sm:text-[17px]">
            {t.blog.subtitle}
          </p>
        </header>

        {/* Category Filter Chips */}
        <div
          className="mb-8 flex flex-wrap items-center gap-2 border-y border-white/[0.06] py-3.5"
          role="tablist"
          aria-label="Blog categories"
        >
          {chips.map((chip) => {
            const active = category === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(chip.id)}
                className={`min-h-[38px] cursor-pointer rounded-full border px-4 py-1.5 text-[13.5px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                  active
                    ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]'
                    : 'border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:border-white/[0.18] hover:text-[#F4F1EA]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="space-y-6" aria-hidden="true">
            <div className="grid grid-cols-1 overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] lg:grid-cols-12">
              <div className="aspect-[16/10] animate-pulse bg-white/[0.04] lg:col-span-6 lg:aspect-auto lg:min-h-[320px]" />
              <div className="space-y-4 p-6 lg:col-span-6 lg:p-9">
                <div className="h-5 w-24 animate-pulse rounded-full bg-white/[0.06]" />
                <div className="h-8 w-4/5 animate-pulse rounded-lg bg-white/[0.08]" />
                <div className="h-4 w-full animate-pulse rounded bg-white/[0.05]" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-white/[0.05]" />
              </div>
            </div>
          </div>
        ) : publishedPosts.length === 0 ? (
          <div className="mx-auto max-w-[520px] rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0B0F14] text-[#2DD4BF]">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="font-display mt-4 text-[20px] font-bold text-[#F4F1EA]">
              {t.blog.emptyTitle}
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#9AA7B0]">
              {t.blog.emptySubtitle}
            </p>
          </div>
        ) : !featuredPost ? (
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] px-6 py-10 text-center">
            <p className="text-[15px] text-[#9AA7B0]">{t.blog.emptyCategoryNote}</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Wide Featured Article Card (Cover Left, Text Right on Desktop; Stacked on Mobile) */}
            <article className="group overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] transition-colors duration-200 hover:border-[#2DD4BF]/40">
              <Link
                to={`/blog/${featuredPost.slug}`}
                className="grid grid-cols-1 lg:grid-cols-12"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#0D1218] lg:col-span-6 lg:aspect-auto lg:min-h-[340px]">
                  <ProjectMedia
                    name={getPostTitle(featuredPost, lang)}
                    imageUrl={featuredPost.coverImageUrl}
                    zoomOnHover
                  />
                </div>

                <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-6 lg:p-9">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-3 py-1 text-[11.5px] font-semibold text-[#E9A426]">
                        {t.blog.featuredLabel}
                      </span>
                      <span className="inline-flex items-center rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3 py-1 text-[11.5px] font-semibold text-[#2DD4BF]">
                        {getPostCategoryLabel(featuredPost.category, lang)}
                      </span>
                      {(featuredPost.publishedAt ?? featuredPost.createdAt) && (
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[#9AA7B0]">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {formatPostDate(featuredPost.publishedAt ?? featuredPost.createdAt, lang)}
                          </span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[12.5px] text-[#9AA7B0]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {t.blog.readingTimeTemplate.replace(
                            '{minutes}',
                            String(
                              estimateReadingMinutes(
                                lang === 'bn'
                                  ? featuredPost.bodyBn || featuredPost.bodyEn
                                  : featuredPost.bodyEn || featuredPost.bodyBn
                              )
                            )
                          )}
                        </span>
                      </span>
                    </div>

                    <h2 className="font-display mt-4 text-[clamp(1.4rem,2.8vw,2rem)] font-extrabold leading-[1.22] text-[#F4F1EA] transition-colors duration-200 group-hover:text-[#2DD4BF]">
                      {getPostTitle(featuredPost, lang)}
                    </h2>

                    {getPostExcerpt(featuredPost, lang) && (
                      <p className="mt-3 line-clamp-3 text-[15px] leading-[1.7] text-[#9AA7B0] sm:text-[16px]">
                        {getPostExcerpt(featuredPost, lang)}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 inline-flex items-center gap-2 text-[14.5px] font-semibold text-[#2DD4BF]">
                    <span>{t.blog.readArticle}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </Link>
            </article>

            {/* 2-Column Editorial List of Article Rows */}
            {secondaryPosts.length > 0 && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
                {secondaryPosts.map((post) => {
                  const title = getPostTitle(post, lang);
                  const excerpt = getPostExcerpt(post, lang);
                  const dateLabel = formatPostDate(post.publishedAt ?? post.createdAt, lang);
                  const readMins = estimateReadingMinutes(
                    lang === 'bn' ? post.bodyBn || post.bodyEn : post.bodyEn || post.bodyBn
                  );

                  return (
                    <article
                      key={post.slug}
                      className="group overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] transition-colors duration-200 hover:border-[#2DD4BF]/40"
                    >
                      <Link
                        to={`/blog/${post.slug}`}
                        className="flex h-full flex-col gap-4 p-4 sm:flex-row sm:items-stretch sm:p-4.5"
                      >
                        <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[14px] bg-[#0D1218] sm:aspect-[4/3] sm:w-[152px]">
                          <ProjectMedia
                            name={title}
                            imageUrl={post.coverImageUrl}
                            zoomOnHover
                          />
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                                {getPostCategoryLabel(post.category, lang)}
                              </span>
                              {dateLabel && (
                                <span className="text-[12px] text-[#9AA7B0]">{dateLabel}</span>
                              )}
                              <span className="inline-flex items-center gap-1 text-[12px] text-[#9AA7B0]">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                <span>
                                  {t.blog.readingTimeTemplate.replace('{minutes}', String(readMins))}
                                </span>
                              </span>
                            </div>

                            <h3 className="font-display mt-2 line-clamp-2 text-[16.5px] font-bold leading-snug text-[#F4F1EA] transition-colors duration-200 group-hover:text-[#2DD4BF]">
                              {title}
                            </h3>

                            {excerpt && (
                              <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-[#9AA7B0]">
                                {excerpt}
                              </p>
                            )}
                          </div>
                        </div>
                      </Link>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="mt-12">
          <NewsletterSignupCard sourcePath="/blog" />
        </div>
      </div>
    </div>
  );
}
