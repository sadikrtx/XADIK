import { BookOpen, FolderKanban, Globe, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { usePosts } from '../context/PostsContext';
import { useProducts } from '../context/ProductsContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';

export function SitemapPage() {
  const { lang, t } = useLanguage();
  const { products } = useProducts();
  const { projects } = useProjects();
  const { publishedPosts } = usePosts();
  const { settings } = useSettings();

  const siteName = settings.siteName?.trim() || 'XADIK';

  useSeo({
    title: `${t.sitemap.title} — ${siteName}`,
    description: t.sitemap.subtitle,
  });

  const activeProducts = products.filter((p) => p.active);
  const activeProjects = projects.filter((p) => p.active);

  const staticLinks = [
    { to: '/', label: t.nav.home },
    { to: '/store', label: t.nav.store },
    ...(publishedPosts.length > 0 ? [{ to: '/blog', label: t.blog.title }] : []),
    { to: '/wishlist', label: t.wishlist.title },
    { to: '/my-purchases', label: t.footer.myPurchasesLink },
    { to: '/privacy', label: t.footer.privacy },
    { to: '/terms', label: t.footer.terms },
    { to: '/refund-policy', label: t.footer.refundPolicy },
  ];

  return (
    <div className="min-h-screen bg-[#0B0F14] pt-[88px] pb-20 sm:pt-[100px] md:pb-28">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-5">
        <header className="max-w-[700px] pb-8">
          <span className="inline-flex items-center rounded-full border border-white/[0.06] bg-[#12181F] px-[14px] py-[6px] text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
            {t.sitemap.eyebrow}
          </span>
          <h1 className="font-display mt-3.5 text-[clamp(1.9rem,4.4vw,2.8rem)] font-extrabold leading-[1.15] text-[#F4F1EA]">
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
        </div>
      </div>
    </div>
  );
}
