import type { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import {
  signInWithGoogleAdmin,
  signOutAdmin,
  subscribeAdminAuth,
  subscribeToAllMessages,
  subscribeToAllOrders,
  subscribeToAllProducts,
  subscribeToAllProjects,
  subscribeToAllReviews,
  verifyAdminAccess,
  type AdminMessage,
} from '../services/adminService';
import type { Order } from '../types/order';
import type { Product } from '../types/product';
import type { PortfolioProject } from '../types/project';
import type { Review } from '../types/review';
import { AdminDashboard } from './admin/AdminDashboard';
import { AdminLayout } from './admin/AdminLayout';
import { AdminLogin } from './admin/AdminLogin';
import { AdminMessages } from './admin/AdminMessages';
import { AdminOrders } from './admin/AdminOrders';
import { AdminPayVerifySettings } from './admin/AdminPayVerifySettings';
import { AdminProducts } from './admin/AdminProducts';
import { AdminProjects } from './admin/AdminProjects';
import { AdminReviews } from './admin/AdminReviews';
import { AdminSiteSettings } from './admin/AdminSiteSettings';
import { AdminToast, type AdminTabId } from './admin/adminUi';

type AccessState = 'checking' | 'signed-out' | 'denied' | 'authorized';

export default function AdminPage() {
  const { settings } = useSettings();
  const siteName = settings.siteName?.trim() || 'XADIK';

  // Strictly noindex, nofollow on /admin
  useSeo({
    title: `Admin — ${siteName}`,
    description: `${siteName} Admin Panel`,
    noindex: true,
  });

  const [user, setUser] = useState<User | null>(null);
  const [accessState, setAccessState] = useState<AccessState>('checking');
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTabId>('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);

  // Live collections — ONLY subscribed when accessState === 'authorized'
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [messages, setMessages] = useState<AdminMessage[]>([]);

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

      setAccessState('checking');
      void verifyAdminAccess(nextUser.email).then((res) => {
        if (!active) return;
        setAccessState(res.allowed ? 'authorized' : 'denied');
      });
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
      setReviews([]);
      setMessages([]);
      return;
    }

    const unsubs = [
      subscribeToAllProducts(setProducts),
      subscribeToAllOrders(setOrders),
      subscribeToAllProjects(setProjects),
      subscribeToAllReviews(setReviews),
      subscribeToAllMessages(setMessages),
    ];
    adminUnsubsRef.current = unsubs;

    return () => {
      detachAdminListeners();
    };
  }, [accessState]);

  const handleGoogleLogin = async () => {
    if (signingIn) return;
    setSigningIn(true);
    setLoginError(null);
    try {
      await signInWithGoogleAdmin();
    } catch {
      setLoginError('লগইন সম্পন্ন হয়নি — পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।');
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    detachAdminListeners();
    setAccessState('signed-out');
    try {
      await signOutAdmin();
      setActiveTab('dashboard');
      setSelectedOrderId(null);
      setSelectedMessageId(null);
    } catch {
      // Ignore transient logout errors
    }
  };

  if (accessState === 'checking') {
    return (
      <AdminLogin
        mode="checking"
        onGoogleLogin={() => void handleGoogleLogin()}
        onLogout={() => void handleLogout()}
      />
    );
  }

  if (accessState === 'signed-out') {
    return (
      <AdminLogin
        mode="login"
        signingIn={signingIn}
        errorMessage={loginError}
        onGoogleLogin={() => void handleGoogleLogin()}
        onLogout={() => void handleLogout()}
      />
    );
  }

  if (accessState === 'denied') {
    return (
      <AdminLogin
        mode="denied"
        signedInEmail={user?.email}
        onGoogleLogin={() => void handleGoogleLogin()}
        onLogout={() => void handleLogout()}
      />
    );
  }

  const pendingOrdersCount = orders.filter((o) => o.status === 'paid').length;
  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;
  const unreadMessagesCount = messages.filter((m) => m.status === 'unread').length;

  return (
    <>
      <AdminLayout
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'orders') setSelectedOrderId(null);
          if (tab !== 'messages') setSelectedMessageId(null);
        }}
        userEmail={user?.email || ''}
        onLogout={() => void handleLogout()}
        pendingOrdersCount={pendingOrdersCount}
        pendingReviewsCount={pendingReviewsCount}
        unreadMessagesCount={unreadMessagesCount}
      >
        {activeTab === 'dashboard' && (
          <AdminDashboard
            orders={orders}
            messages={messages}
            products={products}
            projects={projects}
            reviews={reviews}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenOrder={(orderId) => {
              setSelectedOrderId(orderId);
              setActiveTab('orders');
            }}
            onOpenMessage={(msgId) => {
              setSelectedMessageId(msgId);
              setActiveTab('messages');
            }}
          />
        )}

        {activeTab === 'products' && (
          <AdminProducts products={products} onToast={showToast} />
        )}

        {activeTab === 'orders' && (
          <AdminOrders
            orders={orders}
            selectedOrderId={selectedOrderId}
            onSelectOrder={setSelectedOrderId}
            onToast={showToast}
          />
        )}

        {activeTab === 'projects' && (
          <AdminProjects projects={projects} onToast={showToast} />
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

        {activeTab === 'site-settings' && <AdminSiteSettings onToast={showToast} />}

        {activeTab === 'payverify-settings' && <AdminPayVerifySettings onToast={showToast} />}
      </AdminLayout>

      <AdminToast message={toastMessage} />
    </>
  );
}
