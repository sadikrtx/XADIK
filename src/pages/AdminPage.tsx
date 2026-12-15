import type { AuthCredential, MultiFactorResolver, User } from 'firebase/auth';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSettings } from '../context/SettingsContext';
import { auth } from '../firebase';
import { useSeo } from '../hooks/useSeo';
import {
  completeGoogleLinkWithPassword,
  getFirebaseAuthErrorCode,
  mapAdminAuthError,
  resolveAdminMfaSignIn,
  sendAdminPasswordReset,
  sendAdminVerificationEmail,
  signInWithEmailAdmin,
  signInWithGoogleAdminOutcome,
} from '../services/adminAuthService';
import {
  signOutAdmin,
  subscribeAdminAuth,
  subscribeToAllMessages,
  subscribeToAllOrders,
  subscribeToAllProducts,
  subscribeToAllProjects,
  subscribeToAllReviews,
  subscribeToLicenseProductsStock,
  verifyAdminAccess,
  type AdminMessage,
} from '../services/adminService';
import {
  ensureAlertSettingsSeeded,
  fireAlertWebhook,
  subscribeToAlertSettings,
} from '../services/alertsService';
import { subscribeToAllCoupons } from '../services/couponsService';
import { subscribeToMedia } from '../services/mediaService';
import { subscribeToAllPosts } from '../services/postsService';
import { subscribeToAllQuestions } from '../services/questionsService';
import {
  DEFAULT_ALERT_SETTINGS,
  type AdminNotificationItem,
  type AlertSettings,
  type Coupon,
  type MediaItem,
} from '../types/adminGrowth';
import type { BlogPost } from '../types/blog';
import type { Order } from '../types/order';
import type { Product } from '../types/product';
import type { PortfolioProject } from '../types/project';
import type { ProductQuestion } from '../types/question';
import type { Review } from '../types/review';
import { getAbandonedFollowUpOrders, getAgingProcessingOrders } from '../utils/adminGrowth';
import { AdminAlerts } from './admin/AdminAlerts';
import { AdminAnalytics } from './admin/AdminAnalytics';
import { AdminBlog } from './admin/AdminBlog';
import { AdminCoupons } from './admin/AdminCoupons';
import { AdminCustomers } from './admin/AdminCustomers';
import { AdminDashboard } from './admin/AdminDashboard';
import { AdminLayout } from './admin/AdminLayout';
import { AdminLogin } from './admin/AdminLogin';
import { AdminMediaLibrary } from './admin/AdminMediaLibrary';
import { AdminMessages } from './admin/AdminMessages';
import { AdminOrders, type OrderFilter } from './admin/AdminOrders';
import { AdminPayVerifySettings } from './admin/AdminPayVerifySettings';
import { AdminProducts } from './admin/AdminProducts';
import { AdminProjects } from './admin/AdminProjects';
import { AdminQuestions } from './admin/AdminQuestions';
import { AdminReviews } from './admin/AdminReviews';
import { AdminSiteSettings } from './admin/AdminSiteSettings';
import { AdminToast, type AdminTabId } from './admin/adminUi';

type AccessState = 'checking' | 'signed-out' | 'verify-email' | 'denied' | 'authorized';

export default function AdminPage() {
  const { settings } = useSettings();
  const { t } = useLanguage();
  const authErrCopy = t.adminAuth.errors;
  const siteName = settings.siteName?.trim() || 'XADIK';

  // Strictly noindex, nofollow on /admin
  useSeo({
    title: `Admin — ${siteName}`,
    description: `${siteName} Admin Panel`,
    noindex: true,
  });

  const [user, setUser] = useState<User | null>(null);
  const [securityRevision, setSecurityRevision] = useState(0);
  const [accessState, setAccessState] = useState<AccessState>('checking');
  const [activeAuthMethod, setActiveAuthMethod] = useState<
    'email' | 'google' | 'mfa' | 'link' | 'reset' | 'verify' | null
  >(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [mfaChallenge, setMfaChallenge] = useState<{
    resolver: MultiFactorResolver;
    pendingCredential?: AuthCredential;
  } | null>(null);
  const [pendingGoogleLink, setPendingGoogleLink] = useState<{
    email: string;
    credential: AuthCredential;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTabId>('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [ordersExternalFilter, setOrdersExternalFilter] = useState<OrderFilter | null>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [editProductId, setEditProductId] = useState<string | null>(null);

  // Live collections — ONLY subscribed when accessState === 'authorized'
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [alertSettings, setAlertSettings] = useState<AlertSettings>(DEFAULT_ALERT_SETTINGS);
  const [licenseStockMap, setLicenseStockMap] = useState<Record<string, number>>({});

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const adminUnsubsRef = useRef<(() => void)[]>([]);

  const detachAdminListeners = () => {
    for (const unsub of adminUnsubsRef.current) {
      unsub();
    }
    adminUnsubsRef.current = [];
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const checkAndSetOwnerAccess = async (nextUser: User, stillActive: () => boolean) => {
    if (!nextUser.emailVerified) {
      if (stillActive()) setAccessState('verify-email');
      return;
    }
    setAccessState('checking');
    const res = await verifyAdminAccess(nextUser.email);
    if (!stillActive()) return;
    setAccessState(res.allowed ? 'authorized' : 'denied');
  };

  // Auth listener + strict settings/admin owner verification
  useEffect(() => {
    let active = true;
    const unsub = subscribeAdminAuth((nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (!nextUser) {
        setAccessState('signed-out');
        return;
      }

      setMfaChallenge(null);
      setPendingGoogleLink(null);
      setLoginError(null);
      void checkAndSetOwnerAccess(nextUser, () => active);
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Subscribe to Admin collections ONLY AFTER owner access is confirmed
  useEffect(() => {
    detachAdminListeners();

    if (accessState !== 'authorized') {
      setProducts([]);
      setOrders([]);
      setProjects([]);
      setPosts([]);
      setQuestions([]);
      setReviews([]);
      setMessages([]);
      setCoupons([]);
      setMediaItems([]);
      setAlertSettings(DEFAULT_ALERT_SETTINGS);
      setLicenseStockMap({});
      return;
    }

    // Create settings/alerts ONLY if missing (never overwrites saved settings)
    void ensureAlertSettingsSeeded();

    const unsubs = [
      subscribeToAllProducts(setProducts),
      subscribeToAllOrders(setOrders),
      subscribeToAllProjects(setProjects),
      subscribeToAllPosts(setPosts),
      subscribeToAllQuestions(setQuestions),
      subscribeToAllReviews(setReviews),
      subscribeToAllMessages(setMessages),
      subscribeToAllCoupons(setCoupons),
      subscribeToMedia(setMediaItems),
      subscribeToAlertSettings(setAlertSettings),
    ];
    adminUnsubsRef.current = unsubs;

    return () => {
      detachAdminListeners();
    };
  }, [accessState]);

  // Subscribe to unused license key stock ONLY for license-type products when authorized
  const licenseProductIdsKey = useMemo(
    () =>
      products
        .filter((p) => p.active && p.deliveryType === 'license')
        .map((p) => p.id)
        .sort()
        .join(','),
    [products]
  );

  useEffect(() => {
    if (accessState !== 'authorized' || !licenseProductIdsKey) {
      setLicenseStockMap({});
      return;
    }
    const ids = licenseProductIdsKey.split(',').filter(Boolean);
    const unsub = subscribeToLicenseProductsStock(ids, setLicenseStockMap);
    return () => unsub();
  }, [accessState, licenseProductIdsKey]);

  const agingOrders = useMemo(() => {
    if (!alertSettings.processingAging) return [];
    return getAgingProcessingOrders(orders, alertSettings.agingHours);
  }, [orders, alertSettings.processingAging, alertSettings.agingHours]);

  const lowStockProducts = useMemo(() => {
    if (!alertSettings.lowLicenseKeys) return [];
    const list: Array<{ product: Product; unusedCount: number }> = [];
    for (const product of products) {
      if (!product.active || product.deliveryType !== 'license') continue;
      if (!(product.id in licenseStockMap)) continue;
      const unusedCount = licenseStockMap[product.id];
      if (unusedCount <= alertSettings.lowKeyThreshold) {
        list.push({ product, unusedCount });
      }
    }
    list.sort((a, b) => a.unusedCount - b.unusedCount);
    return list;
  }, [products, licenseStockMap, alertSettings.lowLicenseKeys, alertSettings.lowKeyThreshold]);

  // Fire optional `processing_aging` alert webhook once per aged order per session when configured
  useEffect(() => {
    if (
      accessState !== 'authorized' ||
      !alertSettings.processingAging ||
      !alertSettings.webhookUrl ||
      agingOrders.length === 0
    ) {
      return;
    }
    for (const item of agingOrders) {
      const storageKey = `xadik_aged_alert_${item.order.orderId}`;
      try {
        if (window.sessionStorage.getItem(storageKey)) continue;
        window.sessionStorage.setItem(storageKey, '1');
      } catch {
        // Ignore sessionStorage restrictions
      }
      void fireAlertWebhook(alertSettings.webhookUrl, {
        type: 'processing_aging',
        orderId: item.order.orderId,
        productName: item.order.productName,
        amount: item.order.amount,
        buyerPhone: item.order.buyerPhone,
      });
    }
  }, [accessState, alertSettings.processingAging, alertSettings.webhookUrl, agingOrders]);

  const pendingOrdersCount = orders.filter((o) => o.status === 'paid').length;
  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;
  const pendingQuestionsCount = questions.filter((q) => q.status === 'pending').length;
  const unreadMessagesCount = messages.filter((m) => m.status === 'unread').length;
  const followUpCount = useMemo(() => getAbandonedFollowUpOrders(orders, 60).length, [orders]);

  const notifications = useMemo<AdminNotificationItem[]>(() => {
    const list: AdminNotificationItem[] = [];

    for (const item of agingOrders) {
      list.push({
        id: `aging-${item.order.orderId}`,
        kind: 'aging-order',
        title: `অর্ডার ${item.order.orderId} ডেলিভারি বাকি`,
        subtitle: `${item.order.productName} · ${item.hoursWaiting} ঘণ্টা ধরে প্রসেসিংয়ে`,
        targetTab: 'orders',
        orderId: item.order.orderId,
      });
    }

    for (const item of lowStockProducts) {
      list.push({
        id: `low-key-${item.product.id}`,
        kind: 'low-license',
        title: `লাইসেন্স কী কম: ${item.product.name}`,
        subtitle: `মাত্র ${item.unusedCount}টি অব্যবহৃত কী বাকি আছে`,
        targetTab: 'products',
        productId: item.product.id,
      });
    }

    const unreadList = messages.filter((m) => m.status === 'unread');
    for (const msg of unreadList.slice(0, 5)) {
      list.push({
        id: `msg-${msg.id}`,
        kind: 'unread-message',
        title: `নতুন মেসেজ: ${msg.name}`,
        subtitle: msg.message.slice(0, 80),
        targetTab: 'messages',
        messageId: msg.id,
      });
    }

    if (pendingReviewsCount > 0) {
      list.push({
        id: 'pending-reviews',
        kind: 'pending-review',
        title: `${pendingReviewsCount}টি রিভিউ অনুমোদনের অপেক্ষায়`,
        subtitle: 'রিভিউ ট্যাবে গিয়ে অনুমোদন বা বাতিল করুন',
        targetTab: 'reviews',
      });
    }

    return list;
  }, [agingOrders, lowStockProducts, messages, pendingReviewsCount]);

  const handleEmailLogin = async (email: string, password: string) => {
    if (activeAuthMethod !== null) return;
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setLoginError(authErrCopy.emailRequired);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLoginError(authErrCopy.emailInvalid);
      return;
    }
    if (!password) {
      setLoginError(authErrCopy.passwordRequired);
      return;
    }

    setActiveAuthMethod('email');
    setLoginError(null);
    try {
      const outcome = await signInWithEmailAdmin(cleanEmail, password);
      if (outcome.status === 'mfa-required') {
        setMfaChallenge({ resolver: outcome.resolver });
      }
    } catch (error) {
      setLoginError(mapAdminAuthError(error, authErrCopy));
    } finally {
      setActiveAuthMethod(null);
    }
  };

  const handleGoogleLogin = async () => {
    if (activeAuthMethod !== null) return;
    setActiveAuthMethod('google');
    setLoginError(null);
    try {
      const outcome = await signInWithGoogleAdminOutcome();
      if (outcome.status === 'mfa-required') {
        setMfaChallenge({ resolver: outcome.resolver });
      } else if (outcome.status === 'link-required') {
        setPendingGoogleLink({
          email: outcome.email,
          credential: outcome.pendingCredential,
        });
      }
    } catch (error) {
      setLoginError(mapAdminAuthError(error, authErrCopy));
    } finally {
      setActiveAuthMethod(null);
    }
  };

  const handleForgotPassword = async (email: string): Promise<boolean> => {
    if (activeAuthMethod !== null) return false;
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setLoginError(authErrCopy.emailRequired);
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLoginError(authErrCopy.emailInvalid);
      return false;
    }
    setActiveAuthMethod('reset');
    setLoginError(null);
    try {
      await sendAdminPasswordReset(cleanEmail);
      return true;
    } catch (error) {
      const code = getFirebaseAuthErrorCode(error);
      if (code === 'auth/too-many-requests' || code === 'auth/network-request-failed' || code === 'auth/invalid-email') {
        setLoginError(mapAdminAuthError(error, authErrCopy));
      } else {
        setLoginError(authErrCopy.genericResetFailed);
      }
      return false;
    } finally {
      setActiveAuthMethod(null);
    }
  };

  const handleCompleteGoogleLink = async (password: string) => {
    if (!pendingGoogleLink || activeAuthMethod !== null) return;
    if (!password) {
      setLoginError(authErrCopy.passwordRequired);
      return;
    }
    setActiveAuthMethod('link');
    setLoginError(null);
    try {
      const outcome = await completeGoogleLinkWithPassword(
        pendingGoogleLink.email,
        password,
        pendingGoogleLink.credential
      );
      if (outcome.status === 'mfa-required') {
        setMfaChallenge({
          resolver: outcome.resolver,
          pendingCredential: outcome.pendingCredential,
        });
        setPendingGoogleLink(null);
      } else {
        setPendingGoogleLink(null);
        setSecurityRevision((n) => n + 1);
      }
    } catch (error) {
      const code = getFirebaseAuthErrorCode(error);
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setLoginError(authErrCopy.wrongCredential);
      } else {
        setLoginError(mapAdminAuthError(error, authErrCopy));
      }
    } finally {
      setActiveAuthMethod(null);
    }
  };

  const handleVerifyMfa = async (code: string) => {
    if (!mfaChallenge || activeAuthMethod !== null) return;
    if (code.trim().length !== 6) {
      setLoginError(authErrCopy.mfaCodeRequired);
      return;
    }
    setActiveAuthMethod('mfa');
    setLoginError(null);
    try {
      const verifiedUser = await resolveAdminMfaSignIn(
        mfaChallenge.resolver,
        code,
        mfaChallenge.pendingCredential
      );
      setMfaChallenge(null);
      setPendingGoogleLink(null);
      setUser(verifiedUser);
      setSecurityRevision((n) => n + 1);
      await checkAndSetOwnerAccess(verifiedUser, () => true);
    } catch (error) {
      setLoginError(mapAdminAuthError(error, authErrCopy));
    } finally {
      setActiveAuthMethod(null);
    }
  };

  const handleSendVerifyEmail = async (): Promise<boolean> => {
    const activeUser = auth.currentUser ?? user;
    if (!activeUser || activeAuthMethod !== null) return false;
    setActiveAuthMethod('verify');
    setLoginError(null);
    try {
      await sendAdminVerificationEmail(activeUser);
      return true;
    } catch (error) {
      setLoginError(mapAdminAuthError(error, authErrCopy));
      return false;
    } finally {
      setActiveAuthMethod(null);
    }
  };

  const handleRecheckVerifyEmail = async () => {
    const activeUser = auth.currentUser ?? user;
    if (!activeUser || activeAuthMethod !== null) return;
    setActiveAuthMethod('verify');
    setLoginError(null);
    try {
      await activeUser.reload();
      const refreshed = auth.currentUser;
      setUser(refreshed);
      setSecurityRevision((n) => n + 1);
      if (refreshed?.emailVerified) {
        await checkAndSetOwnerAccess(refreshed, () => true);
      } else {
        setLoginError(authErrCopy.emailNotVerifiedYet);
      }
    } catch (error) {
      setLoginError(mapAdminAuthError(error, authErrCopy));
    } finally {
      setActiveAuthMethod(null);
    }
  };

  const handleSecurityUpdated = async () => {
    const activeUser = auth.currentUser;
    if (activeUser) {
      await activeUser.reload();
      setUser(auth.currentUser);
    }
    setSecurityRevision((n) => n + 1);
  };

  const handleLogout = async () => {
    detachAdminListeners();
    setMfaChallenge(null);
    setPendingGoogleLink(null);
    setLoginError(null);
    setAccessState('signed-out');
    try {
      await signOutAdmin();
      setActiveTab('dashboard');
      setSelectedOrderId(null);
      setSelectedMessageId(null);
      setEditProductId(null);
    } catch {
      // Ignore transient logout errors
    }
  };

  const handleOpenOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    setActiveTab('orders');
  };

  const handleOpenFollowUpOrders = () => {
    setSelectedOrderId(null);
    setOrdersExternalFilter('follow-up');
    setActiveTab('orders');
  };

  const handleOpenProduct = (productId: string) => {
    setEditProductId(productId);
    setActiveTab('products');
  };

  const handleOpenMessage = (messageId: string) => {
    setSelectedMessageId(messageId);
    setActiveTab('messages');
  };

  const handleSelectNotification = (item: AdminNotificationItem) => {
    if (item.orderId) {
      handleOpenOrder(item.orderId);
      return;
    }
    if (item.productId) {
      handleOpenProduct(item.productId);
      return;
    }
    if (item.messageId) {
      handleOpenMessage(item.messageId);
      return;
    }
    setActiveTab(item.targetTab);
  };

  if (accessState === 'checking') {
    return (
      <AdminLogin
        mode="checking"
        onEmailLogin={handleEmailLogin}
        onGoogleLogin={handleGoogleLogin}
        onForgotPassword={handleForgotPassword}
        onVerifyMfa={handleVerifyMfa}
        onCancelMfa={() => {
          setMfaChallenge(null);
          setLoginError(null);
        }}
        onCompleteGoogleLink={handleCompleteGoogleLink}
        onCancelGoogleLink={() => {
          setPendingGoogleLink(null);
          setLoginError(null);
        }}
        onSendVerifyEmail={handleSendVerifyEmail}
        onRecheckVerifyEmail={handleRecheckVerifyEmail}
        onLogout={() => void handleLogout()}
        onClearError={() => setLoginError(null)}
      />
    );
  }

  if (accessState === 'signed-out') {
    const loginMode = mfaChallenge ? 'mfa' : pendingGoogleLink ? 'link-google' : 'login';
    return (
      <AdminLogin
        mode={loginMode}
        pendingLinkEmail={pendingGoogleLink?.email ?? null}
        activeMethod={activeAuthMethod}
        errorMessage={loginError}
        onEmailLogin={handleEmailLogin}
        onGoogleLogin={handleGoogleLogin}
        onForgotPassword={handleForgotPassword}
        onVerifyMfa={handleVerifyMfa}
        onCancelMfa={() => {
          setMfaChallenge(null);
          setLoginError(null);
        }}
        onCompleteGoogleLink={handleCompleteGoogleLink}
        onCancelGoogleLink={() => {
          setPendingGoogleLink(null);
          setLoginError(null);
        }}
        onSendVerifyEmail={handleSendVerifyEmail}
        onRecheckVerifyEmail={handleRecheckVerifyEmail}
        onLogout={() => void handleLogout()}
        onClearError={() => setLoginError(null)}
      />
    );
  }

  if (accessState === 'verify-email') {
    return (
      <AdminLogin
        mode="verify-email"
        signedInEmail={user?.email}
        activeMethod={activeAuthMethod}
        errorMessage={loginError}
        onEmailLogin={handleEmailLogin}
        onGoogleLogin={handleGoogleLogin}
        onForgotPassword={handleForgotPassword}
        onVerifyMfa={handleVerifyMfa}
        onCancelMfa={() => {
          setMfaChallenge(null);
          setLoginError(null);
        }}
        onCompleteGoogleLink={handleCompleteGoogleLink}
        onCancelGoogleLink={() => {
          setPendingGoogleLink(null);
          setLoginError(null);
        }}
        onSendVerifyEmail={handleSendVerifyEmail}
        onRecheckVerifyEmail={handleRecheckVerifyEmail}
        onLogout={() => void handleLogout()}
        onClearError={() => setLoginError(null)}
      />
    );
  }

  if (accessState === 'denied') {
    return (
      <AdminLogin
        mode="denied"
        signedInEmail={user?.email}
        onEmailLogin={handleEmailLogin}
        onGoogleLogin={handleGoogleLogin}
        onForgotPassword={handleForgotPassword}
        onVerifyMfa={handleVerifyMfa}
        onCancelMfa={() => {
          setMfaChallenge(null);
          setLoginError(null);
        }}
        onCompleteGoogleLink={handleCompleteGoogleLink}
        onCancelGoogleLink={() => {
          setPendingGoogleLink(null);
          setLoginError(null);
        }}
        onSendVerifyEmail={handleSendVerifyEmail}
        onRecheckVerifyEmail={handleRecheckVerifyEmail}
        onLogout={() => void handleLogout()}
        onClearError={() => setLoginError(null)}
      />
    );
  }

  return (
    <>
      <AdminLayout
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'orders') setSelectedOrderId(null);
          if (tab !== 'messages') setSelectedMessageId(null);
          if (tab !== 'products') setEditProductId(null);
        }}
        userEmail={user?.email || ''}
        onLogout={() => void handleLogout()}
        pendingOrdersCount={pendingOrdersCount}
        pendingReviewsCount={pendingReviewsCount}
        pendingQuestionsCount={pendingQuestionsCount}
        unreadMessagesCount={unreadMessagesCount}
        notifications={notifications}
        onSelectNotification={handleSelectNotification}
      >
        {activeTab === 'dashboard' && (
          <AdminDashboard
            orders={orders}
            messages={messages}
            products={products}
            projects={projects}
            reviews={reviews}
            agingOrders={agingOrders}
            lowStockProducts={lowStockProducts}
            followUpCount={followUpCount}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenOrder={handleOpenOrder}
            onOpenFollowUpOrders={handleOpenFollowUpOrders}
            onOpenProduct={handleOpenProduct}
            onOpenMessage={handleOpenMessage}
          />
        )}

        {activeTab === 'orders' && (
          <AdminOrders
            orders={orders}
            selectedOrderId={selectedOrderId}
            alertSettings={alertSettings}
            externalFilter={ordersExternalFilter}
            onConsumeExternalFilter={() => setOrdersExternalFilter(null)}
            onSelectOrder={setSelectedOrderId}
            onToast={showToast}
          />
        )}

        {activeTab === 'products' && (
          <AdminProducts
            products={products}
            mediaItems={mediaItems}
            initialEditProductId={editProductId}
            onConsumeInitialEdit={() => setEditProductId(null)}
            onToast={showToast}
          />
        )}

        {activeTab === 'customers' && (
          <AdminCustomers orders={orders} onOpenOrder={handleOpenOrder} />
        )}

        {activeTab === 'coupons' && (
          <AdminCoupons coupons={coupons} onToast={showToast} />
        )}

        {activeTab === 'analytics' && (
          <AdminAnalytics orders={orders} googleAnalyticsId={settings.googleAnalyticsId} />
        )}

        {activeTab === 'projects' && (
          <AdminProjects projects={projects} mediaItems={mediaItems} onToast={showToast} />
        )}

        {activeTab === 'blog' && (
          <AdminBlog
            posts={posts}
            projects={projects}
            mediaItems={mediaItems}
            onToast={showToast}
          />
        )}

        {activeTab === 'questions' && (
          <AdminQuestions questions={questions} products={products} onToast={showToast} />
        )}

        {activeTab === 'media' && (
          <AdminMediaLibrary mediaItems={mediaItems} onToast={showToast} />
        )}

        {activeTab === 'reviews' && (
          <AdminReviews reviews={reviews} onToast={showToast} />
        )}

        {activeTab === 'messages' && (
          <AdminMessages
            messages={messages}
            selectedMessageId={selectedMessageId}
            onSelectMessage={setSelectedMessageId}
            onToast={showToast}
          />
        )}

        {activeTab === 'alerts' && (
          <AdminAlerts alertSettings={alertSettings} onToast={showToast} />
        )}

        {activeTab === 'site-settings' && (
          <AdminSiteSettings
            user={user}
            securityRevision={securityRevision}
            onSecurityUpdated={handleSecurityUpdated}
            mediaItems={mediaItems}
            onToast={showToast}
          />
        )}

        {activeTab === 'payverify-settings' && <AdminPayVerifySettings onToast={showToast} />}
      </AdminLayout>

      <AdminToast message={toastMessage} />
    </>
  );
}
