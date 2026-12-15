import { MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { DemoBookingModal } from './components/DemoBookingModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Faq } from './components/Faq';
import { Footer } from './components/Footer';
import { GoogleAnalyticsLoader } from './components/GoogleAnalyticsLoader';
import { Hero } from './components/Hero';
import { HomeJsonLd } from './components/HomeJsonLd';
import { Navbar } from './components/Navbar';
import { Portfolio } from './components/Portfolio';
import { Process } from './components/Process';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';
import { Services } from './components/Services';
import { SkillsMarquee } from './components/SkillsMarquee';
import { StorePreview } from './components/StorePreview';
import { Testimonials } from './components/Testimonials';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { DemoBookingProvider } from './context/DemoBookingContext';
import { LanguageProvider } from './context/LanguageContext';
import { PayVerifySettingsProvider } from './context/PayVerifySettingsContext';
import { PostsProvider } from './context/PostsContext';
import { ProductsProvider } from './context/ProductsContext';
import { ProjectsProvider } from './context/ProjectsContext';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { SmoothScrollProvider } from './context/SmoothScrollContext';
import { WishlistProvider } from './context/WishlistContext';
import { useSeo } from './hooks/useSeo';
import { MyPurchasesPage } from './pages/MyPurchasesPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { RefundPolicyPage } from './pages/RefundPolicyPage';
import { StorePage } from './pages/StorePage';
import { TermsPage } from './pages/TermsPage';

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
const AdminPage = lazy(() => import('./pages/AdminPage'));

function RouteLoader() {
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
      <Portfolio />
      <StorePreview />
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
  const isAdminRoute =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  if (isAdminRoute) {
    return (
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/admin/*" element={<AdminPage />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <PayVerifySettingsProvider>
      <ProjectsProvider>
        <ProductsProvider>
          <PostsProvider>
            <WishlistProvider>
              <DemoBookingProvider>
                <GoogleAnalyticsLoader />
                <SmoothScrollProvider>
                  <div className="flex min-h-screen flex-col bg-[#0B0F14] text-[#F4F1EA]">
                    <Navbar />
                    <main className="flex-1">
                      <Suspense fallback={<RouteLoader />}>
                        <Routes>
                          <Route path="/" element={<HomePage />} />
                          <Route path="/store" element={<StorePage />} />
                          <Route path="/product/:slug" element={<ProductDetailPage />} />
                          <Route path="/wishlist" element={<WishlistPage />} />
                          <Route path="/blog" element={<BlogListPage />} />
                          <Route path="/blog/:slug" element={<BlogPostPage />} />
                          <Route path="/sitemap" element={<SitemapPage />} />
                          <Route path="/my-purchases" element={<MyPurchasesPage />} />
                          <Route path="/project/:slug" element={<ProjectDetailPage />} />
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
                    <WhatsAppFloat />
                    <PwaInstallPrompt />
                    <DemoBookingModal />
                  </div>
                </SmoothScrollProvider>
              </DemoBookingProvider>
            </WishlistProvider>
          </PostsProvider>
        </ProductsProvider>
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
