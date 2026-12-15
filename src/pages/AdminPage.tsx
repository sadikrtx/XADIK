import type { AuthCredential, MultiFactorResolver, User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  getPayVerifySettingsFresh,
  signOutAdmin,
  subscribeAdminAuth,
  subscribeToAllMessages,
  subscribeToAllOrders,
  subscribeToAllProducts,
  subscribeToAllProjects,
  subscribeToAllReviews,
  subscribeToCustomerNotes,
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
  subscribeToAllPaymentProofsAdmin,
  updatePublicMetricsDirect,
} from '../services/proofMetricsService';
import {
  subscribeToServiceStatuses,
  subscribeToStatusIncidents,
} from '../services/statusService';
import {
  subscribeAllAbandonedCheckoutsAdmin,
  subscribeAllAffiliateProfilesAdmin,
  subscribeAllCampaignsAdmin,
  subscribeAllCommissionsAdmin,
  subscribeAllPayoutsAdmin,
} from '../services/growthService';
import {
  subscribeAllCustomersAdmin,
  subscribeAllSupportTicketsAdmin,
} from '../services/portalService';
import {
  subscribeToChangelog,
  subscribeToRoadmap,
} from '../services/updatesService';
import {
  subscribeAdminAuditLogs,
  subscribeAllLandingPagesAdmin,
  subscribeAnalyticsEventsAdmin,
  subscribeNewsletterAdmin,
} from '../services/brandSeoService';
import {
  DEFAULT_ALERT_SETTINGS,
  type AdminNotificationItem,
  type AlertSettings,
  type Coupon,
  type MediaItem,
} from '../types/adminGrowth';
import type { BlogPost } from '../types/blog';
import type {
  AbandonedCheckout,
  AffiliateProfile,
  Campaign,
  PayoutRequest,
  ReferralCommission,
} from '../types/growthCampaigns';
import type { Order } from '../types/order';
import { DEFAULT_PAYVERIFY_SETTINGS, type PayVerifySettings } from '../types/payverify';
import type { CustomerProfile, SupportTicket } from '../types/portal';
import type { Product } from '../types/product';
import type { PortfolioProject } from '../types/project';
import type {
  ChangelogEntry,
  PaymentProof,
  RoadmapItem,
} from '../types/proofAndUpdates';
import type { ProductQuestion } from '../types/question';
import type { Review } from '../types/review';
import {
  DEFAULT_OWN_SERVICES,
  type ServiceStatusRecord,
  type StatusIncident,
} from '../types/status';
import {
  isAbVariantBReady,
  type AdminAuditEntry,
  type AnalyticsEventRecord,
  type LandingPage,
  type NewsletterSubscriber,
} from '../types/brandSeoAnalytics';
import { getAbandonedFollowUpOrders, getAgingProcessingOrders } from '../utils/adminGrowth';
import { AdminAlerts } from './admin/AdminAlerts';
import { AdminAnalytics } from './admin/AdminAnalytics';
import { AdminAuditLog } from './admin/AdminAuditLog';
import { AdminBlog } from './admin/AdminBlog';
import { AdminCampaigns } from './admin/AdminCampaigns';
import { AdminCoupons } from './admin/AdminCoupons';
import { AdminCustomers, type CustomerBoardTab } from './admin/AdminCustomers';
import { AdminDashboard, type AdminNavOptions } from './admin/AdminDashboard';
import { AdminLandingPages } from './admin/AdminLandingPages';
import { AdminLayout } from './admin/AdminLayout';
import { AdminLicensesDelivery } from './admin/AdminLicensesDelivery';
import { AdminLogin } from './admin/AdminLogin';
import { AdminMediaLibrary } from './admin/AdminMediaLibrary';
import { AdminMessages } from './admin/AdminMessages';
import { AdminOrders, type OrderFilter } from './admin/AdminOrders';
import { AdminPayVerifySettings } from './admin/AdminPayVerifySettings';
import { AdminProducts } from './admin/AdminProducts';
import { AdminProjects } from './admin/AdminProjects';
import { AdminProofWall } from './admin/AdminProofWall';
import { AdminQuestions } from './admin/AdminQuestions';
import { AdminReviews } from './admin/AdminReviews';
import { AdminSiteSettings } from './admin/AdminSiteSettings';
import { AdminStatus } from './admin/AdminStatus';
import { AdminStory } from './admin/AdminStory';
import { AdminUpdates } from './admin/AdminUpdates';
import {
  AdminToast,
  type AdminTabId,
  type AdminToastPayload,
} from './admin/adminUi';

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

  // Deep-link & unsaved-changes state
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [settingsFocusSection, setSettingsFocusSection] = useState<string | null>(null);
  const [openCreateTab, setOpenCreateTab] = useState<
    'products' | 'coupons' | 'blog' | 'campaigns' | null
  >(null);
  const [customersInitialTab, setCustomersInitialTab] = useState<CustomerBoardTab | null>(null);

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
  const [payverifySettings, setPayverifySettings] = useState<PayVerifySettings>(
    DEFAULT_PAYVERIFY_SETTINGS
  );
  const [customerNotes, setCustomerNotes] = useState<Record<string, string>>({});
  const [licenseStockMap, setLicenseStockMap] = useState<Record<string, number>>({});
  const [serviceStatuses, setServiceStatuses] = useState<ServiceStatusRecord[]>(() =>
    DEFAULT_OWN_SERVICES.map((s) => ({ ...s }))
  );
  const [statusIncidents, setStatusIncidents] = useState<StatusIncident[]>([]);
  const [paymentProofs, setPaymentProofs] = useState<PaymentProof[]>([]);
  const [changelogEntries, setChangelogEntries] = useState<ChangelogEntry[]>([]);
  const [roadmapItems, setRoadmapItems] = useState<RoadmapItem[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [customerProfiles, setCustomerProfiles] = useState<CustomerProfile[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [affiliateProfiles, setAffiliateProfiles] = useState<AffiliateProfile[]>([]);
  const [commissions, setCommissions] = useState<ReferralCommission[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [abandonedCheckouts, setAbandonedCheckouts] = useState<AbandonedCheckout[]>([]);
  const [landingPages, setLandingPages] = useState<LandingPage[]>([]);
  const [newsletterSubscribers, setNewsletterSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [analyticsEvents, setAnalyticsEvents] = useState<AnalyticsEventRecord[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<AdminAuditEntry[]>([]);
  const lastSyncedMetricsRef = useRef<string>('');

  const [toastState, setToastState] = useState<{
    message: string;
    variant?: 'success' | 'error';
    undoLabel?: string;
    onUndo?: () => void;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const adminUnsubsRef = useRef<(() => void)[]>([]);

  const detachAdminListeners = () => {
    for (const unsub of adminUnsubsRef.current) {
      unsub();
    }
    adminUnsubsRef.current = [];
  };

  const showToast = useCallback((payload: AdminToastPayload) => {
    const normalized = typeof payload === 'string' ? { message: payload } : payload;
    setToastState(normalized);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(
      () => {
        setToastState(null);
      },
      normalized.onUndo || normalized.variant === 'error' ? 4500 : 2800
    );
  }, []);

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
      setPayverifySettings(DEFAULT_PAYVERIFY_SETTINGS);
      setCustomerNotes({});
      setLicenseStockMap({});
      setServiceStatuses(DEFAULT_OWN_SERVICES.map((s) => ({ ...s })));
      setStatusIncidents([]);
      setPaymentProofs([]);
      setChangelogEntries([]);
      setRoadmapItems([]);
      setSupportTickets([]);
      setCustomerProfiles([]);
      setCampaigns([]);
      setAffiliateProfiles([]);
      setCommissions([]);
      setPayouts([]);
      setAbandonedCheckouts([]);
      setLandingPages([]);
      setNewsletterSubscribers([]);
      setAnalyticsEvents([]);
      setAdminAuditLogs([]);
      lastSyncedMetricsRef.current = '';
      setHasUnsavedChanges(false);
      return;
    }

    // Create settings/alerts ONLY if missing (never overwrites saved settings)
    void ensureAlertSettingsSeeded();

    let active = true;
    void getPayVerifySettingsFresh()
      .then((pv) => {
        if (active) setPayverifySettings(pv);
      })
      .catch(() => {
        // Fallback already set
      });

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
      subscribeToCustomerNotes(setCustomerNotes),
      subscribeToServiceStatuses(setServiceStatuses),
      subscribeToStatusIncidents(setStatusIncidents),
      subscribeToAllPaymentProofsAdmin(setPaymentProofs),
      subscribeToChangelog(setChangelogEntries),
      subscribeToRoadmap(setRoadmapItems),
      subscribeAllSupportTicketsAdmin(setSupportTickets),
      subscribeAllCustomersAdmin(setCustomerProfiles),
      subscribeAllCampaignsAdmin(setCampaigns),
      subscribeAllAffiliateProfilesAdmin(setAffiliateProfiles),
      subscribeAllCommissionsAdmin(setCommissions),
      subscribeAllPayoutsAdmin(setPayouts),
      subscribeAllAbandonedCheckoutsAdmin(setAbandonedCheckouts),
      subscribeAllLandingPagesAdmin(setLandingPages),
      subscribeNewsletterAdmin(setNewsletterSubscribers),
      subscribeAnalyticsEventsAdmin(setAnalyticsEvents),
      subscribeAdminAuditLogs(setAdminAuditLogs),
    ];
    adminUnsubsRef.current = unsubs;

    return () => {
      active = false;
      detachAdminListeners();
    };
  }, [accessState]);

  // Keep publicStats/metrics silently synced with real Firestore orders count while Admin is active
  useEffect(() => {
    if (accessState !== 'authorized') return;
    const total = orders.length;
    const delivered = orders.filter((o) => o.status === 'delivered').length;
    const sig = `${total}:${delivered}`;
    if (lastSyncedMetricsRef.current === sig) return;
    lastSyncedMetricsRef.current = sig;
    void updatePublicMetricsDirect(total, delivered);
  }, [accessState, orders]);

  // Subscribe to unused license key stock for ALL license-type products when authorized
  const licenseProductIdsKey = useMemo(
    () =>
      products
        .filter((p) => p.deliveryType === 'license')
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
  const unreadMessagesCount =
    messages.filter((m) => m.status === 'unread').length +
    supportTickets.filter((t) => t.unreadByAdmin).length;
  const followUpCount = useMemo(() => getAbandonedFollowUpOrders(orders, 60).length, [orders]);

  const notifications = useMemo<AdminNotificationItem[]>(() => {
    const list: AdminNotificationItem[] = [];

    for (const item of agingOrders) {
      list.push({
        id: `aging-${item.order.orderId}`,
        kind: 'aging-order',
        title: `অর্ডার ${item.order.orderId} ডেলিভারি বাকি`,
        subtitle: `${item.order.productName} · ${item.hoursWaiting} ঘণ্টা ধরে প্রসেসিংয়ে`,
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
        targetTab: 'licenses',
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

    const unreadTickets = supportTickets.filter((t) => t.unreadByAdmin);
    for (const tk of unreadTickets.slice(0, 5)) {
      list.push({
        id: `support-${tk.id}`,
        kind: 'unread-message',
        title: `সাপোর্ট টিকেট: ${tk.subject}`,
        subtitle: `${tk.customerName || 'ক্রেতা'} · ${tk.productName || 'General'}`,
        targetTab: 'messages',
        messageId: `support-${tk.id}`,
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
  }, [agingOrders, lowStockProducts, messages, supportTickets, pendingReviewsCount]);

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
      if (
        code === 'auth/too-many-requests' ||
        code === 'auth/network-request-failed' ||
        code === 'auth/invalid-email'
      ) {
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
    setHasUnsavedChanges(false);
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

  const handleNavigateTab = useCallback((tab: AdminTabId, options?: AdminNavOptions) => {
    setHasUnsavedChanges(false);
    setActiveTab(tab);
    if (tab !== 'orders') setSelectedOrderId(null);
    if (tab !== 'messages') setSelectedMessageId(null);
    if (tab !== 'products') setEditProductId(null);
    if (tab === 'site-settings' && options?.section) {
      setSettingsFocusSection(options.section);
    }
    if (tab === 'customers' && options?.openAffiliates) {
      setCustomersInitialTab('affiliates');
    }
    if (
      options?.openCreate &&
      (tab === 'products' || tab === 'coupons' || tab === 'blog' || tab === 'campaigns')
    ) {
      setOpenCreateTab(tab);
    }
  }, []);

  const handleOpenOrder = useCallback((orderId: string) => {
    setHasUnsavedChanges(false);
    setSelectedOrderId(orderId);
    setActiveTab('orders');
  }, []);

  const handleOpenFollowUpOrders = useCallback(() => {
    setHasUnsavedChanges(false);
    setSelectedOrderId(null);
    setOrdersExternalFilter('follow-up');
    setActiveTab('orders');
  }, []);

  const handleOpenMessage = useCallback((messageId: string) => {
    setHasUnsavedChanges(false);
    setSelectedMessageId(messageId);
    setActiveTab('messages');
  }, []);

  const handleSelectNotification = (item: AdminNotificationItem) => {
    if (item.orderId) {
      handleOpenOrder(item.orderId);
      return;
    }
    if (item.kind === 'low-license') {
      handleNavigateTab('licenses');
      return;
    }
    if (item.productId) {
      setEditProductId(item.productId);
      setActiveTab('products');
      return;
    }
    if (item.messageId) {
      handleOpenMessage(item.messageId);
      return;
    }
    handleNavigateTab(item.targetTab);
  };

  const handlePayVerifySaved = useCallback((next: PayVerifySettings) => {
    setPayverifySettings(next);
  }, []);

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
        onSelectTab={(tab) => handleNavigateTab(tab)}
        userEmail={user?.email || ''}
        onLogout={() => void handleLogout()}
        pendingOrdersCount={pendingOrdersCount}
        pendingReviewsCount={pendingReviewsCount}
        pendingQuestionsCount={pendingQuestionsCount}
        unreadMessagesCount={unreadMessagesCount}
        lowLicenseCount={lowStockProducts.length}
        hasUnsavedChanges={hasUnsavedChanges}
        onDiscardUnsaved={() => setHasUnsavedChanges(false)}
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
            coupons={coupons}
            posts={posts}
            settings={settings}
            payverify={payverifySettings}
            alertSettings={alertSettings}
            agingOrders={agingOrders}
            lowStockProducts={lowStockProducts}
            followUpCount={followUpCount}
            pendingQuestionsCount={pendingQuestionsCount}
            configuredHealthUrlsCount={
              serviceStatuses.filter((s) => s.healthUrl.trim().length > 0).length
            }
            updatesCount={changelogEntries.length + roadmapItems.length}
            pendingPayoutsCount={payouts.filter((p) => p.status === 'pending').length}
            campaignsCount={campaigns.length}
            landingPagesCount={landingPages.length}
            abTestEnabled={isAbVariantBReady(settings.abHeroConfig)}
            onNavigate={handleNavigateTab}
            onOpenOrder={handleOpenOrder}
            onOpenFollowUpOrders={handleOpenFollowUpOrders}
            onOpenMessage={handleOpenMessage}
          />
        )}

        {activeTab === 'orders' && (
          <AdminOrders
            orders={orders}
            products={products}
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
            licenseStockMap={licenseStockMap}
            initialEditProductId={editProductId}
            initialOpenCreate={openCreateTab === 'products'}
            onConsumeInitialEdit={() => setEditProductId(null)}
            onConsumeInitialCreate={() => setOpenCreateTab(null)}
            onOpenLicenses={() => handleNavigateTab('licenses')}
            onDirtyChange={setHasUnsavedChanges}
            onToast={showToast}
          />
        )}

        {activeTab === 'licenses' && (
          <AdminLicensesDelivery
            products={products}
            orders={orders}
            licenseStockMap={licenseStockMap}
            alertSettings={alertSettings}
            onOpenOrder={handleOpenOrder}
            onToast={showToast}
          />
        )}

        {activeTab === 'customers' && (
          <AdminCustomers
            orders={orders}
            products={products}
            messages={messages}
            customerNotes={customerNotes}
            customerProfiles={customerProfiles}
            supportTickets={supportTickets}
            renewalSettings={settings.renewalSettings}
            affiliateProfiles={affiliateProfiles}
            commissions={commissions}
            payouts={payouts}
            referralSettings={settings.referralSettings}
            initialBoardTab={customersInitialTab}
            onConsumeInitialBoardTab={() => setCustomersInitialTab(null)}
            onOpenOrder={handleOpenOrder}
            onToast={showToast}
          />
        )}

        {activeTab === 'coupons' && (
          <AdminCoupons
            coupons={coupons}
            orders={orders}
            products={products}
            initialOpenCreate={openCreateTab === 'coupons'}
            onConsumeInitialCreate={() => setOpenCreateTab(null)}
            onToast={showToast}
          />
        )}

        {activeTab === 'campaigns' && (
          <AdminCampaigns
            campaigns={campaigns}
            products={products}
            abandonedCheckouts={abandonedCheckouts}
            settings={settings}
            initialOpenCreate={openCreateTab === 'campaigns'}
            onConsumeInitialCreate={() => setOpenCreateTab(null)}
            onToast={showToast}
          />
        )}

        {activeTab === 'analytics' && (
          <AdminAnalytics
            orders={orders}
            events={analyticsEvents}
            settings={settings}
            googleAnalyticsId={settings.googleAnalyticsId}
            onOpenGaSettings={() => handleNavigateTab('site-settings', { section: 'analytics' })}
            onToast={showToast}
          />
        )}

        {activeTab === 'projects' && (
          <AdminProjects
            projects={projects}
            mediaItems={mediaItems}
            onDirtyChange={setHasUnsavedChanges}
            onToast={showToast}
          />
        )}

        {activeTab === 'blog' && (
          <AdminBlog
            posts={posts}
            projects={projects}
            mediaItems={mediaItems}
            showBlogInNav={Boolean(settings.showBlogInNav)}
            initialOpenCreate={openCreateTab === 'blog'}
            onConsumeInitialCreate={() => setOpenCreateTab(null)}
            onOpenBlogNavSetting={() =>
              handleNavigateTab('site-settings', { section: 'blog-nav' })
            }
            onDirtyChange={setHasUnsavedChanges}
            onToast={showToast}
          />
        )}

        {activeTab === 'questions' && (
          <AdminQuestions questions={questions} products={products} onToast={showToast} />
        )}

        {activeTab === 'media' && (
          <AdminMediaLibrary
            mediaItems={mediaItems}
            products={products}
            projects={projects}
            posts={posts}
            settings={settings}
            onToast={showToast}
          />
        )}

        {activeTab === 'reviews' && (
          <AdminReviews reviews={reviews} orders={orders} onToast={showToast} />
        )}

        {activeTab === 'messages' && (
          <AdminMessages
            messages={messages}
            supportTickets={supportTickets}
            whatsappUrl={settings.socials.whatsapp}
            selectedMessageId={selectedMessageId}
            onSelectMessage={setSelectedMessageId}
            onToast={showToast}
          />
        )}

        {activeTab === 'alerts' && (
          <AdminAlerts
            alertSettings={alertSettings}
            onDirtyChange={setHasUnsavedChanges}
            onToast={showToast}
          />
        )}

        {activeTab === 'status' && (
          <AdminStatus
            services={serviceStatuses}
            incidents={statusIncidents}
            payverify={payverifySettings}
            onToast={showToast}
          />
        )}

        {activeTab === 'proof-wall' && (
          <AdminProofWall
            orders={orders}
            proofs={paymentProofs}
            settings={settings}
            onToast={showToast}
          />
        )}

        {activeTab === 'updates' && (
          <AdminUpdates
            changelog={changelogEntries}
            roadmap={roadmapItems}
            products={products}
            onToast={showToast}
          />
        )}

        {activeTab === 'story' && (
          <AdminStory settings={settings} mediaItems={mediaItems} onToast={showToast} />
        )}

        {activeTab === 'landing-pages' && (
          <AdminLandingPages
            landingPages={landingPages}
            products={products}
            subscribers={newsletterSubscribers}
            onToast={showToast}
          />
        )}

        {activeTab === 'audit-log' && <AdminAuditLog logs={adminAuditLogs} />}

        {activeTab === 'site-settings' && (
          <AdminSiteSettings
            user={user}
            securityRevision={securityRevision}
            onSecurityUpdated={handleSecurityUpdated}
            mediaItems={mediaItems}
            focusSection={settingsFocusSection}
            onConsumeFocusSection={() => setSettingsFocusSection(null)}
            onDirtyChange={setHasUnsavedChanges}
            onToast={showToast}
          />
        )}

        {activeTab === 'payverify-settings' && (
          <AdminPayVerifySettings
            orders={orders}
            onPayVerifySaved={handlePayVerifySaved}
            onDirtyChange={setHasUnsavedChanges}
            onToast={showToast}
          />
        )}
      </AdminLayout>

      <AdminToast toast={toastState} onDismiss={() => setToastState(null)} />
    </>
  );
}
