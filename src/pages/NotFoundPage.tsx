import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Search, ShoppingBag } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MOTION_EASE, useIsStaticMotion } from '../components/MotionPrimitives';
import { SceneBackdrop } from '../components/PageSceneShell';
import { useLanguage } from '../context/LanguageContext';
import { usePosts } from '../context/PostsContext';
import { useProducts } from '../context/ProductsContext';
import { useProjects } from '../context/ProjectsContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import { subscribePublishedLandingPages } from '../services/brandSeoService';
import type { LandingPage } from '../types/brandSeoAnalytics';

interface NotFoundPageProps {
  mode?: 'default' | 'checkout';
}

interface SearchResultItem {
  to: string;
  label: string;
  kindBn: string;
  kindEn: string;
}

export function NotFoundPage({ mode = 'default' }: NotFoundPageProps) {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { products } = useProducts();
  const { projects } = useProjects();
  const { publishedPosts } = usePosts();
  const staticMotion = useIsStaticMotion();

  const [queryText, setQueryText] = useState('');
  const [landingPages, setLandingPages] = useState<LandingPage[]>([]);

  useEffect(() => {
    const unsub = subscribePublishedLandingPages(setLandingPages);
    return () => unsub();
  }, []);

  const siteName = settings.siteName?.trim() || 'XADIK';
  const title = mode === 'checkout' ? t.notFound.checkoutMissingTitle : t.notFound.title;
  const subtitle = mode === 'checkout' ? t.notFound.checkoutMissingSubtitle : t.notFound.subtitle;

  useSeo({
    title: `404 — ${title} — ${siteName}`,
    description: subtitle,
  });

  const searchablePool = useMemo<SearchResultItem[]>(() => {
    const list: SearchResultItem[] = [];
    for (const prod of products) {
      if (!prod.active) continue;
      list.push({
        to: `/product/${prod.slug}`,
        label: prod.name,
        kindBn: 'প্রোডাক্ট',
        kindEn: 'Product',
      });
    }
    for (const proj of projects) {
      if (!proj.active) continue;
      list.push({
        to: `/project/${proj.slug}`,
        label: proj.name,
        kindBn: 'প্রজেক্ট',
        kindEn: 'Project',
      });
    }
    for (const post of publishedPosts) {
      list.push({
        to: `/blog/${post.slug}`,
        label: lang === 'bn' ? post.titleBn || post.titleEn : post.titleEn || post.titleBn,
        kindBn: 'ব্লগ',
        kindEn: 'Blog',
      });
    }
    for (const lp of landingPages) {
      if (!lp.published) continue;
      list.push({
        to: `/lp/${lp.slug}`,
        label: lang === 'bn' ? lp.heroTitleBn || lp.heroTitleEn : lp.heroTitleEn || lp.heroTitleBn,
        kindBn: 'সমাধান পেজ',
        kindEn: 'Landing Page',
      });
    }
    return list;
  }, [products, projects, publishedPosts, landingPages, lang]);

  const matches = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return [];
    return searchablePool
      .filter((item) => item.label.toLowerCase().includes(q) || item.to.toLowerCase().includes(q))
      .slice(0, 6);
  }, [searchablePool, queryText]);

  const popularLinks = [
    { to: '/', label: t.nav.home },
    { to: '/store', label: t.nav.store },
    { to: '/about', label: lang === 'bn' ? 'আমার গল্প' : 'About Story' },
    { to: '/status', label: lang === 'bn' ? 'সিস্টেম স্ট্যাটাস' : 'Status' },
    { to: '/blog', label: t.blog.title },
    { to: '/my-purchases', label: t.footer.myPurchasesLink },
  ];

  return (
    <div className="relative flex min-h-[80vh] items-center justify-center overflow-x-clip bg-[#0B0F14]">
      <SceneBackdrop tone="finale" grid />
      <section className="relative z-10 mx-auto flex w-full max-w-[900px] flex-col items-center justify-center px-4 pt-[108px] pb-20 text-center sm:px-5">
        <motion.div
          initial={staticMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: staticMotion ? 0 : 0.45, ease: MOTION_EASE }}
          className="glass-instrument glass-panel w-full max-w-[580px] rounded-[26px] border border-white/[0.11] px-6 py-10 shadow-[0_28px_80px_rgba(0,0,0,0.52)] sm:px-10 sm:py-12"
        >
          <p className="inline-flex items-center justify-center gap-2.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
            <span aria-hidden="true" className="h-px w-5 bg-[#2DD4BF]/60" />
            <span>{t.notFound.eyebrow}</span>
            <span aria-hidden="true" className="h-px w-5 bg-[#2DD4BF]/60" />
          </p>

          <motion.p
            aria-hidden="true"
            initial={staticMotion ? false : { opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: staticMotion ? 0 : 0.52, delay: staticMotion ? 0 : 0.08, ease: MOTION_EASE }}
            className="font-display text-gradient-shift notfound-float-glow mt-4 text-[68px] font-extrabold leading-none tracking-[-0.04em] tabular-nums sm:text-[84px]"
          >
            404
          </motion.p>

        <h1 className="font-display mt-3 text-[clamp(1.5rem,4vw,2rem)] font-extrabold leading-tight text-[#F4F1EA]">
          {title}
        </h1>

        <p className="mt-2.5 text-[15px] leading-relaxed text-[#9AA7B0]">{subtitle}</p>

        {/* Live Search Across Products, Projects, Blog & Landing Pages */}
        <div className="mt-6 text-left">
          <label htmlFor="notfound-search" className="sr-only">
            {lang === 'bn' ? 'সাইটে খুঁজুন' : 'Search site'}
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9AA7B0]"
              aria-hidden="true"
            />
            <input
              id="notfound-search"
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'প্রোডাক্ট, প্রজেক্ট বা ব্লগ খুঁজে দেখুন…'
                  : 'Search products, projects, or blog posts…'
              }
              className="min-h-[46px] w-full rounded-[14px] border border-white/[0.1] bg-[#0B0F14] pr-4 pl-10 text-[14.5px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/60 focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          {queryText.trim().length > 0 && (
            <div className="mt-2.5 rounded-[14px] border border-white/[0.08] bg-[#0B0F14] p-2">
              {matches.length === 0 ? (
                <p className="px-3 py-2 text-[13px] text-[#9AA7B0]">
                  {lang === 'bn'
                    ? 'কোনো মিল খুঁজে পাওয়া যায়নি। নিচের জনপ্রিয় লিংকগুলো দেখুন।'
                    : 'No matching pages found. Try the popular links below.'}
                </p>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {matches.map((item) => (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className="flex items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
                      >
                        <span className="min-w-0 truncate text-[13.5px] font-semibold text-[#F4F1EA]">
                          {item.label}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2DD4BF]">
                          <span>{lang === 'bn' ? item.kindBn : item.kindEn}</span>
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <motion.div
          initial={staticMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: staticMotion ? 0 : 0.4, delay: staticMotion ? 0 : 0.2, ease: MOTION_EASE }}
          className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center"
        >
          <Link
            to="/"
            className="bg-gradient-accent btn-shine inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-3 text-[15px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.notFound.homeButton}</span>
          </Link>

          <Link
            to="/store"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border border-white/[0.14] bg-[#0B0F14]/70 px-6 py-3 text-[15px] font-semibold text-[#F4F1EA] transition-colors duration-200 hover:border-[#2DD4BF] hover:text-[#2DD4BF] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
            <span>{t.notFound.storeButton}</span>
          </Link>
        </motion.div>

        {/* Popular Links */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 border-t border-white/[0.06] pt-5">
          {popularLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-full border border-white/[0.08] bg-[#0B0F14] px-3 py-1 text-[12px] font-medium text-[#9AA7B0] transition-colors hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
            >
              {link.label}
            </Link>
          ))}
        </div>
        </motion.div>
      </section>
    </div>
  );
}
