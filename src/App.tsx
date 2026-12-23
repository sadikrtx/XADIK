import { MotionConfig } from 'framer-motion';
import { lazy, Suspense, useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { About } from './components/About';
import { AiChatWidget } from './components/AiChatWidget';
import { Contact } from './components/Contact';
import { DemoBookingModal } from './components/DemoBookingModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Faq } from './components/Faq';
import { Footer } from './components/Footer';
import { GoogleAnalyticsLoader } from './components/GoogleAnalyticsLoader';
import { Hero } from './components/Hero';
import { HomeJsonLd } from './components/HomeJsonLd';
import { HomeLiveDemoSection } from './components/HomeLiveDemoSection';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PaymentProofWall } from './components/PaymentProofWall';
import { Portfolio } from './components/Portfolio';
import { Process } from './components/Process';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';
import { QuoteBuilderSection } from './components/QuoteBuilderSection';
import { RoiCalculator } from './components/RoiCalculator';
import { Services } from './components/Services';
import { SkillsMarquee } from './components/SkillsMarquee';
import { StorePreview } from './components/StorePreview';
import { Testimonials } from './components/Testimonials';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { XonaVoiceDemo } from './components/XonaVoiceDemo';
import { DemoBookingProvider } from './context/DemoBookingContext';
import { GrowthProvider } from './context/GrowthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { PayVerifySettingsProvider } from './context/PayVerifySettingsContext';
import { PostsProvider } from './context/PostsContext';
import { ProductsProvider } from './context/ProductsContext';
import { ProjectsProvider } from './context/ProjectsContext';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { SmoothScrollProvider } from './context/SmoothScrollContext';
import { StatusProvider } from './context/StatusContext';
import { WishlistProvider } from './context/WishlistContext';
import { useSeo } from './hooks/useSeo';
import { captureReferralFromUrl } from './services/growthService';
import { SEED_PRODUCTS } from './types/product';

const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const StorePage = lazy(() =>
  import('./pages/StorePage').then((m) => ({ default: m.StorePage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);
const MyPurchasesPage = lazy(() =>
  import('./pages/MyPurchasesPage').then((m) => ({ default: m.MyPurchasesPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const RefundPolicyPage = lazy(() =>
  import('./pages/RefundPolicyPage').then((m) => ({ default: m.RefundPolicyPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderSuccessPage = lazy(() =>
  import('./pages/OrderSuccessPage').then((m) => ({ default: m.OrderSuccessPage }))
);
const BlogListPage = lazy(() =>
  import('./pages/BlogListPage').then((m) => ({ default: m.BlogListPage }))
);
const BlogPostPage = lazy(() =>
  import('./pages/BlogPostPage').then((m) => ({ default: m.BlogPostPage }))
);
const WishlistPage = lazy(() =>
  import('./pages/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const SitemapPage = lazy(() =>
  import('./pages/SitemapPage').then((m) => ({ default: m.SitemapPage }))
);
const ComparePayVerifyPage = lazy(() =>
  import('./pages/ComparePayVerifyPage').then((m) => ({ default: m.ComparePayVerifyPage }))
);
const CompareXadikAiPage = lazy(() =>
  import('./pages/CompareXadikAiPage').then((m) => ({ default: m.CompareXadikAiPage }))
);
const StatusPage = lazy(() =>
  import('./pages/StatusPage').then((m) => ({ default: m.StatusPage }))
);
const ChangelogPage = lazy(() =>
  import('./pages/ChangelogPage').then((m) => ({ default: m.ChangelogPage }))
);
const AffiliatePage = lazy(() =>
  import('./pages/AffiliatePage').then((m) => ({ default: m.AffiliatePage }))
);
const AdminPage = lazy(() => import('./pages/AdminPage'));

function resolveSlugProductTitle(pathname: string): string | null {
  const rawSlug = decodeURIComponent(pathname.slice('/product/'.length).split('/')[0] || '').trim();
  if (!rawSlug) return null;
  const known = SEED_PRODUCTS.find((p) => p.slug === rawSlug);
  if (known) return known.name;
  return rawSlug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getImmediateRouteTitle(pathname: string, lang: 'bn' | 'en', siteName: string): string | null {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/') return `${siteName} — AI Tools & Web Apps`;
  if (normalized === '/store') {
    return lang === 'bn'
      ? `ডিজিটাল প্রোডাক্ট স্টোর — ${siteName}`
      : `Digital Product Store — ${siteName}`;
  }
  if (normalized.startsWith('/product/')) {
    const productTitle = resolveSlugProductTitle(normalized);
    if (productTitle) return `${productTitle} — ${siteName}`;
    return lang === 'bn' ? `প্রোডাক্ট বিস্তারিত — ${siteName}` : `Product Details — ${siteName}`;
  }
  if (pathname === '/about') {
    return lang === 'bn' ? `আমার গল্প ও মিডিয়া কিট — ${siteName}` : `My Story & Media Kit — ${siteName}`;
  }
  if (pathname === '/status') {
    return lang === 'bn' ? `সিস্টেম স্ট্যাটাস — ${siteName}` : `System Status — ${siteName}`;
  }
  if (pathname === '/changelog') {
    return lang === 'bn' ? `চেঞ্জলগ ও রোডম্যাপ — ${siteName}` : `Changelog & Roadmap — ${siteName}`;
  }
  if (pathname === '/affiliate') {
    return lang === 'bn' ? `রেফারেল ও অ্যাফিলিয়েট — ${siteName}` : `Affiliate Program — ${siteName}`;
  }
  if (pathname === '/blog') {
    return lang === 'bn' ? `ব্লগ — ${siteName}` : `Blog — ${siteName}`;
  }
  if (pathname === '/wishlist') {
    return lang === 'bn' ? `উইশলিস্ট — ${siteName}` : `Wishlist — ${siteName}`;
  }
  if (pathname === '/my-purchases' || pathname === '/portal') {
    return lang === 'bn' ? `আমার পোর্টাল — ${siteName}` : `Client Portal — ${siteName}`;
  }
  return null;
}

function RouteLoader({ pathname = '' }: { pathname?: string }) {
  if (pathname === '/store') {
    return (
      <div
        aria-hidden="true"
        className="mx-auto min-h-[75vh] w-full max-w-[1200px] bg-[#0B0F14] px-4 pt-[112px] pb-20 sm:px-5"
      >
        <div className="h-6 w-28 rounded-full bg-white/[0.05]" />
        <div className="mt-4 h-10 w-3/4 max-w-[380px] rounded-xl bg-white/[0.06]" />
        <div className="mt-3 h-5 w-full max-w-[520px] rounded-lg bg-white/[0.04]" />
        <div className="mt-8 flex gap-2">
          <div className="h-10 w-24 rounded-full bg-white/[0.05]" />
          <div className="h-10 w-28 rounded-full bg-white/[0.04]" />
          <div className="h-10 w-24 rounded-full bg-white/[0.04]" />
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-[290px] animate-pulse rounded-[20px] border border-white/[0.06] bg-[#12181F]"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="mx-auto min-h-[70vh] w-full max-w-[1200px] bg-[#0B0F14] px-5 pt-[112px] pb-20"
    >
      <div className="h-6 w-28 rounded-full bg-white/[0.04]" />
      <div className="mt-4 h-10 w-2/3 max-w-[420px] rounded-xl bg-white/[0.05]" />
      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-56 rounded-[20px] border border-white/[0.06] bg-[#12181F]" />
        <div className="h-56 rounded-[20px] border border-white/[0.06] bg-[#12181F]" />
        <div className="hidden h-56 rounded-[20px] border border-white/[0.06] bg-[#12181F] lg:block" />
      </div>
    </div>
  );
}

function HomePage() {
  const { settings } = useSettings();
  const siteName = settings.siteName?.trim() || 'XADIK';

  useSeo({
    title: `${siteName} — AI Tools & Web Apps`,
    description:
      settings.heroSubtitle.en ||
      'XADIK — AI agents, payment automation and modern web apps for businesses in Bangladesh, plus a digital product store.',
  });

  return (
    <>
      <HomeJsonLd />
      <Hero />
      <SkillsMarquee />
      <Services />
      <QuoteBuilderSection />
      <Portfolio />
      <HomeLiveDemoSection />
      <XonaVoiceDemo variant="section" />
      <RoiCalculator variant="section" />
      <StorePreview />
      <PaymentProofWall variant="home" />
      <About />
      <Process />
      <Testimonials />
      <Faq />
      <Contact />
    </>
  );
}

function AppShell() {
  const location = useLocation();
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const siteName = settings.siteName?.trim() || 'XADIK';
  const isAdminRoute =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  // Update title synchronously before paint while lazy route chunks load
  useLayoutEffect(() => {
    const immediateTitle = getImmediateRouteTitle(location.pathname, lang, siteName);
    if (immediateTitle) {
      document.title = immediateTitle;
    }
  }, [location.pathname, lang, siteName]);

  useEffect(() => {
    if (location.search.includes('ref=')) {
      void captureReferralFromUrl(location.search);
    }
  }, [location.search]);

  if (isAdminRoute) {
    return (
      <Suspense fallback={<RouteLoader pathname={location.pathname} />}>
        <Routes>
          <Route path="/admin/*" element={<AdminPage />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <PayVerifySettingsProvider>
      <ProjectsProvider>
        <StatusProvider>
          <ProductsProvider>
            <PostsProvider>
              <GrowthProvider>
                <WishlistProvider>
                  <DemoBookingProvider>
                    <GoogleAnalyticsLoader />
                    <SmoothScrollProvider>
                      <div className="flex min-h-screen flex-col bg-[#0B0F14] text-[#F4F1EA]">
                        <a
                          href="#main-content"
                          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:rounded-[12px] focus:bg-[#2DD4BF] focus:px-4 focus:py-2 focus:text-[14px] focus:font-bold focus:text-[#0B0F14] focus:outline-none"
                        >
                          মূল কনটেন্টে যান / Skip to main content
                        </a>
                        <Navbar />
                        <OfflineIndicator />
                        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
                          <Suspense fallback={<RouteLoader pathname={location.pathname} />}>
                            <Routes>
                              <Route path="/" element={<HomePage />} />
                              <Route path="/about" element={<AboutPage />} />
                              <Route path="/lp/:slug" element={<LandingPage />} />
                              <Route path="/store" element={<StorePage />} />
                              <Route path="/product/:slug" element={<ProductDetailPage />} />
                              <Route path="/wishlist" element={<WishlistPage />} />
                              <Route path="/blog" element={<BlogListPage />} />
                              <Route path="/blog/:slug" element={<BlogPostPage />} />
                              <Route path="/sitemap" element={<SitemapPage />} />
                              <Route path="/status" element={<StatusPage />} />
                              <Route path="/changelog" element={<ChangelogPage />} />
                              <Route path="/affiliate" element={<AffiliatePage />} />
                              <Route path="/my-purchases" element={<MyPurchasesPage />} />
                              <Route path="/portal" element={<MyPurchasesPage />} />
                              <Route path="/project/:slug" element={<ProjectDetailPage />} />
                              <Route path="/compare/payverify" element={<ComparePayVerifyPage />} />
                              <Route path="/compare/xadik-ai" element={<CompareXadikAiPage />} />
                              <Route path="/checkout" element={<NotFoundPage mode="checkout" />} />
                              <Route path="/checkout/:slug" element={<CheckoutPage />} />
                              <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
                              <Route path="/privacy" element={<PrivacyPolicyPage />} />
                              <Route path="/terms" element={<TermsPage />} />
                              <Route path="/refund-policy" element={<RefundPolicyPage />} />
                              <Route path="*" element={<NotFoundPage />} />
                            </Routes>
                          </Suspense>
                        </main>
                        <Footer />
                        <AiChatWidget />
                        <WhatsAppFloat />
                        <PwaInstallPrompt />
                        <DemoBookingModal />
                      </div>
                    </SmoothScrollProvider>
                  </DemoBookingProvider>
                </WishlistProvider>
              </GrowthProvider>
            </PostsProvider>
          </ProductsProvider>
        </StatusProvider>
      </ProjectsProvider>
    </PayVerifySettingsProvider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter>
          <LanguageProvider>
            <SettingsProvider>
              <AppShell />
            </SettingsProvider>
          </LanguageProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  );
}
