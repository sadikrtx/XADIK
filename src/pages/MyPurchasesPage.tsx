import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Download,
  Headphones,
  Link2,
  Loader2,
  Package,
  ReceiptText,
  Search,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ReferralShareCard } from '../components/ReferralShareCard';
import { sanitizeExternalUrl } from '../components/SocialIcons';
import { PortalAuthSection } from '../components/portal/PortalAuthSection';
import { PortalOrdersTab } from '../components/portal/PortalOrdersTab';
import { PortalProductsTab } from '../components/portal/PortalProductsTab';
import { PortalProfileTab } from '../components/portal/PortalProfileTab';
import { PortalSupportTab } from '../components/portal/PortalSupportTab';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import { lookupBuyerOrder } from '../services/ordersService';
import {
  ensureCustomerProfile,
  linkOrderToCustomerProfile,
  signOutCustomer,
  subscribeCustomerAuth,
  subscribeCustomerOrders,
  subscribeCustomerProfile,
  subscribeCustomerSupportTickets,
  toggleCustomerOnboardingStep,
} from '../services/portalService';
import {
  ensureCustomerAffiliateProfile,
  subscribeCustomerAffiliateProfile,
  subscribeCustomerCommissions,
  subscribeCustomerOwnReviews,
  subscribeCustomerPayouts,
} from '../services/growthService';
import { ACCOUNT_ACTIVATION_NOTE, type Order, type OrderStatus } from '../types/order';
import type { CustomerProfile, SupportTicket } from '../types/portal';
import type {
  AffiliateProfile,
  PayoutRequest,
  ReferralCommission,
} from '../types/growthCampaigns';
import type { Review } from '../types/review';
import { formatOrderDate, formatTaka } from '../utils/format';

const EASE_CURVE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type PortalTabId = 'products' | 'orders' | 'support' | 'profile';

async function copyTextSafe(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function StatusBadge({ status, label }: { status: OrderStatus; label: string }) {
  const styles: Record<OrderStatus, string> = {
    delivered: 'border-[#2DD4BF]/35 bg-[#2DD4BF]/12 text-[#2DD4BF]',
    paid: 'border-[#E9A426]/35 bg-[#E9A426]/12 text-[#E9A426]',
    pending: 'border-white/[0.14] bg-white/[0.06] text-[#9AA7B0]',
    failed: 'border-[#F87171]/35 bg-[#F87171]/12 text-[#F87171]',
    refunded: 'border-[#E9A426]/35 bg-[#E9A426]/12 text-[#E9A426]',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-[12px] font-semibold ${styles[status]}`}
    >
      {label}
    </span>
  );
}

export function MyPurchasesPage() {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const { products } = useProducts();
  const prefersReducedMotion = useReducedMotion();

  // Auth & portal data
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [affiliateProfile, setAffiliateProfile] = useState<AffiliateProfile | null>(null);
  const [commissions, setCommissions] = useState<ReferralCommission[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [ownReviews, setOwnReviews] = useState<Review[]>([]);
  const [activeTab, setActiveTab] = useState<PortalTabId>('products');

  // Signed-out toggle (Auth vs Guest Lookup)
  const [guestModeOpen, setGuestModeOpen] = useState(false);

  // Guest order lookup state
  const [phone, setPhone] = useState('');
  const [orderId, setOrderId] = useState('');
  const [searching, setSearching] = useState(false);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);
  const [foundOrder, setFoundOrder] = useState<Order | null>(null);

  // Link guest order popup modal (for signed-in users)
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkOrderId, setLinkOrderId] = useState('');
  const [linkPhone, setLinkPhone] = useState('');
  const [linkingOrder, setLinkingOrder] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const siteName = settings.siteName?.trim() || 'XADIK';

  useSeo({
    title:
      lang === 'bn'
        ? `ক্লায়েন্ট পোর্টাল ও অর্ডার — ${siteName}`
        : `Client Portal & Purchases — ${siteName}`,
    description: t.myPurchases.subtitle,
  });

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const handleCopy = async (value: string) => {
    const ok = await copyTextSafe(value);
    if (ok) {
      showToast(t.myPurchases.copiedToast);
    }
  };

  useEffect(() => {
    const unsub = subscribeCustomerAuth((user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        void ensureCustomerProfile(user);
      } else {
        setProfile(null);
        setOrders([]);
        setTickets([]);
        setAffiliateProfile(null);
        setCommissions([]);
        setPayouts([]);
        setOwnReviews([]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authUser?.uid) return;
    const unsubProfile = subscribeCustomerProfile(authUser.uid, (nextProf) => {
      setProfile(nextProf);
      if (nextProf && !nextProf.affiliateCode) {
        void ensureCustomerAffiliateProfile(authUser, nextProf);
      }
    });
    const unsubTickets = subscribeCustomerSupportTickets(authUser.uid, setTickets);
    const unsubAff = subscribeCustomerAffiliateProfile(authUser.uid, setAffiliateProfile);
    const unsubComm = subscribeCustomerCommissions(authUser.uid, setCommissions);
    const unsubPayouts = subscribeCustomerPayouts(authUser.uid, setPayouts);
    const unsubOwnReviews = subscribeCustomerOwnReviews(authUser.uid, setOwnReviews);
    return () => {
      unsubProfile();
      unsubTickets();
      unsubAff();
      unsubComm();
      unsubPayouts();
      unsubOwnReviews();
    };
  }, [authUser]);

  const linkedOrderKey = (profile?.linkedOrderIds ?? []).join(',');

  useEffect(() => {
    if (!authUser?.uid) return;
    const unsubOrders = subscribeCustomerOrders(
      {
        uid: authUser.uid,
        email: authUser.email,
        emailVerified: authUser.emailVerified,
        linkedOrderIds: profile?.linkedOrderIds ?? [],
      },
      setOrders
    );
    return () => unsubOrders();
  }, [authUser?.uid, authUser?.email, authUser?.emailVerified, linkedOrderKey]);

  const handleSubmitGuestLookup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (searching) return;

    setSearching(true);
    setNotFoundError(null);
    setFoundOrder(null);

    try {
      const matched = await lookupBuyerOrder(orderId, phone);
      if (!matched) {
        setNotFoundError(t.myPurchases.notFoundError);
      } else {
        setFoundOrder(matched);
      }
    } catch {
      setNotFoundError(t.myPurchases.notFoundError);
    } finally {
      setSearching(false);
    }
  };

  const handleLinkOrderSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser?.uid || linkingOrder) return;
    setLinkingOrder(true);
    setLinkError(null);
    try {
      const matched = await linkOrderToCustomerProfile(authUser.uid, linkOrderId, linkPhone);
      if (!matched) {
        setLinkError(t.myPurchases.notFoundError);
      } else {
        setLinkModalOpen(false);
        setLinkOrderId('');
        setLinkPhone('');
        showToast(
          lang === 'bn'
            ? `অর্ডার #${matched.orderId} যুক্ত হয়েছে`
            : `Order #${matched.orderId} linked`
        );
      }
    } catch {
      setLinkError(t.myPurchases.notFoundError);
    } finally {
      setLinkingOrder(false);
    }
  };

  const handleToggleOnboardingStep = async (
    productSlug: string,
    stepId: string,
    nextDone: boolean
  ) => {
    if (!authUser?.uid) return;
    await toggleCustomerOnboardingStep(
      authUser.uid,
      productSlug,
      stepId,
      nextDone,
      profile?.onboardingProgress ?? {}
    );
  };

  const unreadSupportCount = tickets.filter((tk) => tk.unreadByCustomer).length;

  const portalTabs: Array<{
    id: PortalTabId;
    labelBn: string;
    labelEn: string;
    shortBn: string;
    shortEn: string;
    icon: typeof Package;
    badge?: number;
  }> = [
    {
      id: 'products',
      labelBn: 'আমার প্রোডাক্ট',
      labelEn: 'My Products',
      shortBn: 'প্রোডাক্ট',
      shortEn: 'Products',
      icon: Package,
    },
    {
      id: 'orders',
      labelBn: 'অর্ডার ও ইনভয়েস',
      labelEn: 'Orders & Invoices',
      shortBn: 'অর্ডার',
      shortEn: 'Orders',
      icon: ReceiptText,
    },
    {
      id: 'support',
      labelBn: 'সাপোর্ট',
      labelEn: 'Support',
      shortBn: 'সাপোর্ট',
      shortEn: 'Support',
      icon: Headphones,
      badge: unreadSupportCount,
    },
    {
      id: 'profile',
      labelBn: 'প্রোফাইল',
      labelEn: 'Profile',
      shortBn: 'প্রোফাইল',
      shortEn: 'Profile',
      icon: UserIcon,
    },
  ];

  const deliveryText = foundOrder
    ? foundOrder.deliveryInfo.trim() ||
      (foundOrder.deliveryType === 'account' ? ACCOUNT_ACTIVATION_NOTE[lang] : '')
    : '';
  const downloadHref =
    foundOrder && foundOrder.deliveryType === 'download'
      ? sanitizeExternalUrl(foundOrder.deliveryInfo)
      : null;

  // Authenticated Client Portal View
  if (authReady && authUser) {
    return (
      <div className="min-h-screen bg-[#0B0F14] pt-[88px] pb-28 sm:pt-[102px] md:pb-24">
        <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-5">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-[#12181F] px-3 py-1 text-[11.5px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
                <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'bn' ? 'ক্লায়েন্ট পোর্টাল' : 'Client Portal'}</span>
              </span>
              <h1 className="font-display mt-2.5 text-[clamp(1.6rem,4vw,2.25rem)] font-extrabold leading-tight text-[#F4F1EA]">
                {lang === 'bn'
                  ? `স্বাগতম, ${profile?.displayName || authUser.displayName || 'ক্লায়েন্ট'}`
                  : `Welcome, ${profile?.displayName || authUser.displayName || 'Client'}`}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLinkModalOpen(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.1] bg-[#12181F] px-3.5 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF]"
              >
                <Link2 className="h-3.5 w-3.5 text-[#2DD4BF]" />
                <span>{lang === 'bn' ? 'অর্ডার লিংক করুন' : 'Link Order'}</span>
              </button>
              <Link
                to="/store"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 text-[13px] font-medium text-[#9AA7B0] hover:text-[#F4F1EA]"
              >
                <span>{lang === 'bn' ? 'স্টোর' : 'Store'}</span>
              </Link>
            </div>
          </div>

          {/* Desktop 4-Tab Bar */}
          <nav
            aria-label="Portal Navigation"
            className="mt-6 hidden gap-2 rounded-[18px] border border-white/[0.06] bg-[#12181F] p-1.5 md:grid md:grid-cols-4"
          >
            {portalTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[14px] px-3 text-[13.5px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-gradient-accent text-[#0B0F14] shadow-[0_6px_20px_rgba(45,212,191,0.25)]'
                      : 'text-[#9AA7B0] hover:bg-white/[0.04] hover:text-[#F4F1EA]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? tab.labelBn : tab.labelEn}</span>
                  {Boolean(tab.badge && tab.badge > 0) && (
                    <span
                      className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                        isActive ? 'bg-[#0B0F14] text-[#2DD4BF]' : 'bg-[#E9A426] text-[#0B0F14]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Active Tab Content */}
          <div className="mt-6">
            {activeTab === 'products' && (
              <PortalProductsTab
                orders={orders}
                products={products}
                profile={profile}
                ownReviews={ownReviews}
                customerUid={authUser.uid}
                customerName={profile?.displayName || authUser.displayName || ''}
                onToggleOnboardingStep={handleToggleOnboardingStep}
                onCopy={(val) => void handleCopy(val)}
                onOpenLinkOrderModal={() => setLinkModalOpen(true)}
                onToast={showToast}
              />
            )}

            {activeTab === 'orders' && (
              <PortalOrdersTab
                orders={orders}
                onCopy={(val) => void handleCopy(val)}
                onOpenLinkOrderModal={() => setLinkModalOpen(true)}
                onToast={showToast}
              />
            )}

            {activeTab === 'support' && (
              <PortalSupportTab
                uid={authUser.uid}
                userEmail={authUser.email || ''}
                userName={authUser.displayName || ''}
                profile={profile}
                orders={orders}
                products={products}
                tickets={tickets}
                onToast={showToast}
              />
            )}

            {activeTab === 'profile' && (
              <PortalProfileTab
                uid={authUser.uid}
                userEmail={authUser.email || ''}
                profile={profile}
                orders={orders}
                affiliateProfile={affiliateProfile}
                commissions={commissions}
                payouts={payouts}
                onCopy={(val) => void handleCopy(val)}
                onOpenLinkOrderModal={() => setLinkModalOpen(true)}
                onSignOut={signOutCustomer}
                onToast={showToast}
              />
            )}
          </div>
        </div>

        {/* Fixed Mobile Bottom Nav (strictly <= 15% viewport height) */}
        <nav
          aria-label="Mobile Portal Navigation"
          className="portal-print-hidden fixed inset-x-0 bottom-0 z-[55] grid h-16 grid-cols-4 border-t border-white/[0.08] bg-[#0B0F14]/95 px-1 backdrop-blur-lg md:hidden"
        >
          {portalTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                  isActive ? 'text-[#2DD4BF]' : 'text-[#9AA7B0]'
                }`}
              >
                <span className="relative">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  {Boolean(tab.badge && tab.badge > 0) && (
                    <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-[#E9A426]" />
                  )}
                </span>
                <span className="truncate">{lang === 'bn' ? tab.shortBn : tab.shortEn}</span>
              </button>
            );
          })}
        </nav>

        {/* Link Past Guest Order Modal */}
        {linkModalOpen && (
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            onClick={() => setLinkModalOpen(false)}
          >
            <div
              className="w-full max-w-[440px] rounded-[20px] border border-white/[0.08] bg-[#12181F] p-5 text-[#F4F1EA] shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
                <h3 className="font-display text-[17px] font-bold">
                  {lang === 'bn' ? 'আগের অর্ডার পোর্টালে যুক্ত করুন' : 'Link Existing Order'}
                </h3>
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-[#0B0F14] text-[#9AA7B0] hover:text-[#F4F1EA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-[13px] text-[#9AA7B0]">
                {lang === 'bn'
                  ? 'অর্ডারের সময় ব্যবহৃত মোবাইল নম্বর ও অর্ডার আইডি দিলে আপনার অ্যাকাউন্টে সেভ হয়ে যাবে।'
                  : 'Enter the Order ID and mobile number used at checkout to save it to your portal.'}
              </p>

              <form onSubmit={(e) => void handleLinkOrderSubmit(e)} className="mt-4 space-y-3.5">
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium">
                    {t.myPurchases.orderIdLabel}
                  </label>
                  <input
                    type="text"
                    value={linkOrderId}
                    onChange={(e) => {
                      setLinkOrderId(e.target.value.toUpperCase());
                      setLinkError(null);
                    }}
                    placeholder="XD-123456"
                    className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 font-mono text-[14.5px] uppercase text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium">
                    {t.myPurchases.phoneLabel}
                  </label>
                  <input
                    type="tel"
                    value={linkPhone}
                    onChange={(e) => {
                      setLinkPhone(e.target.value);
                      setLinkError(null);
                    }}
                    placeholder="01XXXXXXXXX"
                    className="min-h-[42px] w-full rounded-[12px] border border-white/[0.1] bg-[#0B0F14] px-3.5 text-[14.5px] text-[#F4F1EA] focus:border-[#2DD4BF] focus:outline-none"
                  />
                </div>
                {linkError && (
                  <p className="rounded-[10px] border border-[#F87171]/35 bg-[#F87171]/10 px-3 py-2 text-[12.5px] text-[#FCA5A5]">
                    {linkError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={linkingOrder}
                  className="bg-gradient-accent inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[14px] font-semibold text-[#0B0F14] disabled:opacity-60"
                >
                  {linkingOrder && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{lang === 'bn' ? 'যাচাই ও যুক্ত করুন' : 'Verify & Link'}</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="portal-print-hidden fixed bottom-20 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2.5 rounded-[14px] border border-[#2DD4BF]/35 bg-[#12181F] px-4 py-2.5 text-[13.5px] font-medium text-[#F4F1EA] shadow-[0_14px_36px_rgba(0,0,0,0.55)] md:bottom-6"
            >
              <Check className="h-4 w-4 text-[#2DD4BF]" strokeWidth={2.5} aria-hidden="true" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Signed-Out Experience: Portal Auth + Guest Order Lookup Switch
  return (
    <div className="min-h-screen bg-[#0B0F14] pt-[90px] pb-20 sm:pt-[104px] md:pb-28">
      <div className="mx-auto w-full max-w-[680px] px-4 sm:px-5">
        <Link
          to="/store"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#9AA7B0] transition-colors duration-200 hover:text-[#2DD4BF]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.myPurchases.backToStore}</span>
        </Link>

        {/* Header */}
        <header className="mt-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.06] bg-[#12181F] px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#2DD4BF]">
            <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ক্লায়েন্ট পোর্টাল' : t.myPurchases.eyebrow}</span>
          </span>
          <h1 className="font-display mt-3.5 text-[clamp(1.85rem,4.5vw,2.6rem)] font-extrabold leading-[1.15] text-[#F4F1EA]">
            {t.myPurchases.title}
          </h1>
          <p className="mt-2.5 text-[15px] leading-[1.65] text-[#9AA7B0]">
            {t.myPurchases.subtitle}
          </p>
        </header>

        {/* Mode Switcher: Portal Login vs Guest Order Lookup */}
        <div className="mt-6 flex gap-2 rounded-[16px] border border-white/[0.06] bg-[#12181F] p-1.5">
          <button
            type="button"
            onClick={() => setGuestModeOpen(false)}
            className={`min-h-[42px] flex-1 cursor-pointer rounded-[12px] px-3 text-[13.5px] font-semibold transition-colors ${
              !guestModeOpen
                ? 'bg-gradient-accent text-[#0B0F14]'
                : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
            }`}
          >
            {lang === 'bn' ? 'ক্লায়েন্ট পোর্টাল লগইন' : 'Client Portal Sign In'}
          </button>
          <button
            type="button"
            onClick={() => setGuestModeOpen(true)}
            className={`min-h-[42px] flex-1 cursor-pointer rounded-[12px] px-3 text-[13.5px] font-semibold transition-colors ${
              guestModeOpen
                ? 'bg-gradient-accent text-[#0B0F14]'
                : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
            }`}
          >
            {lang === 'bn' ? 'লগইন ছাড়াই অর্ডার খুঁজুন' : 'Lookup Order Without Login'}
          </button>
        </div>

        <div className="mt-5">
          {!guestModeOpen ? (
            <PortalAuthSection onToast={showToast} />
          ) : (
            <>
              {/* Preserved Guest Lookup Form */}
              <form
                onSubmit={handleSubmitGuestLookup}
                noValidate
                className="rounded-[20px] border border-white/[0.06] bg-[#12181F] p-5 sm:p-7"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="lookup-phone"
                      className="mb-1.5 block text-[14px] font-medium text-[#F4F1EA]"
                    >
                      {t.myPurchases.phoneLabel}
                    </label>
                    <input
                      id="lookup-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (notFoundError) setNotFoundError(null);
                      }}
                      placeholder={t.myPurchases.phonePlaceholder}
                      className="min-h-[46px] w-full rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-4 py-2.5 text-[16px] text-[#F4F1EA] placeholder:text-[#9AA7B0]/55 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="lookup-order-id"
                      className="mb-1.5 block text-[14px] font-medium text-[#F4F1EA]"
                    >
                      {t.myPurchases.orderIdLabel}
                    </label>
                    <input
                      id="lookup-order-id"
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      value={orderId}
                      onChange={(e) => {
                        setOrderId(e.target.value.toUpperCase());
                        if (notFoundError) setNotFoundError(null);
                      }}
                      placeholder={t.myPurchases.orderIdPlaceholder}
                      className="min-h-[46px] w-full rounded-[12px] border border-white/[0.10] bg-[#0B0F14] px-4 py-2.5 font-mono text-[16px] uppercase tracking-wider text-[#F4F1EA] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#9AA7B0]/55 transition-colors focus:border-[#2DD4BF] focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]/25 sm:text-[15px]"
                    />
                  </div>
                </div>

                {notFoundError && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-3 text-[13.5px] leading-relaxed text-[#FCA5A5]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
                    <span>{notFoundError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={searching}
                  className="bg-gradient-accent mt-5 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-[15.5px] font-semibold text-[#0B0F14] shadow-[0_8px_28px_rgba(45,212,191,0.28)] transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {searching ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>{t.myPurchases.searchingButton}</span>
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" aria-hidden="true" />
                      <span>{t.myPurchases.submitButton}</span>
                    </>
                  )}
                </button>
              </form>

              <AnimatePresence mode="wait">
                {foundOrder && (
                  <motion.section
                    key={foundOrder.orderId}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease: EASE_CURVE }}
                    className="mt-6 rounded-[20px] border border-white/[0.08] bg-[#12181F] p-5 sm:p-7"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
                      <div>
                        <p className="text-[12px] font-semibold tracking-wider uppercase text-[#9AA7B0]">
                          {t.myPurchases.resultTitle}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-mono text-[18px] font-bold text-[#F4F1EA]">
                            {foundOrder.orderId}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopy(foundOrder.orderId)}
                            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.1] bg-[#0B0F14] px-2 text-[12px] font-medium text-[#9AA7B0] transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t.myPurchases.copyButton}</span>
                          </button>
                        </div>
                      </div>

                      <StatusBadge
                        status={foundOrder.status}
                        label={
                          foundOrder.status === 'refunded'
                            ? lang === 'bn'
                              ? 'রিফান্ডেড'
                              : 'Refunded'
                            : t.myPurchases.statusLabels[foundOrder.status]
                        }
                      />
                    </div>

                    <dl className="mt-4 grid grid-cols-1 gap-3.5 text-[14.5px] sm:grid-cols-3">
                      <div className="rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 p-3.5 sm:col-span-3">
                        <dt className="text-[12px] font-medium text-[#9AA7B0]">
                          {t.myPurchases.productLabel}
                        </dt>
                        <dd className="font-display mt-1 text-[16px] font-bold text-[#F4F1EA]">
                          {foundOrder.productName}
                        </dd>
                      </div>

                      <div className="rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 p-3.5">
                        <dt className="text-[12px] font-medium text-[#9AA7B0]">
                          {t.myPurchases.amountLabel}
                        </dt>
                        <dd className="font-display mt-1 text-[16px] font-extrabold text-[#E9A426] tabular-nums">
                          {formatTaka(foundOrder.amount)}
                        </dd>
                      </div>

                      <div className="rounded-[12px] border border-white/[0.05] bg-[#0B0F14]/70 p-3.5 sm:col-span-2">
                        <dt className="text-[12px] font-medium text-[#9AA7B0]">
                          {t.myPurchases.dateLabel}
                        </dt>
                        <dd className="mt-1 text-[14.5px] font-medium text-[#F4F1EA]">
                          {formatOrderDate(foundOrder.createdAt, lang)}
                        </dd>
                      </div>
                    </dl>

                    {foundOrder.status === 'delivered' && (
                      <div className="mt-5 rounded-[16px] border border-[#2DD4BF]/30 bg-[#2DD4BF]/[0.06] p-4 sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display text-[14px] font-bold text-[#2DD4BF]">
                            {t.myPurchases.deliveryLabel}
                          </p>
                          {deliveryText && (
                            <button
                              type="button"
                              onClick={() => void handleCopy(deliveryText)}
                              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#2DD4BF]/35 bg-[#0B0F14] px-3 py-1 text-[12.5px] font-semibold text-[#2DD4BF] transition-colors hover:bg-[#2DD4BF]/15"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t.myPurchases.copyButton}</span>
                            </button>
                          )}
                        </div>

                        {deliveryText && (
                          <div className="mt-3 overflow-x-auto rounded-[12px] border border-white/[0.08] bg-[#0B0F14] p-3.5 font-mono text-[13.5px] leading-relaxed break-all text-[#F4F1EA]">
                            {deliveryText}
                          </div>
                        )}

                        {downloadHref && (
                          <a
                            href={downloadHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-gradient-accent mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14.5px] font-semibold text-[#0B0F14] sm:w-auto"
                          >
                            <Download className="h-4 w-4" aria-hidden="true" />
                            <span>{t.myPurchases.downloadButton}</span>
                          </a>
                        )}
                      </div>
                    )}

                    {foundOrder.status === 'delivered' && (
                      <div className="mt-5">
                        <ReferralShareCard order={foundOrder} onCopied={showToast} />
                      </div>
                    )}

                    {foundOrder.status === 'paid' && (
                      <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-[#E9A426]/30 bg-[#E9A426]/[0.07] p-4 text-[14px] leading-relaxed text-[#F4F1EA]/90">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A426]" aria-hidden="true" />
                        <p>{t.myPurchases.processingNote}</p>
                      </div>
                    )}

                    {foundOrder.status === 'pending' && (
                      <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-white/[0.08] bg-[#0B0F14]/70 p-4 text-[14px] leading-relaxed text-[#9AA7B0]">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#9AA7B0]" aria-hidden="true" />
                        <p>{t.myPurchases.pendingNote}</p>
                      </div>
                    )}

                    {foundOrder.status === 'failed' && (
                      <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-[#F87171]/30 bg-[#F87171]/[0.08] p-4 text-[14px] leading-relaxed text-[#FCA5A5]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
                        <p>{t.myPurchases.failedNote}</p>
                      </div>
                    )}
                  </motion.section>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
      </div>

      {/* Copy Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-5 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2.5 rounded-[14px] border border-[#2DD4BF]/35 bg-[#12181F] px-4 py-2.5 text-[13.5px] font-medium text-[#F4F1EA] shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
          >
            <Check className="h-4 w-4 text-[#2DD4BF]" strokeWidth={2.5} aria-hidden="true" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
