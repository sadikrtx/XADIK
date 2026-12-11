import { MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Faq } from './components/Faq';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { HomeJsonLd } from './components/HomeJsonLd';
import { Navbar } from './components/Navbar';
import { Portfolio } from './components/Portfolio';
import { Process } from './components/Process';
import { Services } from './components/Services';
import { SkillsMarquee } from './components/SkillsMarquee';
import { Testimonials } from './components/Testimonials';
import { WorkedWith } from './components/WorkedWith';
import { LanguageProvider } from './context/LanguageContext';
import { PayVerifySettingsProvider } from './context/PayVerifySettingsContext';
import { ProjectsProvider } from './context/ProjectsContext';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { SmoothScrollProvider } from './context/SmoothScrollContext';
import { useSeo } from './hooks/useSeo';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { TermsPage } from './pages/TermsPage';

const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderSuccessPage = lazy(() =>
  import('./pages/OrderSuccessPage').then((m) => ({ default: m.OrderSuccessPage }))
);
const AdminPage = lazy(() => import('./pages/AdminPage'));

function RouteLoader() {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center bg-[#0B0F14]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2DD4BF]/25 border-t-[#2DD4BF]" />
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
      <section id="store" aria-hidden="true" className="scroll-mt-20" />
      <About />
      <Process />
      <WorkedWith />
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
        <SmoothScrollProvider>
          <div className="flex min-h-screen flex-col bg-[#0B0F14] text-[#F4F1EA]">
            <Navbar />
            <main className="flex-1">
              <Suspense fallback={<RouteLoader />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/project/:slug" element={<ProjectDetailPage />} />
                  <Route path="/checkout/:slug" element={<CheckoutPage />} />
                  <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
          </div>
        </SmoothScrollProvider>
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
