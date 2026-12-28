import { ArrowLeft, ArrowUpRight, Calendar, Check, Clock, Link2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import sadikAboutPhoto from '../assets/images/sadik-about.webp';
import { NewsletterSignupCard } from '../components/NewsletterSignupCard';
import { SceneBackdrop } from '../components/PageSceneShell';
import { ProjectMedia } from '../components/ProjectVisual';
import { FacebookIcon, sanitizeExternalUrl, WhatsAppIcon } from '../components/SocialIcons';
import { buildArticleJsonLd, StructuredData } from '../components/StructuredData';
import { useLanguage } from '../context/LanguageContext';
import { usePosts } from '../context/PostsContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { getCanonicalUrl, useSeo } from '../hooks/useSeo';
import { getPublishedPostBySlug } from '../services/postsService';
import { estimateReadingMinutes, getPostCategoryLabel, type BlogPost } from '../types/blog';
import { SafeMarkdown } from '../utils/markdown';
import { formatSlugFallback } from '../utils/routeSeo';

function formatArticleDate(date: Date | null, lang: 'bn' | 'en'): string {
  if (!date) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function BlogPostPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { lang, t } = useLanguage();
  const { publishedPosts, loading: listLoading } = usePosts();
  const { projects } = useProjects();
  const { settings } = useSettings();

  const liveMatch = useMemo(
    () => publishedPosts.find((p) => p.slug === slug.trim().toLowerCase() && p.published) ?? null,
    [publishedPosts, slug]
  );

  const [fetchedPost, setFetchedPost] = useState<BlogPost | null>(null);
  const [fetchDone, setFetchDone] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    setFetchDone(false);
    setFetchedPost(null);

    void getPublishedPostBySlug(slug).then((found) => {
      if (!active) return;
      setFetchedPost(found && found.published ? found : null);
      setFetchDone(true);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  // Drafts NEVER render publicly (both rules + explicit published === true guard)
  const post = liveMatch ?? (fetchedPost && fetchedPost.published ? fetchedPost : null);
  const siteName = settings.siteName?.trim() || 'XADIK';

  const title = post
    ? lang === 'bn'
      ? post.titleBn || post.titleEn
      : post.titleEn || post.titleBn
    : '';
  const excerpt = post
    ? lang === 'bn'
      ? post.excerptBn || post.excerptEn
      : post.excerptEn || post.excerptBn
    : '';
  const body = post
    ? lang === 'bn'
      ? post.bodyBn || post.bodyEn
      : post.bodyEn || post.bodyBn
    : '';

  const metaDescription = post?.seoDescription?.trim() || excerpt || '';

  const blogSlugTitle = formatSlugFallback(slug);
  useSeo({
    title: post
      ? `${title} — ${siteName}`
      : (!fetchDone || listLoading) && blogSlugTitle
        ? `${blogSlugTitle} — ${siteName}`
        : `${t.blog.notFoundTitle} — ${siteName}`,
    description: metaDescription || undefined,
    image: post?.coverImageUrl || undefined,
    ogType: post ? 'article' : 'website',
  });

  const relatedProject = useMemo(() => {
    if (!post?.relatedProjectSlug) return null;
    return (
      projects.find(
        (proj) => proj.active && proj.slug === post.relatedProjectSlug.trim().toLowerCase()
      ) ?? null
    );
  }, [post, projects]);

  const readMorePosts = useMemo(() => {
    if (!post) return [] as BlogPost[];
    const others = publishedPosts.filter((item) => item.published && item.slug !== post.slug);
    const sameCategory = others.filter((item) => item.category === post.category);
    const differentCategory = others.filter((item) => item.category !== post.category);
    return [...sameCategory, ...differentCategory].slice(0, 3);
  }, [post, publishedPosts]);

  const articleJsonLd = useMemo(() => {
    if (!post) return null;
    return buildArticleJsonLd(post, {
      url: getCanonicalUrl(),
      siteName,
      title,
      description: metaDescription || title,
    });
  }, [post, siteName, title, metaDescription]);

  const handleCopyLink = async () => {
    const shareUrl = getCanonicalUrl();
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  if (!post && (!fetchDone || listLoading)) {
    return (
      <div className="min-h-screen bg-[#0B0F14] pt-[96px] pb-24">
        <div className="mx-auto max-w-[720px] space-y-5 px-4 sm:px-5" aria-hidden="true">
          <div className="h-5 w-28 animate-pulse rounded bg-[#12181F]" />
          <div className="h-10 w-4/5 animate-pulse rounded-xl bg-[#12181F]" />
          <div className="aspect-[16/9] w-full animate-pulse rounded-[20px] bg-[#12181F]" />
          <div className="space-y-3 pt-4">
            <div className="h-4 w-full animate-pulse rounded bg-[#12181F]" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-[#12181F]" />
            <div className="h-4 w-4/6 animate-pulse rounded bg-[#12181F]" />
          </div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-[#0B0F14] pt-[110px] pb-24">
        <div className="mx-auto max-w-[540px] px-4 text-center sm:px-5">
          <div className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-8 sm:p-10">
            <h1 className="font-display text-[24px] font-extrabold text-[#F4F1EA]">
              {t.blog.notFoundTitle}
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#9AA7B0]">
              {t.blog.notFoundSubtitle}
            </p>
            <Link
              to="/blog"
              className="bg-gradient-accent mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.blog.backToBlog.replace('← ', '')}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const shareUrl = getCanonicalUrl();
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`${title}\n${shareUrl}`)}`;
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const dateLabel = formatArticleDate(post.publishedAt ?? post.createdAt, lang);
  const readingMinutes = estimateReadingMinutes(body);
  const authorAvatar = sanitizeExternalUrl(settings.aboutPhotoUrl) || sadikAboutPhoto;
  const authorName = settings.aboutTitle[lang]?.trim() || 'Sadik';
  const authorBio = settings.footerAbout[lang]?.trim() || '';

  return (
    <article className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[84px] pb-20 sm:pt-[96px] md:pb-28">
      <SceneBackdrop tone="teal" grid />
      <StructuredData id="blog-article" data={articleJsonLd} />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        {/* Back link */}
        <div className="mx-auto max-w-[720px]">
          <Link
            to="/blog"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-[14px] font-semibold text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF]"
          >
            <span>{t.blog.backToBlog}</span>
          </Link>

          {/* Header */}
          <header className="mt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3 py-1 text-[12px] font-semibold text-[#2DD4BF]">
                {getPostCategoryLabel(post.category, lang)}
              </span>
              {dateLabel && (
                <span className="inline-flex items-center gap-1.5 text-[13px] text-[#9AA7B0]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dateLabel}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-[13px] text-[#9AA7B0]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {t.blog.readingTimeTemplate.replace('{minutes}', String(readingMinutes))}
                </span>
              </span>
            </div>

            <h1 className="font-display mt-4 text-[clamp(1.85rem,4.4vw,2.75rem)] font-extrabold leading-[1.16] text-[#F4F1EA] [text-wrap:balance]">
              {title}
            </h1>

            {excerpt && (
              <p className="mt-3.5 text-[16px] leading-[1.7] text-[#9AA7B0] sm:text-[17.5px]">
                {excerpt}
              </p>
            )}
          </header>

          {/* Cover Media */}
          {post.coverImageUrl && (
            <div className="mt-7 aspect-[16/9] w-full overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F]">
              <img
                src={post.coverImageUrl}
                alt={title}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}

          {/* Markdown Body (760px reading column) */}
          <div className="mt-8 border-b border-white/[0.06] pb-10">
            <SafeMarkdown content={body} />
          </div>

          {/* Share Bar: WhatsApp + Facebook + Copy Link */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[14px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-2 text-[13.5px] font-semibold text-[#2DD4BF] transition-colors duration-200 hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/18"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                <span>{t.blog.shareWhatsapp}</span>
              </a>

              <a
                href={facebookShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[14px] border border-white/[0.1] bg-[#12181F] px-4 py-2 text-[13.5px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
              >
                <FacebookIcon className="h-4 w-4 shrink-0 text-[#2DD4BF]" />
                <span>{t.blog.shareFacebook}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[14px] border border-white/[0.1] bg-[#12181F] px-4 py-2 text-[13.5px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span className="text-[#2DD4BF]">{t.blog.linkCopied}</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4 text-[#9AA7B0]" aria-hidden="true" />
                    <span>{t.blog.copyLink}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Author Card */}
          <aside className="mt-8 flex items-center gap-4 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5">
            <img
              src={authorAvatar}
              alt={authorName}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-14 w-14 shrink-0 rounded-full border border-[#2DD4BF]/35 bg-[#0B0F14] object-cover object-top"
            />
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
                {t.blog.authorLabel}
              </p>
              <p className="font-display mt-0.5 text-[16.5px] font-bold text-[#F4F1EA]">
                {authorName} <span className="font-normal text-[#9AA7B0]">· {siteName}</span>
              </p>
              {authorBio && (
                <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-[#9AA7B0]">
                  {authorBio}
                </p>
              )}
            </div>
          </aside>

          {/* Related Project Card (ONLY if relatedProjectSlug matches an active project) */}
          {relatedProject && (
            <section className="mt-10 rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
              <p className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#2DD4BF]">
                {t.blog.relatedProjectTitle}
              </p>
              <div className="mt-3.5 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[14px] bg-[#0D1218] sm:w-[160px]">
                  <ProjectMedia
                    name={relatedProject.name}
                    imageUrl={relatedProject.imageUrl}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[19px] font-bold text-[#F4F1EA]">
                    {relatedProject.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-[14px] leading-relaxed text-[#9AA7B0]">
                    {lang === 'bn'
                      ? relatedProject.taglineBn || relatedProject.taglineEn
                      : relatedProject.taglineEn || relatedProject.taglineBn}
                  </p>
                  <Link
                    to={`/project/${relatedProject.slug}`}
                    className="mt-3.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-[14px] border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-2 text-[13.5px] font-semibold text-[#2DD4BF] transition-colors duration-200 hover:bg-[#2DD4BF]/18"
                  >
                    <span>{t.blog.viewProjectButton}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Read More (Same Category, Max 3) */}
        {readMorePosts.length > 0 && (
          <section className="mt-14 border-t border-white/[0.06] pt-10">
            <h2 className="font-display text-[22px] font-bold text-[#F4F1EA]">
              {t.blog.readMoreTitle}
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
              {readMorePosts.map((item) => {
                const itemTitle =
                  lang === 'bn' ? item.titleBn || item.titleEn : item.titleEn || item.titleBn;
                const itemExcerpt =
                  lang === 'bn'
                    ? item.excerptBn || item.excerptEn
                    : item.excerptEn || item.excerptBn;
                return (
                  <article
                    key={item.slug}
                    className="group overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#12181F] transition-colors duration-200 hover:border-[#2DD4BF]/40"
                  >
                    <Link to={`/blog/${item.slug}`} className="flex h-full flex-col">
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#0D1218]">
                        <ProjectMedia
                          name={itemTitle}
                          imageUrl={item.coverImageUrl}
                          zoomOnHover
                        />
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <span className="text-[11.5px] font-semibold text-[#2DD4BF]">
                          {getPostCategoryLabel(item.category, lang)}
                        </span>
                        <h3 className="font-display mt-1.5 line-clamp-2 text-[16px] font-bold leading-snug text-[#F4F1EA] transition-colors duration-200 group-hover:text-[#2DD4BF]">
                          {itemTitle}
                        </h3>
                        {itemExcerpt && (
                          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#9AA7B0]">
                            {itemExcerpt}
                          </p>
                        )}
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <div className="mx-auto mt-12 max-w-[760px]">
          <NewsletterSignupCard sourcePath={`/blog/${post.slug}`} />
        </div>
      </div>
    </article>
  );
}
