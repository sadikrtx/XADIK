import { BookOpen, FolderKanban, Globe, ShoppingBag, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SceneBackdrop } from '../components/PageSceneShell';
import { useLanguage } from '../context/LanguageContext';
import { usePosts } from '../context/PostsContext';
import { useProducts } from '../context/ProductsContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import { subscribePublishedLandingPages } from '../services/brandSeoService';
import type { LandingPage } from '../types/brandSeoAnalytics';

export function SitemapPage() {
  const { lang, t } = useLanguage();
  const { products } = useProducts();
  const { projects } = useProjects();
  const { publishedPosts } = usePosts();
  const { settings } = useSettings();
  const [landingPages, setLandingPages] = useState<LandingPage[]>([]);

  useEffect(() => {
    const unsub = subscribePublishedLandingPages(setLandingPages);
    return () => unsub();
  }, []);

  const siteName = settings.siteName?.trim() || 'XADIK';

  useSeo({
    title: `${t.sitemap.title} — ${siteName}`,
    description: t.sitemap.subtitle,
  });

  const activeProducts = products.filter((p) => p.active);
  const activeProjects = projects.filter((p) => p.active);

  const staticLinks = [
    { to: '/', label: t.nav.home },
    { to: '/about', label: lang === 'bn' ? 'আমার গল্প ও মিডিয়া কিট' : 'About & Media Kit' },
    { to: '/store', label: t.nav.store },
    {
      to: '/compare/payverify',
      label: lang === 'bn' ? 'তুলনা: ম্যানুয়াল বনাম PayVerify BD' : 'Compare: Manual vs PayVerify BD',
    },
    {
      to: '/compare/xadik-ai',
      label: lang === 'bn' ? 'তুলনা: মডারেটর বনাম XADIK AI' : 'Compare: Moderator vs XADIK AI',
    },
    ...(publishedPosts.length > 0 ? [{ to: '/blog', label: t.blog.title }] : []),
    {
      to: '/status',
      label: lang === 'bn' ? 'সিস্টেম স্ট্যাটাস' : 'System Status',
    },
    {
      to: '/changelog',
      label: lang === 'bn' ? 'নতুন যা এলো ও রোডম্যাপ' : 'Changelog & Roadmap',
    },
    { to: '/wishlist', label: t.wishlist.title },
    { to: '/my-purchases', label: t.footer.myPurchasesLink },
    { to: '/privacy', label: t.footer.privacy },
    { to: '/terms', label: t.footer.terms },
    { to: '/refund-policy', label: t.footer.refundPolicy },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0B0F14] pt-[88px] pb-20 sm:pt-[100px] md:pb-28">
      <SceneBackdrop tone="slate" grid />
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        <header className="max-w-[700px] pb-8">
          <p className="inline-flex items-center gap-2.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
            <span aria-hidden="true" className="h-px w-5 bg-[#2DD4BF]/60" />
            <span>{t.sitemap.eyebrow}</span>
          </p>
          <h1 className="font-display mt-3.5 text-[clamp(1.9rem,4.4vw,2.95rem)] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#F4F1EA]">
            {t.sitemap.title}
          </h1>
          <p className="mt-2.5 text-[15px] leading-[1.65] text-[#9AA7B0]">
            {t.sitemap.subtitle}
          </p>
        </header>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Main Pages */}
          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <Globe className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                {t.sitemap.mainPagesTitle}
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5">
              {staticLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-2 text-[14.5px] text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-[12px] text-[#9AA7B0]/55">{item.to}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Active Products */}
          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-5 w-5 text-[#E9A426]" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                {t.sitemap.productsTitle}
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5">
              {activeProducts.map((product) => (
                <li key={product.slug}>
                  <Link
                    to={`/product/${product.slug}`}
                    className="inline-flex flex-wrap items-center gap-2 text-[14.5px] text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
                  >
                    <span>{product.name}</span>
                    <span className="font-mono text-[12px] text-[#9AA7B0]/55">
                      /product/{product.slug}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Active Projects */}
          <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <FolderKanban className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
              <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                {t.sitemap.projectsTitle}
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5">
              {activeProjects.map((project) => (
                <li key={project.slug}>
                  <Link
                    to={`/project/${project.slug}`}
                    className="inline-flex flex-wrap items-center gap-2 text-[14.5px] text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
                  >
                    <span>{project.name}</span>
                    <span className="font-mono text-[12px] text-[#9AA7B0]/55">
                      /project/{project.slug}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* Published Blog Posts (shown only when >= 1 published post exists) */}
          {publishedPosts.length > 0 && (
            <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-[#2DD4BF]" aria-hidden="true" />
                <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                  {t.sitemap.blogTitle}
                </h2>
              </div>
              <ul className="mt-4 space-y-2.5">
                {publishedPosts.map((post) => (
                  <li key={post.slug}>
                    <Link
                      to={`/blog/${post.slug}`}
                      className="inline-flex flex-wrap items-center gap-2 text-[14.5px] text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
                    >
                      <span>
                        {lang === 'bn' ? post.titleBn || post.titleEn : post.titleEn || post.titleBn}
                      </span>
                      <span className="font-mono text-[12px] text-[#9AA7B0]/55">
                        /blog/{post.slug}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Published Landing Pages (/lp/:slug) */}
          {landingPages.length > 0 && (
            <section className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-6">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-[#E9A426]" aria-hidden="true" />
                <h2 className="font-display text-[18px] font-bold text-[#F4F1EA]">
                  {lang === 'bn' ? 'সমাধান ও ল্যান্ডিং পেজ' : 'Solution Landing Pages'}
                </h2>
              </div>
              <ul className="mt-4 space-y-2.5">
                {landingPages.map((lp) => (
                  <li key={lp.slug}>
                    <Link
                      to={`/lp/${lp.slug}`}
                      className="inline-flex flex-wrap items-center gap-2 text-[14.5px] text-[#9AA7B0] transition-colors hover:text-[#2DD4BF]"
                    >
                      <span>
                        {lang === 'bn' ? lp.heroTitleBn || lp.heroTitleEn : lp.heroTitleEn || lp.heroTitleBn}
                      </span>
                      <span className="font-mono text-[12px] text-[#9AA7B0]/55">
                        /lp/{lp.slug}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
