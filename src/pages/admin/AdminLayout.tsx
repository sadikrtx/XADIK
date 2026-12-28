import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  Flame,
  FolderKanban,
  Globe,
  HelpCircle,
  History,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandWordmark } from '../../components/BrandWordmark';
import type { AdminNotificationItem } from '../../types/adminGrowth';
import { ConfirmDialog, type AdminTabId } from './adminUi';

interface AdminNavItem {
  id: AdminTabId;
  label: string;
  shortLabel: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number;
  group: 'main' | 'content' | 'system';
}

interface AdminLayoutProps {
  activeTab: AdminTabId;
  onSelectTab: (tab: AdminTabId) => void;
  userEmail: string;
  onLogout: () => void;
  pendingOrdersCount: number;
  pendingReviewsCount: number;
  pendingQuestionsCount: number;
  unreadMessagesCount: number;
  lowLicenseCount?: number;
  hasUnsavedChanges?: boolean;
  onDiscardUnsaved?: () => void;
  notifications: AdminNotificationItem[];
  onSelectNotification: (item: AdminNotificationItem) => void;
  children: ReactNode;
}

const GROUP_LABELS: Record<'main' | 'content' | 'system', string> = {
  main: 'প্রধান',
  content: 'কনটেন্ট',
  system: 'সিস্টেম',
};

function NotificationIcon({ kind }: { kind: AdminNotificationItem['kind'] }) {
  if (kind === 'aging-order') {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#E9A426]/15 text-[#E9A426]">
        <Clock className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (kind === 'low-license') {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#E9A426]/15 text-[#E9A426]">
        <KeyRound className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (kind === 'unread-message') {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#2DD4BF]/15 text-[#2DD4BF]">
        <Mail className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#22D3EE]/15 text-[#22D3EE]">
      <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

interface NotificationBellProps {
  notifications: AdminNotificationItem[];
  onSelectNotification: (item: AdminNotificationItem) => void;
  onOpenAlertSettings: () => void;
  compact?: boolean;
}

function NotificationBell({
  notifications,
  onSelectNotification,
  onOpenAlertSettings,
  compact = false,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const count = notifications.length;

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`নোটিফিকেশন (${count})`}
        aria-expanded={open}
        className={`relative inline-flex cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF] ${
          compact ? 'h-11 w-11' : 'h-[38px] w-[38px]'
        }`}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 flex min-w-[18px] items-center justify-center rounded-full bg-[#E9A426] px-1 text-[10px] leading-tight font-bold text-[#0B0F14] tabular-nums shadow-sm">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="অ্যাডমিন নোটিফিকেশন তালিকা"
          className="fixed top-[62px] right-3 left-3 z-[80] overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#12181F] shadow-[0_24px_64px_rgba(0,0,0,0.68)] min-[900px]:absolute min-[900px]:top-[calc(100%+10px)] min-[900px]:right-0 min-[900px]:left-auto min-[900px]:w-[360px]"
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[14px] font-bold text-[#F4F1EA]">নোটিফিকেশন</h2>
              {count > 0 && (
                <span className="rounded-full bg-[#E9A426]/15 px-2 py-0.5 text-[11px] font-bold text-[#E9A426] tabular-nums">
                  {count}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenAlertSettings();
              }}
              className="cursor-pointer text-[12px] font-semibold text-[#2DD4BF] hover:underline"
            >
              অ্যালার্ট সেটিংস
            </button>
          </div>

          {count === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-[13px] text-[#9AA7B0]">এখন কোনো নতুন অ্যালার্ট নেই।</p>
            </div>
          ) : (
            <div className="admin-no-scrollbar max-h-[340px] divide-y divide-white/[0.06] overflow-y-auto">
              {notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSelectNotification(item);
                  }}
                  className="flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.04]"
                >
                  <NotificationIcon kind={item.kind} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[#F4F1EA]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#9AA7B0]">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AdminLayout({
  activeTab,
  onSelectTab,
  userEmail,
  onLogout,
  pendingOrdersCount,
  pendingReviewsCount,
  pendingQuestionsCount,
  unreadMessagesCount,
  lowLicenseCount = 0,
  hasUnsavedChanges = false,
  onDiscardUnsaved,
  notifications,
  onSelectNotification,
  children,
}: AdminLayoutProps) {
  const prefersReducedMotion = useReducedMotion();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingTabSwitch, setPendingTabSwitch] = useState<AdminTabId | null>(null);

  // Activate global scrollbar hiding on html/body while Admin is mounted
  useEffect(() => {
    document.documentElement.classList.add('admin-active');
    document.body.classList.add('admin-active');
    return () => {
      document.documentElement.classList.remove('admin-active');
      document.body.classList.remove('admin-active');
    };
  }, []);

  // Warn browser tab unload when unsaved changes exist
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const navItems: AdminNavItem[] = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড', shortLabel: 'হোম', icon: LayoutDashboard, group: 'main' },
    {
      id: 'orders',
      label: 'অর্ডার',
      shortLabel: 'অর্ডার',
      icon: ShoppingBag,
      badge: pendingOrdersCount,
      group: 'main',
    },
    { id: 'products', label: 'প্রোডাক্ট', shortLabel: 'প্রোডাক্ট', icon: Package, group: 'main' },
    {
      id: 'licenses',
      label: 'লাইসেন্স ও ডেলিভারি',
      shortLabel: 'লাইসেন্স',
      icon: KeyRound,
      badge: lowLicenseCount,
      group: 'main',
    },
    { id: 'customers', label: 'কাস্টমার', shortLabel: 'কাস্টমার', icon: Users, group: 'main' },
    { id: 'coupons', label: 'কুপন', shortLabel: 'কুপন', icon: Ticket, group: 'main' },
    { id: 'campaigns', label: 'ক্যাম্পেইন ও ফলো-আপ', shortLabel: 'ক্যাম্পেইন', icon: Flame, group: 'main' },
    {
      id: 'analytics',
      label: 'অ্যানালিটিক্স',
      shortLabel: 'অ্যানালিটিক্স',
      icon: BarChart3,
      group: 'main',
    },
    {
      id: 'projects',
      label: 'প্রজেক্ট',
      shortLabel: 'প্রজেক্ট',
      icon: FolderKanban,
      group: 'content',
    },
    {
      id: 'blog',
      label: 'ব্লগ',
      shortLabel: 'ব্লগ',
      icon: FileText,
      group: 'content',
    },
    {
      id: 'questions',
      label: 'প্রশ্ন',
      shortLabel: 'প্রশ্ন',
      icon: HelpCircle,
      badge: pendingQuestionsCount,
      group: 'content',
    },
    { id: 'media', label: 'মিডিয়া', shortLabel: 'মিডিয়া', icon: ImageIcon, group: 'content' },
    {
      id: 'reviews',
      label: 'রিভিউ',
      shortLabel: 'রিভিউ',
      icon: MessageSquareQuote,
      badge: pendingReviewsCount,
      group: 'content',
    },
    {
      id: 'messages',
      label: 'মেসেজ',
      shortLabel: 'মেসেজ',
      icon: Mail,
      badge: unreadMessagesCount,
      group: 'content',
    },
    { id: 'alerts', label: 'অ্যালার্ট', shortLabel: 'অ্যালার্ট', icon: Bell, group: 'system' },
    {
      id: 'status',
      label: 'স্ট্যাটাস',
      shortLabel: 'স্ট্যাটাস',
      icon: Activity,
      group: 'system',
    },
    {
      id: 'proof-wall',
      label: 'প্রমাণ ওয়াল',
      shortLabel: 'প্রমাণ',
      icon: ShieldCheck,
      group: 'content',
    },
    {
      id: 'updates',
      label: 'আপডেট',
      shortLabel: 'আপডেট',
      icon: Sparkles,
      group: 'content',
    },
    {
      id: 'story',
      label: 'আমার গল্প',
      shortLabel: 'গল্প',
      icon: BookOpen,
      group: 'content',
    },
    {
      id: 'landing-pages',
      label: 'ল্যান্ডিং পেজ',
      shortLabel: 'ল্যান্ডিং',
      icon: Globe,
      group: 'content',
    },
    {
      id: 'audit-log',
      label: 'অডিট লগ',
      shortLabel: 'অডিট',
      icon: History,
      group: 'system',
    },
    {
      id: 'site-settings',
      label: 'সাইট সেটিংস',
      shortLabel: 'সেটিংস',
      icon: Settings,
      group: 'system',
    },
    {
      id: 'payverify-settings',
      label: 'PayVerify সেটিংস',
      shortLabel: 'PayVerify',
      icon: CreditCard,
      group: 'system',
    },
  ];

  const activeNav = navItems.find((item) => item.id === activeTab) ?? navItems[0];
  const emailInitial = (userEmail.trim().charAt(0) || 'A').toUpperCase();
  const groups: Array<'main' | 'content' | 'system'> = ['main', 'content', 'system'];

  const mobileQuickTabs: AdminTabId[] = ['dashboard', 'orders', 'products', 'messages'];
  const drawerHasNotification =
    pendingReviewsCount > 0 ||
    pendingQuestionsCount > 0 ||
    lowLicenseCount > 0 ||
    notifications.length > 0;

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const requestTabChange = (tab: AdminTabId) => {
    if (tab === activeTab) {
      setDrawerOpen(false);
      return;
    }
    if (hasUnsavedChanges) {
      setDrawerOpen(false);
      setPendingTabSwitch(tab);
      return;
    }
    onSelectTab(tab);
    setDrawerOpen(false);
  };

  return (
    <div className="admin-shell min-h-screen w-full overflow-x-clip bg-[#0B0F14] text-[#F4F1EA]">
      {/* Mobile Compact 56px Top Bar (< 900px) */}
      <header className="admin-print-hidden sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-white/[0.06] bg-[#0D1218]/92 px-3.5 backdrop-blur-md min-[900px]:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="অ্যাডমিন মেনু খুলুন"
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F] text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="font-display truncate text-[15px] font-bold text-[#F4F1EA]">
            {activeNav.label}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <NotificationBell
            notifications={notifications}
            onSelectNotification={onSelectNotification}
            onOpenAlertSettings={() => requestTabChange('alerts')}
            compact
          />
          <Link
            to="/"
            aria-label="লাইভ ওয়েবসাইট দেখুন"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Mobile Horizontally Scrollable All-Tabs Strip (< 900px) */}
      <div className="admin-print-hidden sticky top-14 z-30 border-b border-white/[0.06] bg-[#0B0F14]/94 px-3 py-2 backdrop-blur-md min-[900px]:hidden">
        <nav
          aria-label="অ্যাডমিন ট্যাব সারি"
          className="admin-no-scrollbar flex items-center gap-1.5 overflow-x-auto"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => requestTabChange(item.id)}
                className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-accent text-[#0B0F14]'
                    : 'border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums ${
                      active
                        ? 'bg-[#0B0F14]/20 text-[#0B0F14]'
                        : 'bg-[#E9A426]/20 text-[#E9A426]'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="admin-print-hidden fixed inset-0 z-[70] min-[900px]:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
              aria-hidden="true"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="অ্যাডমিন মেনু"
              initial={prefersReducedMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 flex w-[min(300px,84vw)] flex-col border-r border-white/[0.08] bg-[#0D1218] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-4">
                <div>
                  <BrandWordmark variant="footer" />
                  <p className="mt-1 text-[11px] font-medium text-[#2DD4BF]">অ্যাডমিন ওয়ার্কস্পেস</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="মেনু বন্ধ করুন"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#12181F] text-[#9AA7B0] hover:text-[#F4F1EA]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav
                aria-label="মোবাইল অ্যাডমিন মেনু"
                className="admin-no-scrollbar flex-1 space-y-4 overflow-y-auto px-3 py-3.5"
              >
                {groups.map((group) => (
                  <div key={group}>
                    <p className="px-3 text-[11px] font-semibold tracking-wider text-[#9AA7B0]/70 uppercase">
                      {GROUP_LABELS[group]}
                    </p>
                    <div className="mt-1 space-y-0.5">
                      {navItems
                        .filter((item) => item.group === group)
                        .map((item) => {
                          const Icon = item.icon;
                          const active = activeTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => requestTabChange(item.id)}
                              className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-left text-[14px] font-semibold transition-colors ${
                                active
                                  ? 'border border-[#2DD4BF]/25 bg-[#2DD4BF]/12 text-[#2DD4BF]'
                                  : 'border border-transparent text-[#9AA7B0] hover:bg-white/[0.04] hover:text-[#F4F1EA]'
                              }`}
                            >
                              <span className="flex items-center gap-3">
                                <Icon className="h-[18px] w-[18px] shrink-0" />
                                <span>{item.label}</span>
                              </span>
                              {item.badge && item.badge > 0 ? (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                                    active
                                      ? 'bg-[#2DD4BF] text-[#0B0F14]'
                                      : 'bg-[#E9A426]/18 text-[#E9A426]'
                                  }`}
                                >
                                  {item.badge}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </nav>

              <div className="space-y-2.5 border-t border-white/[0.06] p-3.5">
                <div className="flex items-center gap-2.5 rounded-[12px] border border-white/[0.06] bg-[#12181F] px-3 py-2">
                  <span className="font-display inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/15 text-[13px] font-bold text-[#2DD4BF]">
                    {emailInitial}
                  </span>
                  <span className="truncate text-[12px] text-[#9AA7B0]" title={userEmail}>
                    {userEmail}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3 text-[13px] font-semibold text-[#F4F1EA] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>সাইট</span>
                  </Link>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border border-[#F87171]/25 bg-[#F87171]/10 px-3 text-[13px] font-semibold text-[#F87171] hover:bg-[#F87171]/20"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>লগআউট</span>
                  </button>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-h-screen">
        {/* Desktop 248px Compact Executive Left Sidebar (>= 900px) — Scrollbar Hidden */}
        <aside className="admin-print-hidden sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-white/[0.08] bg-[#0C1117]/95 shadow-[inset_-1px_0_0_rgba(255,255,255,0.03)] backdrop-blur-md min-[900px]:flex">
          <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-white/[0.07] px-4">
            <BrandWordmark variant="footer" />
            <span className="rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-2 py-0.5 text-[10px] font-bold text-[#2DD4BF]">
              Admin
            </span>
          </div>

          <nav
            aria-label="অ্যাডমিন সাইডবার"
            className="admin-no-scrollbar flex-1 space-y-3 overflow-y-auto px-2.5 py-3"
          >
            {groups.map((group) => (
              <div key={group}>
                <p className="px-2.5 text-[10px] font-semibold tracking-wider text-[#9AA7B0]/60 uppercase">
                  {GROUP_LABELS[group]}
                </p>
                <div className="mt-1 space-y-0.5">
                  {navItems
                    .filter((item) => item.group === group)
                    .map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => requestTabChange(item.id)}
                          className={`flex min-h-[34px] w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-2.5 py-[6px] text-left text-[13px] font-semibold transition-all duration-150 ${
                            active
                              ? 'border border-[#2DD4BF]/25 bg-[#2DD4BF]/12 text-[#2DD4BF] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                              : 'border border-transparent text-[#9AA7B0] hover:translate-x-0.5 hover:bg-white/[0.04] hover:text-[#F4F1EA]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon className="h-[15px] w-[15px] shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.badge && item.badge > 0 ? (
                            <span
                              className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums ${
                                active
                                  ? 'bg-[#2DD4BF] text-[#0B0F14]'
                                  : 'bg-[#E9A426]/18 text-[#E9A426]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </nav>

          {/* Compact Pinned Footer: Owner & Logout */}
          <div className="shrink-0 border-t border-white/[0.06] p-3">
            <div className="flex items-center justify-between gap-2 rounded-[12px] border border-white/[0.06] bg-[#12181F] px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-display inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2DD4BF]/15 text-[12px] font-bold text-[#2DD4BF]">
                  {emailInitial}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold leading-tight text-[#F4F1EA]">ওনার</p>
                  <p className="truncate text-[10px] text-[#9AA7B0]" title={userEmail}>
                    {userEmail}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="লগআউট"
                aria-label="লগআউট"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border border-white/[0.08] text-[#9AA7B0] transition-colors hover:border-[#F87171]/40 hover:bg-[#F87171]/10 hover:text-[#F87171]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>

        {/* Right Column: Desktop Top Workspace Bar + Main Viewport */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Desktop Sticky Workspace Bar (>= 900px) */}
          <header className="admin-print-hidden sticky top-0 z-30 hidden h-[60px] items-center justify-between gap-4 border-b border-white/[0.07] bg-[#0B0F14]/92 px-8 shadow-[0_8px_28px_rgba(0,0,0,0.22)] backdrop-blur-[12px] min-[900px]:flex">
            <div className="flex items-center gap-2 text-[13px] text-[#9AA7B0]">
              <button
                type="button"
                onClick={() => requestTabChange('dashboard')}
                className="cursor-pointer font-medium transition-colors hover:text-[#F4F1EA]"
              >
                অ্যাডমিন
              </button>
              <ChevronRight className="h-3.5 w-3.5 text-white/25" aria-hidden="true" />
              <span className="font-display font-semibold text-[#F4F1EA]">{activeNav.label}</span>
              {hasUnsavedChanges && (
                <span className="ml-2 rounded-full border border-[#E9A426]/35 bg-[#E9A426]/12 px-2 py-0.5 text-[11px] font-semibold text-[#E9A426]">
                  অসংরক্ষিত
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <NotificationBell
                notifications={notifications}
                onSelectNotification={onSelectNotification}
                onOpenAlertSettings={() => requestTabChange('alerts')}
              />
              <Link
                to="/"
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-[12px] border border-white/[0.08] bg-[#12181F] px-3.5 py-1.5 text-[13px] font-semibold text-[#F4F1EA] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF]"
              >
                <span>ওয়েবসাইট দেখুন</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="min-w-0 flex-1 px-4 pt-5 pb-24 min-[900px]:px-8 min-[900px]:py-6">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0.4, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-full max-w-[1120px]"
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>

      {/* Mobile Thumb-Zone Bottom Tab Bar (< 900px) */}
      <nav
        aria-label="মোবাইল কুইক মেনু"
        className="admin-print-hidden fixed inset-x-0 bottom-0 z-40 grid h-[64px] grid-cols-5 items-center border-t border-white/[0.08] bg-[#0D1218]/95 px-1 backdrop-blur-md min-[900px]:hidden"
      >
        {mobileQuickTabs.map((tabId) => {
          const item = navItems.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => requestTabChange(item.id)}
              className={`relative flex h-full cursor-pointer flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#2DD4BF]' : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 flex min-w-[16px] items-center justify-center rounded-full bg-[#E9A426] px-1 text-[10px] leading-tight font-bold text-[#0B0F14] tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                ) : null}
              </span>
              <span className="text-[10px] font-semibold leading-none">{item.shortLabel}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-8 rounded-full bg-[#2DD4BF]"
                />
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className={`relative flex h-full cursor-pointer flex-col items-center justify-center gap-1 transition-colors ${
            !mobileQuickTabs.includes(activeTab)
              ? 'text-[#2DD4BF]'
              : 'text-[#9AA7B0] hover:text-[#F4F1EA]'
          }`}
        >
          <span className="relative">
            <Menu className="h-5 w-5" />
            {drawerHasNotification && (
              <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-[#E9A426]" />
            )}
          </span>
          <span className="text-[10px] font-semibold leading-none">আরও</span>
        </button>
      </nav>

      {/* Unsaved-changes guard when switching tabs */}
      <ConfirmDialog
        open={pendingTabSwitch !== null}
        title="অসংরক্ষিত পরিবর্তন বাতিল করবেন?"
        description="এই পেজে কিছু পরিবর্তন এখনো সংরক্ষণ করা হয়নি। অন্য ট্যাবে গেলে সেগুলো হারিয়ে যাবে।"
        confirmLabel="পরিবর্তন বাদ দিয়ে যান"
        cancelLabel="থাকুন"
        danger
        onCancel={() => setPendingTabSwitch(null)}
        onConfirm={() => {
          const target = pendingTabSwitch;
          setPendingTabSwitch(null);
          onDiscardUnsaved?.();
          if (target) onSelectTab(target);
        }}
      />
    </div>
  );
}
